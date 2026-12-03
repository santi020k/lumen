import Testing
@testable import LumenUI

private let tourSteps = [LumenTourStep(id: "a", targetId: "x", title: "A", content: "First"), LumenTourStep(id: "b", targetId: "x", title: "B", content: "Disabled", disabled: true), LumenTourStep(id: "c", targetId: "z", title: "C", content: "Last")]
@Test func tourIdentityBoundsAndDisabledNavigation() {
    #expect(isLumenTourStepsValid(tourSteps))
    #expect(resolveLumenTourStep(tourSteps + tourSteps, index: 0) == nil)
    #expect(resolveLumenTourStep(tourSteps, index: -1) == nil)
    #expect(resolveLumenTourStep(tourSteps, index: 3) == nil)
    #expect(moveLumenTourStep(tourSteps, index: 0, direction: .next) == 2)
    #expect(moveLumenTourStep(tourSteps, index: 2, direction: .previous) == 0)
    #expect(moveLumenTourStep(tourSteps, index: 2, direction: .next) == nil)
    #expect(moveLumenTourStep(tourSteps, index: 1, direction: .next) == nil)
    #expect(!isLumenTourStepsValid([.init(id: " ", targetId: "x", title: "", content: "")]))
}
@Test func tourClipsHighlightsAndKeepsPanelsInViewport() {
    let layout = resolveLumenTourLayout(.init(x: -10, y: 50, width: 120, height: 44), viewport: .init(x: 0, y: 0, width: 390, height: 640))
    #expect(layout?.highlight == .init(x: 0, y: 50, width: 110, height: 44))
    #expect(layout?.panel.y == 102)
    for width in [48.0, 100, 320, 390, 900] {
        for height in [48.0, 100, 250, 640] {
            for anchor in [nil, LumenTourRect(x: 2, y: 2, width: 20, height: 20), .init(x: 0, y: 0, width: width, height: height), .init(x: 2000, y: 2000, width: 44, height: 44), .init(x: .nan, y: 0, width: 1, height: 1)] {
                let result = resolveLumenTourLayout(anchor, viewport: .init(x: 0, y: 0, width: width, height: height))
                #expect(result != nil)
                if let panel = result?.panel { #expect(panel.x >= 0 && panel.y >= 0 && panel.x + panel.width <= width && panel.y + panel.height <= height) }
            }
        }
    }
    #expect(resolveLumenTourLayout(nil, viewport: .init(x: 0, y: 0, width: .infinity, height: 640)) == nil)
}

#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

@Test func tourFittedPopoverHugsTheTargetSide() throws {
    let viewport = LumenTourRect(x: 0, y: 0, width: 390, height: 640)
    let near = try #require(resolveLumenTourLayout(.init(x: 20, y: 80, width: 160, height: 44), viewport: viewport))
    #expect(LumenTourPanelPlacement.resolve(panel: near.panel, highlight: near.highlight).alignment == .top)
    let low = try #require(resolveLumenTourLayout(.init(x: 20, y: 560, width: 160, height: 44), viewport: viewport))
    #expect(LumenTourPanelPlacement.resolve(panel: low.panel, highlight: low.highlight).alignment == .bottom)
    let missing = try #require(resolveLumenTourLayout(nil, viewport: viewport))
    #expect(LumenTourPanelPlacement.resolve(panel: missing.panel, highlight: missing.highlight).alignment == .center)
}

@Test func tourSpotlightLeavesTheTargetUndimmed() {
    let spotlight = LumenTourSpotlight.resolve(around: .init(x: 20, y: 80, width: 160, height: 44), theme: .light)
    #expect(spotlight.rect == CGRect(x: 16, y: 76, width: 168, height: 52))
    #expect(spotlight.cornerRadius == LumenTheme.light.controlRadius + LumenTourMetrics.spotlightPadding)
    let bounds = CGRect(x: 0, y: 0, width: 390, height: 640)
    let windowScrim = LumenTourScrimShape(cutout: spotlight.rect, cornerRadius: spotlight.cornerRadius,
                                          outset: LumenTourMetrics.windowOutset).path(in: bounds)
    // The even-odd hole keeps the target clear while the scrim reaches past the tour's own bounds.
    #expect(!windowScrim.contains(CGPoint(x: 100, y: 100), eoFill: true))
    #expect(windowScrim.contains(CGPoint(x: 100, y: 300), eoFill: true))
    #expect(windowScrim.contains(CGPoint(x: -100, y: -100), eoFill: true))
    let localScrim = LumenTourScrimShape(cutout: nil, cornerRadius: 0, outset: 0).path(in: bounds)
    #expect(!localScrim.contains(CGPoint(x: -100, y: -100), eoFill: true))
    #expect(localScrim.contains(CGPoint(x: 100, y: 100), eoFill: true))
}

@Test func tourAnchorsShiftIntoWindowCoordinates() {
    let anchor = LumenTourRect(x: 10, y: 20, width: 30, height: 40)
    #expect(anchor.offsetBy(dx: 5, dy: -10) == .init(x: 15, y: 10, width: 30, height: 40))
}

@MainActor @Test func tourControlledPopoverCompiles() {
    _ = LumenTour("Example tour", steps: tourSteps, anchors: ["x": .init(x: 0, y: 0, width: 44, height: 44)],
                  open: .constant(true), index: .constant(0), onFinish: { _ in }, previousLabel: "Back",
                  formatProgress: { "Step \($0 + 1) of \($1)" }) { Text("Target") }.body
}
#endif
