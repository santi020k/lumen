#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

/// Font availability for theme resolution, injected so these tests never depend on whether a test
/// in the same process registered fonts. `LumenFontsTests` covers the real registry.
private let allFonts: @Sendable (String) -> Bool = { _ in true }
private let noFonts: @Sendable (String) -> Bool = { _ in false }

private let bundledThemes: [(LumenNamedTheme, LumenThemeTypography)] = [
    (.luminous, LumenThemeTypography(family: "Manrope", headingWeight: 700, headingTracking: -0.03)),
    (.voltage, LumenThemeTypography(family: "Inter", headingWeight: 600, headingTracking: -0.025)),
    (.signal, LumenThemeTypography(family: "Bricolage Grotesque", headingWeight: 800, headingTracking: -0.035)),
    (.classic, LumenThemeTypography(family: "Montserrat", headingWeight: 700, headingTracking: 0)),
    (.studio, LumenThemeTypography(family: "Inter", headingWeight: 600, headingTracking: -0.02)),
    (.mono, LumenThemeTypography(family: "JetBrains Mono", headingWeight: 700, headingTracking: 0)),
    (.dots, LumenThemeTypography(family: "Geist", headingWeight: 600, headingTracking: -0.02)),
    (.aura, LumenThemeTypography(family: "Geist", headingWeight: 600, headingTracking: -0.03))
]

@Test func existingNamedThemesKeepDefaultTreatments() {
    // Paper keeps the system body font; santi020k names Inter like the site and keeps the foundation headings.
    #expect(LumenNamedTheme.paper.typography == nil)
    #expect(LumenNamedTheme.santi020k.typography == LumenThemeTypography(family: "Inter"))
    for (definition, fontFamily) in [(LumenNamedTheme.santi020k, Optional("Inter")), (.paper, nil)] {
        #expect(definition.controlShape == .rounded)
        #expect(definition.elevation == nil)
        #expect(definition.borderWidth == nil)
        #expect(definition.density == .comfortable)
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(definition, scheme: scheme, fontEnabled: allFonts)
            #expect(theme.buttonRadius == theme.controlRadius)
            #expect(theme.controlBorderWidth == 1)
            #expect(theme.appearance.borderWidth == 1)
            #expect(theme.headingTracking == 0)
            #expect(theme.fontFamily == fontFamily)
            #expect(theme.visibleControlHeight(44) == 44)
        }
    }
    #expect(LumenTheme.light.elevation == nil)
    #expect(LumenTheme.light.buttonRadius == LumenRadius.sm)
    #expect(LumenTheme(preset: .glass, scheme: .light, fontEnabled: allFonts).fontFamily == "Inter")
}

