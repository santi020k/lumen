import SwiftUI

/// The upper half of a circle from left to right, drawn clockwise over the top so `trim` fills it
/// from the left. The arc sits on the bottom edge of its frame.
struct LumenGaugeArcShape: Shape {
    let lineWidth: CGFloat

    func path(in rect: CGRect) -> Path {
        let radius = max(0, min(rect.width / 2, rect.height) - lineWidth / 2)
        var path = Path()
        path.addArc(center: CGPoint(x: rect.midX, y: rect.maxY - lineWidth / 2), radius: radius,
                    startAngle: .degrees(180), endAngle: .degrees(360), clockwise: false)
        return path
    }
}

/// The visible reading: the formatted clamped value, or the share of the range as a percentage.
func lumenRadialText(_ reading: LumenRadialReading?, format: ((Double) -> String)?, locale: Locale) -> String? {
    guard let reading else { return nil }
    return format?(reading.current) ?? lumenSummaryPercent(reading.fraction, locale: locale)
}

struct LumenRadialReadingView: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    @ScaledMetric(relativeTo: .title) private var ringSize: CGFloat = 128
    @ScaledMetric(relativeTo: .title) private var gaugeWidth: CGFloat = 200

    let gauge: Bool
    let label: String
    let value: Double
    let range: ClosedRange<Double>
    let tone: LumenChartTone
    let formatValue: ((Double) -> String)?
    let notAvailableLabel: String

    var body: some View {
        let reading = lumenRadialReading(value: value, range: range)
        let text = lumenRadialText(reading, format: formatValue, locale: locale)
        let fraction = reading?.fraction ?? 0
        let lineWidth = (gauge ? gaugeWidth : ringSize) * 9 / 108
        VStack(spacing: LumenSpacing.sm) {
            ZStack(alignment: gauge ? .bottom : .center) {
                if gauge {
                    LumenGaugeArcShape(lineWidth: lineWidth)
                        .stroke(theme.colors.surfaceStrong, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                    if fraction > 0 {
                        LumenGaugeArcShape(lineWidth: lineWidth).trim(from: 0, to: fraction)
                            .stroke(theme.chartColor(tone), style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                    }
                } else {
                    Circle().inset(by: lineWidth / 2)
                        .stroke(theme.colors.surfaceStrong, lineWidth: lineWidth)
                    if fraction > 0 {
                        Circle().inset(by: lineWidth / 2).trim(from: 0, to: fraction)
                            .stroke(theme.chartColor(tone), style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                    }
                }
                Text(text ?? "—")
                    .font(theme.font(size: (gauge ? gaugeWidth : ringSize) * (gauge ? 0.13 : 0.17), weight: .semibold))
                    .monospacedDigit()
                    .foregroundStyle(theme.colors.ink)
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .padding(.horizontal, gauge ? gaugeWidth * 0.2 : ringSize * 0.18)
                    .padding(.bottom, gauge ? lineWidth : 0)
            }
            .frame(width: gauge ? gaugeWidth : ringSize, height: gauge ? gaugeWidth / 2 + lineWidth / 2 : ringSize)
            .frame(maxWidth: .infinity)
            .accessibilityHidden(true)
            Text(label)
                .font(theme.font(.footnote, weight: .regular))
                .foregroundStyle(theme.colors.inkSoft)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityHidden(true)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue(text ?? notAvailableLabel)
    }
}

/// A half-circle meter for a reading within a range. The value clamps to the range, and the
/// visible reading is the share of the range unless `formatValue` supplies one in original units.
public struct LumenGaugeChart: View {
    private let label: String
    private let value: Double
    private let range: ClosedRange<Double>
    private let tone: LumenChartTone
    private let formatValue: ((Double) -> String)?
    private let notAvailableLabel: String

    public init(label: String, value: Double, range: ClosedRange<Double> = 0...100, tone: LumenChartTone = .series1,
                formatValue: ((Double) -> String)? = nil, notAvailableLabel: String = "Not available") {
        self.label = label
        self.value = value
        self.range = range
        self.tone = tone
        self.formatValue = formatValue
        self.notAvailableLabel = notAvailableLabel
    }

    public var body: some View {
        LumenRadialReadingView(gauge: true, label: label, value: value, range: range, tone: tone,
                               formatValue: formatValue, notAvailableLabel: notAvailableLabel)
    }
}

/// A full ring for progress toward a maximum, such as 18 of 24 tasks. Same contract as
/// `LumenGaugeChart`.
public struct LumenProgressRing: View {
    private let label: String
    private let value: Double
    private let range: ClosedRange<Double>
    private let tone: LumenChartTone
    private let formatValue: ((Double) -> String)?
    private let notAvailableLabel: String

    public init(label: String, value: Double, range: ClosedRange<Double> = 0...100, tone: LumenChartTone = .series1,
                formatValue: ((Double) -> String)? = nil, notAvailableLabel: String = "Not available") {
        self.label = label
        self.value = value
        self.range = range
        self.tone = tone
        self.formatValue = formatValue
        self.notAvailableLabel = notAvailableLabel
    }

    /// Progress from zero to `max`.
    public init(label: String, value: Double, max: Double, tone: LumenChartTone = .series1,
                formatValue: ((Double) -> String)? = nil, notAvailableLabel: String = "Not available") {
        // An invalid maximum still reaches the model, which fails closed and shows "—".
        let range = max.isFinite && max > 0 ? 0...max : 0...0
        self.init(label: label, value: value, range: range, tone: tone, formatValue: formatValue, notAvailableLabel: notAvailableLabel)
    }

    public var body: some View {
        LumenRadialReadingView(gauge: false, label: label, value: value, range: range, tone: tone,
                               formatValue: formatValue, notAvailableLabel: notAvailableLabel)
    }
}

/// The signed difference text, such as "+4" or "-2", or nil when it can't be shown.
func lumenComparisonChangeText(_ change: Double?, format: (Double) -> String) -> String? {
    guard let change else { return nil }
    return change > 0 ? "+\(format(change))" : format(change)
}

/// A stat card with a current value, its signed difference from a previous value, and the previous
/// value. `better` colors the difference; the default stays neutral.
public struct LumenMetricComparisonCard: View {
    @Environment(\.locale) private var locale

    private let label: String
    private let value: Double
    private let previous: Double
    private let previousLabel: String
    private let better: LumenComparisonDirection
    private let formatValue: ((Double) -> String)?
    private let unchangedLabel: String
    private let density: LumenStatDensity

    public init(label: String, value: Double, previous: Double, previousLabel: String, better: LumenComparisonDirection = .neutral,
                formatValue: ((Double) -> String)? = nil, unchangedLabel: String = "No change", density: LumenStatDensity = .default) {
        self.label = label
        self.value = value
        self.previous = previous
        self.previousLabel = previousLabel
        self.better = better
        self.formatValue = formatValue
        self.unchangedLabel = unchangedLabel
        self.density = density
    }

    public var body: some View {
        let currentLocale = locale
        let format: (Double) -> String = formatValue ?? { lumenChartNumber($0, locale: currentLocale) }
        let comparison = lumenMetricComparison(value: value, previous: previous, better: better)
        let valueText = value.isFinite ? format(value) : "—"
        let previousText = "\(previousLabel) \(previous.isFinite ? format(previous) : "—")"
        let change = comparison.change
        let changeText = change == 0 ? nil : lumenComparisonChangeText(change, format: format)
        let trend = changeText.flatMap { text in
            change.map { LumenStatTrend("\(text)", direction: $0 > 0 ? .up : .down, tone: comparison.tone) }
        }
        let detail = change == 0 ? "\(unchangedLabel) · \(previousText)" : previousText
        LumenStat("\(label)", value: valueText, detail: "\(detail)", density: density, systemName: nil, tone: .neutral, trend: trend)
    }
}
