import SwiftUI

public struct LumenCalendarHeatmapDatum: Sendable {
    public let date: String
    public let value: Double?
    public init(date: String, value: Double?) { self.date = date; self.value = value }
}

public struct LumenFunnelDatum: Sendable {
    public let id: String
    public let label: String
    public let value: Double?
    public let tone: LumenChartTone?
    public init(id: String, label: String, value: Double?, tone: LumenChartTone? = nil) {
        self.id = id; self.label = label; self.value = value; self.tone = tone
    }
}

public struct LumenBoxPlotDatum: Sendable {
    public let id: String
    public let label: String
    public let min: Double?
    public let q1: Double?
    public let median: Double?
    public let q3: Double?
    public let max: Double?
    public let outliers: [Double]
    public let tone: LumenChartTone?
    public init(id: String, label: String, min: Double?, q1: Double?, median: Double?, q3: Double?, max: Double?, outliers: [Double] = [], tone: LumenChartTone? = nil) {
        self.id = id; self.label = label; self.min = min; self.q1 = q1; self.median = median
        self.q3 = q3; self.max = max; self.outliers = outliers; self.tone = tone
    }
    var statistics: [Double?] { [min, q1, median, q3, max] }
}

public struct LumenBoxPlotStatisticLabels: Sendable {
    public let minimum: String
    public let firstQuartile: String
    public let median: String
    public let thirdQuartile: String
    public let maximum: String
    public let outliers: String
    public init(minimum: String = "Lower whisker", firstQuartile: String = "First quartile", median: String = "Median", thirdQuartile: String = "Third quartile", maximum: String = "Upper whisker", outliers: String = "Outliers") {
        self.minimum = minimum; self.firstQuartile = firstQuartile; self.median = median
        self.thirdQuartile = thirdQuartile; self.maximum = maximum; self.outliers = outliers
    }
    var statistics: [String] { [minimum, firstQuartile, median, thirdQuartile, maximum] }
}

private func lumenExpandedIdentity(_ id: String, _ label: String, ids: inout Set<String>) -> Bool {
    !id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && ids.insert(id).inserted
}

struct LumenFunnelModel {
    let valid: Bool
    let maximum: Double
    func ratio(_ value: Double) -> Double { maximum > 0 ? value / maximum : 0 }
}
func lumenFunnelModel(_ data: [LumenFunnelDatum]) -> LumenFunnelModel {
    var ids = Set<String>(); var maximum = 0.0
    for row in data {
        guard lumenExpandedIdentity(row.id, row.label, ids: &ids), row.value?.isFinite != false, (row.value ?? 0) >= 0 else { return .init(valid: false, maximum: 0) }
        maximum = max(maximum, row.value ?? 0)
    }
    return .init(valid: true, maximum: maximum)
}

struct LumenBoxPlotModel {
    let valid: Bool
    let domain: ClosedRange<Double>
    func position(_ value: Double) -> Double { lumenChartRatio(value, domain: domain) }
    var ticks: [Double] {
        LumenChartAxisScale.ticks(LumenChartAxisDomain(lower: domain.lowerBound, upper: domain.upperBound))
    }
}
/// The automatic box-plot domain: every statistic and outlier rounded outward to nice ticks.
private func lumenBoxPlotAutomaticDomain(_ values: [Double]) -> ClosedRange<Double>? {
    let domain = LumenChartAxisScale.axisDomain(values.map(Optional.some), includeZero: false)
    return domain.lower.isFinite && domain.upper.isFinite && domain.lower < domain.upper ? domain.lower...domain.upper : nil
}
private func lumenExpandedDomain(_ values: [Double], requested: ClosedRange<Double>?) -> ClosedRange<Double>? {
    let low = values.min() ?? 0
    let high = values.max() ?? 1
    let automatic: ClosedRange<Double>
    if low != high { automatic = low...high }
    else {
        let padding = max(1, abs(low) * 0.01)
        let lower = low - padding
        let upper = high + padding
        automatic = (lower.isFinite ? lower : low)...(upper.isFinite ? upper : high)
    }
    let result = requested ?? automatic
    guard result.lowerBound.isFinite, result.upperBound.isFinite, result.lowerBound < result.upperBound,
          values.allSatisfy({ result.contains($0) }) else { return nil }
    return result
}
func lumenBoxPlotModel(_ data: [LumenBoxPlotDatum], domain: ClosedRange<Double>?) -> LumenBoxPlotModel {
    let invalid = LumenBoxPlotModel(valid: false, domain: 0...1)
    var ids = Set<String>(); var observed: [Double] = []
    for row in data {
        let stats = row.statistics.compactMap { $0 }
        guard lumenExpandedIdentity(row.id, row.label, ids: &ids), stats.count == 0 || stats.count == 5,
              stats.allSatisfy(\.isFinite), row.outliers.allSatisfy(\.isFinite),
              zip(stats, stats.dropFirst()).allSatisfy({ $0 <= $1 }),
              !stats.isEmpty || row.outliers.isEmpty else { return invalid }
        observed.append(contentsOf: stats + row.outliers)
    }
    guard let resolved = lumenExpandedDomain(observed, requested: domain ?? lumenBoxPlotAutomaticDomain(observed)) else { return invalid }
    return .init(valid: true, domain: resolved)
}

