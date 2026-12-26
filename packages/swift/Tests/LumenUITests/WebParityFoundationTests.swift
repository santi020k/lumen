import SwiftUI
import Testing
@testable import LumenUI

/// The 8-bit sRGB channels a color resolves to.
private func rgb(_ color: Color) throws -> [Int] {
    let value = try #require(LumenRGB(color))
    return [value.red, value.green, value.blue].map { Int($0.rounded()) }
}

private func srgb(_ red: Double, _ green: Double, _ blue: Double) -> Color {
    Color(.sRGB, red: red / 255, green: green / 255, blue: blue / 255, opacity: 1)
}

// MARK: - Color mix

@Test func colorMixMatchesCssColorMixWithRoundedChannels() throws {
    let red = srgb(255, 0, 0)
    let blue = srgb(0, 0, 255)
    // 255 × 0.25 = 63.75 and 255 × 0.75 = 191.25 round to the nearest byte.
    #expect(try rgb(lumenColorMix(red, 0.25, blue)) == [64, 0, 191])
    // An exact half rounds away from zero, as 8-bit CSS renderers do.
    #expect(try rgb(lumenColorMix(srgb(255, 255, 255), 0.5, srgb(0, 0, 0))) == [128, 128, 128])
    // Weights clamp to the 0...1 range, and a non-finite weight keeps the second color.
    #expect(try rgb(lumenColorMix(red, 1.5, blue)) == [255, 0, 0])
    #expect(try rgb(lumenColorMix(red, -1, blue)) == [0, 0, 255])
    #expect(try rgb(lumenColorMix(red, .nan, blue)) == [0, 0, 255])
}

@Test func colorMixReturnsOpaqueColorsEvenFromTranslucentInputs() throws {
    let mixed = lumenColorMix(Color(.sRGB, red: 1, green: 0, blue: 0, opacity: 0.4), 0.5, srgb(0, 0, 255))
    #expect(try #require(LumenRGB(mixed)).alpha == 1)
    #expect(LumenRGB.mix(LumenRGB(red: 10, green: 20, blue: 30, alpha: 0.2), 0.5,
                         LumenRGB(red: 30, green: 40, blue: 50, alpha: 0.6)).alpha == 1)
}

@Test func colorMixResolvesThemeTokensExactly() throws {
    let light = LumenTheme.light.colors
    let dark = LumenTheme.dark.colors
    // color-mix(in srgb, danger 70%, line): the resting invalid field border.
    #expect(try rgb(lumenColorMix(light.danger, LumenColorMix.invalidBorder, light.line)) == [195, 91, 88])
    #expect(try rgb(lumenColorMix(dark.danger, LumenColorMix.invalidBorder, dark.line)) == [190, 102, 98])
}

// MARK: - Depth

@Test func defaultThemesDrawTheSharedShadowTokensForTheirScheme() throws {
    let lightSmall = try #require(LumenTheme.light.depthShadow(.sm))
    #expect(lightSmall == LumenResolvedShadow(LumenShadows.light.sm))
    #expect(lightSmall.radius == 1)
    #expect(lightSmall.y == 1)
    #expect(lightSmall.opacity == 0.05)
    #expect(lightSmall.color == LumenShadows.light.sm.color)

    let darkLarge = try #require(LumenTheme.dark.depthShadow(.lg))
    #expect(darkLarge == LumenResolvedShadow(LumenShadows.dark.lg))
    #expect(darkLarge.radius == 22)
    #expect(darkLarge.y == 18)
    #expect(darkLarge.opacity == 0.48)

    #expect(LumenTheme.light.depthShadow(.md) == LumenResolvedShadow(LumenShadows.light.md))
    #expect(LumenTheme.dark.depthShadow(.sm) == LumenResolvedShadow(LumenShadows.dark.sm))
    // Default cards use the same small token.
    #expect(LumenTheme.light.cardShadow(.sm) == LumenTheme.light.depthShadow(.sm))
}

