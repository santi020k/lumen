import Charts
import SwiftUI

public enum LumenChartTone: String, CaseIterable, Sendable {
    case accent
    case brand
    case danger
    case neutral
    case series1
    case series2
    case series3
    case series4
    case series5
    case series6
    case series7
    case series8
    case success
    case warning
}

public struct LumenChartLabels: Sendable {
    public let empty: String
    public let notAvailable: String
    public let size: String
    public let viewData: String
    public let invalidData: String
    public let start: String
    public let end: String
    public let value: String
    public let count: String
    public let density: String
    public let column: String
    public let row: String
    public let formatValue: @Sendable (Double) -> String
    let customFormatValue: (@Sendable (Double) -> String)?
    public let formatHeatmapSummary: @Sendable (Int) -> String
    public let formatRangeSummary: @Sendable (Int) -> String
    public let formatSummary: @Sendable (LumenChartSummary) -> String

    public init(
        empty: String = "No chart data available.",
        notAvailable: String = "Not available",
        size: String = "Size",
        viewData: String = "View chart data",
        invalidData: String = "Chart data is invalid.",
        start: String = "Start",
        end: String = "End",
        value: String = "Value",
        count: String = "Count",
        density: String = "Density",
        column: String = "Column",
        row: String = "Row",
        formatValue: (@Sendable (Double) -> String)? = nil,
        formatHeatmapSummary: @escaping @Sendable (Int) -> String = { count in
            count == 0 ? "No chart data available." : "\(count) heatmap \(count == 1 ? "cell" : "cells")."
        },
        formatRangeSummary: @escaping @Sendable (Int) -> String = { count in
            count == 0 ? "No chart data available." : "\(count) \(count == 1 ? "range" : "ranges")."
        },
        formatSummary: @escaping @Sendable (LumenChartSummary) -> String = { $0.spokenDescription }
    ) {
        self.empty = empty
        self.notAvailable = notAvailable
        self.size = size
        self.viewData = viewData
        self.invalidData = invalidData
        self.start = start
        self.end = end
        self.value = value
        self.count = count
        self.density = density
        self.column = column
        self.row = row
        self.formatValue = formatValue ?? { lumenChartNumber($0) }
        self.customFormatValue = formatValue
        self.formatHeatmapSummary = formatHeatmapSummary
        self.formatRangeSummary = formatRangeSummary
        self.formatSummary = formatSummary
    }

    private init(_ base: LumenChartLabels, formatValue: @escaping @Sendable (Double) -> String) {
        empty = base.empty
        notAvailable = base.notAvailable
        size = base.size
        viewData = base.viewData
        invalidData = base.invalidData
        start = base.start
        end = base.end
        value = base.value
        count = base.count
        density = base.density
        column = base.column
        row = base.row
        self.formatValue = formatValue
        customFormatValue = base.customFormatValue
        formatHeatmapSummary = base.formatHeatmapSummary
        formatRangeSummary = base.formatRangeSummary
        formatSummary = base.formatSummary
    }

    /// These labels with default values formatted for `locale`, such as the view's environment
    /// locale. A consumer formatter is kept unchanged, so units stay in the consumer's control.
    func resolvingLocale(_ locale: Locale) -> LumenChartLabels {
        customFormatValue == nil ? LumenChartLabels(self, formatValue: { lumenChartNumber($0, locale: locale) }) : self
    }

    public static let english = LumenChartLabels()
}

/// A chart value in readable form: the locale's digit grouping and at most two decimals with
/// trailing zeros trimmed ("1,200", "88", "35.5"), never raw `Double` text such as "1200.0".
func lumenChartNumber(_ value: Double, locale: Locale = .autoupdatingCurrent) -> String {
    guard value.isFinite else { return value.formatted() }

    // A value that rounds to zero prints as "0", never "-0".
    let shown = abs(value) < 0.005 ? 0 : value

    return shown.formatted(
        FloatingPointFormatStyle<Double>(locale: locale)
            .precision(.fractionLength(0...2))
            .rounded(rule: .toNearestOrAwayFromZero)
    )
}

public enum LumenChartX: Hashable, Sendable {
    case category(String)
    case number(Double)
    case time(Date)

    public var label: String {
        switch self {
        case .category(let value): value
        case .number(let value): lumenChartNumber(value)
        case .time(let value): value.formatted(date: .abbreviated, time: .shortened)
        }
    }
}

public struct LumenChartDatum: Identifiable, Sendable {
    public let id: String
    public let label: String?
    public let size: Double?
    public let tone: LumenChartTone?
    /// Line marker override. Supply toneLabel for the corresponding spoken meaning.
    public let pointColor: Color?
    public let toneLabel: String?
    public let x: LumenChartX
    public let y: Double?

    public init(
        id: String,
        x: LumenChartX,
        y: Double?,
        label: String? = nil,
        size: Double? = nil,
        tone: LumenChartTone? = nil,
        toneLabel: String? = nil
    ) {
        self.init(id: id, x: x, y: y, label: label, size: size, tone: tone, toneLabel: toneLabel, pointColor: nil)
    }

    public init(
        id: String,
        x: LumenChartX,
        y: Double?,
        label: String? = nil,
        size: Double? = nil,
        tone: LumenChartTone? = nil,
        toneLabel: String? = nil,
        pointColor: Color?
    ) {
        self.id = id
        self.x = x
        self.y = y
        self.label = label
        self.size = size
        self.tone = tone
        self.toneLabel = toneLabel
        self.pointColor = pointColor
    }
}

public struct LumenChartReference: Sendable {
    public let label: String
    public let tone: LumenChartTone
    public let value: Double

    public init(label: String, value: Double, tone: LumenChartTone = .neutral) {
        self.label = label
        self.value = value
        self.tone = tone
    }
}

public enum LumenComboMark: Sendable {
    case area
    case bar
    case line
}

public struct LumenChartSeries: Identifiable, Sendable {
    public let data: [LumenChartDatum]
    public let id: String
    public let label: String
    public let mark: LumenComboMark
    public let tone: LumenChartTone?

    public init(
        id: String,
        label: String,
        data: [LumenChartDatum],
        tone: LumenChartTone? = nil,
        mark: LumenComboMark = .line
    ) {
        self.id = id
        self.label = label
        self.data = data
        self.tone = tone
        self.mark = mark
    }
}

public struct LumenChartSelection: Equatable, Sendable {
    public let seriesID: String
    public let x: LumenChartX

    public init(seriesID: String, x: LumenChartX) {
        self.seriesID = seriesID
        self.x = x
    }
}

public struct LumenRangeDatum: Identifiable, Sendable {
    public let high: Double?
    public let id: String
    public let label: String?
    public let low: Double?
    public let x: LumenChartX

    public init(id: String, x: LumenChartX, low: Double?, high: Double?, label: String? = nil) {
        self.id = id
        self.x = x
        self.low = low
        self.high = high
        self.label = label
    }
}

