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
        self.formatValue = formatValue ?? { $0.formatted() }
        self.customFormatValue = formatValue
        self.formatHeatmapSummary = formatHeatmapSummary
        self.formatRangeSummary = formatRangeSummary
        self.formatSummary = formatSummary
    }

    public static let english = LumenChartLabels()
}

public enum LumenChartX: Hashable, Sendable {
    case category(String)
    case number(Double)
    case time(Date)

    public var label: String {
        switch self {
        case .category(let value): value
        case .number(let value): value.formatted()
        case .time(let value): value.formatted(date: .abbreviated, time: .shortened)
        }
    }
}

public struct LumenChartDatum: Identifiable, Sendable {
    public let id: String
    public let label: String?
    public let size: Double?
    public let tone: LumenChartTone?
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
        self.id = id
        self.x = x
        self.y = y
        self.label = label
        self.size = size
        self.tone = tone
        self.toneLabel = toneLabel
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
            + "Values range from \(minimum.formatted()) to \(maximum.formatted()).\(missing)"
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

private func resolvedLumenChartTone(_ tone: LumenChartTone?, index: Int) -> LumenChartTone {
    if let tone { return tone }

    let seriesTones: [LumenChartTone] = [
        .series1, .series2, .series3, .series4, .series5, .series6, .series7, .series8
    ]

    return seriesTones[index % seriesTones.count]
}

@ChartContentBuilder
private func lumenLineMark(
    point: LumenChartDatum,
    series: LumenChartSeries,
    color: Color,
    area: Bool,
    areaBaseline: Double,
    segmentID: String
) -> some ChartContent {
    if let value = point.y, value.isFinite {
        switch point.x {
        case .category(let x):
            LineMark(
                x: .value("Category", x),
                y: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
                .foregroundStyle(color)
            if area {
                AreaMark(
                    x: .value("Category", x),
                    yStart: .value(series.label, areaBaseline),
                    yEnd: .value(series.label, value),
                    series: .value("Segment", segmentID)
                )
                    .foregroundStyle(color.opacity(LumenChartMetrics.areaOpacity))
            }
        case .number(let x):
            LineMark(
                x: .value("X", x),
                y: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
                .foregroundStyle(color)
            if area {
                AreaMark(
                    x: .value("X", x),
                    yStart: .value(series.label, areaBaseline),
                    yEnd: .value(series.label, value),
                    series: .value("Segment", segmentID)
                )
                    .foregroundStyle(color.opacity(LumenChartMetrics.areaOpacity))
            }
        case .time(let x):
            LineMark(
                x: .value("Time", x),
                y: .value(series.label, value),
                series: .value("Segment", segmentID)
            )
                .foregroundStyle(color)
            if area {
                AreaMark(
                    x: .value("Time", x),
                    yStart: .value(series.label, areaBaseline),
                    yEnd: .value(series.label, value),
                    series: .value("Segment", segmentID)
                )
                    .foregroundStyle(color.opacity(LumenChartMetrics.areaOpacity))
            }
        }
    }
}

@ChartContentBuilder
private func lumenLineToneMark(point: LumenChartDatum, color: Color) -> some ChartContent {
    if let value = point.y, value.isFinite, point.tone != nil {
        switch point.x {
        case .category(let x):
            PointMark(x: .value("Category", x), y: .value("Value", value))
                .foregroundStyle(color)
        case .number(let x):
            PointMark(x: .value("X", x), y: .value("Value", value))
                .foregroundStyle(color)
        case .time(let x):
            PointMark(x: .value("Time", x), y: .value("Value", value))
                .foregroundStyle(color)
        }
    }
}

@ChartContentBuilder
private func lumenBarMark(
    point: LumenChartDatum,
    series: LumenChartSeries,
    color: Color,
    stacking: MarkStackingMethod
) -> some ChartContent {
    if let value = point.y, value.isFinite {
        switch point.x {
        case .category(let x):
            BarMark(x: .value("Category", x), y: .value(series.label, value), stacking: stacking)
                .foregroundStyle(color)
                .accessibilityLabel("\(x), \(series.label)")
                .accessibilityValue(value.formatted())
        case .number(let x):
            BarMark(x: .value("X", x), y: .value(series.label, value), stacking: stacking)
                .foregroundStyle(color)
                .accessibilityLabel("\(x.formatted()), \(series.label)")
                .accessibilityValue(value.formatted())
        case .time(let x):
            BarMark(x: .value("Time", x), y: .value(series.label, value), stacking: stacking)
                .foregroundStyle(color)
                .accessibilityLabel("\(x.formatted()), \(series.label)")
                .accessibilityValue(value.formatted())
        }
    }
}

private struct LumenChartDataList: View {
    @Environment(\.lumenTheme) private var theme

    let labels: LumenChartLabels
    let selection: Binding<LumenChartSelection?>?
    let series: [LumenChartSeries]
    var includeSize = false

    @ViewBuilder
    private var dataRows: some View {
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
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, LumenSpacing.sm)
    }

    @ViewBuilder
    var body: some View {
        #if os(tvOS) || os(watchOS)
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(labels.viewData)
                .font(.headline)
                .foregroundStyle(theme.colors.brand)
            dataRows
        }
        #else
        DisclosureGroup(labels.viewData) {
            ScrollView {
                dataRows
                    .padding(LumenSpacing.sm)
            }
            .frame(maxHeight: 280)
        }
        .tint(theme.colors.brand)
        #endif
    }
}

func lumenChartDataLabel(
    series: LumenChartSeries,
    datum: LumenChartDatum,
    labels: LumenChartLabels = .english,
    includeSize: Bool = false
) -> String {
    let value = datum.label ?? datum.y.flatMap { $0.isFinite ? $0.formatted() : nil } ?? labels.notAvailable
    let base = "\(datum.x.label), \(series.label): \(value)\(datum.toneLabel.map { ", \($0)" } ?? "")"
    let size = datum.size.flatMap { $0.isFinite && $0 >= 0 ? $0.formatted() : nil } ?? labels.notAvailable

    return includeSize ? "\(base), \(labels.size): \(size)" : base
}

func lumenScatterSymbolSize(_ size: Double?) -> Double {
    size.flatMap { $0.isFinite && $0 >= 0 ? $0 : nil } ?? 36
}

struct LumenChartDataRow: Identifiable {
    let id: String
    let label: String
}

struct LumenStructuredChartDataList: View {
    @Environment(\.lumenTheme) private var theme