private var lumenUTCCalendar: Calendar {
    var calendar = Calendar(identifier: .iso8601)
    calendar.timeZone = TimeZone(secondsFromGMT: 0) ?? .gmt
    return calendar
}
func lumenCalendarDate(_ text: String) -> Date? {
    let bytes = Array(text.utf8)
    guard bytes.count == 10, bytes[4] == 45, bytes[7] == 45,
          bytes.enumerated().allSatisfy({ $0.offset == 4 || $0.offset == 7 || (48...57).contains($0.element) }),
          let year = Int(text.prefix(4)), let month = Int(text.dropFirst(5).prefix(2)), let day = Int(text.suffix(2)), year > 0 else { return nil }
    guard (1...12).contains(month) else { return nil }
    let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)
    let lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    guard (1...lengths[month - 1]).contains(day) else { return nil }
    // Civil arithmetic is proleptic Gregorian; Foundation calendars retain the 1582 calendar transition.
    let adjustedYear = year - (month <= 2 ? 1 : 0)
    let era = adjustedYear / 400
    let yearOfEra = adjustedYear - era * 400
    let shiftedMonth = month + (month > 2 ? -3 : 9)
    let dayOfYear = (153 * shiftedMonth + 2) / 5 + day - 1
    let dayOfEra = yearOfEra * 365 + yearOfEra / 4 - yearOfEra / 100 + dayOfYear
    return Date(timeIntervalSince1970: Double(era * 146097 + dayOfEra - 719468) * 86_400)
}
struct LumenCalendarCell {
    let date: String
    let value: Double?
    let column: Int
    let row: Int
}
/// Cell opacity of the series color: 0.15 at the domain minimum up to 1 at its maximum, as on the web.
func lumenCalendarHeatmapOpacity(_ ratio: Double) -> Double {
    0.15 + (ratio.isFinite ? min(1, max(0, ratio)) : 0) * 0.85
}
/// The legend's five swatches sample the same ramp in four equal steps.
func lumenCalendarHeatmapLegendOpacities() -> [Double] {
    (0..<5).map { lumenCalendarHeatmapOpacity(Double($0) / 4) }
}
struct LumenCalendarHeatmapModel {
    let valid: Bool
    let cells: [LumenCalendarCell]
    let domain: ClosedRange<Double>
    let weeks: Int
    var availableValueCount: Int { cells.filter { $0.value != nil }.count }
    func intensity(_ value: Double) -> Double { lumenChartRatio(value, domain: domain) }
}
func lumenCalendarHeatmapModel(_ data: [LumenCalendarHeatmapDatum], startDate: String, endDate: String, weekStartsOn: Int, domain: ClosedRange<Double>?, weekdayLabels: [String]? = nil) -> LumenCalendarHeatmapModel {
    let invalid = LumenCalendarHeatmapModel(valid: false, cells: [], domain: 0...1, weeks: 0)
    guard weekdayLabels.map({ $0.count == 7 && $0.allSatisfy { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty } }) != false,
          weekStartsOn == 0 || weekStartsOn == 1, let start = lumenCalendarDate(startDate), let end = lumenCalendarDate(endDate), end >= start else { return invalid }
    let days = Int((end.timeIntervalSince1970 - start.timeIntervalSince1970) / 86_400) + 1
    guard days <= 3660 else { return invalid }
    var entries: [String: LumenCalendarHeatmapDatum] = [:]
    for datum in data {
        guard let date = lumenCalendarDate(datum.date), date >= start, date <= end, datum.value?.isFinite != false, entries[datum.date] == nil else { return invalid }
        entries[datum.date] = datum
    }
    guard let resolved = lumenExpandedDomain(data.compactMap(\.value), requested: domain) else { return invalid }
    let epochDay = Int(start.timeIntervalSince1970 / 86_400)
    let sundayRow = ((epochDay + 4) % 7 + 7) % 7
    let offset = (sundayRow - weekStartsOn + 7) % 7
    var cells: [LumenCalendarCell] = []
    for index in 0..<days {
        let shifted = epochDay + index + 719468
        let era = shifted / 146097
        let dayOfEra = shifted - era * 146097
        let yearOfEra = (dayOfEra - dayOfEra / 1460 + dayOfEra / 36524 - dayOfEra / 146096) / 365
        let dayOfYear = dayOfEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
        let shiftedMonth = (5 * dayOfYear + 2) / 153
        let day = dayOfYear - (153 * shiftedMonth + 2) / 5 + 1
        let month = shiftedMonth + (shiftedMonth < 10 ? 3 : -9)
        let year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0)
        let key = String(format: "%04d-%02d-%02d", year, month, day)
        cells.append(.init(date: key, value: entries[key]?.value, column: (index + offset) / 7, row: (index + offset) % 7))
    }
    return .init(valid: true, cells: cells, domain: resolved, weeks: (days + offset + 6) / 7)
}

