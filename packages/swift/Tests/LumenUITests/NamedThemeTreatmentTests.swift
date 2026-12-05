#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenUI

private let bundledThemes: [(LumenNamedTheme, LumenThemeTypography)] = [
    (.luminous, LumenThemeTypography(family: "Manrope", resource: "Manrope", headingWeight: 700, headingTracking: -0.03)),
    (.voltage, LumenThemeTypography(family: "Inter", resource: "Inter", headingWeight: 600, headingTracking: -0.025)),
    (.signal, LumenThemeTypography(family: "Bricolage Grotesque", resource: "BricolageGrotesque",
                                   headingWeight: 800, headingTracking: -0.035)),
    (.classic, LumenThemeTypography(family: "Montserrat", resource: "Montserrat", headingWeight: 700, headingTracking: 0)),
    (.studio, LumenThemeTypography(family: "Inter", resource: "Inter", headingWeight: 600, headingTracking: -0.02)),
    (.aura, LumenThemeTypography(family: "Geist", resource: "Geist", headingWeight: 600, headingTracking: -0.03))
]

@Test func existingNamedThemesKeepDefaultTreatments() {
    // Paper keeps the system body font; santi020k names Inter like the site and keeps the foundation headings.
    #expect(LumenNamedTheme.paper.typography == nil)
    #expect(LumenNamedTheme.santi020k.typography == LumenThemeTypography(family: "Inter", resource: "Inter"))
    for (definition, fontFamily) in [(LumenNamedTheme.santi020k, Optional("Inter")), (.paper, nil)] {
        #expect(definition.controlShape == .rounded)
        #expect(definition.elevation == nil)
        #expect(definition.borderWidth == nil)
        #expect(definition.density == .comfortable)
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(definition, scheme: scheme)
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
    #expect(LumenTheme(preset: .glass, scheme: .light).fontFamily == "Inter")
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
    #expect(LumenNamedTheme.studio.radii?.md == 6)
    #expect(LumenNamedTheme.studio.radii?.lg == 8)
    #expect(LumenNamedTheme.studio.controlShape == .rounded)
    #expect(LumenNamedTheme.studio.elevation == .ring)
    #expect(LumenNamedTheme.studio.borderWidth == 1)
    #expect(LumenNamedTheme.studio.density == .compact)
    #expect(LumenNamedTheme.studio.flatCards)
    #expect(!LumenNamedTheme.voltage.flatCards)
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
        LumenThemeTypography(family: "Example", resource: "Example", headingWeight: value).headingFontWeight
    }
    #expect(weight(100) == .thin)
    #expect(weight(400) == .regular)
    #expect(weight(600) == .semibold)
    #expect(weight(700) == .bold)
    #expect(weight(800) == .heavy)
    #expect(weight(900) == .black)
    #expect(weight(1000) == .black)
}

@Test func bundledFontsRegisterOnceAndResolveTheirFamilies() async {
    for (_, typography) in bundledThemes {
        #expect(LumenFontRegistry.register(typography))
        #expect(LumenFontRegistry.register(typography))
        #expect(LumenFontRegistry.isAvailable(family: typography.family))
    }
    // Concurrent first use is serialized and every caller sees the same result.
    let results = await withTaskGroup(of: Bool.self) { group in
        for _ in 0..<16 {
            group.addTask { LumenFontRegistry.register(bundledThemes[0].1) }
        }
        return await group.reduce(into: [Bool]()) { $0.append($1) }
    }
    #expect(results.allSatisfy { $0 })

    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.signal, scheme: scheme)
        #expect(theme.fontFamily == "Bricolage Grotesque")
        #expect(theme.textStyles.title != LumenTheme(.santi020k, scheme: scheme).textStyles.title)
        #expect(theme.textStyles.body != LumenTheme(.santi020k, scheme: scheme).textStyles.body)
    }
}