@Test func flatAppearancesAndOutlineThemesDrawNoBlur() {
    #expect(LumenTheme(colors: LumenColors.light, scheme: .light, appearance: LumenAppearance(elevationScale: 0)).depthShadow(.sm) == nil)
    let half = LumenTheme(colors: LumenColors.light, scheme: .light, appearance: LumenAppearance(elevationScale: 0.5))
    #expect(half.depthShadow(.md)?.opacity == LumenShadows.light.md.opacity * 0.5)
    for scheme in [LumenColorScheme.light, .dark] {
        #expect(LumenTheme(.voltage, scheme: scheme).depthShadow(.sm) == nil)
        #expect(LumenTheme(.signal, scheme: scheme).depthShadow(.lg) == nil)
        #expect(LumenTheme(.voltage, scheme: scheme).cardShadow(.sm) == nil)
        #expect(LumenTheme(.studio, scheme: scheme).depthShadow(.sm) == nil)
        #expect(LumenTheme(.studio, scheme: scheme).cardShadow(.sm) == nil)
    }
}

@Test func softCardsTintWithTheBrandOnlyInLightSchemes() throws {
    let light = LumenTheme(.luminous, scheme: .light)
    let lightCard = try #require(light.cardShadow(.sm))
    #expect(lightCard.color == light.colors.brandSolid)
    #expect(lightCard.radius == 12)
    // A dark solid brand is near-white, so dark soft cards use the shared dark token instead of glowing.
    let dark = LumenTheme(.luminous, scheme: .dark)
    #expect(dark.cardShadow(.sm) == LumenResolvedShadow(LumenShadows.dark.sm))
    #expect(dark.cardShadow(.sm)?.color != dark.colors.brandSolid)
    // Soft controls use the shared token in both schemes.
    #expect(light.depthShadow(.sm) == LumenResolvedShadow(LumenShadows.light.sm))
}

// MARK: - Cards

@Test func defaultCardBordersMixTheLineTowardTheSurface() throws {
    let light = LumenTheme.light
    #expect(try rgb(light.cardBorder(increasedContrast: false)) == [228, 228, 232])
    #expect(light.cardBorder(increasedContrast: true) == light.colors.line)
    #expect(try rgb(LumenTheme(.paper, scheme: .light).cardBorder(increasedContrast: false))
        == rgb(lumenColorMix(LumenTheme(.paper, scheme: .light).colors.line, 0.55,
                             LumenTheme(.paper, scheme: .light).colors.surface)))
    // Themes with their own elevation keep the full line.
    for definition in [LumenNamedTheme.luminous, .voltage, .signal, .studio, .mono, .aura, .dots] {
        let theme = LumenTheme(definition, scheme: .light)
        #expect(theme.cardBorder(increasedContrast: false) == theme.colors.line)
    }
}

@Test func cardPressScaleFollowsIntensityAndReduceMotion() {
    for intensity in LumenMotionIntensity.allCases {
        #expect(LumenCardSurface.scale(pressed: true, reduceMotion: false, intensity: intensity)
            == (1 + intensity.pressScale) / 2)
        #expect(LumenCardSurface.scale(pressed: true, reduceMotion: true, intensity: intensity) == 1)
        #expect(LumenCardSurface.scale(pressed: false, reduceMotion: false, intensity: intensity) == 1)
    }
}

@Test func cardVariantsResolveOpaqueSurfaces() throws {
    let theme = LumenTheme.light
    let standard = LumenCardSurface.resolve(theme: theme, variant: .default, increasedContrast: false)
    #expect(standard.fill == theme.colors.surface)
    #expect(try rgb(standard.border) == [228, 228, 232])
    let muted = LumenCardSurface.resolve(theme: theme, variant: .muted, increasedContrast: false)
    #expect(muted.fill == theme.colors.surfaceMuted)
    #expect(muted.border == Color.clear)
    #expect(LumenCardSurface.resolve(theme: theme, variant: .muted, increasedContrast: true).border == theme.colors.line)
    let danger = LumenCardSurface.resolve(theme: theme, variant: .destructive, increasedContrast: false)
    #expect(try rgb(danger.fill) == [251, 242, 242])
    #expect(try rgb(danger.border) == [202, 166, 170])
}