private func lumenExpandedTone(_ index: Int) -> LumenChartTone { [.series1, .series2, .series3, .series4, .series5, .series6, .series7, .series8][index % 8] }

public struct LumenFunnelChart: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    private let data: [LumenFunnelDatum]
    private let label: String
    private let heading: String?
    private let description: String?
    private let suppliedLabels: LumenChartLabels
    private let showData: Bool
    public init(data: [LumenFunnelDatum], label: String, heading: String? = nil, description: String? = nil, labels: LumenChartLabels = .english, showData: Bool = true) {
        self.data = data; self.label = label; self.heading = heading; self.description = description; self.suppliedLabels = labels; self.showData = showData
    }
    private var labels: LumenChartLabels { suppliedLabels.resolvingLocale(locale) }
    public var body: some View {
        let model = lumenFunnelModel(data)
        LumenChartFrame(label: label, heading: heading, description: description, summary: model.valid ? "\(labels.count): \(data.count)." : labels.invalidData) {
            if !model.valid || data.isEmpty { Text(model.valid ? labels.empty : labels.invalidData).foregroundStyle(theme.colors.inkSoft) }
            else {
                ForEach(Array(data.enumerated()), id: \.element.id) { index, row in
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        ViewThatFits(in: .horizontal) {
                            HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.md) { stageLabel(row); Spacer(minLength: 0); stageValue(row) }
                            VStack(alignment: .leading, spacing: LumenSpacing.xs) { stageLabel(row); stageValue(row) }
                        }
                        Canvas { context, size in
                            context.fill(Path(roundedRect: CGRect(origin: .zero, size: size), cornerRadius: 4, style: .continuous), with: .color(theme.colors.surfaceMuted))
                            if let value = row.value {
                                let width = model.ratio(value) * size.width
                                context.fill(Path(roundedRect: CGRect(x: (size.width - width) / 2, y: 0, width: width, height: size.height), cornerRadius: 4, style: .continuous), with: .color(theme.chartColor(row.tone ?? lumenExpandedTone(index))))
                                if value == 0 { context.fill(Path(CGRect(x: size.width / 2 - 1, y: 0, width: 2, height: size.height)), with: .color(theme.colors.ink)) }
                            } else { context.draw(Text("×").foregroundColor(theme.colors.inkSoft), at: CGPoint(x: size.width / 2, y: size.height / 2)) }
                        }.frame(height: 28).accessibilityHidden(true)
                    }
                }
                if showData { LumenStructuredChartDataList(labels: labels, rows: data.map { .init(id: $0.id, label: "\($0.label). \(labels.value): \(format($0.value)).") }) }
            }
        }
    }
    private func format(_ value: Double?) -> String { value.map(labels.formatValue) ?? labels.notAvailable }
    private func stageLabel(_ row: LumenFunnelDatum) -> some View {
        Text(row.label).font(.footnote).foregroundStyle(theme.colors.inkSoft)
    }
    private func stageValue(_ row: LumenFunnelDatum) -> some View {
        Text(format(row.value)).font(.footnote.weight(.semibold).monospacedDigit()).foregroundStyle(theme.colors.ink)
    }
}