public struct LumenHeatmapDatum: Identifiable, Sendable {
    public let column: String
    public let id: String
    public let label: String?
    public let row: String
    public let value: Double?

    public init(id: String, column: String, row: String, value: Double?, label: String? = nil) {
        self.id = id
        self.column = column
        self.row = row
        self.value = value
        self.label = label
    }
}

func lumenAvailableHeatmapData(_ data: [LumenHeatmapDatum]) -> [LumenHeatmapDatum] {
    data.filter { datum in datum.value?.isFinite == true }
}

struct LumenLineSegmentDatum: Identifiable {
    let point: LumenChartDatum
    let segmentID: String

    var id: String { "\(segmentID):\(point.id)" }
}

struct LumenRangeSegmentDatum: Identifiable {
    let point: LumenRangeDatum
    let segmentID: String

    var id: String { "\(segmentID):\(point.id)" }
}

func isValidLumenChartX(_ value: LumenChartX) -> Bool {
    if case .number(let number) = value {
        return number.isFinite
    }

    return true
}

func lumenDataWithValidX(_ data: [LumenChartDatum]) -> [LumenChartDatum] {
    data.filter { datum in isValidLumenChartX(datum.x) }
}

func lumenChartCategories(_ series: [LumenChartSeries]) -> [LumenChartX] {
    series.reduce(into: []) { categories, item in
        lumenDataWithValidX(item.data).forEach { datum in
            if !categories.contains(datum.x) {
                categories.append(datum.x)
            }
        }
    }
}

func lumenSegmentedLineData(
    series: LumenChartSeries,
    categories: [LumenChartX]
) -> [LumenLineSegmentDatum] {
    var segmentIndex = 0
    var result: [LumenLineSegmentDatum] = []

    for category in categories {
        guard
            let point = series.data.first(where: { datum in datum.x == category }),
            point.y?.isFinite == true
        else {
            segmentIndex += 1
            continue
        }

        result.append(
            LumenLineSegmentDatum(point: point, segmentID: "\(series.id):\(segmentIndex)")
        )
    }

    return result
}

func lumenSegmentedRangeData(_ data: [LumenRangeDatum]) -> [LumenRangeSegmentDatum] {
    var segmentIndex = 0
    var result: [LumenRangeSegmentDatum] = []

    for point in data {
        guard point.low?.isFinite == true, point.high?.isFinite == true else {
            segmentIndex += 1
            continue
        }

        result.append(LumenRangeSegmentDatum(point: point, segmentID: "range:\(segmentIndex)"))
    }

    return result
}

func lumenAvailableRangeData(_ data: [LumenRangeDatum]) -> [LumenRangeDatum] {
    data.filter { datum in datum.low?.isFinite == true && datum.high?.isFinite == true }
}

/// Values that set a chart's automatic value axis: every plotted y, or for stacked bars each
/// category's negative and positive totals, as in core's bar geometry.
func lumenChartAxisValues(_ series: [LumenChartSeries], stacked: Bool = false) -> [Double?] {
    guard stacked else { return series.flatMap { item in lumenDataWithValidX(item.data).map(\.y) } }

    return lumenChartCategories(series).flatMap { category -> [Double?] in
        var negative = 0.0
        var positive = 0.0

        for item in series {
            for datum in item.data where datum.x == category {
                guard let value = datum.y, value.isFinite else { continue }

                if value >= 0 { positive += value } else { negative += value }
            }
        }

        return [negative, positive]
    }
}

public struct LumenChartSummary: Equatable, Sendable {
    public let availablePointCount: Int
    public let maximum: Double?
    public let minimum: Double?
    public let missingPointCount: Int
    public let seriesCount: Int

    public static func resolve(series: [LumenChartSeries]) -> LumenChartSummary {
        var values: [Double] = []
        var missingPointCount = 0

        for item in series {
            for datum in item.data {
                guard isValidLumenChartX(datum.x) else { continue }

                if let value = datum.y, value.isFinite {
                    values.append(value)
                } else {
                    missingPointCount += 1
                }
            }
        }

        return LumenChartSummary(
            availablePointCount: values.count,
            maximum: values.max(),
            minimum: values.min(),
            missingPointCount: missingPointCount,
            seriesCount: series.count
        )
    }

    public var spokenDescription: String {
        guard let minimum, let maximum else { return "No chart data available." }

        let pointLabel = availablePointCount == 1 ? "point" : "points"
        let missing = missingPointCount == 0
            ? ""
            : " \(missingPointCount) missing \(missingPointCount == 1 ? "value" : "values")."

        return "\(seriesCount) series, \(availablePointCount) \(pointLabel). "
            + "Values range from \(lumenChartNumber(minimum)) to \(lumenChartNumber(maximum)).\(missing)"
    }
}

extension LumenTheme {
    var chartColors: LumenChartColorPalette {
        let base = scheme == .dark ? LumenChartColors.dark : LumenChartColors.light
        guard let chartBrand = scheme == .dark ? named?.darkChartBrand : named?.lightChartBrand else { return base }
        return LumenChartColorPalette(
            axis: base.axis, grid: base.grid, reference: base.reference, selection: base.selection,
            tooltipBackground: base.tooltipBackground, tooltipForeground: base.tooltipForeground,
            sequentialLow: colors.brandSoft, sequentialMid: chartBrand, sequentialHigh: colors.brandSolid,
            divergingNegative: base.divergingNegative, divergingMid: colors.surfaceStrong, divergingPositive: chartBrand,
            series1: chartBrand, series2: colors.accent, series3: base.series3, series4: base.series4,
            series5: base.series5, series6: base.series6, series7: base.series7, series8: base.series8
        )
    }

    func chartColor(_ tone: LumenChartTone) -> Color {
        switch tone {
        case .accent: colors.accent
        case .brand: colors.brand
        case .danger: colors.danger
        case .neutral: colors.inkMuted
        case .series1: chartColors.series1
        case .series2: chartColors.series2
        case .series3: chartColors.series3
        case .series4: chartColors.series4
        case .series5: chartColors.series5
        case .series6: chartColors.series6
        case .series7: chartColors.series7
        case .series8: chartColors.series8
        case .success: colors.success
        case .warning: colors.warning
        }
    }
}

func resolvedLumenChartTone(_ tone: LumenChartTone?, index: Int) -> LumenChartTone {
    if let tone { return tone }

    let seriesTones: [LumenChartTone] = [
        .series1, .series2, .series3, .series4, .series5, .series6, .series7, .series8
    ]

    return seriesTones[index % seriesTones.count]
}

/// The web's line dash for a series tone, so overlapping lines differ by more than color: the
/// first series is solid and later series tones are dashed or dotted.
func lumenLineDash(_ tone: LumenChartTone) -> [CGFloat] {
    switch tone {
    case .series2: [8, 5]
    case .series3: [3, 4]
    case .series4: [10, 4, 2, 4]
    case .series5, .series6, .series7, .series8: [2, 5]
    default: []
    }
}