@Test func newNamedThemesCarryTheirTokenTreatments() {
    for (definition, typography) in bundledThemes {
        #expect(definition.typography == typography)
    }
    #expect(LumenNamedTheme.luminous.controlShape == .pill)
    #expect(LumenNamedTheme.luminous.elevation == .soft)
    #expect(LumenNamedTheme.luminous.density == .comfortable)
    #expect(LumenNamedTheme.voltage.controlShape == .rounded)
    #expect(LumenNamedTheme.voltage.elevation == .ring)
    #expect(LumenNamedTheme.voltage.density == .compact)
    #expect(LumenNamedTheme.signal.elevation == .offset)
    #expect(LumenNamedTheme.signal.borderWidth == 1.5)
    #expect(LumenNamedTheme.classic.radii?.md == 10)
    #expect(LumenNamedTheme.classic.controlShape == .rounded)
    #expect(LumenNamedTheme.classic.elevation == nil)
    #expect(LumenNamedTheme.classic.borderWidth == nil)
    #expect(LumenNamedTheme.classic.density == .comfortable)
    #expect(LumenNamedTheme.classic.lightOnSuccess != nil)
    #expect(LumenNamedTheme.classic.darkOnSuccess != nil)
    #expect(LumenNamedTheme.studio.radii?.sm == 4)
    #expect(LumenNamedTheme.mono.radii?.sm == 0)
    #expect(LumenNamedTheme.mono.radii?.md == 0)
    #expect(LumenNamedTheme.mono.radii?.lg == 0)
    #expect(LumenNamedTheme.mono.flatCards)
    #expect(LumenNamedTheme.mono.elevation == .ring)
    #expect(LumenNamedTheme.mono.density == .compact)
    #expect(LumenNamedTheme.mono.motionIntensity == .calm)
    #expect(LumenNamedTheme.studio.radii?.md == 6)
    #expect(LumenNamedTheme.studio.radii?.lg == 8)
    #expect(LumenNamedTheme.studio.controlShape == .rounded)
    #expect(LumenNamedTheme.studio.elevation == .ring)
    #expect(LumenNamedTheme.studio.borderWidth == 1)
    #expect(LumenNamedTheme.studio.density == .compact)
    #expect(LumenNamedTheme.studio.flatCards)
    #expect(!LumenNamedTheme.voltage.flatCards)
    #expect(LumenNamedTheme.dots.controlShape == .pill)
    #expect(LumenNamedTheme.dots.elevation == .ring)
    #expect(LumenNamedTheme.dots.radii?.md == 14)
    #expect(LumenNamedTheme.dots.light.brandSolid != LumenNamedTheme.dots.dark.brandSolid)
    #expect(LumenNamedTheme.aura.radii?.sm == 8)
    #expect(LumenNamedTheme.aura.radii?.md == 12)
    #expect(LumenNamedTheme.aura.radii?.lg == 20)
    #expect(LumenNamedTheme.aura.controlShape == .rounded)
    #expect(LumenNamedTheme.aura.elevation == .glow)
    #expect(LumenNamedTheme.aura.borderWidth == 1)
    #expect(LumenNamedTheme.aura.density == .comfortable)
    #expect(!LumenNamedTheme.aura.flatCards)
    #expect(!LumenNamedTheme.aura.inkActions)
    #expect(LumenNamedTheme.aura.brandGradient?.angle == 135)

    for scheme in [LumenColorScheme.light, .dark] {
        let luminous = LumenTheme(.luminous, scheme: scheme)
        let voltage = LumenTheme(.voltage, scheme: scheme)
        let signal = LumenTheme(.signal, scheme: scheme)
        let studio = LumenTheme(.studio, scheme: scheme)
        let aura = LumenTheme(.aura, scheme: scheme)
        #expect(luminous.buttonRadius == LumenTheme.pillRadius)
        #expect(luminous.controlRadius < LumenTheme.pillRadius)
        #expect(voltage.buttonRadius == voltage.controlRadius)
        #expect(signal.controlBorderWidth == 1.5)
        #expect(signal.appearance.borderWidth == 1.5)
        #expect(luminous.controlBorderWidth == 1)
        #expect(luminous.headingTracking == -0.03)
        #expect(signal.headingTracking == -0.035)
        #expect(luminous.actionFill == luminous.colors.brandSolid)
        #expect(studio.buttonRadius == studio.controlRadius)
        #expect(studio.controlBorderWidth == 1)
        #expect(studio.headingTracking == -0.02)
        #expect(aura.buttonRadius == aura.controlRadius)
        #expect(aura.controlBorderWidth == 1)
        #expect(aura.headingTracking == -0.03)
        #expect(aura.visibleControlHeight(44) == 44)
    }
}

@Test func compactDensityTightensChromeButKeepsTouchTargets() {
    let voltage = LumenTheme(.voltage, scheme: .light)
    let studio = LumenTheme(.studio, scheme: .light)
    let luminous = LumenTheme(.luminous, scheme: .light)
    let target = LumenButtonMetrics.resolve(.md, density: .regular).minHeight
    #expect(target >= 44)
    #expect(voltage.visibleControlHeight(target) < target)
    #expect(voltage.visibleControlHeight(target) > 0)
    #expect(studio.visibleControlHeight(target) == voltage.visibleControlHeight(target))
    #expect(luminous.visibleControlHeight(target) == target)
    // Hit targets come from the density metrics, which compact themes do not change.
    #expect(LumenButtonMetrics.resolve(.md, density: .regular).minHeight == 44)
    #expect(LumenIconButtonMetrics.resolve(.md, density: .regular).touchTarget == 44)
}