public struct LumenBoxPlot: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    private let data: [LumenBoxPlotDatum]
    private let label: String
    private let domain: ClosedRange<Double>?
    private let heading: String?
    private let description: String?
    private let suppliedLabels: LumenChartLabels
    private let statisticLabels: LumenBoxPlotStatisticLabels
    private let showData: Bool
    public init(data: [LumenBoxPlotDatum], label: String, domain: ClosedRange<Double>? = nil, heading: String? = nil, description: String? = nil, labels: LumenChartLabels = .english, statisticLabels: LumenBoxPlotStatisticLabels = .init(), showData: Bool = true) {
        self.data = data; self.label = label; self.domain = domain; self.heading = heading; self.description = description; self.suppliedLabels = labels; self.statisticLabels = statisticLabels; self.showData = showData
    }
    private var labels: LumenChartLabels { suppliedLabels.resolvingLocale(locale) }
    public var body: some View {
        let model = lumenBoxPlotModel(data, domain: domain)
        LumenChartFrame(label: label, heading: heading, description: description, summary: model.valid ? (showData ? "\(labels.count): \(data.count)." : data.map(exact).joined(separator: " ")) : labels.invalidData) {
            if !model.valid || data.isEmpty { Text(model.valid ? labels.empty : labels.invalidData).foregroundStyle(theme.colors.inkSoft) }
            else {
                ForEach(Array(data.enumerated()), id: \.element.id) { index, row in
                    VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                        Text(row.label).font(theme.font(.footnote, weight: .semibold)).foregroundStyle(theme.colors.ink)
                        Text("\(statisticLabels.median): \(row.median.map(labels.formatValue) ?? labels.notAvailable)").font(.caption).foregroundStyle(theme.colors.inkSoft)
                        plot(row, model: model, tone: row.tone ?? lumenExpandedTone(index))
                    }
                }
                let ticks = model.ticks
                let tickLabel = LumenChartAxisScale.tickLabelFormatter(for: ticks, format: labels.customFormatValue, locale: locale)
                LumenChartTickRow(labels: ticks.map(tickLabel), positions: ticks.map(model.position), inset: lumenBoxPlotInset)
                if showData { LumenStructuredChartDataList(labels: labels, rows: data.map { .init(id: $0.id, label: exact($0)) }) }
            }
        }
    }
    private func exact(_ row: LumenBoxPlotDatum) -> String {
        let stats = zip(statisticLabels.statistics, row.statistics).map { "\($0): \($1.map(labels.formatValue) ?? labels.notAvailable)" }.joined(separator: ". ")
        return "\(row.label). \(stats). \(statisticLabels.outliers): \(row.outliers.isEmpty ? labels.notAvailable : row.outliers.map(labels.formatValue).joined(separator: ", "))."
    }
    private func plot(_ row: LumenBoxPlotDatum, model: LumenBoxPlotModel, tone: LumenChartTone) -> some View {
        let color = theme.chartColor(tone)
        // The box fill is the series color at 25% over the surface, as CSS color-mix draws it.
        let fill = lumenColorMix(color, 0.25, theme.colors.surface)
        return Canvas { context, size in
            let width = max(0, size.width - lumenBoxPlotInset * 2)
            func x(_ value: Double) -> Double { lumenBoxPlotInset + model.position(value) * width }
            context.fill(Path(CGRect(x: lumenBoxPlotInset, y: 19.5, width: width, height: 1)), with: .color(theme.colors.line))
            guard let minimum = row.min, let first = row.q1, let median = row.median, let third = row.q3, let maximum = row.max else {
                context.draw(Text("×").foregroundColor(theme.colors.inkSoft), at: CGPoint(x: size.width / 2, y: 20)); return
            }
            context.fill(Path(CGRect(x: x(minimum), y: 19, width: max(1, x(maximum) - x(minimum)), height: 2)), with: .color(color))
            for value in [minimum, maximum] { context.fill(Path(CGRect(x: x(value) - 1, y: 8, width: 2, height: 24)), with: .color(color)) }
            let box = CGRect(x: x(first), y: 4, width: max(2, x(third) - x(first)), height: 32)
            context.fill(Path(roundedRect: box, cornerRadius: 3), with: .color(fill))
            context.stroke(Path(roundedRect: box.insetBy(dx: 0.75, dy: 0.75), cornerRadius: 2.25), with: .color(color), lineWidth: 1.5)
            context.fill(Path(CGRect(x: x(median) - 1, y: 4, width: 2, height: 32)), with: .color(theme.colors.ink))
            for value in row.outliers {
                let dot = Path(ellipseIn: CGRect(x: x(value) - 4, y: 16, width: 8, height: 8))
                context.fill(dot, with: .color(theme.colors.surface)); context.stroke(dot, with: .color(color), lineWidth: 2)
            }
        }.frame(height: 40).accessibilityHidden(true)
    }
}