    let labels: LumenChartLabels
    let rows: [LumenChartDataRow]

    @ViewBuilder
    private var dataRows: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            ForEach(rows) { row in
                Text(row.label)
                    .foregroundStyle(theme.colors.inkSoft)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, LumenSpacing.sm)
    }

    @ViewBuilder
    var body: some View {
        #if os(tvOS) || os(watchOS)
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(labels.viewData)
                .font(.headline)
                .foregroundStyle(theme.colors.brand)
            dataRows
        }
        #else
        DisclosureGroup(labels.viewData) {
            ScrollView {
                dataRows
                    .padding(LumenSpacing.sm)
            }
            .frame(maxHeight: 280)
        }
        .tint(theme.colors.brand)
        #endif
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
        Group {
            if bare {
                contents
            } else {
                contents
                    .padding(LumenSpacing.lg)
                    .background(theme.colors.surface)
                    .clipShape(RoundedRectangle(cornerRadius: LumenRadius.lg, style: .continuous))
                    .overlay {
                        RoundedRectangle(cornerRadius: LumenRadius.lg, style: .continuous)
                            .stroke(theme.colors.line, lineWidth: 1)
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
            if let heading {
                Text(heading)
                    .font(.headline)
                    .foregroundStyle(theme.colors.ink)
            }

            if let description {
                Text(description)
                    .font(.callout)
                    .foregroundStyle(theme.colors.inkMuted)
            }

            content
        }
    }
}

public struct LumenLineChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let area: Bool
    private let description: String?
    private let heading: String?
    private let bare: Bool
    private let height: CGFloat
    private let label: String
    private let labels: LumenChartLabels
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
        self.bare = bare
        self.height = height.isFinite && height > 0 ? height : 220
        self.label = label
        self.labels = labels
        self.series = series
        self.heading = heading
        self.description = description
        self.area = area
        self.reference = reference
        self.showData = showData
        self.selection = selection
        let baseSummary = labels.formatSummary(LumenChartSummary.resolve(series: series))
        self.summary = summary ?? reference.map {
            "\(baseSummary) \($0.label): \($0.value.formatted())."
        } ?? baseSummary
    }

    public var body: some View {
        let categories = lumenChartCategories(series)
        // Lines keep their data extent, as in core's line model; the reference stays on the plot.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series) + [reference?.value],
            includeZero: false,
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
                        .lineStyle(StrokeStyle(lineWidth: 1, dash: [6, 4]))
                        .annotation(position: .top, alignment: .leading) {
                            Text(reference.label)
                                .font(.caption)
                                .foregroundStyle(theme.chartColor(reference.tone))
                        }
                }
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    ForEach(lumenSegmentedLineData(series: item, categories: categories)) { segmented in
                        lumenLineMark(
                            point: segmented.point,
                            series: item,
                            color: color,
                            area: area,
                            areaBaseline: axis.baseline,
                            segmentID: segmented.segmentID
                        )
                        lumenLineToneMark(
                            point: segmented.point,
                            color: theme.chartColor(segmented.point.tone ?? item.tone ?? .series1)
                        )
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .frame(height: height)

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
    private let height: CGFloat
    private let label: String
    private let labels: LumenChartLabels
    private let layout: LumenBarChartLayout
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        layout: LumenBarChartLayout = .grouped,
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
        self.labels = labels
        self.series = series
        self.layout = layout
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        // Bars start at zero, so the axis always includes it.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series, stacked: layout == .stacked),
            includeZero: true,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: nil, description: nil, summary: summary, bare: bare) {
            Chart {
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    ForEach(lumenDataWithValidX(item.data)) { point in
                        lumenBarMark(
                            point: point,
                            series: item,
                            color: color,
                            stacking: layout == .stacked ? .standard : .unstacked
                        )
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .frame(height: height)

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series)
            }
        }
    }
}

