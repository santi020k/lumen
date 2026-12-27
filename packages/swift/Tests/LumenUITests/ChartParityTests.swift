// cspell:words Duración Alta
import Foundation
import SwiftUI
import Testing
@testable import LumenUI

private let englishUS = Locale(identifier: "en_US")
private let germany = Locale(identifier: "de_DE")

private func series(_ id: String, _ values: [(String, Double?)], tone: LumenChartTone? = nil, mark: LumenComboMark = .line) -> LumenChartSeries {
    LumenChartSeries(
        id: id,
        label: id.capitalized,
        data: values.map { LumenChartDatum(id: "\(id)-\($0.0)", x: .category($0.0), y: $0.1) },
        tone: tone,
        mark: mark
    )
}

@Test func chartNumbersGroupDigitsAndKeepAtMostTwoTrimmedDecimals() {
    #expect(lumenChartNumber(1200, locale: englishUS) == "1,200")
    #expect(lumenChartNumber(88, locale: englishUS) == "88")
    #expect(lumenChartNumber(35.5, locale: englishUS) == "35.5")
    #expect(lumenChartNumber(1.0 / 3.0, locale: englishUS) == "0.33")
    #expect(lumenChartNumber(-1_250_000.25, locale: englishUS) == "-1,250,000.25")
    #expect(lumenChartNumber(-0.001, locale: englishUS) == "0")
    #expect(lumenChartNumber(1200.5, locale: germany) == "1.200,5")
    #expect(!lumenChartNumber(1200).contains(".0"))
}

@Test func chartLabelsFormatDefaultValuesForTheEnvironmentLocaleButKeepConsumerFormatters() {
    let english = LumenChartLabels().resolvingLocale(englishUS)
    let german = LumenChartLabels().resolvingLocale(germany)
    let percent = LumenChartLabels(formatValue: { "\(Int($0))%" }).resolvingLocale(germany)

    #expect(english.formatValue(1200) == "1,200")
    #expect(german.formatValue(1200.5) == "1.200,5")
    #expect(english.customFormatValue == nil)
    #expect(percent.formatValue(1200) == "1200%")
    #expect(percent.customFormatValue != nil)
    #expect(german.viewData == LumenChartLabels.english.viewData)
}

@Test func chartDataRowsUseTheChartValueFormat() {
    let item = series("visits", [("Mon", 1200)])
    let labels = LumenChartLabels().resolvingLocale(englishUS)

    #expect(lumenChartDataLabel(series: item, datum: item.data[0], labels: labels) == "Mon, Visits: 1,200")
    #expect(!LumenChartSummary.resolve(series: [item]).spokenDescription.contains("1200.0"))
}

@Test func lineSeriesAfterTheFirstAreDashedAsOnTheWeb() {
    #expect(lumenLineDash(.series1).isEmpty)
    #expect(lumenLineDash(.brand).isEmpty)
    #expect(lumenLineDash(.series2) == [8, 5])
    #expect(lumenLineDash(.series3) == [3, 4])
    #expect(lumenLineDash(.series4) == [10, 4, 2, 4])
    #expect(LumenChartTone.allCases.filter { [.series5, .series6, .series7, .series8].contains($0) }.allSatisfy { lumenLineDash($0) == [2, 5] })
}

@Test func lineMarkersThinOutToAboutTwentyFourPerSeries() {
    #expect(lumenLineMarkerStep(0) == 1)
    #expect(lumenLineMarkerStep(5) == 1)
    #expect(lumenLineMarkerStep(24) == 1)
    #expect(lumenLineMarkerStep(25) == 2)
    #expect(lumenLineMarkerStep(48) == 2)
    #expect(lumenLineMarkerStep(49) == 3)
}

