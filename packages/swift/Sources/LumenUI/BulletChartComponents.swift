// cspell:words subheadline
import SwiftUI

public struct LumenBulletRange: Sendable {
    public let end: Double
    public let label: String
    public let tone: LumenChartTone?

    public init(end: Double, label: String, tone: LumenChartTone? = nil) {
        self.end = end
        self.label = label
        self.tone = tone
    }
}

struct LumenBulletBand {
    let start: Double
    let range: LumenBulletRange
}

struct LumenBulletModel {
    let domain: ClosedRange<Double>
    let ranges: [LumenBulletBand]
    let valid: Bool
    func position(_ value: Double) -> Double { lumenChartRatio(value, domain: domain) }
    var ticks: [Double] { LumenChartAxisScale.ticks(.init(lower: domain.lowerBound, upper: domain.upperBound)) }
}

func lumenBulletModel(value: Double?, target: Double, ranges: [LumenBulletRange], domain: ClosedRange<Double>?) -> LumenBulletModel {
    let invalid = LumenBulletModel(domain: 0...1, ranges: [], valid: false)
    let values = [0, target] + ranges.map(\.end) + (value.map { [$0] } ?? [])
    guard values.allSatisfy(\.isFinite) else { return invalid }
    let minimum = values.min() ?? 0
    let maximum = values.max() ?? 1
    let automatic = LumenChartAxisScale.niceDomain(.init(lower: minimum, upper: minimum == maximum ? minimum + 1 : maximum))
    let resolved = domain ?? automatic.range
    guard resolved.lowerBound.isFinite, resolved.upperBound.isFinite,
          resolved.lowerBound < resolved.upperBound, resolved.contains(0),
          values.allSatisfy({ resolved.contains($0) }) else { return invalid }
    var previous = resolved.lowerBound
    var bands: [LumenBulletBand] = []
    for range in ranges.sorted(by: { $0.end < $1.end }) {
        guard !range.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, range.end > previous else { return invalid }
        bands.append(LumenBulletBand(start: previous, range: range))
        previous = range.end
    }
    return LumenBulletModel(domain: resolved, ranges: bands, valid: true)
}

/// A band's step from 0 (first) to 1 (last). Bands without a tone mix from `surfaceStrong` toward `line`
/// over the muted track, matching the web's stepped neutral bands; toned bands keep their chart
/// color at the web's stepped opacity.
func lumenBulletBandWeight(_ index: Int, count: Int) -> Double {
    count > 1 ? min(1, max(0, Double(index) / Double(count - 1))) : 0
}

