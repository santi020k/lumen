import SwiftUI
import Testing
@testable import LumenUI

private let english = Locale(identifier: "en_US")

@Test func largestRemainderKeepsWholeCellsAndBreaksTiesInOrder() {
    #expect(lumenAllocateLargestRemainder([1, 1, 1], count: 100) == [34, 33, 33])
    #expect(lumenAllocateLargestRemainder([48, 32, 20], count: 100) == [48, 32, 20])
    #expect(lumenAllocateLargestRemainder([0, 0], count: 100) == [0, 0])
    #expect(lumenAllocateLargestRemainder([0, 5], count: 100) == [0, 100])
    #expect(lumenAllocateLargestRemainder([1, 2], count: -4) == [0, 0])
}

@Test func waffleAssignsOneHundredCellsAndAnUnfilledRemainder() {
    let model = lumenWaffleModel([.init("Search", value: 48), .init("Direct", value: 32), .init("Referral", value: 20)])
    #expect(model.status == .ready)
    #expect(model.rows.map(\.cells) == [48, 32, 20])
    #expect(model.unfilled == 0)
    #expect(model.rows.map(\.tone) == [.series1, .series2, .series3])

    let partial = lumenWaffleModel([.init("Done", value: 30, tone: .success)], total: 120)
    #expect(partial.rows.first?.cells == 25)
    #expect(partial.unfilled == 75)
    #expect(partial.remainder == 90)
    #expect(partial.rows.first?.tone == .success)
}

@Test func waffleSeparatesEmptyFromInvalidInput() {
    #expect(lumenWaffleModel([]).status == .empty)
    #expect(lumenWaffleModel([.init("A", value: 0)]).status == .empty)
    let invalid = [
        lumenWaffleModel([.init("A", value: -1)]),
        lumenWaffleModel([.init("A", value: .nan)]),
        lumenWaffleModel([.init(" ", value: 1)]),
        lumenWaffleModel([.init("A", value: .greatestFiniteMagnitude), .init("B", value: .greatestFiniteMagnitude)]),
        lumenWaffleModel([.init("A", value: 10)], total: 5),
        lumenWaffleModel([.init("A", value: 10)], total: .infinity),
        lumenWaffleModel([.init("A", value: 0)], total: 0)
    ]
    #expect(invalid.allSatisfy { $0.status == .invalid && $0.rows.isEmpty })
}

@Test func slopeSharesOneDomainAndKeepsMissingEndpoints() {
    let model = lumenSlopeModel([
        .init("Search", before: 38, after: 48),
        .init("Direct", before: 42, after: nil)
    ])
    #expect(model.status == .ready)
    #expect(model.domain == 38...48)
    #expect(model.rows[0].beforePosition == 1)
    #expect(model.rows[0].afterPosition == 0)
    #expect(model.rows[0].change == 10)
    #expect(model.rows[1].afterPosition == nil)
    #expect(model.rows[1].change == nil)

    #expect(lumenSlopeModel([.init("Flat", before: 0, after: 0)]).domain == 0...1)
    #expect(lumenSlopeModel([.init("Flat", before: -4, after: -4)]).domain == -4...0)
    let fixed = lumenSlopeModel([.init("A", before: 2, after: 8)], domain: 0...10)
    #expect(abs((fixed.rows[0].beforePosition ?? 0) - 0.8) < 1e-12)
}

@Test func slopeFailsClosedOnClippingNonFiniteAndBlankInput() {
    #expect(lumenSlopeModel([]).status == .empty)
    #expect(lumenSlopeModel([.init("A", before: nil, after: nil)]).status == .empty)
    let invalid = [
        lumenSlopeModel([.init("A", before: 5, after: 20)], domain: 0...10),
        lumenSlopeModel([.init("A", before: 5, after: 5)], domain: 5...5),
        lumenSlopeModel([.init("A", before: .nan, after: 2)]),
        lumenSlopeModel([.init("", before: 1, after: 2)]),
        lumenSlopeModel([.init("A", before: -.greatestFiniteMagnitude, after: .greatestFiniteMagnitude)])
    ]
    #expect(invalid.allSatisfy { $0.status == .invalid && $0.rows.isEmpty })
}