/// Box-plot whiskers, caps and outliers stay this far inside the plot edges.
private let lumenBoxPlotInset: CGFloat = 8

private var lumenGregorianUTCCalendar: Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(secondsFromGMT: 0) ?? .gmt
    return calendar
}

/// A calendar day as readable text, such as "Sep 1, 2026", in `locale`. Dates are civil days, so
/// they format in UTC and no time zone moves them; text that is not a valid day stays unchanged.
func lumenCalendarDateLabel(_ text: String, locale: Locale) -> String {
    guard let date = lumenCalendarDate(text) else { return text }

    let calendar = lumenGregorianUTCCalendar

    return date.formatted(
        Date.FormatStyle(date: .abbreviated, time: .omitted, locale: locale, calendar: calendar, timeZone: calendar.timeZone)
    )
}

/// A month name on the calendar heatmap axis, at the week column of the month's first day in range.
struct LumenCalendarMonthLabel: Equatable {
    let date: String
    let week: Int
    let label: String
}

/// Week columns a month name needs before the next name or the end of the plot.
private let lumenCalendarMonthLabelColumns = 2

/// Names each month at the week column of its first day in the range, as core does. A name that
/// would collide with the next one or run past the plot is dropped, so a partial first or last
/// month gives way; a plot too narrow for any name keeps its first month. Months come from the
/// `YYYY-MM-DD` identities, never from local time, and use the locale's short standalone names.
func lumenCalendarHeatmapMonthLabels(_ model: LumenCalendarHeatmapModel, locale: Locale) -> [LumenCalendarMonthLabel] {
    var starts: [(date: String, month: Int, week: Int)] = []
    var previous = ""
    var lastWeek = -1

    for cell in model.cells {
        lastWeek = max(lastWeek, cell.column)

        let month = String(cell.date.prefix(7))

        guard month != previous, let number = Int(cell.date.dropFirst(5).prefix(2)) else { continue }

        previous = month
        starts.append((cell.date, number, cell.column))
    }

    var kept: [(date: String, month: Int, week: Int)] = []
    var boundary = max(model.weeks, lastWeek + 1)

    for start in starts.reversed() where boundary - start.week >= lumenCalendarMonthLabelColumns {
        kept.append(start)
        boundary = start.week
    }

    if kept.isEmpty, let first = starts.first { kept.append(first) }

    let formatter = DateFormatter()
    formatter.locale = locale
    formatter.calendar = lumenGregorianUTCCalendar

    let names = formatter.shortStandaloneMonthSymbols ?? []

    return kept.reversed().map { start in
        LumenCalendarMonthLabel(
            date: start.date,
            week: start.week,
            label: names.indices.contains(start.month - 1) ? names[start.month - 1] : ""
        )
    }
}