public struct LumenBulletChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    private let label: String
    private let value: Double?
    private let target: Double
    private let ranges: [LumenBulletRange]
    private let domain: ClosedRange<Double>?
    private let heading: String?
    private let description: String?
    private let suppliedLabels: LumenChartLabels
    private let targetLabel: String
    private let valueLabel: String
    private let tone: LumenChartTone
    private let showData: Bool

    public init(label: String, value: Double?, target: Double, ranges: [LumenBulletRange] = [], domain: ClosedRange<Double>? = nil, heading: String? = nil, description: String? = nil, labels: LumenChartLabels = .english, targetLabel: String = "Target", valueLabel: String? = nil, tone: LumenChartTone = .series1, showData: Bool = true) {
        self.label = label
        self.value = value
        self.target = target
        self.ranges = ranges
        self.domain = domain
        self.heading = heading
        self.description = description
        self.suppliedLabels = labels
        self.targetLabel = targetLabel
        self.valueLabel = valueLabel ?? labels.value
        self.tone = tone
        self.showData = showData
    }

    private var labels: LumenChartLabels { suppliedLabels.resolvingLocale(locale) }

    public var body: some View {
        let model = lumenBulletModel(value: value, target: target, ranges: ranges, domain: domain)
        let actual = value.map(labels.formatValue) ?? labels.notAvailable
        let summary = model.valid ? "\(valueLabel): \(actual). \(targetLabel): \(labels.formatValue(target))." : labels.invalidData
        LumenChartFrame(label: label, heading: heading, description: description, summary: summary) {
            if model.valid {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .bottom) { valueView(actual); Spacer(minLength: LumenSpacing.md); targetView }
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) { valueView(actual); targetView }
                }
                plot(model)
                if !model.ranges.isEmpty {
                    ViewThatFits(in: .horizontal) {
                        HStack(alignment: .top, spacing: LumenSpacing.lg) { rangeLabels(model) }
                        VStack(alignment: .leading, spacing: LumenSpacing.sm) { rangeLabels(model) }
                    }
                }
                if showData {
                    LumenStructuredChartDataList(labels: labels, rows: [
                        LumenChartDataRow(id: "actual", label: "\(valueLabel): \(actual)"),
                        LumenChartDataRow(id: "target", label: "\(targetLabel): \(labels.formatValue(target))")
                    ] + model.ranges.map { LumenChartDataRow(id: "range:\($0.range.end)", label: "\($0.range.label): \(labels.formatValue($0.start))–\(labels.formatValue($0.range.end))") })
                }
            } else {
                Text(labels.invalidData).foregroundStyle(theme.colors.inkSoft)
            }
        }
    }

    private func valueView(_ actual: String) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            Text(valueLabel).font(.caption).foregroundStyle(theme.colors.inkSoft)
            Text(actual).font(.largeTitle.bold()).monospacedDigit().foregroundStyle(theme.colors.ink)
        }
    }

    private var targetView: some View {
        HStack(spacing: LumenSpacing.xs) {
            Rectangle().fill(theme.colors.ink).frame(width: 2, height: 16).accessibilityHidden(true)
            Text("\(targetLabel): \(labels.formatValue(target))").font(.subheadline).foregroundStyle(theme.colors.inkSoft)
        }
    }

    private func rangeLabels(_ model: LumenBulletModel) -> some View {
        ForEach(model.ranges.indices, id: \.self) { index in
            let band = model.ranges[index]
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(band.range.label).font(.caption.bold()).foregroundStyle(theme.colors.ink)
                Text("\(labels.formatValue(band.start))–\(labels.formatValue(band.range.end))").font(.caption).monospacedDigit().foregroundStyle(theme.colors.inkSoft)
            }
        }
    }

    private func bandColor(_ index: Int, count: Int, tone: LumenChartTone?) -> Color {
        let weight = lumenBulletBandWeight(index, count: count)

        guard let tone else { return lumenColorMix(theme.colors.line, weight, theme.colors.surfaceStrong) }

        return theme.chartColor(tone).opacity(0.08 + weight * 0.14)
    }

    private func plot(_ model: LumenBulletModel) -> some View {
        let trackRadius = theme.surfaceRadius(.sm)
        let tickLabel = LumenChartAxisScale.tickLabelFormatter(for: model.ticks, format: labels.customFormatValue, locale: locale)

        return VStack(spacing: LumenSpacing.md) {
            Canvas { context, size in
                let top = 6.0
                let height = 40.0
                // A softly rounded track, the web's small radius, never a capsule.
                let track = Path(roundedRect: CGRect(x: 0, y: top, width: size.width, height: height), cornerRadius: trackRadius, style: .continuous)
                context.fill(track, with: .color(theme.colors.surfaceMuted))
                // Bands and the value bar stay inside the rounded track.
                var plot = context
                plot.clip(to: track)
                for (index, band) in model.ranges.enumerated() {
                    let left = model.position(band.start) * size.width
                    let width = max(0, (model.position(band.range.end) - model.position(band.start)) * size.width)
                    plot.fill(Path(CGRect(x: left, y: top, width: width, height: height)), with: .color(bandColor(index, count: model.ranges.count, tone: band.range.tone)))
                    plot.fill(Path(CGRect(x: left + width - 1, y: top, width: 1, height: height)), with: .color(theme.colors.surface))
                }
                if let value {
                    let zero = model.position(0) * size.width
                    let actual = model.position(value) * size.width
                    plot.fill(Path(roundedRect: CGRect(x: min(zero, actual), y: top + 12, width: abs(actual - zero), height: 16), cornerRadius: 4), with: .color(theme.chartColor(tone)))
                }
                let marker = model.position(target) * size.width
                context.fill(Path(roundedRect: CGRect(x: marker - 3, y: 0, width: 6, height: 52), cornerRadius: 2), with: .color(theme.colors.surface))
                context.fill(Path(CGRect(x: marker - 1, y: 0, width: 2, height: 52)), with: .color(theme.colors.ink))
                context.fill(Path(CGRect(x: marker - 4, y: 0, width: 8, height: 2)), with: .color(theme.colors.ink))
                context.fill(Path(CGRect(x: marker - 4, y: 50, width: 8, height: 2)), with: .color(theme.colors.ink))
            }.frame(height: 52)
            LumenChartTickRow(labels: model.ticks.map(tickLabel), positions: model.ticks.map(model.position))
        }.accessibilityHidden(true)
    }
}
