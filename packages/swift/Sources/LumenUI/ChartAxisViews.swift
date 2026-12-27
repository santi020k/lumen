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
    /// core's tick labels whenever it is supplied.
    init(
        values: [Double?],
        includeZero: Bool,
        yRange: ClosedRange<Double>? = nil,
        count: Double = LumenChartAxisScale.defaultTickCount,
        format: ((Double) -> String)? = nil,
        locale: Locale
    ) {
        let domain: LumenChartAxisDomain
        if let yRange, yRange.lowerBound.isFinite, yRange.upperBound.isFinite,
           yRange.lowerBound < yRange.upperBound,
           values.allSatisfy({ value in
               guard let value, value.isFinite else { return true }
               return yRange.contains(value)
           }) {
            domain = LumenChartAxisDomain(lower: yRange.lowerBound, upper: yRange.upperBound)
        } else {
            domain = LumenChartAxisScale.axisDomain(values, includeZero: includeZero, count: count)
        }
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

    /// A numeric Swift Charts x axis with the same ticks and labels as the value axis. It draws no
    /// vertical gridlines, so a scatter plot keeps the web's horizontal hairlines only.
    func lumenChartValueXAxis(_ axis: LumenChartValueAxis, theme: LumenTheme) -> some View {
        chartXScale(domain: axis.domain.range)
            .chartXAxis {
                AxisMarks(values: axis.ticks) { value in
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

/// The leading edge of each label in a row `width` wide: centered on its 0–1 position inside the
/// insets, then clamped so it never leaves the row.
func lumenTickLabelOrigins(widths: [CGFloat], positions: [Double], width: CGFloat, inset: CGFloat) -> [CGFloat] {
    let span = max(0, width - inset * 2)

    return widths.enumerated().map { index, labelWidth in
        let position = index < positions.count && positions[index].isFinite ? min(1, max(0, positions[index])) : 0
        let center = inset + span * CGFloat(position)

        return min(max(center - labelWidth / 2, 0), max(0, width - labelWidth))
    }
}

/// Whether any two labels in a row `width` wide would touch or sit closer than `spacing`.
func lumenTickLabelsCollide(
    widths: [CGFloat],
    positions: [Double],
    width: CGFloat,
    inset: CGFloat,
    spacing: CGFloat
) -> Bool {
    let origins = lumenTickLabelOrigins(widths: widths, positions: positions, width: width, inset: inset)
    let order = origins.indices.sorted { origins[$0] < origins[$1] }

    return zip(order, order.dropFirst()).contains { current, next in
        origins[next] < origins[current] + widths[current] + spacing - 0.5
    }
}

/// The narrowest row in which every label sits at its position without colliding: at least the
/// labels side by side, and wider when uneven positions crowd neighbors. Labels that collide at
/// every width report a very wide row, so `ViewThatFits` falls back to fewer labels.
func lumenTickRowMinimumWidth(widths: [CGFloat], positions: [Double], inset: CGFloat, spacing: CGFloat) -> CGFloat {
    let sideBySide = widths.reduce(0, +) + spacing * CGFloat(max(0, widths.count - 1)) + inset * 2
    let collides = { (width: CGFloat) in
        lumenTickLabelsCollide(widths: widths, positions: positions, width: width, inset: inset, spacing: spacing)
    }

    guard collides(sideBySide) else { return sideBySide }

    let unreachable: CGFloat = 1_000_000
    var lower = sideBySide
    var upper = max(1, sideBySide * 2)

    while collides(upper) {
        if upper >= unreachable { return unreachable }

        lower = upper
        upper *= 2
    }

    for _ in 0..<24 {
        let middle = (lower + upper) / 2

        if collides(middle) { lower = middle } else { upper = middle }
    }

    return upper.rounded(.up)
}

/// Places each label centered on its 0–1 position inside the row, clamped so the first and last
/// labels never leave it. Its ideal width is the narrowest row where no labels collide, so
/// `ViewThatFits` can fall back to fewer labels when they would.
struct LumenChartTickLayout: Layout {
    let positions: [Double]
    let inset: CGFloat
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let ideal = lumenTickRowMinimumWidth(widths: sizes.map(\.width), positions: positions, inset: inset, spacing: spacing)
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal

        return CGSize(width: width, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let origins = lumenTickLabelOrigins(widths: sizes.map(\.width), positions: positions, width: bounds.width, inset: inset)

        for (index, subview) in subviews.enumerated() {
            subview.place(
                at: CGPoint(x: bounds.minX + origins[index], y: bounds.minY),
                anchor: .topLeading,
                proposal: ProposedViewSize(sizes[index])
            )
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