/// Every nth point of a line carries a marker, so dense series keep about 24 markers, as on the web.
func lumenLineMarkerStep(_ categoryCount: Int) -> Int {
    max(1, (categoryCount + 23) / 24)
}

/// The category names of an all-category x axis, or nil when any coordinate is a number or time.
/// Charts pin their x domain to these names, so a category whose every value is missing keeps its
/// label and leaves a gap.
func lumenChartCategoryNames(_ categories: [LumenChartX]) -> [String]? {
    var names: [String] = []

    for category in categories {
        guard case .category(let name) = category else { return nil }

        names.append(name)
    }

    return names.isEmpty ? nil : names
}

/// A combo chart colors its bar series first, then its line and area series, as the web does.
func lumenComboChartTones(_ series: [LumenChartSeries]) -> [LumenChartTone] {
    let barCount = series.filter { $0.mark == .bar }.count
    var barIndex = 0
    var lineIndex = 0

    return series.map { item in
        if item.mark == .bar {
            defer { barIndex += 1 }

            return resolvedLumenChartTone(item.tone, index: barIndex)
        }

        defer { lineIndex += 1 }

        return resolvedLumenChartTone(item.tone, index: barCount + lineIndex)
    }
}

struct LumenChartLegendItem: Identifiable, Equatable {
    let id: String
    let label: String
    let tone: LumenChartTone
}

/// Legend entries for two or more series; a single series needs no legend.
func lumenChartLegendItems(_ series: [LumenChartSeries], tones: [LumenChartTone]? = nil) -> [LumenChartLegendItem] {
    guard series.count > 1 else { return [] }

    return series.enumerated().map { index, item in
        let tone = tones.flatMap { index < $0.count ? $0[index] : nil } ?? resolvedLumenChartTone(item.tone, index: index)

        return LumenChartLegendItem(id: item.id, label: item.label, tone: tone)
    }
}

private func lumenSeriesStroke(_ dash: [CGFloat] = []) -> StrokeStyle {
    StrokeStyle(lineWidth: LumenChartMetrics.seriesStrokeWidth, lineCap: .round, lineJoin: .round, dash: dash)
}

/// The web's area fill: the series color at the area opacity, fading to transparent at the baseline.
private func lumenAreaGradient(_ color: Color) -> LinearGradient {
    LinearGradient(
        colors: [color.opacity(LumenChartMetrics.areaOpacity), color.opacity(0)],
        startPoint: .top,
        endPoint: .bottom
    )
}

/// A line marker: a small circle in the surface color with a series-colored ring.
struct LumenChartMarkerSymbol: View {
    let fill: Color
    let stroke: Color
    let diameter: CGFloat

    var body: some View {
        Circle()
            .fill(fill)
            .overlay { Circle().strokeBorder(stroke, lineWidth: LumenChartMetrics.seriesStrokeWidth) }
            .frame(width: diameter, height: diameter)
    }
}

/// A scatter bubble: the series color at 72% with a solid ring, as the web draws it.
struct LumenChartBubbleSymbol: View {
    let color: Color
    let radius: CGFloat

    var body: some View {
        Circle()
            .fill(color.opacity(0.72))
            .overlay { Circle().strokeBorder(color, lineWidth: LumenChartMetrics.seriesStrokeWidth) }
            .frame(width: radius * 2, height: radius * 2)
    }
}

@ChartContentBuilder
private func lumenLineMark(
    point: LumenChartDatum,
    series: LumenChartSeries,
    color: Color,
    dash: [CGFloat],
    segmentID: String
) -> some ChartContent {
    if let value = point.y, value.isFinite {
        switch point.x {
        case .category(let x):
            LineMark(x: .value("Category", x), y: .value(series.label, value), series: .value("Segment", segmentID))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke(dash))
        case .number(let x):
            LineMark(x: .value("X", x), y: .value(series.label, value), series: .value("Segment", segmentID))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke(dash))
        case .time(let x):
            LineMark(x: .value("Time", x), y: .value(series.label, value), series: .value("Segment", segmentID))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke(dash))
        }
    }
}

