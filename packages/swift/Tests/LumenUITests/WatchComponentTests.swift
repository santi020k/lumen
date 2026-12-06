import SwiftUI
import Testing
@testable import LumenUI

@Test func watchProgressValuesClampAndRejectInvalidInput() {
    #expect(LumenWatchProgressValue.resolve(12, maximum: 10) == .init(maximum: 10, value: 10))
    #expect(LumenWatchProgressValue.resolve(-2, maximum: 10) == .init(maximum: 10, value: 0))
    #expect(LumenWatchProgressValue.resolve(.nan, maximum: .infinity) == .init(maximum: 1, value: 0))
    #expect(LumenWatchProgressValue.resolve(2.5, maximum: 10).accessibilityPercentage == 25)
}

@Test func watchActionMetricsPreserveUsableBounds() {
    #expect(LumenWatchActionMetrics.resolve(dimension: 20, ringWidth: 1) == .init(dimension: 44, ringWidth: 2))
    #expect(LumenWatchActionMetrics.resolve(dimension: 120, ringWidth: 4) == .init(dimension: 120, ringWidth: 4))
    #expect(
        LumenWatchActionMetrics.resolve(dimension: .infinity, ringWidth: .nan)
            == .init(dimension: 120, ringWidth: 4)
    )
}

@Test func watchTonesUseCanonicalSemanticColors() {
    #expect(lumenWatchColor(LumenColors.light, tone: .brand) == LumenColors.light.brandSolid)
    #expect(lumenWatchColor(LumenColors.dark, tone: .danger) == LumenColors.dark.danger)
    #expect(lumenWatchColor(LumenColors.dark, tone: .neutral) == LumenColors.dark.inkMuted)
}

@Test func watchActionCannotActivateWhileLoadingOrDisabled() {
    for enabled in [false, true] {
        for loading in [false, true] {
            let state = LumenWatchActionState(enabled: enabled, loading: loading)
            var activations = 0
            state.perform { activations += 1 }

            #expect(activations == (enabled && !loading ? 1 : 0))
            #expect(state.showsLoading == (enabled && loading))
        }
    }
}

@Test func watchActionReturnsToInteractiveStateAfterLoading() {
    var activations = 0
    LumenWatchActionState(enabled: true, loading: true).perform { activations += 1 }
    LumenWatchActionState(enabled: true, loading: false).perform { activations += 1 }
    #expect(activations == 1)
}

@Test func watchProgressFractionsStayFiniteAtNumericBoundaries() {
    for value in [Double.nan, .infinity, -.infinity, -1, 0, .leastNormalMagnitude, .greatestFiniteMagnitude] {
        for maximum in [Double.nan, .infinity, -.infinity, -1, 0, .leastNormalMagnitude, .greatestFiniteMagnitude] {
            let progress = LumenWatchProgressValue.resolve(value, maximum: maximum)
            #expect(progress.fraction.isFinite)
            #expect((0...1).contains(progress.fraction))
            #expect((0...100).contains(progress.accessibilityPercentage))
        }
    }
}

@Test func watchActionDimensionsHaveUpperBoundsAsWellAsTouchMinimums() {
    #expect(LumenWatchActionMetrics.resolve(dimension: 400, ringWidth: 40) == .init(dimension: 180, ringWidth: 12))
    #expect(LumenWatchActionMetrics.resolve(dimension: -1, ringWidth: -1) == .init(dimension: 44, ringWidth: 2))
}

@Test func watchActionToneForegroundsRemainReadableAcrossSchemesAndThemes() throws {
    let themes: [LumenTheme] = [.light, .dark, LumenTheme(.paper, scheme: .light),
                               LumenTheme(.paper, scheme: .dark), LumenTheme(.classic, scheme: .light),
                               LumenTheme(.classic, scheme: .dark), LumenTheme(.santi020k, scheme: .light),
                               LumenTheme(.santi020k, scheme: .dark)]
    let tones: [LumenWatchTone] = [.accent, .brand, .danger, .neutral, .success, .warning]

    for theme in themes {
        for tone in tones {
            let palette = LumenWatchActionPalette.resolve(theme: theme, tone: tone, enabled: true)
            let fill = try watchRelativeLuminance(palette.fill)
            let text = try watchRelativeLuminance(palette.foreground)
            #expect((max(fill, text) + 0.05) / (min(fill, text) + 0.05) >= 4.5)
        }
    }
}

@Test func watchDisabledActionsAndNeutralMetricsKeepSemanticSurfaces() {
    for theme in [LumenTheme.light, .dark] {
        let disabled = LumenWatchActionPalette.resolve(theme: theme, tone: .danger, enabled: false)
        #expect(disabled.fill == theme.colors.surfaceStrong)
        #expect(disabled.foreground == theme.colors.inkMuted)
        #expect(lumenWatchTextColor(theme, tone: .neutral) == theme.colors.ink)
        #expect(lumenWatchTextColor(theme, tone: .warning) == theme.colors.ink)
    }
}

private func watchRelativeLuminance(_ color: Color) throws -> Double {
    let space = try #require(CGColorSpace(name: CGColorSpace.sRGB))
    let resolved = try #require(color.cgColor?.converted(to: space, intent: .defaultIntent, options: nil))
    let channels = try #require(resolved.components)
    try #require(channels.count >= 3)
    func linear(_ channel: CGFloat) -> Double {
        let value = Double(channel)
        return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
    }
    return linear(channels[0]) * 0.2126 + linear(channels[1]) * 0.7152 + linear(channels[2]) * 0.0722
}


@Test func watchStatusCatalogIconsMatchTheCaptionSize() {
    #expect(LumenWatchStatusMetrics.iconSize == 14)
}

#if os(watchOS)
@Test @MainActor func watchStatusAcceptsCatalogAndSystemIcons() {
    _ = LumenWatchStatus("Phone connected", icon: .check, tone: .success).body
    _ = LumenWatchStatus("Phone unavailable", icon: .unplug, tone: .warning).body
    _ = LumenWatchStatus("Phone connected", systemName: "checkmark", tone: .success).body
    _ = LumenWatchStatus("Ready").body
}
#endif