@Test func headingWeightsMapToNativeFontWeights() {
    func weight(_ value: Int) -> Font.Weight {
        LumenThemeTypography(family: "Example", headingWeight: value).headingFontWeight
    }
    #expect(weight(100) == .thin)
    #expect(weight(400) == .regular)
    #expect(weight(600) == .semibold)
    #expect(weight(700) == .bold)
    #expect(weight(800) == .heavy)
    #expect(weight(900) == .black)
    #expect(weight(1000) == .black)
}

@Test func themeFamiliesWaitUntilTheyAreEnabled() {
    for scheme in [LumenColorScheme.light, .dark] {
        let system = LumenTheme(.signal, scheme: scheme, fontEnabled: noFonts)
        #expect(system.fontFamily == nil)
        #expect(system.textStyles.body == LumenTextStyles().body)
        #expect(system.textStyles.title == .title2.weight(.heavy))
        #expect(system.font(.callout, weight: .bold) == Font.system(.callout).weight(.bold))

        let enabled = LumenTheme(.signal, scheme: scheme, fontEnabled: { $0 == "Bricolage Grotesque" })
        #expect(enabled.fontFamily == "Bricolage Grotesque")
        #expect(enabled.textStyles.title != system.textStyles.title)
        #expect(enabled.textStyles.body != system.textStyles.body)
        // Another theme's family stays off.
        #expect(LumenTheme(.aura, scheme: scheme, fontEnabled: { $0 == "Bricolage Grotesque" }).fontFamily == nil)
    }
}

@Test func theRegistryOnlyEnablesInstalledFamilies() {
    #expect(!LumenFontRegistry.enable(family: "Lumen Missing Family"))
    #expect(!LumenFontRegistry.isEnabled(family: "Lumen Missing Family"))
}

@Test func unregisteredFamiliesFallBackToSystemFonts() {
    let missing = LumenThemeTypography(family: "Lumen Missing Family", headingWeight: 800, headingTracking: -0.02)
    let definition = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark, typography: missing)
    let theme = LumenTheme(definition, scheme: .light)
    #expect(theme.fontFamily == nil)
    #expect(theme.textStyles.title == .title2.weight(.heavy))
    #expect(theme.textStyles.body == LumenTextStyles().body)
    #expect(theme.headingTracking == -0.02)
}

@Test func headingsResolveSeparatelyAndRetainTheirFamilyWhenContrastChanges() {
    let pair = LumenThemeTypography(family: "Body", headingFamily: "Display")
    let definition = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark, typography: pair)
    let theme = LumenTheme(definition, scheme: .light, fontEnabled: { _ in true })
    #expect(theme.family(for: .body) == "Body")
    #expect(theme.family(for: .headline) == "Display")
    #expect(theme.increasingContrast().family(for: .title3) == "Display")
    let body = LumenTheme(definition, scheme: .light, fontEnabled: { $0 == "Body" })
    #expect(body.family(for: .title2) == "Body")
    let heading = LumenTheme(definition, scheme: .light, fontEnabled: { $0 == "Display" })
    #expect(heading.family(for: .body) == nil)
    #expect(heading.family(for: .title2) == "Display")
}

@Test func paletteDerivationRetainsTreatments() {
    let derived = LumenNamedTheme.signal.overridingColors { colors, _ in colors.overriding(accent: .teal) }
    #expect(derived.typography == LumenNamedTheme.signal.typography)
    #expect(derived.controlShape == LumenNamedTheme.signal.controlShape)
    #expect(derived.elevation == .offset)
    #expect(derived.borderWidth == 1.5)
    #expect(derived.density == LumenNamedTheme.signal.density)
    #expect(LumenTheme(derived, scheme: .dark).colors.accent == .teal)

    // The brand gradient stays with its brand: an accent change keeps it, a new solid brand drops it.
    let accented = LumenNamedTheme.aura.overridingColors { colors, _ in colors.overriding(accent: .teal) }
    #expect(accented.brandGradient == LumenNamedTheme.aura.brandGradient)
    #expect(accented.elevation == .glow)
    let newBrand = LumenNamedTheme.aura.overridingColors { colors, _ in colors.overriding(brandSolid: .teal) }
    #expect(newBrand.brandGradient == nil)
    #expect(newBrand.elevation == .glow)
    #expect(newBrand.typography == LumenNamedTheme.aura.typography)
    let teal = LumenBrandGradient(angle: 90, light: [.teal, .blue], dark: [.mint, .cyan])
    #expect(newBrand.overridingBrandGradient(teal).brandGradient == teal)
    #expect(newBrand.overridingBrandGradient(teal).elevation == .glow)
    #expect(LumenNamedTheme.aura.overridingBrandGradient(nil).brandGradient == nil)
    #expect(LumenNamedTheme.signal.overridingBrandGradient(teal).elevation == .offset)
}

