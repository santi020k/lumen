#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

@Test func imageComparisonDividerMatchesTheWebHandle() {
    // `.ui-image-comparison__divider`: a 2px surface line outlined by 1px of 20% ink, and a 2.25rem handle.
    #expect(LumenImageComparisonMetrics.dividerWidth == 2)
    #expect(LumenImageComparisonMetrics.dividerOutline == 1)
    #expect(LumenImageComparisonMetrics.dividerOutlineOpacity == 0.2)
    #expect(LumenImageComparisonMetrics.handleSize == 36)
    #expect(LumenImageComparisonMetrics.handleGlyphSize == 16)
    #expect(LumenImageComparisonMetrics.handleSize >= LumenImageComparisonMetrics.handleGlyphSize * 2)
}

@MainActor @Test func imageComparisonRevealAndAlternateModesRender() {
    _ = LumenImageComparisonDivider().body
    for mode in LumenImageComparisonMode.allCases {
        _ = LumenImageComparison("Compare the landscape treatment", value: .constant(0.5), beforeLabel: "Original",
                                 afterLabel: "Color adjusted", aspectRatio: 1.5, mode: mode) {
            Color.gray
        } after: {
            Color.purple
        }.body
    }
}

@Test func imageComparisonDragFollowsTheDisplayedDivider() {
    // After fills from the leading edge: left in left-to-right, right in right-to-left layouts.
    #expect(LumenImageComparisonMetrics.position(atX: 75, width: 300, rightToLeft: false) == 0.25)
    #expect(LumenImageComparisonMetrics.position(atX: 75, width: 300, rightToLeft: true) == 0.75)
    #expect(LumenImageComparisonMetrics.position(atX: -40, width: 300, rightToLeft: false) == 0)
    #expect(LumenImageComparisonMetrics.position(atX: 900, width: 300, rightToLeft: false) == 1)
    #expect(LumenImageComparisonMetrics.position(atX: .nan, width: 300, rightToLeft: false) == 0.5)
    #expect(LumenImageComparisonMetrics.position(atX: 10, width: 0, rightToLeft: false) == 0.5)
    for rightToLeft in [false, true] {
        for position in [0.0, 0.3, 1.0] {
            let x = LumenImageComparisonMetrics.dividerX(position: position, width: 200, rightToLeft: rightToLeft)
            #expect(abs(LumenImageComparisonMetrics.position(atX: x, width: 200, rightToLeft: rightToLeft) - position) < 1e-9)
        }
    }
}

@Test func imageComparisonPositionClampsUncontrolledValues() {
    #expect(LumenImageComparisonMetrics.position(value: -1) == 0)
    #expect(LumenImageComparisonMetrics.position(value: 3) == 1)
    #expect(LumenImageComparisonMetrics.position(value: .infinity) == 0.5)
    #expect(LumenImageComparisonMetrics.position(value: 0.4) == 0.4)
    #expect(LumenImageComparisonMetrics.adjustmentStep == 0.05)
}

@MainActor @Test func imageComparisonPhotoEditorOptionsRender() {
    for stage in LumenImageComparisonStage.allCases {
        for placement in LumenImageComparisonLabelPlacement.allCases {
            for handle in LumenImageComparisonHandle.allCases {
                for mode in LumenImageComparisonMode.allCases {
                    _ = LumenImageComparison("Compare the edit", value: .constant(0.5), mode: mode) {
                        Color.gray
                    } after: {
                        Color.purple
                    }
                    .stage(stage)
                    .labelPlacement(placement)
                    .revealHandle(handle)
                    .onEditingChanged { _ in }
                    .onEditingCompleted { _, _ in }
                    .environment(\.layoutDirection, .rightToLeft)
                }
            }
        }
    }
    #expect(LumenImageComparisonStage.fullBleed.rawValue == "full-bleed")
}
#endif