@ChartContentBuilder
private func lumenAreaMark(
    point: LumenChartDatum,
    series: LumenChartSeries,
    color: Color,
    baseline: Double,
    segmentID: String
) -> some ChartContent {
    if let value = point.y, value.isFinite {
        switch point.x {
        case .category(let x):
            AreaMark(
                x: .value("Category", x),
                yStart: .value(series.label, baseline),
                yEnd: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
            .foregroundStyle(lumenAreaGradient(color))
        case .number(let x):
            AreaMark(
                x: .value("X", x),
                yStart: .value(series.label, baseline),
                yEnd: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
            .foregroundStyle(lumenAreaGradient(color))
        case .time(let x):
            AreaMark(
                x: .value("Time", x),
                yStart: .value(series.label, baseline),
                yEnd: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
            .foregroundStyle(lumenAreaGradient(color))
        }
    }
}

@ChartContentBuilder
private func lumenPointMarker(point: LumenChartDatum, fill: Color, stroke: Color, diameter: CGFloat) -> some ChartContent {
    if let value = point.y, value.isFinite {
        switch point.x {
        case .category(let x):
            PointMark(x: .value("Category", x), y: .value("Value", value))
                .symbol { LumenChartMarkerSymbol(fill: fill, stroke: stroke, diameter: diameter) }
                .accessibilityHidden(true)
        case .number(let x):
            PointMark(x: .value("X", x), y: .value("Value", value))
                .symbol { LumenChartMarkerSymbol(fill: fill, stroke: stroke, diameter: diameter) }
                .accessibilityHidden(true)
        case .time(let x):
            PointMark(x: .value("Time", x), y: .value("Value", value))
                .symbol { LumenChartMarkerSymbol(fill: fill, stroke: stroke, diameter: diameter) }
                .accessibilityHidden(true)
        }
    }
}

/// The x coordinate as an accessibility label: category names verbatim, numbers in chart format.
private func lumenChartAccessibilityX(_ x: LumenChartX) -> String {
    switch x {
    case .category(let value): value
    case .number(let value): lumenChartNumber(value)
    case .time(let value): value.formatted()
    }
}

@ChartContentBuilder
private func lumenBarMark(
    point: LumenChartDatum,
    series: LumenChartSeries,
    color: Color,
    stacking: MarkStackingMethod,
    group: String?,
    labels: LumenChartLabels
) -> some ChartContent {
    if let value = point.y, value.isFinite {
        let accessibilityLabel = "\(lumenChartAccessibilityX(point.x)), \(series.label)"
        let accessibilityValue = labels.formatValue(value)

        switch point.x {
        case .category(let x):
            if let group {
                // Grouped bars sit side by side inside their category band.
                BarMark(x: .value("Category", x), y: .value(series.label, value), stacking: stacking)
                    .foregroundStyle(color)
                    .position(by: .value("Series", group))
                    .accessibilityLabel(accessibilityLabel)
                    .accessibilityValue(accessibilityValue)
            } else {
                BarMark(x: .value("Category", x), y: .value(series.label, value), stacking: stacking)
                    .foregroundStyle(color)
                    .accessibilityLabel(accessibilityLabel)
                    .accessibilityValue(accessibilityValue)
            }
        case .number(let x):
            BarMark(x: .value("X", x), y: .value(series.label, value), stacking: stacking)
                .foregroundStyle(color)
                .accessibilityLabel(accessibilityLabel)
                .accessibilityValue(accessibilityValue)
        case .time(let x):
            BarMark(x: .value("Time", x), y: .value(series.label, value), stacking: stacking)
                .foregroundStyle(color)
                .accessibilityLabel(accessibilityLabel)
                .accessibilityValue(accessibilityValue)
        }
    }
}

extension View {
    /// Pins an all-category x axis to every category, including one whose values are all missing.
    @ViewBuilder
    func lumenChartCategoryDomain(_ categories: [LumenChartX]) -> some View {
        if let names = lumenChartCategoryNames(categories) {
            chartXScale(domain: names)
        } else {
            self
        }
    }
}

/// Wraps legend entries onto as many rows as they need, a gap apart in each direction.
struct LumenChartLegendLayout: Layout {
    let horizontalSpacing: CGFloat
    let verticalSpacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil }
        let rows = arrange(width: width, subviews: subviews)
        let used = rows.map(\.width).max() ?? 0
        let height = rows.map(\.height).reduce(0, +) + verticalSpacing * CGFloat(max(0, rows.count - 1))

        return CGSize(width: width ?? used, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY

        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX

            for (index, size) in zip(row.indices, row.sizes) {
                subviews[index].place(
                    at: CGPoint(x: x, y: y + (row.height - size.height) / 2),
                    proposal: ProposedViewSize(size)
                )
                x += size.width + horizontalSpacing
            }

            y += row.height + verticalSpacing
        }
    }

    private struct Row {
        var indices: [Int] = []
        var sizes: [CGSize] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> [Row] {
        var rows: [Row] = []
        var current = Row()

        for index in subviews.indices {
            let ideal = subviews[index].sizeThatFits(.unspecified)
            let itemWidth = width.map { min(ideal.width, $0) } ?? ideal.width
            let size = itemWidth < ideal.width
                ? subviews[index].sizeThatFits(ProposedViewSize(width: itemWidth, height: nil))
                : ideal
            let proposed = current.indices.isEmpty ? size.width : current.width + horizontalSpacing + size.width

            if let width, !current.indices.isEmpty, proposed > width {
                rows.append(current)
                current = Row()
            }

            current.width = current.indices.isEmpty ? size.width : current.width + horizontalSpacing + size.width
            current.height = max(current.height, size.height)
            current.indices.append(index)
            current.sizes.append(size)
        }

        if !current.indices.isEmpty { rows.append(current) }

        return rows
    }
}

/// A compact series legend under the plot: a small swatch in the series color and its label, in
/// the web chart legend's muted caption style.
struct LumenChartLegend: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .caption) private var swatch: CGFloat = 8

    let items: [LumenChartLegendItem]

    var body: some View {
        LumenChartLegendLayout(horizontalSpacing: LumenSpacing.lg, verticalSpacing: LumenSpacing.sm) {
            ForEach(items) { item in
                HStack(spacing: LumenSpacing.xs + 2) {
                    RoundedRectangle(cornerRadius: swatch / 4, style: .continuous)
                        .fill(theme.chartColor(item.tone))
                        .frame(width: swatch, height: swatch)
                        .accessibilityHidden(true)
                    Text(item.label)
                        .font(theme.font(.caption, weight: .regular))
                        .foregroundStyle(theme.colors.inkSoft)
                }
                .accessibilityElement(children: .combine)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Above this many rows, the opened chart data scrolls inside a bounded panel.
private let lumenChartDataScrollThreshold = 8

/// The "View chart data" disclosure: a quiet inline text toggle with a chevron under a hairline,
/// as on the web. Opening it lists the readable rows below the toggle.
struct LumenChartDataDisclosure<Rows: View>: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var expanded = false

    private let rowCount: Int
    private let rows: Rows
    private let title: String

    init(_ title: String, rowCount: Int, @ViewBuilder rows: () -> Rows) {
        self.title = title
        self.rowCount = rowCount
        self.rows = rows()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            Rectangle()
                .fill(theme.colors.line)
                .frame(height: theme.appearance.borderWidth)
                .accessibilityHidden(true)
            #if os(tvOS) || os(watchOS)
            Text(title)
                .font(theme.font(.footnote, weight: .medium))
                .foregroundStyle(theme.colors.inkSoft)
            content
            #else
            Button {
                let animation: Animation? = reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration)
                withAnimation(animation) { expanded.toggle() }
            } label: {
                HStack(spacing: LumenSpacing.sm) {
                    Text(title)
                        .font(theme.font(.footnote, weight: .medium))
                        .multilineTextAlignment(.leading)
                    LumenGlyph(.chevronDown, size: 12, relativeTo: .footnote, rotation: .degrees(expanded ? 180 : 0))
                }
                .foregroundStyle(expanded ? theme.colors.ink : theme.colors.inkSoft)
                .padding(.horizontal, LumenSpacing.sm)
                .padding(.vertical, LumenSpacing.xs)
                .background {
                    if expanded {
                        RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
                            .fill(theme.colors.surfaceMuted)
                    }
                }
                // The label's text lines up with the chart content, as the web summary's negative inset does.
                .padding(.leading, -LumenSpacing.sm)
                .frame(minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))

            if expanded {
                content
                    .transition(.opacity)
            }
            #endif
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder
    private var content: some View {
        let list = rows
            .font(theme.font(.footnote, weight: .regular))
            .frame(maxWidth: .infinity, alignment: .leading)

        if rowCount > lumenChartDataScrollThreshold {
            ScrollView { list }
                .frame(height: 280)
        } else {
            list
        }
    }
}

private struct LumenChartDataList: View {
    @Environment(\.lumenTheme) private var theme

    let labels: LumenChartLabels
    let selection: Binding<LumenChartSelection?>?
    let series: [LumenChartSeries]
    var includeSize = false

    var body: some View {
        LumenChartDataDisclosure(
            labels.viewData,
            rowCount: series.reduce(0) { $0 + lumenDataWithValidX($1.data).count }
        ) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                ForEach(series) { item in
                    ForEach(lumenDataWithValidX(item.data)) { datum in
                        let label = lumenChartDataLabel(
                            series: item,
                            datum: datum,
                            labels: labels,
                            includeSize: includeSize
                        )

                        if let selection, datum.y?.isFinite == true {
                            Button(label) {
                                selection.wrappedValue = LumenChartSelection(seriesID: item.id, x: datum.x)
                            }
                            .buttonStyle(.plain)
                            .foregroundStyle(theme.colors.ink)
                            .frame(minHeight: 44, alignment: .leading)
                            .accessibilityAddTraits(
                                selection.wrappedValue == LumenChartSelection(seriesID: item.id, x: datum.x)
                                    ? .isSelected
                                    : []
                            )
                        } else {
                            Text(label)
                                .foregroundStyle(theme.colors.inkSoft)
                        }
                    }
                }
            }
        }
    }
}

func lumenChartDataLabel(
    series: LumenChartSeries,
    datum: LumenChartDatum,
    labels: LumenChartLabels = .english,
    includeSize: Bool = false
) -> String {
    let value = datum.label ?? datum.y.flatMap { $0.isFinite ? labels.formatValue($0) : nil } ?? labels.notAvailable
    let base = "\(datum.x.label), \(series.label): \(value)\(datum.toneLabel.map { ", \($0)" } ?? "")"
    let size = datum.size.flatMap { $0.isFinite && $0 >= 0 ? lumenChartNumber($0) : nil } ?? labels.notAvailable

    return includeSize ? "\(base), \(labels.size): \(size)" : base
}

func lumenScatterSymbolSize(_ size: Double?) -> Double {
    size.flatMap { $0.isFinite && $0 >= 0 ? $0 : nil } ?? 36
}

/// The bubble radius range in points, from core's scatter geometry.
let lumenScatterRadiusRange: ClosedRange<CGFloat> = 4...18

/// The extent of usable sizes on plotted points, or nil when no plotted point has one.
func lumenScatterSizeDomain(_ series: [LumenChartSeries]) -> LumenChartAxisDomain? {
    let sizes = series.flatMap { item in
        lumenDataWithValidX(item.data).compactMap { datum -> Double? in
            guard let value = datum.y, value.isFinite else { return nil }
            return datum.size.flatMap { $0.isFinite && $0 >= 0 ? $0 : nil }
        }
    }

    return sizes.isEmpty ? nil : LumenChartAxisScale.dataDomain(sizes, includeZero: false)
}

/// A bubble's radius: sizes scale linearly across the size extent from 4 to 18 points, and a point
/// without a usable size draws at the smallest radius, as in core.
func lumenScatterRadius(_ size: Double?, domain: LumenChartAxisDomain?) -> CGFloat {
    guard let domain, let size, size.isFinite, size >= 0 else { return lumenScatterRadiusRange.lowerBound }

    let ratio = lumenChartRatio(size, domain: domain.range)
    let span = lumenScatterRadiusRange.upperBound - lumenScatterRadiusRange.lowerBound

    return lumenScatterRadiusRange.lowerBound + CGFloat(ratio) * span
}

struct LumenChartDataRow: Identifiable {
    let id: String
    let label: String
}

struct LumenStructuredChartDataList: View {
    @Environment(\.lumenTheme) private var theme

    let labels: LumenChartLabels
    let rows: [LumenChartDataRow]

    var body: some View {
        LumenChartDataDisclosure(labels.viewData, rowCount: rows.count) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                ForEach(rows) { row in
                    Text(row.label)
                        .foregroundStyle(theme.colors.inkSoft)
                }
            }
        }
    }
}

