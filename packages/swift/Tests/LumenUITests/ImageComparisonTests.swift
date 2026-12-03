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
#endif