@Test func aCategoryWithOnlyMissingValuesKeepsItsAxisLabel() {
    let adoption = series("adoption", [("Mon", 18), ("Tue", 26), ("Wed", nil), ("Thu", 41), ("Fri", 53)])
    let categories = lumenChartCategories([adoption])

    #expect(lumenChartCategoryNames(categories) == ["Mon", "Tue", "Wed", "Thu", "Fri"])
    // The gap still breaks the line into two segments.
    #expect(Set(lumenSegmentedLineData(series: adoption, categories: categories).map(\.segmentID)).count == 2)
    #expect(lumenChartCategoryNames([.category("A"), .number(1)]) == nil)
    #expect(lumenChartCategoryNames([]) == nil)
}

@Test func seriesLegendsAppearOnlyForTwoOrMoreSeries() {
    let visits = series("visits", [("Mon", 1)])
    let views = series("views", [("Mon", 2)])
    let accented = series("accented", [("Mon", 3)], tone: .accent)

    #expect(lumenChartLegendItems([visits]).isEmpty)
    #expect(lumenChartLegendItems([]).isEmpty)
    #expect(lumenChartLegendItems([visits, views]) == [
        LumenChartLegendItem(id: "visits", label: "Visits", tone: .series1),
        LumenChartLegendItem(id: "views", label: "Views", tone: .series2)
    ])
    #expect(lumenChartLegendItems([visits, accented]).map(\.tone) == [.series1, .accent])
}

@Test func comboChartsColorBarsBeforeOverlayLines() {
    let plan = series("plan", [("Jan", 120)], mark: .line)
    let orders = series("orders", [("Jan", 110)], mark: .bar)
    let tones = lumenComboChartTones([plan, orders])

    #expect(tones == [.series2, .series1])
    #expect(lumenChartLegendItems([plan, orders], tones: tones).map(\.tone) == [.series2, .series1])
}

@Test func pieSlicesTakeTheirOwnToneThenTheNextSeriesColor() {
    let share = LumenChartSeries(id: "share", label: "Share", data: [
        LumenChartDatum(id: "astro", x: .category("astro"), y: 46, label: "Astro"),
        LumenChartDatum(id: "react", x: .category("react"), y: 30, label: "React", tone: .accent),
        LumenChartDatum(id: "none", x: .category("none"), y: 0, label: "None")
    ])
    let slices = lumenPieSlices(series: share)

    #expect(slices.map(\.label) == ["Astro", "React"])
    #expect(slices.map(\.tone) == [.series1, .accent])
}

@Test func scatterBubblesScaleTheirSizeAcrossCoresRadiusRange() {
    let releases = LumenChartSeries(id: "releases", label: "Releases", data: [
        LumenChartDatum(id: "one", x: .number(12), y: 28, size: 12),
        LumenChartDatum(id: "two", x: .number(20), y: 41, size: 20),
        LumenChartDatum(id: "three", x: .number(31), y: 54, size: 28),
        LumenChartDatum(id: "unsized", x: .number(40), y: 60)
    ])
    let domain = lumenScatterSizeDomain([releases])

    #expect(lumenScatterRadius(12, domain: domain) == 4)
    #expect(lumenScatterRadius(20, domain: domain) == 11)
    #expect(lumenScatterRadius(28, domain: domain) == 18)
    #expect(lumenScatterRadius(nil, domain: domain) == 4)
    #expect(lumenScatterRadius(-5, domain: domain) == 4)
    #expect(lumenScatterRadius(.nan, domain: domain) == 4)
    #expect(lumenScatterSizeDomain([series("plain", [("A", 1)])]) == nil)
    #expect(lumenScatterRadius(10, domain: nil) == 4)
}