struct LumenChartFrame<Content: View>: View {
    @Environment(\.lumenTheme) private var theme

    let bare: Bool
    let content: Content
    let description: String?
    let heading: String?
    let label: String
    let summary: String

    init(
        label: String,
        heading: String?,
        description: String?,
        summary: String,
        bare: Bool = false,
        @ViewBuilder content: () -> Content
    ) {
        self.bare = bare
        self.label = label
        self.heading = heading
        self.description = description
        self.summary = summary
        self.content = content()
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)

        Group {
            if bare {
                contents
            } else {
                contents
                    .padding(LumenSpacing.lg)
                    .background(theme.colors.surface)
                    .clipShape(shape)
                    .overlay {
                        shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth)
                    }
            }
        }
        .overlay(alignment: .topLeading) {
            Text(summary)
                .font(.system(size: 1))
                .foregroundStyle(.clear)
                .frame(width: 1, height: 1)
                .accessibilityLabel(label)
                .accessibilityValue(summary)
        }
    }

    private var contents: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            if heading != nil || description != nil {
                // The web chart header: a compact title with its subtitle close below it.
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    if let heading {
                        Text(heading)
                            .font(theme.font(.subheadline, weight: .semibold))
                            .foregroundStyle(theme.colors.ink)
                            .accessibilityAddTraits(.isHeader)
                    }

                    if let description {
                        Text(description)
                            .font(theme.font(.caption, weight: .regular))
                            .foregroundStyle(theme.colors.inkSoft)
                    }
                }
                .fixedSize(horizontal: false, vertical: true)
            }

            content
        }
    }
}

public struct LumenLineChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let yRange: ClosedRange<Double>?
    private let area: Bool
    private let description: String?
    private let heading: String?
    private let bare: Bool
    private let height: CGFloat
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let reference: LumenChartReference?
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        area: Bool = false,
        reference: LumenChartReference? = nil,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil,
        bare: Bool = false,
        height: CGFloat = 220
    ) {
        self.init(label: label, series: series, heading: heading, description: description, summary: summary,
                  labels: labels, area: area, reference: reference, showData: showData, selection: selection,
                  bare: bare, height: height, yRange: nil)
    }

    public init(
        label: String,
        series: [LumenChartSeries],
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        area: Bool = false,
        reference: LumenChartReference? = nil,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil,
        bare: Bool = false,
        height: CGFloat = 220,
        yRange: ClosedRange<Double>?
    ) {
        self.yRange = yRange
        self.bare = bare
        self.height = height.isFinite && height > 0 ? height : 220
        self.label = label
        self.suppliedLabels = labels
        self.series = series
        self.heading = heading
        self.description = description
        self.area = area
        self.reference = reference
        self.showData = showData
        self.selection = selection
        let baseSummary = labels.formatSummary(LumenChartSummary.resolve(series: series))
        self.summary = summary ?? reference.map {
            "\(baseSummary) \($0.label): \(labels.formatValue($0.value))."
        } ?? baseSummary
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let categories = lumenChartCategories(series)
        let markerStep = lumenLineMarkerStep(categories.count)
        let legend = lumenChartLegendItems(series)
        // Lines keep their data extent, as in core's line model; the reference stays on the plot.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series) + [reference?.value],
            includeZero: false,
            yRange: yRange,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(
            label: label,
            heading: heading,
            description: description,
            summary: summary,
            bare: bare
        ) {
            Chart {
                if let reference {
                    RuleMark(y: .value(reference.label, reference.value))
                        .foregroundStyle(theme.chartColor(reference.tone))
                        .lineStyle(StrokeStyle(lineWidth: LumenChartMetrics.referenceStrokeWidth, dash: [6, 4]))
                        .annotation(position: .top, alignment: .leading) {
                            Text(reference.label)
                                .font(.caption)
                                .foregroundStyle(theme.chartColor(reference.tone))
                        }
                }
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let tone = resolvedLumenChartTone(item.tone, index: index)
                    let color = theme.chartColor(tone)
                    let segments = lumenSegmentedLineData(series: item, categories: categories)

                    if area {
                        ForEach(segments) { segmented in
                            lumenAreaMark(
                                point: segmented.point,
                                series: item,
                                color: color,
                                baseline: axis.baseline,
                                segmentID: segmented.segmentID
                            )
                        }
                    }
                    ForEach(segments) { segmented in
                        lumenLineMark(
                            point: segmented.point,
                            series: item,
                            color: color,
                            dash: lumenLineDash(tone),
                            segmentID: segmented.segmentID
                        )
                    }
                    ForEach(Array(segments.enumerated()), id: \.element.id) { pointIndex, segmented in
                        // Always show explicitly styled points, even when thinning dense series.
                        if let marker = segmented.point.pointColor ?? segmented.point.tone.map({ theme.chartColor($0) }) {
                            lumenPointMarker(
                                point: segmented.point,
                                fill: marker,
                                stroke: theme.colors.surface,
                                diameter: 9
                            )
                        } else if pointIndex % markerStep == 0 {
                            lumenPointMarker(point: segmented.point, fill: theme.colors.surface, stroke: color, diameter: 8)
                        }
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .lumenChartCategoryDomain(categories)
            .frame(height: height)

            if !legend.isEmpty {
                LumenChartLegend(items: legend)
            }

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series)
            }
        }
    }
}