@Test func radarNeedsThreeFiniteAxesAndClampsToMax() {
    let model = lumenRadarModel([.init("Speed", value: 4), .init("Quality", value: 7), .init("Cost", value: -1)], max: 5)
    #expect(model.valid)
    #expect(model.max == 5)
    #expect(model.axes.map(\.ratio) == [0.8, 1, 0])
    #expect(abs(model.axes[0].angle + .pi / 2) < 1e-9)
    let top = model.axes[0].point(radius: 10)
    #expect(abs(top.x) < 1e-9 && abs(top.y + 10) < 1e-9)

    #expect(lumenRadarModel([.init("A", value: 1), .init("B", value: 2)]).valid == false)
    #expect(lumenRadarModel([.init("A", value: 1), .init("B", value: .infinity), .init("C", value: 2)]).valid == false)
    #expect(lumenRadarModel([.init("A", value: 50), .init("B", value: 50), .init("C", value: 50)], max: .nan).max == 100)
    #expect(lumenRadarMax(0) == 100 && lumenRadarMax(-3) == 100 && lumenRadarMax(nil) == 100)
}

@Test func treemapAreasMatchSharesAndCoverThePlot() {
    let layout = lumenTreemapLayout([.init("Search", value: 48), .init("Direct", value: 32), .init("Zero", value: 0), .init("Referral", value: 20)])
    #expect(layout.status == .ready)
    #expect(layout.total == 100)
    #expect(layout.tiles.map(\.label) == ["Search", "Direct", "Referral"])
    #expect(layout.tiles.map(\.key) == [1, 2, 3])
    #expect(layout.tiles.map(\.index) == [0, 1, 3])
    for tile in layout.tiles {
        #expect(abs(Double(tile.rect.width * tile.rect.height) - tile.share) < 1e-9)
        #expect(tile.rect.minX >= 0 && tile.rect.maxX <= 1 + 1e-9 && tile.rect.minY >= 0 && tile.rect.maxY <= 1 + 1e-9)
    }
    let area = layout.tiles.reduce(0.0) { $0 + Double($1.rect.width * $1.rect.height) }
    #expect(abs(area - 1) < 1e-9)
}

@Test func treemapHandlesEmptyInvalidAndLargeInput() {
    #expect(lumenTreemapLayout([]).status == .empty)
    #expect(lumenTreemapLayout([.init("A", value: 0)]).status == .empty)
    #expect(lumenTreemapLayout([.init("A", value: -1)]).status == .invalid)
    #expect(lumenTreemapLayout([.init("A", value: .nan)]).status == .invalid)
    #expect(lumenTreemapLayout([.init("A", value: .greatestFiniteMagnitude), .init("B", value: .greatestFiniteMagnitude)]).status == .invalid)

    let many = (0..<5000).map { LumenSummaryDatum("Item \($0)", value: Double($0 % 7 + 1)) }
    let layout = lumenTreemapLayout(many, aspect: .nan)
    #expect(layout.tiles.count == 5000)
    #expect(Set(layout.tiles.map(\.key)).count == 5000)
    let tiny = lumenTreemapLayout([.init("Huge", value: 1e300), .init("Tiny", value: 1e-300)])
    #expect(tiny.tiles.count == 2)
    #expect(tiny.tiles.allSatisfy { $0.rect.width >= 0 && $0.rect.height >= 0 })
}

@Test func radialReadingsClampAndRejectEmptyRanges() {
    #expect(lumenRadialReading(value: 64, range: 0...100)?.fraction == 0.64)
    #expect(lumenRadialReading(value: 18, range: 0...24)?.fraction == 0.75)
    #expect(lumenRadialReading(value: 140, range: 0...100)?.current == 100)
    #expect(lumenRadialReading(value: -5, range: 0...100)?.fraction == 0)
    #expect(lumenRadialReading(value: 5, range: 5...5) == nil)
    #expect(lumenRadialReading(value: .nan, range: 0...100) == nil)
    #expect(lumenRadialReading(value: 1, range: -Double.greatestFiniteMagnitude...Double.greatestFiniteMagnitude) == nil)

    let reading = lumenRadialReading(value: 18, range: 0...24)
    #expect(lumenRadialText(reading, format: nil, locale: english) == "75%")
    #expect(lumenRadialText(reading, format: { "\(Int($0)) of 24" }, locale: english) == "18 of 24")
    #expect(lumenRadialText(lumenRadialReading(value: 1, range: 0...3), format: nil, locale: english) == "33.3%")
    #expect(lumenRadialText(nil, format: nil, locale: english) == nil)
}

