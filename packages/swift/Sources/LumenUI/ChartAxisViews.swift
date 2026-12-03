// cspell:words subview
import Charts
import SwiftUI

/// A resolved value axis: the nice domain, its ticks, and one label rule for every tick.
struct LumenChartValueAxis {
    let domain: LumenChartAxisDomain
    let ticks: [Double]
    let format: (Double) -> String

    init(domain: LumenChartAxisDomain, ticks: [Double], format: @escaping (Double) -> String) {
        self.domain = domain
        self.ticks = ticks
        self.format = format
    }

    /// An automatic axis from data values; `format` is the consumer formatter, which wins over
    /// core's tick labels whenever it differs from the default.
    init(
        values: [Double?],
        includeZero: Bool,
        count: Double = LumenChartAxisScale.defaultTickCount,
        format: @escaping (Double) -> String,
        locale: Locale
    ) {
        let domain = LumenChartAxisScale.axisDomain(values, includeZero: includeZero, count: count)
        let ticks = LumenChartAxisScale.ticks(domain, count: count)

        self.init(
            domain: domain,
            ticks: ticks,
            format: LumenChartAxisScale.tickLabelFormatter(for: ticks, format: format, locale: locale)
        )
    }

    /// Where an area fills from: zero, kept inside the plotted extent.
    var baseline: Double {
        let range = domain.range

        return min(range.upperBound, max(range.lowerBound, 0))
    }
}

extension LumenTheme {
    /// Hairline gridlines in `line` at the visualization grid opacity; the zero baseline is full
    /// strength so the plot's origin stays legible.
    func chartGridColor(baseline: Bool) -> Color {
        baseline ? colors.line : colors.line.opacity(LumenChartMetrics.gridOpacity)
    }
}

extension View {
    /// A Swift Charts value axis on the leading edge with nice ticks, core's tick labels, and
    /// hairline gridlines. Category axes draw no gridlines, so the plot has no outer frame.
    func lumenChartValueYAxis(_ axis: LumenChartValueAxis, theme: LumenTheme) -> some View {
        chartYScale(domain: axis.domain.range)
            .chartYAxis {
                AxisMarks(position: .leading, values: axis.ticks) { value in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: LumenChartMetrics.gridStrokeWidth))
                        .foregroundStyle(theme.chartGridColor(baseline: value.as(Double.self) == 0))
                    AxisValueLabel {
                        Text(value.as(Double.self).map(axis.format) ?? "")
                            .font(.caption.monospacedDigit())
                            .foregroundStyle(theme.colors.inkMuted)
                    }
                }
            }
    }

    /// A numeric Swift Charts x axis with the same ticks, labels, and gridlines as the value axis.
    func lumenChartValueXAxis(_ axis: LumenChartValueAxis, theme: LumenTheme) -> some View {
        chartXScale(domain: axis.domain.range)
            .chartXAxis {
                AxisMarks(values: axis.ticks) { value in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: LumenChartMetrics.gridStrokeWidth))
                        .foregroundStyle(theme.chartGridColor(baseline: value.as(Double.self) == 0))
                    AxisValueLabel {
                        Text(value.as(Double.self).map(axis.format) ?? "")
                            .font(.caption.monospacedDigit())
                            .foregroundStyle(theme.colors.inkMuted)
                    }
                }
            }
    }

    /// Category, time, or automatic x labels without gridlines; Swift Charts drops labels that
    /// would collide, as core culls crowded category labels.
    func lumenChartCategoryXAxis(theme: LumenTheme) -> some View {
        chartXAxis {
            AxisMarks { _ in
                AxisValueLabel()
                    .font(.caption)
                    .foregroundStyle(theme.colors.inkMuted)
            }
        }
    }
}

/// Places each label centered on its 0–1 position inside the row, clamped so the first and last
/// labels never leave it. Its ideal width is the labels side by side, so `ViewThatFits` can fall
/// back to fewer labels when they would collide.
struct LumenChartTickLayout: Layout {
    let positions: [Double]
    let inset: CGFloat
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let ideal = sizes.reduce(0) { $0 + $1.width } + spacing * CGFloat(max(0, sizes.count - 1)) + inset * 2
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal

        return CGSize(width: width, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let span = max(0, bounds.width - inset * 2)

        for (index, subview) in subviews.enumerated() {
            let size = subview.sizeThatFits(.unspecified)
            let position = index < positions.count && positions[index].isFinite ? min(1, max(0, positions[index])) : 0
            let center = bounds.minX + inset + span * CGFloat(position)
            let x = min(max(center - size.width / 2, bounds.minX), max(bounds.minX, bounds.maxX - size.width))

            subview.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading, proposal: ProposedViewSize(size))
        }
    }
}

/// Value-axis labels under a hand-drawn plot, in tabular digits. When every label cannot fit,
/// only the first and last remain.
struct LumenChartTickRow: View {
    @Environment(\.lumenTheme) private var theme

    let labels: [String]
    let positions: [Double]
    var inset: CGFloat = 0

    var body: some View {
        ViewThatFits(in: .horizontal) {
            row(Array(labels.indices))
            row(labels.count > 2 ? [0, labels.count - 1] : Array(labels.indices))
        }
        .accessibilityHidden(true)
    }

    private func row(_ indices: [Int]) -> some View {
        LumenChartTickLayout(
            positions: indices.map { $0 < positions.count ? positions[$0] : 0 },
            inset: inset,
            spacing: LumenSpacing.sm
        ) {
            ForEach(indices, id: \.self) { index in
                Text(labels[index])
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(theme.colors.inkSoft)
                    .lineLimit(1)
                    .fixedSize()
            }
        }
    }
}