// MARK: - Tone surfaces

@Test func toneSurfacesMixIntoTheSurfaceAndLine() throws {
    let light = LumenTheme.light
    let dark = LumenTheme.dark
    #expect(try rgb(light.toneSurface(.danger).fill) == [251, 242, 242])
    #expect(try rgb(light.toneSurface(.danger).border) == [202, 166, 170])
    #expect(try rgb(light.toneSurface(.success).fill) == [241, 246, 244])
    #expect(try rgb(light.toneSurface(.success).border) == [162, 183, 180])
    #expect(try rgb(light.toneSurface(.warning).fill) == [248, 243, 235])
    #expect(try rgb(light.toneSurface(.warning).border) == [195, 174, 152])
    #expect(try rgb(dark.toneSurface(.success).fill) == [29, 35, 38])
    #expect(try rgb(dark.toneSurface(.success).border) == [76, 102, 97])
    #expect(try rgb(dark.toneSurface(.danger).border) == [112, 82, 87])
    // Accent has no token of its own and shares the danger weights.
    #expect(try rgb(light.toneSurface(.accent).fill) == [246, 242, 252])
    #expect(try #require(LumenRGB(light.toneSurface(.warning).fill)).alpha == 1)
}

@Test func statusSurfacesKeepDepthOnlyWhereTheWebDoes() throws {
    let theme = LumenTheme.light
    let neutral = LumenStatusSurface.resolve(theme: theme, role: nil)
    #expect(neutral.fill == theme.colors.surface)
    #expect(neutral.border == theme.colors.line)
    #expect(neutral.shadow == theme.depthShadow(.sm))
    // Tone alerts drop the shadow; floating toasts keep the large one for every tone.
    #expect(LumenStatusSurface.resolve(theme: theme, role: .danger).shadow == nil)
    let toast = LumenStatusSurface.resolve(theme: theme, role: .warning, depth: .lg, tonedDepth: true)
    #expect(toast.shadow == theme.depthShadow(.lg))
    #expect(try rgb(toast.fill) == [248, 243, 235])
    // Banners stay flat.
    #expect(LumenStatusSurface.resolve(theme: theme, role: nil, depth: nil).shadow == nil)
    #expect(LumenBannerVariant.default.toneRole == nil)
    #expect(LumenBannerVariant.destructive.toneRole == .danger)
    #expect(LumenMetricTone.brand.toneRole == .brand)
}

@Test func badgesUseOpaqueTonesWithReadableText() throws {
    let theme = LumenTheme.light
    let neutral = LumenBadgePalette.resolve(theme: theme, tone: .neutral)
    #expect(neutral == LumenBadgePalette(fill: theme.colors.surfaceMuted, border: theme.colors.line,
                                         foreground: theme.colors.inkSoft))
    let danger = LumenBadgePalette.resolve(theme: theme, tone: .danger)
    #expect(try rgb(danger.fill) == [251, 242, 242])
    #expect(danger.foreground == theme.colors.danger)
    #expect(try rgb(LumenBadgePalette.resolve(theme: theme, tone: .success).foreground) == [26, 82, 61])
    #expect(LumenBadgePalette.resolve(theme: theme, tone: .warning).foreground == theme.colors.ink)
    // A named theme's status text override still wins.
    let site = LumenTheme(.santi020k, scheme: .light)
    #expect(LumenBadgePalette.resolve(theme: site, tone: .success).foreground == site.statusText(site.colors.success))
}

// MARK: - Fields