@Test func scatterSizeDomainIgnoresPointsThatCannotBePlotted() {
    let visible = [
        LumenChartDatum(id: "small", x: .number(1), y: 10, size: 12),
        LumenChartDatum(id: "large", x: .number(2), y: 20, size: 28)
    ]
    let hidden = [
        LumenChartDatum(id: "missing-y", x: .number(3), y: nil, size: 1_000_000_000),
        LumenChartDatum(id: "nan-y", x: .number(4), y: .nan, size: 1_000_000_000),
        LumenChartDatum(id: "infinite-y", x: .number(5), y: .infinity, size: 1_000_000_000),
        LumenChartDatum(id: "nan-x", x: .number(.nan), y: 30, size: 1_000_000_000),
        LumenChartDatum(id: "infinite-x", x: .number(.infinity), y: 40, size: 1_000_000_000)
    ]
    let domain = lumenScatterSizeDomain([.init(id: "data", label: "Data", data: visible + hidden)])

    #expect(lumenScatterRadius(12, domain: domain) == 4)
    #expect(lumenScatterRadius(28, domain: domain) == 18)
    #expect(lumenScatterSizeDomain([.init(id: "hidden", label: "Hidden", data: hidden)]) == nil)
}

@Test func sparklinesSpanTheirWidthAndEndOnTheLatestValue() {
    let size = CGSize(width: 200, height: 40)
    let geometry = lumenSparklineGeometry([42, 48, 63, 58, 74, 91], size: size, inset: 4)

    #expect(geometry.segments.count == 1)
    #expect(geometry.segments.first?.first == CGPoint(x: 4, y: 36))
    #expect(geometry.endpoint == CGPoint(x: 196, y: 4))

    let gapped = lumenSparklineGeometry([1, .nan, 2, 3], size: size, inset: 4)
    #expect(gapped.segments.map(\.count) == [1, 2])
    #expect(gapped.endpoint?.x == 196)

    let constant = lumenSparklineGeometry([5, 5], size: size, inset: 4)
    #expect(constant.segments.first?.allSatisfy { $0.y == 20 } == true)
    #expect(lumenSparklineGeometry([], size: size, inset: 4).endpoint == nil)
    #expect(lumenSparklineGeometry([.infinity], size: size, inset: 4).segments.isEmpty)
    #expect(lumenSparklineGeometry([1, 2], size: .zero, inset: 4).endpoint == nil)
}

@MainActor @Test func chartsAcceptHeadingsDescriptionsAndAreaSparklines() {
    let deployments = series("deployments", [("Apr", 24), ("May", 31)], mark: .bar)
    let reliability = series("reliability", [("Apr", 94), ("May", nil)])
    let range = [LumenRangeDatum(id: "mon", x: .category("Mon"), low: 16, high: 28)]

    _ = LumenSparkline(label: "Trend", values: [1, 3, 2], area: true).body
    _ = LumenBarChart(label: "Bars", series: [deployments], heading: "Bars", description: "Per month").body
    _ = LumenPieChart(label: "Pie", series: deployments, heading: "Pie", description: "Share").body
    _ = LumenScatterChart(label: "Scatter", series: [reliability], heading: "Scatter", description: "Points").body
    _ = LumenRangeChart(label: "Range", data: range, heading: "Range", description: "Daily").body
    _ = LumenComboChart(label: "Combo", series: [deployments, reliability], heading: "Combo", description: "Mixed").body
}

@Test func lineBoundsKeepReadingsAndReferenceVisible() {
    let values: [Double?] = [41, nil, .nan, 60]
    func axis(_ range: ClosedRange<Double>?) -> LumenChartValueAxis {
        LumenChartValueAxis(values: values, includeZero: false, yRange: range, locale: englishUS)
    }
    #expect(axis(0...72).domain == LumenChartAxisDomain(lower: 0, upper: 72))
    #expect(axis(0...72).baseline == 0)
    for invalid in [0.0...59, 42...72, 1...1, 0...Double.infinity] {
        #expect(axis(invalid).domain == axis(nil).domain)
    }
    let point = LumenChartDatum(id: "a", x: .category("A"), y: 41, toneLabel: "Alta", pointColor: .orange)
    let readings = LumenChartSeries(id: "s", label: "Duración", data: [point])
    #expect(point.pointColor == .orange)
    #expect(lumenChartDataLabel(series: readings, datum: point).contains("Alta"))
}
