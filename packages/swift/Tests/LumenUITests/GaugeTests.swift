import CoreGraphics
import Testing
@testable import LumenUI

@Test func segmentedGaugeRetainsPartialFillAndGaps() {
    let arcs = lumenGaugeArcs(fraction: 0.5, segments: 5)
    #expect(arcs.count == 5)
    #expect(arcs[0].filledEnd == arcs[0].end)
    #expect(arcs[2].filledEnd == 0.5)
    #expect(arcs[3].filledEnd == arcs[3].start)
    #expect(arcs[1].start > arcs[0].end)
}

@Test func gaugeRejectsInvalidCountsAndClampsValues() {
    for count in [nil, -1, 0, 1, 25] as [Int?] {
        #expect(lumenGaugeArcs(fraction: 0.5, segments: count) == [.init(start: 0, end: 1, filledEnd: 0.5)])
    }
    #expect(lumenGaugeArcs(fraction: .nan, segments: 24).allSatisfy { $0.filledEnd == $0.start })
    #expect(lumenGaugeArcs(fraction: -1, segments: 2).allSatisfy { $0.filledEnd == $0.start })
    #expect(lumenGaugeArcs(fraction: 2, segments: 24).allSatisfy { $0.filledEnd == $0.end })
}

@Test func gaugeSizesScaleWithTheRing() {
    #expect(LumenGaugeSize.compact.diameter == 72)
    #expect(LumenGaugeSize.standard.stroke == 10)
    let doubledCompactStroke: CGFloat = 2 * LumenGaugeSize.compact.stroke
    #expect(LumenGaugeSize.large.stroke == doubledCompactStroke)
    #expect(lumenGaugeArcs(fraction: 8.5 / 10, segments: nil).first?.filledEnd == 0.85)
}
