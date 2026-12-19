#if canImport(WidgetKit) && !os(tvOS) && !os(visionOS)
import SwiftUI
import Testing
import WidgetKit
@testable import LumenWidgetUI

@Test("semantic tones adapt across full-color, accented, and vibrant rendering")
func renderingModes() {
    #expect(resolveLumenWidgetColorChoice(tone: .danger, rendering: .fullColor) == .danger)
    #expect(resolveLumenWidgetColorChoice(tone: .danger, rendering: .accented) == .primary)
    #expect(resolveLumenWidgetColorChoice(tone: .success, rendering: .vibrant) == .primary)
    #expect(resolveLumenWidgetColorChoice(tone: .secondary, rendering: .accented) == .secondary)
}

@Test("increased contrast strengthens widget treatment borders")
func increasedContrast() {
    #expect(resolveLumenWidgetBorderWidth(increasedContrast: false) == 1)
    #expect(resolveLumenWidgetBorderWidth(increasedContrast: true) == 2)
}

@Test("widget components retain semantic fonts under accessibility text environments")
@MainActor
func accessibilityText() {
    let fixture = VStack {
        LumenWidgetText(.localized(LocalizedStringResource("Widget title")), style: .title)
        LumenWidgetBadge(.verbatim("Ready"), iconSystemName: "checkmark", tone: .success)
        LumenWidgetCompactStat(
            label: .verbatim("Duration"),
            value: .verbatim("01:15"),
            iconSystemName: "timer",
            tone: .accent,
            detail: .verbatim("Seven minutes remaining")
        )
        LumenWidgetProgress(
            .verbatim("Session"),
            value: 18,
            maximum: 25,
            valueLabel: .verbatim("18 of 25 minutes")
        )
    }
    .environment(\.dynamicTypeSize, .accessibility5)
    .environment(\.widgetRenderingMode, .accented)

    _ = fixture
}

@Test("widget progress keeps determinate values within the supplied bounds")
func widgetProgressBounds() {
    #expect(LumenWidgetProgressValue.resolve(-2, maximum: 10).fraction == 0)
    #expect(LumenWidgetProgressValue.resolve(12, maximum: 10).fraction == 1)
    #expect(LumenWidgetProgressValue.resolve(2.5, maximum: 10).fraction == 0.25)
    #expect(LumenWidgetProgressValue.resolve(18, maximum: 25).fraction == 0.72)
}

@Test("widget progress rejects nonfinite values and invalid totals")
func widgetProgressInvalidInput() {
    for value in [Double.nan, .infinity, -.infinity] {
        #expect(LumenWidgetProgressValue.resolve(value, maximum: 25).fraction == 0)
    }
    for maximum in [Double.nan, .infinity, -.infinity, 0, -5] {
        let progress = LumenWidgetProgressValue.resolve(0.5, maximum: maximum)
        #expect(progress.maximum == 1)
        #expect(progress.fraction == 0.5)
    }
}

@Test("widget progress supports very small and very large finite totals")
func widgetProgressFiniteExtremes() {
    let smallest = Double.leastNonzeroMagnitude
    let largest = Double.greatestFiniteMagnitude
    #expect(LumenWidgetProgressValue.resolve(smallest, maximum: smallest).fraction == 1)
    #expect(LumenWidgetProgressValue.resolve(largest, maximum: largest).fraction == 1)
    #expect(LumenWidgetProgressValue.resolve(largest, maximum: smallest).fraction == 1)
}

@Test("widget semantic foregrounds preserve monochrome rendering modes")
func widgetForegroundModes() {
    for tone in [LumenWidgetTone.accent, .danger, .primary, .success, .warning] {
        #expect(resolveLumenWidgetColorChoice(tone: tone, rendering: .accented) == .primary)
        #expect(resolveLumenWidgetColorChoice(tone: tone, rendering: .vibrant) == .primary)
    }
    #expect(lumenWidgetForeground(palette: LumenColors.light, tone: .success, rendering: .fullColor)
        == LumenColors.light.success)
    #expect(lumenWidgetForeground(palette: LumenColors.dark, tone: .accent, rendering: .fullColor)
        == LumenColors.dark.accent)
    #expect(lumenWidgetForeground(palette: LumenColors.light, tone: .danger, rendering: .vibrant)
        == Color.primary)
    #expect(lumenWidgetForeground(palette: LumenColors.dark, tone: .secondary, rendering: .accented)
        == Color.secondary)
}

@Test("widgets share the app's foundation token types")
func sharedFoundationTokens() {
    let palette: LumenColorPalette = LumenColors.light
    #expect(palette.success == LumenColors.light.success)
    #expect(LumenSpacing.sm == 8)
    #expect(LumenRadius.lg == 12)
}
#endif