/// Places each month name at its week offset, clamped so the last name never leaves the plot.
struct LumenCalendarMonthLayout: Layout {
    let offsets: [CGFloat]

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let ideal = zip(offsets, sizes).map { $0 + $1.width }.max() ?? 0

        return CGSize(width: proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (index, subview) in subviews.enumerated() {
            let size = subview.sizeThatFits(.unspecified)
            let offset = index < offsets.count ? offsets[index] : 0
            let x = max(0, min(offset, bounds.width - size.width))

            subview.place(at: CGPoint(x: bounds.minX + x, y: bounds.minY), anchor: .topLeading, proposal: ProposedViewSize(size))
        }
    }
}

public struct LumenCalendarHeatmap: View {
    @ScaledMetric(relativeTo: .caption2) private var cellStride: CGFloat = 20
    @ScaledMetric(relativeTo: .caption) private var legendSwatch: CGFloat = 10
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    private let data: [LumenCalendarHeatmapDatum]
    private let label: String
    private let startDate: String
    private let endDate: String
    private let weekStartsOn: Int
    private let domain: ClosedRange<Double>?
    private let heading: String?
    private let description: String?
    private let suppliedLabels: LumenChartLabels
    private let suppliedFormatDate: (@Sendable (String) -> String)?
    private let weekdayLabels: [String]?
    private let showData: Bool

    /// `formatDate` writes each `YYYY-MM-DD` day for the range line, summary, and data rows; when
    /// omitted, days read as localized dates such as "Sep 1, 2026" in the environment locale.
    public init(data: [LumenCalendarHeatmapDatum], label: String, startDate: String, endDate: String, weekStartsOn: Int = 0, domain: ClosedRange<Double>? = nil, heading: String? = nil, description: String? = nil, labels: LumenChartLabels = .english, weekdayLabels: [String]? = nil, formatDate: (@Sendable (String) -> String)? = nil, showData: Bool = true) {
        self.data = data; self.label = label; self.startDate = startDate; self.endDate = endDate; self.weekStartsOn = weekStartsOn; self.domain = domain; self.heading = heading; self.description = description; self.suppliedLabels = labels; self.weekdayLabels = weekdayLabels; self.suppliedFormatDate = formatDate; self.showData = showData
    }

    private func formatDate(_ date: String) -> String {
        suppliedFormatDate?(date) ?? lumenCalendarDateLabel(date, locale: locale)
    }

