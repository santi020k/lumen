#if os(macOS)
import AppKit
#endif
import SwiftUI
import Testing
@testable import LumenFonts
@testable import LumenUI

private let bundledFamilies: Set<String> = [
    "Bricolage Grotesque", "Geist", "Inter", "JetBrains Mono", "Manrope", "Montserrat"
]

private let bundledThemes: [(LumenNamedTheme, LumenThemeTypography)] = [
    (.luminous, LumenThemeTypography(family: "Manrope", headingWeight: 700, headingTracking: -0.03)),
    (.voltage, LumenThemeTypography(family: "Inter", headingWeight: 600, headingTracking: -0.025)),
    (.signal, LumenThemeTypography(family: "Bricolage Grotesque", headingWeight: 800, headingTracking: -0.035)),
    (.classic, LumenThemeTypography(family: "Montserrat", headingWeight: 700, headingTracking: 0)),
    (.studio, LumenThemeTypography(family: "Inter", headingWeight: 600, headingTracking: -0.02)),
    (.mono, LumenThemeTypography(family: "JetBrains Mono", headingWeight: 700, headingTracking: 0)),
    (.aura, LumenThemeTypography(family: "Geist", headingWeight: 600, headingTracking: -0.03))
]

@Test func bundleShipsOneFilePerFamily() {
    let files = LumenFonts.fontURLs().map(\.lastPathComponent)
    #expect(files == [
        "BricolageGrotesque.ttf", "Geist.ttf", "Inter.ttf", "JetBrainsMono.ttf", "Manrope.ttf", "Montserrat.ttf"
    ])
    #expect(Set(LumenFonts.fontURLs().flatMap(LumenFonts.familyNames(at:))) == bundledFamilies)
}

@Test func registerEnablesEveryBundledFamilyOnce() async {
    #expect(LumenFonts.register() == bundledFamilies)
    #expect(LumenFonts.register() == bundledFamilies)
    for family in bundledFamilies {
        #expect(LumenFontRegistry.isEnabled(family: family))
    }
    // Concurrent first use is serialized and every caller sees the same result.
    let results = await withTaskGroup(of: Set<String>.self) { group in
        for _ in 0..<16 {
            group.addTask { LumenFonts.register() }
        }
        return await group.reduce(into: [Set<String>]()) { $0.append($1) }
    }
    #expect(results.allSatisfy { $0 == bundledFamilies })
}

@Test func registeredFamiliesReachThemes() {
    LumenFonts.register()
    #expect(LumenTheme.light.fontFamily == "Inter")
    #expect(LumenTheme(preset: .default, scheme: .dark).fontFamily == "Inter")
    for (definition, typography) in bundledThemes {
        for scheme in [LumenColorScheme.light, .dark] {
            #expect(LumenTheme(definition, scheme: scheme).fontFamily == typography.family)
        }
    }
    let signal = LumenTheme(.signal, scheme: .light)
    #expect(signal.textStyles.title != LumenTheme(.santi020k, scheme: .light).textStyles.title)
    #expect(signal.textStyles.body != LumenTheme(.paper, scheme: .light).textStyles.body)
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
    LumenFonts.register()
    let font = LumenThemeTypography(family: "Montserrat")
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
    LumenFonts.register()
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