public enum LumenBarChartLayout: Sendable {
    case grouped
    case stacked
}

public struct LumenBarChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let bare: Bool
    private let description: String?
    private let heading: String?
    private let height: CGFloat
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let layout: LumenBarChartLayout
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        layout: LumenBarChartLayout = .grouped,
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil,
        bare: Bool = false,
        height: CGFloat = 220
    ) {
        self.bare = bare
        self.height = height.isFinite && height > 0 ? height : 220
        self.label = label
        self.suppliedLabels = labels
        self.series = series
        self.layout = layout
        self.heading = heading
        self.description = description
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let legend = lumenChartLegendItems(series)
        let grouped = layout == .grouped && series.count > 1
        // Bars start at zero, so the axis always includes it.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series, stacked: layout == .stacked),
            includeZero: true,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: heading, description: description, summary: summary, bare: bare) {
            Chart {
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    ForEach(lumenDataWithValidX(item.data)) { point in
                        lumenBarMark(
                            point: point,
                            series: item,
                            color: color,
                            stacking: layout == .stacked ? .standard : .unstacked,
                            group: grouped ? item.id : nil,
                            labels: labels
                        )
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .lumenChartCategoryDomain(lumenChartCategories(series))
            .frame(height: height)

            if !legend.isEmpty {
                LumenChartLegend(items: legend)
            }

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series)
            }
        }
    }
}

/// A sparkline's plotted points in a drawing area: one polyline per run of finite values, the
/// values' own extent filling the height, and the latest finite value as the endpoint.
struct LumenSparklineGeometry: Equatable {
    let segments: [[CGPoint]]
    let endpoint: CGPoint?
}

func lumenSparklineGeometry(_ values: [Double], size: CGSize, inset: CGFloat) -> LumenSparklineGeometry {
    let finite = values.filter(\.isFinite)

    guard let minimum = finite.min(), let maximum = finite.max(), size.width > 0, size.height > 0 else {
        return LumenSparklineGeometry(segments: [], endpoint: nil)
    }

    let width = max(0, size.width - inset * 2)
    let height = max(0, size.height - inset * 2)
    let domain = minimum...maximum
    var segments: [[CGPoint]] = []
    var current: [CGPoint] = []

    for (index, value) in values.enumerated() {
        guard value.isFinite else {
            if !current.isEmpty { segments.append(current) }
            current = []
            continue
        }

        let x = values.count > 1 ? inset + width * CGFloat(index) / CGFloat(values.count - 1) : size.width / 2
        let y = inset + height * CGFloat(1 - lumenChartRatio(value, domain: domain))

        current.append(CGPoint(x: x, y: y))
    }

    if !current.isEmpty { segments.append(current) }

    return LumenSparklineGeometry(segments: segments, endpoint: segments.last?.last)
}

public struct LumenSparkline: View {
    @Environment(\.lumenTheme) private var theme

    private let area: Bool
    private let label: String
    private let tone: LumenChartTone
    private let values: [Double]

    public init(label: String, values: [Double], tone: LumenChartTone = .series1, area: Bool = false) {
        self.label = label
        self.values = values
        self.tone = tone
        self.area = area
    }

    public var body: some View {
        let color = theme.chartColor(tone)
        let surface = theme.colors.surface

        // The trend stretches across the available width; the endpoint stays a circle.
        Canvas { context, size in
            let geometry = lumenSparklineGeometry(self.values, size: size, inset: 4)

            for segment in geometry.segments {
                guard let first = segment.first, let last = segment.last else { continue }

                var line = Path()
                line.addLines(segment)

                if self.area, segment.count > 1 {
                    var fill = line
                    fill.addLine(to: CGPoint(x: last.x, y: size.height))
                    fill.addLine(to: CGPoint(x: first.x, y: size.height))
                    fill.closeSubpath()
                    context.fill(
                        fill,
                        with: .linearGradient(
                            Gradient(colors: [color.opacity(LumenChartMetrics.areaOpacity), color.opacity(0)]),
                            startPoint: CGPoint(x: 0, y: 0),
                            endPoint: CGPoint(x: 0, y: size.height)
                        )
                    )
                }

                context.stroke(line, with: .color(color), style: lumenSeriesStroke())
            }

            if let endpoint = geometry.endpoint {
                let dot = Path(ellipseIn: CGRect(x: endpoint.x - 3.5, y: endpoint.y - 3.5, width: 7, height: 7))
                context.fill(dot, with: .color(surface))
                context.stroke(
                    Path(ellipseIn: CGRect(x: endpoint.x - 2.5, y: endpoint.y - 2.5, width: 5, height: 5)),
                    with: .color(color),
                    lineWidth: LumenChartMetrics.seriesStrokeWidth
                )
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: 40)
        .accessibilityElement()
        .accessibilityLabel(label)
        .accessibilityAddTraits(.isImage)
    }
}

public struct LumenScatterChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let description: String?
    private let heading: String?
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.suppliedLabels = labels
        self.series = series
        self.heading = heading
        self.description = description
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let legend = lumenChartLegendItems(series)
        let sizeDomain = lumenScatterSizeDomain(series)
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series),
            includeZero: false,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: heading, description: description, summary: summary) {
            lumenScatterXAxis(Chart {
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    ForEach(lumenDataWithValidX(item.data)) { point in
                        if let value = point.y, value.isFinite {
                            let pointColor = point.tone.map { theme.chartColor($0) } ?? color
                            let radius = lumenScatterRadius(point.size, domain: sizeDomain)

                            switch point.x {
                            case .category(let x):
                                PointMark(x: .value("Category", x), y: .value(item.label, value))
                                    .symbol { LumenChartBubbleSymbol(color: pointColor, radius: radius) }
                            case .number(let x):
                                PointMark(x: .value("X", x), y: .value(item.label, value))
                                    .symbol { LumenChartBubbleSymbol(color: pointColor, radius: radius) }
                            case .time(let x):
                                PointMark(x: .value("Time", x), y: .value(item.label, value))
                                    .symbol { LumenChartBubbleSymbol(color: pointColor, radius: radius) }
                            }
                        }
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme), labels: labels)
            .frame(minHeight: 220)

            if !legend.isEmpty {
                LumenChartLegend(items: legend)
            }

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series, includeSize: true)
            }
        }
    }

    /// A numeric x axis is a second value axis with its own nice extent; category and time
    /// coordinates keep their native labels. Only horizontal gridlines are drawn, as on the web.
    @ViewBuilder
    private func lumenScatterXAxis<Content: View>(_ chart: Content, labels: LumenChartLabels) -> some View {
        if let xValues = lumenScatterNumericX(series) {
            chart.lumenChartValueXAxis(
                LumenChartValueAxis(values: xValues, includeZero: false, format: labels.customFormatValue, locale: locale),
                theme: theme
            )
        } else {
            chart.lumenChartCategoryXAxis(theme: theme)
        }
    }
}