public struct LumenSparkline: View {
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let tone: LumenChartTone
    private let values: [Double]

    public init(label: String, values: [Double], tone: LumenChartTone = .series1) {
        self.label = label
        self.values = values
        self.tone = tone
    }

    public var body: some View {
        Chart(Array(values.enumerated()), id: \.offset) { index, value in
            LineMark(x: .value("Index", index), y: .value("Value", value))
                .foregroundStyle(theme.chartColor(tone))
        }
        .chartXAxis(.hidden)
        .chartYAxis(.hidden)
        .frame(width: 120, height: 40)
        .accessibilityLabel(label)
    }
}

public struct LumenScatterChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: String
    private let labels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.labels = labels
        self.series = series
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series),
            includeZero: false,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: nil, description: nil, summary: summary) {
            lumenScatterXAxis(Chart {
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    ForEach(lumenDataWithValidX(item.data)) { point in
                        if let value = point.y, value.isFinite {
                            switch point.x {
                            case .category(let x):
                                PointMark(x: .value("Category", x), y: .value(item.label, value))
                                    .symbolSize(lumenScatterSymbolSize(point.size))
                                    .foregroundStyle(color)
                            case .number(let x):
                                PointMark(x: .value("X", x), y: .value(item.label, value))
                                    .symbolSize(lumenScatterSymbolSize(point.size))
                                    .foregroundStyle(color)
                            case .time(let x):
                                PointMark(x: .value("Time", x), y: .value(item.label, value))
                                    .symbolSize(lumenScatterSymbolSize(point.size))
                                    .foregroundStyle(color)
                            }
                        }
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme))
            .frame(minHeight: 220)

            if showData {
                LumenChartDataList(labels: labels, selection: selection, series: series, includeSize: true)
            }
        }
    }

    /// A numeric x axis is a second value axis with its own nice extent; category and time
    /// coordinates keep their native labels.
    @ViewBuilder
    private func lumenScatterXAxis<Content: View>(_ chart: Content) -> some View {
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

public struct LumenRangeChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let data: [LumenRangeDatum]
    private let label: String
    private let labels: LumenChartLabels
    private let showData: Bool
    private let summary: String
    private let tone: LumenChartTone

    public init(
        label: String,
        data: [LumenRangeDatum],
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        tone: LumenChartTone = .series1,
        showData: Bool = true
    ) {
        self.label = label
        self.labels = labels
        self.data = data
        let availableRangeCount = lumenAvailableRangeData(data).count
        self.summary = summary ?? labels.formatRangeSummary(availableRangeCount)
        self.tone = tone
        self.showData = showData
    }

    public var body: some View {
        let segmentedData = lumenSegmentedRangeData(data)
        let axis = LumenChartValueAxis(
            values: lumenAvailableRangeData(data).flatMap { [$0.low, $0.high] },
            includeZero: false,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: nil, description: nil, summary: summary) {
            if segmentedData.isEmpty {
                Text(labels.empty)
                    .foregroundStyle(theme.colors.inkMuted)
            } else {
                Chart(segmentedData) { segmented in
                    let point = segmented.point

                    if let low = point.low, let high = point.high, low.isFinite, high.isFinite {
                        switch point.x {
                        case .category(let x):
                            AreaMark(
                                x: .value("Category", x),
                                yStart: .value("Low", low),
                                yEnd: .value("High", high),
                                series: .value("Segment", segmented.segmentID)
                            )
                            .foregroundStyle(theme.chartColor(tone).opacity(LumenChartMetrics.areaOpacity))
                        case .number(let x):
                            AreaMark(
                                x: .value("X", x),
                                yStart: .value("Low", low),
                                yEnd: .value("High", high),
                                series: .value("Segment", segmented.segmentID)
                            )
                            .foregroundStyle(theme.chartColor(tone).opacity(LumenChartMetrics.areaOpacity))
                        case .time(let x):
                            AreaMark(
                                x: .value("Time", x),
                                yStart: .value("Low", low),
                                yEnd: .value("High", high),
                                series: .value("Segment", segmented.segmentID)
                            )
                            .foregroundStyle(theme.chartColor(tone).opacity(LumenChartMetrics.areaOpacity))
                        }
                    }
                }
                .lumenChartValueYAxis(axis, theme: theme)
                .lumenChartCategoryXAxis(theme: theme)
                .frame(minHeight: 220)
            }

            if showData {
                LumenStructuredChartDataList(labels: labels, rows: data.map { datum in
                    let low = datum.low?.isFinite == true ? datum.low?.formatted() ?? labels.notAvailable : labels.notAvailable
                    let high = datum.high?.isFinite == true ? datum.high?.formatted() ?? labels.notAvailable : labels.notAvailable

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

private struct LumenPieSlice: Identifiable {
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

private func lumenPieSlices(series: LumenChartSeries) -> [LumenPieSlice] {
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
            tone: resolvedLumenChartTone(series.tone, index: index),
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

public struct LumenPieChart: View {
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let labels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: LumenChartSeries
    private let showData: Bool
    private let summary: String
    private let variant: LumenPieChartVariant

    public init(
        label: String,
        series: LumenChartSeries,
        variant: LumenPieChartVariant = .donut,
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.labels = labels
        self.series = series
        self.variant = variant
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
        let availableSeries = LumenChartSeries(
            id: series.id,
            label: series.label,
            data: lumenAvailablePieData(series.data),
            tone: series.tone
        )
        let slices = lumenPieSlices(series: availableSeries)

        LumenChartFrame(label: label, heading: nil, description: nil, summary: summary) {
            if slices.isEmpty {
                Text(labels.empty)
                    .foregroundStyle(theme.colors.inkMuted)
            } else {
                Canvas { context, size in
                    let center = CGPoint(x: size.width / 2, y: size.height / 2)
                    let outerRadius = max(0, min(size.width, size.height) / 2 - LumenSpacing.sm)
                    let innerRadius = variant == .donut ? outerRadius * 0.58 : 0

                    for slice in slices {
                        let path = lumenPiePath(
                            center: center,
                            outerRadius: outerRadius,
                            innerRadius: innerRadius,
                            startAngle: slice.startAngle,
                            endAngle: slice.endAngle
                        )

                        context.fill(path, with: .color(theme.chartColor(slice.tone)))
                        context.stroke(path, with: .color(theme.colors.surface), lineWidth: 2)
                    }
                }
                .frame(minHeight: 240)
                .aspectRatio(1, contentMode: .fit)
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

    private let label: String
    private let labels: LumenChartLabels
    private let selection: Binding<LumenChartSelection?>?
    private let series: [LumenChartSeries]
    private let showData: Bool
    private let summary: String

    public init(
        label: String,
        series: [LumenChartSeries],
        summary: String? = nil,
        labels: LumenChartLabels = .english,
        showData: Bool = true,
        selection: Binding<LumenChartSelection?>? = nil
    ) {
        self.label = label
        self.labels = labels
        self.series = series
        self.showData = showData
        self.selection = selection
        self.summary = summary ?? labels.formatSummary(LumenChartSummary.resolve(series: series))
    }

    public var body: some View {
        let categories = lumenChartCategories(series)
        // Bars share the axis, so it includes zero as core's combo chart does.
        let axis = LumenChartValueAxis(
            values: lumenChartAxisValues(series),
            includeZero: true,
            format: labels.customFormatValue,
            locale: locale
        )

        LumenChartFrame(label: label, heading: nil, description: nil, summary: summary) {
            Chart {
                ForEach(Array(series.enumerated()), id: \.element.id) { index, item in
                    let color = theme.chartColor(resolvedLumenChartTone(item.tone, index: index))

                    switch item.mark {
                    case .bar:
                        ForEach(lumenDataWithValidX(item.data)) { point in
                            lumenBarMark(
                                point: point,
                                series: item,
                                color: color,
                                stacking: .unstacked
                            )
                        }
                    case .area:
                        ForEach(lumenSegmentedLineData(series: item, categories: categories)) { segmented in
                            lumenLineMark(
                                point: segmented.point,
                                series: item,
                                color: color,
                                area: true,
                                areaBaseline: axis.baseline,
                                segmentID: segmented.segmentID
                            )
                        }
                    case .line:
                        ForEach(lumenSegmentedLineData(series: item, categories: categories)) { segmented in
                            lumenLineMark(
                                point: segmented.point,
                                series: item,
                                color: color,
                                area: false,
                                areaBaseline: axis.baseline,
                                segmentID: segmented.segmentID
                            )
                        }
                    }
                }
            }
            .lumenChartValueYAxis(axis, theme: theme)
            .lumenChartCategoryXAxis(theme: theme)
            .frame(minHeight: 220)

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