@Test func missingFontResourcesFallBackToSystemFonts() {
    let missing = LumenThemeTypography(family: "Lumen Missing Family", resource: "LumenMissingFont",
                                       headingWeight: 800, headingTracking: -0.02)
    #expect(!LumenFontRegistry.register(missing))
    #expect(!LumenFontRegistry.register(missing))

    let definition = LumenNamedTheme(light: LumenColors.light, dark: LumenColors.dark, typography: missing)
    let theme = LumenTheme(definition, scheme: .light)
    #expect(theme.fontFamily == nil)
    #expect(theme.textStyles.title == .title2.weight(.heavy))
    #expect(theme.textStyles.body == LumenTextStyles().body)
    #expect(theme.headingTracking == -0.02)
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
    for definition in [LumenNamedTheme.luminous, .voltage, .signal, .studio, .aura] {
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
        let theme = LumenTheme(definition, scheme: .light)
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

#if os(macOS)
@MainActor private func selectionPixels<Content: View>(_ content: Content, theme: LumenTheme) throws -> Data {
    let renderer = ImageRenderer(content: content
        .frame(width: 320)
        .padding(8)
        .lumenTheme(theme))
    let image = try #require(renderer.cgImage)
    let bitmap = NSBitmapImageRep(cgImage: image)
    return try #require(bitmap.representation(using: .png, properties: [:]))
}

@MainActor @Test func checkboxAndRadioLabelsRenderTheSelectedFontFamily() throws {
    let font = LumenThemeTypography(family: "Montserrat", resource: "Montserrat")
    let themed = LumenTheme(LumenNamedTheme(
        light: LumenColors.light, dark: LumenColors.dark, typography: font
    ), scheme: .light)
    let system = LumenTheme(colors: LumenColors.light, scheme: .light)
    let checkbox = LumenCheckbox("Project notifications", isChecked: .constant(true),
                                 description: "Receive an update when a project changes.")
    let radio = LumenRadioGroup("Delivery", selection: .constant("daily"), options: [
        LumenSelectionOption("Daily summary", value: "daily", description: "One update each morning.")
    ])
    #expect(try selectionPixels(checkbox, theme: themed) != selectionPixels(checkbox, theme: system))
    #expect(try selectionPixels(radio, theme: themed) != selectionPixels(radio, theme: system))
}

/// Fraction of ink coverage for a line of text rendered black on white.
@MainActor private func inkCoverage(_ font: Font) throws -> Double {
    let content = Text("The quick brown fox jumps 0123")
        .font(font)
        .foregroundStyle(.black)
        .fixedSize()
        .padding(4)
        .background(.white)
    let renderer = ImageRenderer(content: content)
    renderer.scale = 2
    let image = try #require(renderer.cgImage)
    let bitmap = NSBitmapImageRep(cgImage: image)
    var ink = 0.0
    for x in 0..<bitmap.pixelsWide {
        for y in 0..<bitmap.pixelsHigh {
            let pixel = try #require(bitmap.colorAt(x: x, y: y)?.usingColorSpace(.sRGB))
            ink += 1 - (pixel.redComponent + pixel.greenComponent + pixel.blueComponent) / 3
        }
    }
    return ink / Double(bitmap.pixelsWide * bitmap.pixelsHigh)
}

@MainActor @Test func bundledBodyTextRendersNearSystemRegularStrokeWeight() throws {
    let system = try inkCoverage(.body)
    for (definition, typography) in bundledThemes {
        let theme = LumenTheme(definition, scheme: .light)
        let body = try inkCoverage(theme.textStyles.body)
        let bare = try inkCoverage(.custom(typography.family, size: lumenBasePointSize(.body), relativeTo: .body))
        let heavy = try inkCoverage(lumenCustomFont(typography.family, .body, weight: .heavy))
        let light = try inkCoverage(lumenCustomFont(typography.family, .body, weight: .light))
        #expect(body > system * 0.7 && body < system * 1.4)
        #expect(bare <= body * 1.05, "The family name resolves its regular instance, not the variable default")
        // Explicit weights reach the variable font's weight axis.
        #expect(heavy > body * 1.15)
        #expect(light < body * 0.95)
    }
}
#endif

@Test func defaultFoundationRegistersInterWithoutReplacingNamedTypography() {
    #expect(LumenTheme.light.fontFamily == "Inter")
    #expect(LumenTheme.dark.fontFamily == "Inter")
    #expect(LumenTheme(preset: .default, scheme: .dark).fontFamily == "Inter")
    // Glass shares the foundation font, as on the web.
    #expect(LumenTheme(preset: .glass, scheme: .light).fontFamily == "Inter")
    let glass = LumenTheme(preset: .glass, scheme: .dark).textStyles
    let foundation = LumenTheme(preset: .default, scheme: .dark).textStyles
    #expect(glass.title == foundation.title)
    #expect(glass.body == foundation.body)
    let custom = LumenTextStyles(body: .system(.body, design: .monospaced))
    #expect(LumenTheme(preset: .default, scheme: .light, textStyles: custom).textStyles.body == custom.body)
}

@Test func classicKeepsItsHistoricalFoundation() {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.classic, scheme: scheme)
        #expect(theme.fontFamily == "Montserrat")
        #expect(theme.controlRadius == 6)
        #expect(theme.actionFill == theme.colors.brandSolid)
        #expect(theme.chartColors.series1 == theme.colors.brand)
    }
}

@Test func studioPairsInkActionsWithOneBlueOnFlatCompactSurfaces() throws {
    for scheme in [LumenColorScheme.light, .dark] {
        let theme = LumenTheme(.studio, scheme: scheme)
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
        let theme = LumenTheme(.aura, scheme: scheme)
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