@MainActor @Test func treatedComponentsRenderInEveryNewTheme() {
    for definition in [LumenNamedTheme.luminous, .voltage, .signal, .studio, .mono, .aura, .dots] {
        for scheme in [LumenColorScheme.light, .dark] {
            let content = VStack {
                LumenText("Heading", variant: .title)
                LumenCard { LumenText("Body") }
                Button("Save") {}.buttonStyle(LumenButtonStyle(intent: .primary))
                Button("Cancel") {}.buttonStyle(LumenButtonStyle(intent: .quiet))
                LumenBadge("New", variant: .solid)
                LumenProgress(value: 60, label: "Upload")
            }
            .frame(width: 240)
            .lumenThemeScope(definition, scheme: scheme)
            let renderer = ImageRenderer(content: content)
            #expect(renderer.cgImage != nil)
        }
    }
}

@Test func bundledTextStylesCarryExplicitWeights() {
    for (definition, typography) in bundledThemes {
        let theme = LumenTheme(definition, scheme: .light, fontEnabled: allFonts)
        let family = typography.family
        #expect(theme.textStyles.body == lumenCustomFont(family, .body, weight: .regular))
        #expect(theme.textStyles.caption == lumenCustomFont(family, .caption, weight: .regular))
        #expect(theme.textStyles.label == lumenCustomFont(family, .callout, weight: .semibold))
        #expect(theme.textStyles.title == lumenCustomFont(family, .title2, weight: typography.headingFontWeight))
        // A bare custom font would inherit the variable font's default instance.
        let bare = Font.custom(family, size: lumenBasePointSize(.body), relativeTo: .body)
        #expect(theme.textStyles.body != bare)
        #expect(theme.font(.callout, weight: .bold) == lumenCustomFont(family, .callout, weight: .bold))
    }
}

@Test func defaultFoundationUsesInterOnlyOnceEnabled() {
    let system = LumenTheme(preset: .default, scheme: .light, fontEnabled: noFonts)
    #expect(system.fontFamily == nil)
    #expect(system.textStyles.body == LumenTextStyles().body)
    #expect(LumenTheme(preset: .default, scheme: .dark, fontEnabled: allFonts).fontFamily == "Inter")
    // Glass shares the foundation font, as on the web.
    #expect(LumenTheme(preset: .glass, scheme: .light, fontEnabled: allFonts).fontFamily == "Inter")
    let glass = LumenTheme(preset: .glass, scheme: .dark, fontEnabled: allFonts).textStyles
    let foundation = LumenTheme(preset: .default, scheme: .dark, fontEnabled: allFonts).textStyles
    #expect(glass.title == foundation.title)
    #expect(glass.body == foundation.body)
    let custom = LumenTextStyles(body: .system(.body, design: .monospaced))
    #expect(LumenTheme(preset: .default, scheme: .light, textStyles: custom, fontEnabled: allFonts).textStyles.body
        == custom.body)
}

@Test func classicKeepsItsHistoricalFoundation() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.classic, scheme: scheme, fontEnabled: allFonts)
        #expect(theme.fontFamily == "Montserrat")
        #expect(theme.controlRadius == 6)
        #expect(theme.actionFill == theme.colors.brandSolid)
        #expect(theme.chartColors.series1 == theme.colors.brand)
    }
}

