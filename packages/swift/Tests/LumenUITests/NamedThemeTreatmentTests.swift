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
    (.kinjar, LumenThemeTypography(family: "Manrope", resource: "Manrope", headingWeight: 700, headingTracking: -0.02)),
    (.classic, LumenThemeTypography(family: "Montserrat", resource: "Montserrat", headingWeight: 700, headingTracking: 0))
]

@Test func existingNamedThemesKeepDefaultTreatments() {
    for definition in [LumenNamedTheme.santi020k, .paper, .field, .clay] {
        #expect(definition.typography == nil)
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
            #expect(theme.fontFamily == nil)
            #expect(theme.visibleControlHeight(44) == 44)
        }
    }
    #expect(LumenTheme.light.elevation == nil)
    #expect(LumenTheme.light.buttonRadius == LumenRadius.sm)
    #expect(LumenTheme(preset: .studio, scheme: .light).fontFamily == nil)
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
    #expect(LumenNamedTheme.kinjar.controlShape == .pill)
    #expect(LumenNamedTheme.kinjar.elevation == .soft)
    #expect(LumenNamedTheme.kinjar.density == .comfortable)
    #expect(LumenNamedTheme.classic.radii?.md == 10)
    #expect(LumenNamedTheme.classic.controlShape == .rounded)
    #expect(LumenNamedTheme.classic.elevation == nil)
    #expect(LumenNamedTheme.classic.borderWidth == nil)
    #expect(LumenNamedTheme.classic.density == .comfortable)
    #expect(LumenNamedTheme.classic.lightOnSuccess != nil)
    #expect(LumenNamedTheme.classic.darkOnSuccess != nil)

    for scheme in [LumenColorScheme.light, .dark] {
        let luminous = LumenTheme(.luminous, scheme: scheme)
        let voltage = LumenTheme(.voltage, scheme: scheme)
        let signal = LumenTheme(.signal, scheme: scheme)
        #expect(luminous.buttonRadius == LumenTheme.pillRadius)
        #expect(luminous.controlRadius < LumenTheme.pillRadius)
        #expect(voltage.buttonRadius == voltage.controlRadius)
        #expect(signal.controlBorderWidth == 1.5)
        #expect(signal.appearance.borderWidth == 1.5)
        #expect(luminous.controlBorderWidth == 1)
        #expect(luminous.headingTracking == -0.03)
        #expect(signal.headingTracking == -0.035)
        #expect(luminous.actionFill == luminous.colors.brandSolid)
    }
}

@Test func compactDensityTightensChromeButKeepsTouchTargets() {
    let voltage = LumenTheme(.voltage, scheme: .light)
    let luminous = LumenTheme(.luminous, scheme: .light)
    let target = LumenButtonMetrics.resolve(.md, density: .regular).minHeight
    #expect(target >= 44)
    #expect(voltage.visibleControlHeight(target) < target)
    #expect(voltage.visibleControlHeight(target) > 0)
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
        #expect(theme.textStyles.title != LumenTheme(.clay, scheme: scheme).textStyles.title)
        #expect(theme.textStyles.body != LumenTheme(.clay, scheme: scheme).textStyles.body)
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
}

@MainActor @Test func treatedComponentsRenderInEveryNewTheme() {
    for definition in [LumenNamedTheme.luminous, .voltage, .signal] {
        for scheme in [LumenColorScheme.light, .dark] {
            let content = VStack {
                LumenText("Heading", variant: .title)
                LumenCard { LumenText("Body") }
                Button("Save") {}.buttonStyle(LumenButtonStyle(intent: .primary))
                Button("Cancel") {}.buttonStyle(LumenButtonStyle(intent: .quiet))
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
    #expect(LumenTheme(preset: .studio, scheme: .light).fontFamily == nil)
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