@Test func metricComparisonColorsOnlyDirectionalChanges() {
    #expect(lumenMetricComparison(value: 18, previous: 14, better: .higher) == .init(change: 4, tone: .success))
    #expect(lumenMetricComparison(value: 18, previous: 14, better: .lower) == .init(change: 4, tone: .danger))
    #expect(lumenMetricComparison(value: 10, previous: 14, better: .lower) == .init(change: -4, tone: .success))
    #expect(lumenMetricComparison(value: 18, previous: 14, better: .neutral).tone == .neutral)
    #expect(lumenMetricComparison(value: 14, previous: 14, better: .higher) == .init(change: 0, tone: .neutral))
    #expect(lumenMetricComparison(value: .nan, previous: 14, better: .higher) == .init(change: nil, tone: .neutral))
    #expect(lumenMetricComparison(value: .greatestFiniteMagnitude, previous: -.greatestFiniteMagnitude, better: .higher).change == nil)
    #expect(lumenComparisonChangeText(4, format: { lumenChartNumber($0, locale: english) }) == "+4")
    #expect(lumenComparisonChangeText(-2.5, format: { lumenChartNumber($0, locale: english) }) == "-2.5")
    #expect(lumenComparisonChangeText(nil, format: { _ in "x" }) == nil)
}

@Test func legendTextKeepsMissingDistinctFromZero() {
    let format = { (value: Double) in lumenChartNumber(value, locale: english) }
    #expect(lumenDataLegendText(.number(0), format: format, notAvailable: "N/A") == "0")
    #expect(lumenDataLegendText(.number(1200), format: format, notAvailable: "N/A") == "1,200")
    #expect(lumenDataLegendText(.number(.nan), format: format, notAvailable: "N/A") == "N/A")
    #expect(lumenDataLegendText(.text("  "), format: format, notAvailable: "N/A") == "N/A")
    #expect(lumenDataLegendText(.text("High"), format: format, notAvailable: "N/A") == "High")
    #expect(lumenDataLegendText(.missing, format: format, notAvailable: "N/A") == "N/A")
    #expect(LumenDataLegendItem("A", value: nil as Double?).value == .missing)
    #expect(lumenSummaryPercent(0.48, locale: english) == "48%")
    #expect(lumenSummaryPercent(1.0 / 3, locale: english) == "33.3%")
    #expect(lumenSummaryPercent(.infinity, locale: english) == "")
}

@Test func colorScaleSpacesStopsEvenly() {
    #expect(lumenColorScalePositions(count: 2) == [0, 1])
    #expect(lumenColorScalePositions(count: 5) == [0, 0.25, 0.5, 0.75, 1])
    #expect(lumenColorScalePositions(count: 1) == nil)
    #expect(lumenColorScalePositions(count: 0) == nil)
}

@MainActor
@Test func summaryChartViewsBuildForReadyEmptyAndInvalidData() {
    let data = [LumenSummaryDatum("Search", value: 48), LumenSummaryDatum("Direct", value: 32), LumenSummaryDatum("Referral", value: 20)]
    _ = LumenWaffleChart(label: "Visits", data: data, total: 120).body
    _ = LumenWaffleChart(label: "Visits", data: []).body
    _ = LumenTreemap(label: "Sources", data: data).body
    _ = LumenTreemap(label: "Sources", data: [.init("A", value: -1)]).body
    _ = LumenRadarChart(label: "Scores", data: data, max: 50).body
    _ = LumenRadarChart(label: "Scores", data: []).body
    _ = LumenSlopeChart(label: "Weekly", data: [.init("Search", before: 38, after: nil)]).body
    _ = LumenDataLegend(label: "Visits", items: [.init("A", value: 1), .init("B", text: "High"), .init("", value: 2)], orientation: .horizontal).body
    _ = LumenColorScale(label: "Load", stops: [.init("Low", tone: .success), .init("High", color: .red)]).body
    _ = LumenColorScale(label: "Load", stops: []).body
    _ = LumenGaugeChart(label: "Storage used", value: 64).body
    _ = LumenProgressRing(label: "Completed", value: 18, max: 24).body
    _ = LumenProgressRing(label: "Completed", value: 18, max: -1).body
    _ = LumenMetricComparisonCard(label: "Reviews", value: 18, previous: 14, previousLabel: "Last week", better: .higher).body
    _ = LumenMetricComparisonCard(label: "Reviews", value: 14, previous: 14, previousLabel: "Last week").body
}