/// The plotted numeric x coordinates, or nil when any plotted point uses a category or time.
func lumenScatterNumericX(_ series: [LumenChartSeries]) -> [Double?]? {
    var values: [Double?] = []

    for item in series {
        for datum in lumenDataWithValidX(item.data) where datum.y?.isFinite == true {
            guard case .number(let x) = datum.x else { return nil }

            values.append(x)
        }
    }

    return values.isEmpty ? nil : values
}

@ChartContentBuilder
private func lumenRangeMarks(_ segmented: LumenRangeSegmentDatum, color: Color) -> some ChartContent {
    let point = segmented.point

    if let low = point.low, let high = point.high, low.isFinite, high.isFinite {
        let fill = color.opacity(LumenChartMetrics.areaOpacity)
        // Each observation's interval is a quiet dashed guide inside the band.
        let interval = StrokeStyle(lineWidth: 1, dash: [2, 3])

        switch point.x {
        case .category(let x):
            AreaMark(
                x: .value("Category", x),
                yStart: .value("Low", low),
                yEnd: .value("High", high),
                series: .value("Segment", segmented.segmentID)
            )
            .foregroundStyle(fill)
            RuleMark(x: .value("Category", x), yStart: .value("Low", low), yEnd: .value("High", high))
                .foregroundStyle(color.opacity(0.45))
                .lineStyle(interval)
                .accessibilityHidden(true)
            LineMark(x: .value("Category", x), y: .value("Low", low), series: .value("Edge", "\(segmented.segmentID):low"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
            LineMark(x: .value("Category", x), y: .value("High", high), series: .value("Edge", "\(segmented.segmentID):high"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
        case .number(let x):
            AreaMark(
                x: .value("X", x),
                yStart: .value("Low", low),
                yEnd: .value("High", high),
                series: .value("Segment", segmented.segmentID)
            )
            .foregroundStyle(fill)
            RuleMark(x: .value("X", x), yStart: .value("Low", low), yEnd: .value("High", high))
                .foregroundStyle(color.opacity(0.45))
                .lineStyle(interval)
                .accessibilityHidden(true)
            LineMark(x: .value("X", x), y: .value("Low", low), series: .value("Edge", "\(segmented.segmentID):low"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
            LineMark(x: .value("X", x), y: .value("High", high), series: .value("Edge", "\(segmented.segmentID):high"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
        case .time(let x):
            AreaMark(
                x: .value("Time", x),
                yStart: .value("Low", low),
                yEnd: .value("High", high),
                series: .value("Segment", segmented.segmentID)
            )
            .foregroundStyle(fill)
            RuleMark(x: .value("Time", x), yStart: .value("Low", low), yEnd: .value("High", high))
                .foregroundStyle(color.opacity(0.45))
                .lineStyle(interval)
                .accessibilityHidden(true)
            LineMark(x: .value("Time", x), y: .value("Low", low), series: .value("Edge", "\(segmented.segmentID):low"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
            LineMark(x: .value("Time", x), y: .value("High", high), series: .value("Edge", "\(segmented.segmentID):high"))
                .foregroundStyle(color)
                .lineStyle(lumenSeriesStroke())
                .accessibilityHidden(true)
        }
    }
}

public struct LumenRangeChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let data: [LumenRangeDatum]
    private let description: String?
    private let heading: String?
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let showData: Bool
    private let summary: String
    private let tone: LumenChartTone

    public init(
        label: String,
        data: [LumenRangeDatum],
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        tone: LumenChartTone = .series1,
        showData: Bool = true
    ) {
        self.label = label
        self.suppliedLabels = labels
        self.data = data
        self.heading = heading
        self.description = description
        let availableRangeCount = lumenAvailableRangeData(data).count
        self.summary = summary ?? labels.formatRangeSummary(availableRangeCount)
        self.tone = tone
        self.showData = showData
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let segmentedData = lumenSegmentedRangeData(data)
        let color = theme.chartColor(tone)
        let categories = data.reduce(into: [LumenChartX]()) { result, datum in
            if isValidLumenChartX(datum.x), !result.contains(datum.x) { result.append(datum.x) }
        }
        let axis = LumenChartValueAxis(
            values: lumenAvailableRangeData(data).flatMap { [$0.low, $0.high] },
            includeZero: false,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: heading, description: description, summary: summary) {
            if segmentedData.isEmpty {
                Text(labels.empty)
                    .foregroundStyle(theme.colors.inkMuted)
            } else {
                Chart(segmentedData) { segmented in
                    lumenRangeMarks(segmented, color: color)
                }
                .lumenChartValueYAxis(axis, theme: theme)
                .lumenChartCategoryXAxis(theme: theme)
                .lumenChartCategoryDomain(categories)
                .frame(minHeight: 220)
            }

            if showData {
                LumenStructuredChartDataList(labels: labels, rows: data.map { datum in
                    let low = datum.low.flatMap { $0.isFinite ? labels.formatValue($0) : nil } ?? labels.notAvailable
                    let high = datum.high.flatMap { $0.isFinite ? labels.formatValue($0) : nil } ?? labels.notAvailable

                    return LumenChartDataRow(
                        id: datum.id,
                        label: "\(datum.label ?? datum.x.label): \(low) to \(high)"
                    )
                })
            }
        }
    }
}

public enum LumenPieChartVariant: Sendable {
    case donut
    case pie
}

struct LumenPieSlice: Identifiable {
    let endAngle: Angle
    let id: String
    let label: String
    let startAngle: Angle
    let tone: LumenChartTone
    let value: Double
}

func lumenAvailablePieData(_ data: [LumenChartDatum]) -> [LumenChartDatum] {
    data.filter { datum in
        guard isValidLumenChartX(datum.x), let value = datum.y else { return false }

        return value.isFinite && value > 0
    }
}

/// Slices start at twelve o'clock. A slice takes its own tone, then the series tone, then the
/// next series color.
func lumenPieSlices(series: LumenChartSeries) -> [LumenPieSlice] {
    let available = lumenAvailablePieData(series.data)
    let total = available.compactMap(\.y).reduce(0, +)
    var angle = -90.0

    return available.enumerated().map { index, datum in
        let value = datum.y ?? 0
        let startAngle = angle
        let endAngle = startAngle + (total == 0 ? 0 : value / total) * 360

        angle = endAngle

        return LumenPieSlice(
            endAngle: .degrees(endAngle),
            id: datum.id,
            label: datum.label ?? datum.x.label,
            startAngle: .degrees(startAngle),
            tone: datum.tone ?? resolvedLumenChartTone(series.tone, index: index),
            value: value
        )
    }
}

private func lumenPiePath(
    center: CGPoint,
    outerRadius: CGFloat,
    innerRadius: CGFloat,
    startAngle: Angle,
    endAngle: Angle
) -> Path {
    var path = Path()

    if innerRadius == 0 {
        path.move(to: center)
        path.addArc(
            center: center,
            radius: outerRadius,
            startAngle: startAngle,
            endAngle: endAngle,
            clockwise: false
        )
        path.closeSubpath()

        return path
    }

    let startRadians = startAngle.radians
    let outerStart = CGPoint(
        x: center.x + cos(startRadians) * outerRadius,
        y: center.y + sin(startRadians) * outerRadius
    )

    path.move(to: outerStart)
    path.addArc(
        center: center,
        radius: outerRadius,
        startAngle: startAngle,
        endAngle: endAngle,
        clockwise: false
    )
    path.addArc(
        center: center,
        radius: innerRadius,
        startAngle: endAngle,
        endAngle: startAngle,
        clockwise: true
    )
    path.closeSubpath()

    return path
}

/// The largest pie or donut diameter, the web's 15rem.
let lumenPieMaximumSize: CGFloat = 240

public struct LumenPieChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let description: String?
    private let heading: String?
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: LumenChartSeries
    private let showData: Bool
    private let summary: String
    private let variant: LumenPieChartVariant

    public init(
        label: String,
        series: LumenChartSeries,
        variant: LumenPieChartVariant = .donut,
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.suppliedLabels = labels
        self.series = series
        self.variant = variant
        self.heading = heading
        self.description = description
        self.showData = showData
        self.selection = selection
        let availableSeries = LumenChartSeries(
            id: series.id,
            label: series.label,
            data: lumenAvailablePieData(series.data),
            tone: series.tone
        )
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: [availableSeries]))
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let availableSeries = LumenChartSeries(
            id: series.id,
            label: series.label,
            data: lumenAvailablePieData(series.data),
            tone: series.tone
        )
        let slices = lumenPieSlices(series: availableSeries)
        let surface = theme.colors.surface

        LumenChartFrame(label: label, heading: heading, description: description, summary: summary) {
            if slices.isEmpty {
                Text(labels.empty)
                    .foregroundStyle(theme.colors.inkMuted)
            } else {
                Canvas { context, size in
                    let center = CGPoint(x: size.width / 2, y: size.height / 2)
                    let outerRadius = max(0, min(size.width, size.height) / 2 - LumenSpacing.xs)
                    let innerRadius = variant == .donut ? outerRadius * 0.62 : 0

                    for slice in slices {
                        let path = lumenPiePath(
                            center: center,
                            outerRadius: outerRadius,
                            innerRadius: innerRadius,
                            startAngle: slice.startAngle,
                            endAngle: slice.endAngle
                        )

                        context.fill(path, with: .color(theme.chartColor(slice.tone)))
                        // The web separates slices with a surface stroke.
                        context.stroke(path, with: .color(surface), lineWidth: 3)
                    }
                }
                // The plot stays at most the web's 15rem across, centered in the chart.
                .aspectRatio(1, contentMode: .fit)
                .frame(maxWidth: lumenPieMaximumSize)
                .frame(maxWidth: .infinity)
                .accessibilityHidden(true)

                if slices.count > 1 {
                    LumenChartLegend(items: slices.map { LumenChartLegendItem(id: $0.id, label: $0.label, tone: $0.tone) })
                }
            }

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: [availableSeries])
            }
        }
    }
}

public struct LumenComboChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let description: String?
    private let heading: String?
    private let label: String
    private let suppliedLabels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        heading: String? = nil,
        description: String? = nil,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.suppliedLabels = labels
        self.series = series
        self.heading = heading
        self.description = description
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        let labels = suppliedLabels.resolvingLocale(locale)
        let categories = lumenChartCategories(series)
        let tones = lumenComboChartTones(series)
        let toned = Array(zip(series, tones))
        let bars = toned.filter { $0.0.mark == .bar }
        let lines = toned.filter { $0.0.mark != .bar }
        let legend = lumenChartLegendItems(series, tones: tones)
        let surface = theme.colors.surface
        // Bars share the axis, so it includes zero as core's combo chart does.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series),
            includeZero: true,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: heading, description: description, summary: summary) {
            Chart {
                // Bars draw first so the overlay lines stay on top of them.
                ForEach(bars, id: \.0.id) { entry in
                    let item = entry.0

                    ForEach(lumenDataWithValidX(item.data)) { point in
                        lumenBarMark(
                            point: point,
                            series: item,
                            color: theme.chartColor(entry.1),
                            stacking: .unstacked,
                            group: bars.count > 1 ? item.id : nil,
                            labels: labels
                        )
                    }
                }
                ForEach(lines, id: \.0.id) { entry in
                    let item = entry.0
                    let tone = entry.1
                    let color = theme.chartColor(tone)
                    let segments = lumenSegmentedLineData(series: item, categories: categories)

                    if item.mark == .area {
                        ForEach(segments) { segmented in
                            lumenAreaMark(
                                point: segmented.point,
                                series: item,
                                color: color,
                                baseline: axis.baseline,
                                segmentID: segmented.segmentID
                            )
                        }
                    }
                    ForEach(segments) { segmented in
                        lumenLineMark(
                            point: segmented.point,
                            series: item,
                            color: color,
                            dash: lumenLineDash(tone),
                            segmentID: segmented.segmentID
                        )
                    }
                    // The overlay marks every observation, as the web combo chart does.
                    ForEach(segments) { segmented in
                        lumenPointMarker(point: segmented.point, fill: surface, stroke: color, diameter: 9)
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .lumenChartCategoryDomain(categories)
            .frame(minHeight: 220)

            if !legend.isEmpty {
                LumenChartLegend(items: legend)
            }

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series)
            }
        }
    }
}

func lumenChartRatio(_ value: Double, domain: ClosedRange<Double>) -> Double {
    let span = domain.upperBound - domain.lowerBound
    guard value.isFinite, span > 0 else { return 0.5 }
    let ratio = span.isFinite ? (value - domain.lowerBound) / span
        : (value / 2 - domain.lowerBound / 2) / (domain.upperBound / 2 - domain.lowerBound / 2)
    return min(1, max(0, ratio))
}