    public var body: some View {
        let model = lumenCalendarHeatmapModel(data, startDate: startDate, endDate: endDate, weekStartsOn: weekStartsOn, domain: domain, weekdayLabels: weekdayLabels)
        let labels = suppliedLabels.resolvingLocale(locale)
        let range = "\(formatDate(startDate)) – \(formatDate(endDate))"
        LumenChartFrame(label: label, heading: heading, description: description, summary: model.valid ? (showData ? "\(range). \(labels.count): \(model.availableValueCount)." : model.cells.map { "\(formatDate($0.date)): \($0.value.map(labels.formatValue) ?? labels.notAvailable)." }.joined(separator: " ")) : labels.invalidData) {
            if model.valid {
                Text(range)
                    .font(theme.font(.footnote, weight: .regular))
                    .foregroundStyle(theme.colors.inkSoft)
                if model.availableValueCount == 0 {
                    Text(labels.empty).font(theme.font(.footnote, weight: .regular)).foregroundStyle(theme.colors.inkSoft)
                }
                plot(model)
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: LumenSpacing.md) { legendScale(model, labels: labels); legendMissing(labels) }
                    VStack(alignment: .leading, spacing: LumenSpacing.xs) { legendScale(model, labels: labels); legendMissing(labels) }
                }.foregroundStyle(theme.colors.inkSoft)
                if showData { LumenStructuredChartDataList(labels: labels, rows: model.cells.map { .init(id: $0.date, label: "\(formatDate($0.date)). \(labels.value): \($0.value.map(labels.formatValue) ?? labels.notAvailable).") }) }
            } else { Text(labels.invalidData).foregroundStyle(theme.colors.inkSoft) }
        }
    }

    /// Weekday names on every other row, as in a contribution graph, then the day cells with month
    /// names under their first week. The calendar reads left to right in every layout direction,
    /// as the web plot does.
    private func plot(_ model: LumenCalendarHeatmapModel) -> some View {
        let gap: CGFloat = 3
        let cellSize = cellStride - gap
        let plotWidth = CGFloat(model.weeks) * cellStride - gap
        let months = lumenCalendarHeatmapMonthLabels(model, locale: locale)

        return HStack(alignment: .top, spacing: LumenSpacing.sm) {
            VStack(alignment: .trailing, spacing: gap) {
                ForEach(0..<7, id: \.self) { row in
                    Text(row.isMultiple(of: 2) ? weekdays[(row + weekStartsOn) % 7] : " ")
                        .font(.caption2)
                        .foregroundStyle(theme.colors.inkSoft)
                        .lineLimit(1)
                        .frame(height: cellSize)
                }
            }
            .fixedSize(horizontal: true, vertical: false)
            ScrollView(.horizontal) {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    Canvas { context, _ in
                        for cell in model.cells {
                            let rect = CGRect(x: CGFloat(cell.column) * cellStride, y: CGFloat(cell.row) * cellStride, width: cellSize, height: cellSize)
                            let path = Path(roundedRect: rect, cornerRadius: 3)
                            if let value = cell.value {
                                context.fill(path, with: .color(series.opacity(lumenCalendarHeatmapOpacity(model.intensity(value)))))
                            } else {
                                // Only days without data carry a hairline, so measured cells read as one ramp.
                                context.fill(path, with: .color(theme.colors.surfaceMuted))
                                context.stroke(Path(roundedRect: rect.insetBy(dx: 0.5, dy: 0.5), cornerRadius: 2.5), with: .color(theme.colors.line), lineWidth: 1)
                                context.draw(Text("×").font(.caption2).foregroundColor(theme.colors.inkMuted), at: CGPoint(x: rect.midX, y: rect.midY))
                            }
                        }
                    }.frame(width: plotWidth, height: cellStride * 7 - gap)
                    LumenCalendarMonthLayout(offsets: months.map { CGFloat($0.week) * cellStride }) {
                        ForEach(months, id: \.date) { month in
                            Text(month.label)
                                .font(.caption2)
                                .foregroundStyle(theme.colors.inkSoft)
                                .lineLimit(1)
                                .fixedSize()
                        }
                    }
                    .frame(width: plotWidth, alignment: .leading)
                }
                .frame(minWidth: cellStride * 6, alignment: .leading)
            }
        }
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityHidden(true)
    }

    private var series: Color { theme.chartColor(.series1) }
    /// A stepped legend: the domain ends with five swatches from the same ramp as the cells.
    private func legendScale(_ model: LumenCalendarHeatmapModel, labels: LumenChartLabels) -> some View {
        HStack(spacing: LumenSpacing.sm) {
            Text(labels.formatValue(model.domain.lowerBound)).font(.caption.monospacedDigit())
            HStack(spacing: 3) {
                ForEach(Array(lumenCalendarHeatmapLegendOpacities().enumerated()), id: \.offset) { _, opacity in
                    RoundedRectangle(cornerRadius: 2, style: .continuous).fill(series.opacity(opacity)).frame(width: legendSwatch, height: legendSwatch)
                }
            }.accessibilityHidden(true)
            Text(labels.formatValue(model.domain.upperBound)).font(.caption.monospacedDigit())
        }
    }
    private func legendMissing(_ labels: LumenChartLabels) -> some View { Text("× \(labels.notAvailable)").font(.caption) }
    private var weekdays: [String] {
        if let weekdayLabels, weekdayLabels.count == 7 { return weekdayLabels }
        let formatter = DateFormatter(); formatter.locale = locale; formatter.calendar = lumenUTCCalendar
        return formatter.shortWeekdaySymbols
    }
}