@Test func fieldChromeRestsOnTheSmallShadow() {
    let theme = LumenTheme.light
    let rest = LumenFieldChrome.resolve(theme: theme, focused: false, invalid: false, readOnly: false, disabled: false)
    #expect(rest.background == theme.colors.surface)
    #expect(rest.border == theme.colors.line)
    #expect(rest.borderWidth == 1)
    #expect(rest.haloColor == nil)
    #expect(rest.foreground == theme.colors.ink)
    #expect(rest.shadow == theme.depthShadow(.sm))
}

@Test func focusedFieldsDrawABrandEdgeAndHalo() {
    let theme = LumenTheme.light
    let focused = LumenFieldChrome.resolve(theme: theme, focused: true, invalid: false, readOnly: false, disabled: false)
    #expect(focused.border == theme.colors.brand)
    #expect(focused.borderWidth == LumenControlMetrics.focusRingWidth)
    #expect(focused.haloColor == theme.colors.brand)
    #expect(focused.shadow == nil)
    #expect(LumenControlMetrics.focusHaloWidth == 3)
    #expect(LumenControlMetrics.focusHaloOpacity == 0.18)
}

@Test func invalidFieldsMixDangerAtRestAndRingInDangerWhenFocused() throws {
    let theme = LumenTheme.light
    let rest = LumenFieldChrome.resolve(theme: theme, focused: false, invalid: true, readOnly: false, disabled: false)
    #expect(try rgb(rest.border) == [195, 91, 88])
    #expect(rest.borderWidth == 1)
    #expect(rest.haloColor == nil)
    let focused = LumenFieldChrome.resolve(theme: theme, focused: true, invalid: true, readOnly: false, disabled: false)
    #expect(focused.border == theme.colors.danger)
    #expect(focused.borderWidth == 2)
    #expect(focused.haloColor == theme.colors.danger)
}

@Test func readOnlyAndDisabledFieldsAreQuietFilledFields() {
    let theme = LumenTheme.dark
    let readOnly = LumenFieldChrome.resolve(theme: theme, focused: false, invalid: false, readOnly: true, disabled: false)
    #expect(readOnly.background == theme.colors.surfaceMuted)
    #expect(readOnly.shadow == nil)
    #expect(readOnly.foreground == theme.colors.ink)
    let disabled = LumenFieldChrome.resolve(theme: theme, focused: true, invalid: false, readOnly: false, disabled: true)
    #expect(disabled.background == theme.colors.surfaceMuted)
    #expect(disabled.shadow == nil)
    #expect(disabled.foreground == theme.colors.inkMuted)
    // A disabled field never shows focus.
    #expect(disabled.haloColor == nil)
    #expect(disabled.border == theme.colors.line)
}

@Test func fieldChromeFollowsNamedThemeTreatments() {
    let signal = LumenTheme(.signal, scheme: .light)
    let rest = LumenFieldChrome.resolve(theme: signal, focused: false, invalid: false, readOnly: false, disabled: false)
    #expect(rest.borderWidth == 1.5)
    #expect(rest.shadow == nil)
    #expect(LumenFieldChrome.resolve(theme: signal, focused: true, invalid: false, readOnly: false, disabled: false)
        .borderWidth == 2)
}

@Test func largeFieldsStayTallerThanLargeButtons() {
    #expect(LumenFieldMetrics.minHeight(.lg, density: .regular) == 52)
    #expect(LumenFieldMetrics.minHeight(.md, density: .regular) == 44)
    #expect(LumenFieldMetrics.minHeight(.sm, density: .compact) == 28)
    #expect(LumenButtonMetrics.resolve(.lg, density: .regular).minHeight == LumenControlMetrics.lgHeight)
}

// MARK: - Buttons