@Test func studioPairsInkActionsWithOneBlueOnFlatCompactSurfaces() throws {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.studio, scheme: scheme, fontEnabled: allFonts)
        #expect(theme.fontFamily == "Inter")
        #expect(theme.controlRadius == 4)
        #expect([theme.surfaceRadius(.sm), theme.surfaceRadius(.md), theme.surfaceRadius(.lg)] == [4, 6, 8])
        #expect(theme.visibleControlHeight(44) < 44)

        // Neutrals are pure grays.
        let colors = theme.colors
        for neutral in [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong,
                        colors.line, colors.ink, colors.inkSoft, colors.inkMuted] {
            let channels = try #require(LumenRGB(neutral))
            #expect(channels.red == channels.green && channels.green == channels.blue)
        }

        // Primary actions are ink; one blue carries links, selection and the first chart series.
        #expect(theme.actionFill == colors.ink)
        #expect(theme.actionForeground == colors.onBrand)
        #expect(theme.linkForeground == colors.brand)
        #expect(colors.brand != colors.ink)
        #expect(theme.chartColors.series1 == colors.brand)

        // A separate violet accent leads the second chart series.
        #expect(colors.accent != colors.brand)
        #expect(theme.chartColors.series2 == colors.accent)
        #expect(theme.chartColors.series2 != theme.chartColors.series1)
        let accent = try #require(LumenRGB(colors.accent))
        let brand = try #require(LumenRGB(colors.brand))
        #expect(accent.blue > accent.red && accent.red > accent.green, "Violet: blue leads and red exceeds green")
        #expect(brand.blue > brand.green && brand.green > brand.red, "Blue: green exceeds red")

        // Flat cards keep the full line and no shadow; ring elevation draws no blur.
        #expect(theme.elevation == .ring)
        #expect(theme.cardShadow(.sm) == nil)
        #expect(theme.cardBorder(increasedContrast: false) == colors.line)
        #expect(theme.depthShadow(.lg) == nil)

        // Color overrides keep the flat, compact treatment.
        let derived = LumenTheme(LumenNamedTheme.studio.overridingColors { palette, _ in palette }, scheme: scheme)
        #expect(derived.cardShadow(.sm) == nil)
        #expect(derived.cardBorder(increasedContrast: false) == derived.colors.line)
        #expect(derived.visibleControlHeight(44) == theme.visibleControlHeight(44))
    }
}

private func auraContrast(_ first: Color, _ second: Color) throws -> Double {
    func luminance(_ color: Color) throws -> Double {
        let rgb = try #require(LumenRGB(color))
        let channels = [rgb.red, rgb.green, rgb.blue].map { channel in
            let value = channel / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    let a = try luminance(first)
    let b = try luminance(second)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)
}

@Test func auraPairsGeistAndGlowWithAReadableBrandGradient() throws {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.aura, scheme: scheme, fontEnabled: allFonts)
        let colors = theme.colors
        #expect(theme.fontFamily == "Geist")
        #expect(theme.controlRadius == 8)
        #expect([theme.surfaceRadius(.sm), theme.surfaceRadius(.md), theme.surfaceRadius(.lg)] == [8, 12, 20])

        // Primary actions keep brandSolid and its label; the gradient's middle stop is that solid brand.
        #expect(theme.actionFill == colors.brandSolid)
        #expect(theme.actionForeground == colors.onBrand)
        let gradient = try #require(theme.brandGradient)
        #expect(gradient.angle == 135)
        #expect(gradient.stops == LumenNamedTheme.aura.brandGradient?.stops(for: scheme))
        #expect(gradient.stops.count == 3)
        #expect(gradient.stops[1] == colors.brandSolid)
        for stop in gradient.stops {
            #expect(try auraContrast(colors.onBrand, stop) >= 4.5)
            #expect(stop != colors.accent)
        }

        // Dark Aura uses light stops under a dark label.
        let label = try #require(LumenRGB(colors.onBrand))
        if scheme == .dark {
            #expect(label.red < 128 && label.green < 128 && label.blue < 128)
        } else {
            #expect(label.red > 254 && label.green > 254 && label.blue > 254)
        }

        // Glow keeps the full card line and casts depth at every step.
        #expect(theme.elevation == .glow)
        #expect(theme.cardBorder(increasedContrast: false) == colors.line)
        for level in [LumenDepthLevel.sm, .md, .lg] {
            #expect(theme.depthShadow(level) != nil)
            #expect(theme.glowLayers(level)?.hairline == colors.brandSolid)
        }
    }
}