@Test func disabledButtonsUseANeutralPaletteAtFullOpacity() {
    for theme in [LumenTheme.light, .dark, LumenTheme(.signal, scheme: .light)] {
        let neutral = LumenButtonPalette(background: theme.colors.surfaceMuted, border: theme.colors.line,
                                         foreground: theme.colors.inkMuted)
        for intent in [LumenButtonIntent.primary, .secondary, .danger, .success] {
            #expect(LumenButtonPalette.resolve(theme: theme, intent: intent, tone: nil, enabled: false) == neutral)
            #expect(LumenButtonPalette.resolve(theme: theme, intent: intent, tone: .danger, enabled: false) == neutral)
        }
        #expect(LumenButtonPalette.resolve(theme: theme, intent: .quiet, tone: .success, enabled: false)
            == LumenButtonPalette(background: .clear, border: .clear, foreground: theme.colors.inkMuted))
        #expect(LumenButtonPalette.shadow(theme: theme, intent: .primary, enabled: false) == nil)
    }
}

@Test func secondaryButtonsKeepTheirTintedFillWithoutALineBorder() throws {
    // The default theme tints secondary actions with brand, as its web scope sets brand-soft fill and brand text.
    let theme = LumenTheme.light
    let secondary = LumenButtonPalette.resolve(theme: theme, intent: .secondary, tone: nil)
    #expect(secondary == LumenButtonPalette(background: theme.colors.brandSoft, border: .clear,
                                            foreground: theme.colors.brand))
    // Named themes and Glass sit outside that scope and keep the base muted surface with ink text.
    for other in [LumenTheme(.paper, scheme: .light), LumenTheme(preset: .glass, scheme: .light)] {
        #expect(LumenButtonPalette.resolve(theme: other, intent: .secondary, tone: nil)
            == LumenButtonPalette(background: other.colors.surfaceMuted, border: .clear, foreground: other.colors.ink))
    }
    // Tone secondaries mix 8% of the tone into the surface and mix 55% of it into ink for text.
    let success = LumenButtonPalette.resolve(theme: theme, intent: .secondary, tone: .success)
    #expect(try rgb(success.background) == [237, 244, 241])
    #expect(success.border == Color.clear)
    #expect(try rgb(LumenButtonPalette.resolve(theme: theme, intent: .quiet, tone: .danger).foreground) == [117, 35, 34])
}

@Test func primaryButtonsSitOnTheSmallShadow() {
    #expect(LumenButtonPalette.shadow(theme: .light, intent: .primary, enabled: true) == LumenTheme.light.depthShadow(.sm))
    #expect(LumenButtonPalette.shadow(theme: .dark, intent: .primary, enabled: true) == LumenTheme.dark.depthShadow(.sm))
    #expect(LumenButtonPalette.shadow(theme: .light, intent: .secondary, enabled: true) == nil)
    #expect(LumenButtonPalette.shadow(theme: LumenTheme(.signal, scheme: .light), intent: .primary, enabled: true) == nil)
}

@MainActor @Test func parityComponentsComposeInEveryState() {
    _ = LumenTextField("Email", text: .constant(""), error: true).body
    _ = LumenTextField("Email", text: .constant("a@b.c"), size: .lg).disabled(true)
    _ = LumenBadge("Ready", tone: .success).body
    _ = LumenAlert(variant: .warning) { Text("Check the form") }.body
    _ = LumenToast("Saved", description: "All changes stored", variant: .success, onDismiss: {}).body
    _ = LumenBanner("Heads up", variant: .accent, onDismiss: {}).body
    _ = LumenStat("Revenue", value: "$12k", density: .compact, tone: .danger).body
    _ = LumenCard(variant: .muted) { Text("Group") }.body
    _ = LumenButton("Disabled", intent: .primary, disabled: true) {}.body
    #if os(iOS) || os(macOS) || os(visionOS)
    _ = LumenSearchField(text: .constant("query")).body
    _ = LumenPasswordField("Password", text: .constant("synthetic-fixture"), errorMessage: "Too short").body
    #endif
}
