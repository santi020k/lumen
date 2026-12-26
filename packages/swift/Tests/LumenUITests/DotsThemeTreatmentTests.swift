#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

private let otherNamedThemes: [LumenNamedTheme] = [
    .paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .santi020k
]

@Test func dotsThemeCarriesAnExplicitTreatmentMarker() {
    for scheme in [LumenColorScheme.light, .dark] {
        #expect(LumenTheme(.dots, scheme: scheme).dotsTreatments)
        for definition in otherNamedThemes {
            #expect(!LumenTheme(definition, scheme: scheme).dotsTreatments)
        }
        #expect(!LumenTheme(preset: .default, scheme: scheme).dotsTreatments)
        #expect(!LumenTheme(preset: .glass, scheme: scheme).dotsTreatments)
    }
    // A system theme keeps the marker when it resolves, and increased contrast keeps it too.
    let system = LumenTheme(.dots, scheme: .system)
    #expect(system.resolved(for: .dark).dotsTreatments)
    #expect(system.resolved(for: .dark).increasingContrast().dotsTreatments)
}

@Test func recoloredDotsKeepsTheTreatmentsButAnotherPaletteDoesNot() {
    let teal = LumenNamedTheme.dots.overridingColors { colors, _ in colors.overriding(brandSolid: .teal) }
    // The halftone follows the new brand, as a palette over Dots recolors it on the web.
    let theme = LumenTheme(teal, scheme: .light)
    #expect(theme.dotsTreatments)
    #expect(LumenCardHalftone.resolve(theme: theme, variant: .default, material: .solid,
                                      increasedContrast: false)?.color == theme.colors.brandSolid)
    // The Dots colors on another theme's structure are not the Dots theme.
    let dotsColors = LumenNamedTheme.paper.overridingColors { _, scheme in
        scheme == .dark ? LumenNamedTheme.dots.dark : LumenNamedTheme.dots.light
    }
    #expect(!LumenTheme(dotsColors, scheme: .light).dotsTreatments)
}

@Test func halftoneEdgeFadesBrandDotsOverTheTopBandOfStandardCards() throws {
    for (scheme, opacity) in [(LumenColorScheme.light, 0.3), (.dark, 0.38)] {
        let theme = LumenTheme(.dots, scheme: scheme)
        let halftone = try #require(LumenCardHalftone.resolve(theme: theme, variant: .default, material: .solid,
                                                              increasedContrast: false))
        #expect(halftone.color == theme.colors.brandSolid)
        #expect(halftone.opacity == opacity)
        #expect(halftone.opacity(atY: 0) == opacity)
        #expect(halftone.opacity(atY: 8) < halftone.opacity(atY: 3))
        #expect(halftone.opacity(atY: LumenCardHalftone.band) == 0)
        #expect(halftone.opacity(atY: 40) == 0)
        #expect(halftone.opacity(atY: -1) == 0)
        #expect(halftone.opacity(atY: .infinity) == 0)
    }
    #expect(LumenCardHalftone.band == 16)
    #expect(LumenCardHalftone.pitch == 6)
}

@Test func halftoneEdgeSkipsFlatGlassAndHighContrastCards() {
    for scheme in [LumenColorScheme.light, .dark] {
        let dots = LumenTheme(.dots, scheme: scheme)
        for variant in [LumenCardVariant.muted, .accent, .destructive, .success, .warning] {
            #expect(LumenCardHalftone.resolve(theme: dots, variant: variant, material: .solid,
                                              increasedContrast: false) == nil)
        }
        #expect(LumenCardHalftone.resolve(theme: dots, variant: .default, material: .glass,
                                          increasedContrast: false) == nil)
        #expect(LumenCardHalftone.resolve(theme: dots, variant: .default, material: .solid,
                                          increasedContrast: true) == nil)
        #expect(LumenCardHalftone.resolve(theme: dots.increasingContrast(), variant: .default, material: .solid,
                                          increasedContrast: false) == nil)
        for definition in otherNamedThemes {
            #expect(LumenCardHalftone.resolve(theme: LumenTheme(definition, scheme: scheme), variant: .default,
                                              material: .solid, increasedContrast: false) == nil)
        }
    }
}

@Test func halftoneGridTilesFromTheTopEdgeWithinTheBand() {
    let grid = LumenCardHalftone.grid(width: 20)
    #expect(grid.columns == [3, 9, 15, 21])
    #expect(grid.rows == [3, 9, 15])
    #expect(LumenCardHalftone.grid(width: 0).columns.isEmpty)
    #expect(LumenCardHalftone.grid(width: .nan).rows.isEmpty)
    #expect(LumenCardHalftone.grid(width: .infinity).columns.isEmpty)
}

@MainActor @Test func skeletonsDefaultToDotsInTheDotsThemeAndKeepExplicitPatterns() {
    for scheme in [LumenColorScheme.light, .dark] {
        let dots = LumenTheme(.dots, scheme: scheme)
        #expect(LumenSkeleton.resolvedPattern(nil, theme: dots) == .dots)
        #expect(LumenSkeleton.resolvedPattern(.solid, theme: dots) == .solid)
        #expect(LumenSkeleton.resolvedPattern(.dots, theme: dots) == .dots)
        for definition in otherNamedThemes {
            #expect(LumenSkeleton.resolvedPattern(nil, theme: LumenTheme(definition, scheme: scheme)) == .solid)
        }
        #expect(LumenSkeleton.resolvedPattern(nil, theme: scheme == .dark ? .dark : .light) == .solid)
        #expect(LumenSkeleton.resolvedPattern(.dots, theme: .light) == .dots)
    }
}

@MainActor @Test func increasedContrastDrawsDefaultDotsSkeletonsSolidAndKeepsExplicitPatterns() {
    let teal = LumenNamedTheme.dots.overridingColors { colors, _ in colors.overriding(brandSolid: .teal) }
    for scheme in [LumenColorScheme.light, .dark] {
        for definition in [LumenNamedTheme.dots, teal] {
            let contrast = LumenTheme(definition, scheme: scheme).increasingContrast()
            #expect(LumenSkeleton.resolvedPattern(nil, theme: contrast) == .solid)
            #expect(LumenSkeleton.resolvedPattern(.dots, theme: contrast) == .dots)
            #expect(LumenSkeleton.resolvedPattern(.solid, theme: contrast) == .solid)
        }
        // A system Dots theme resolves to the scheme first, then gains contrast, as the environment does.
        let system = LumenTheme(.dots, scheme: .system).resolved(for: scheme == .dark ? .dark : .light)
        #expect(LumenSkeleton.resolvedPattern(nil, theme: system) == .dots)
        #expect(LumenSkeleton.resolvedPattern(nil, theme: system.increasingContrast()) == .solid)
        for definition in otherNamedThemes {
            let contrast = LumenTheme(definition, scheme: scheme).increasingContrast()
            #expect(LumenSkeleton.resolvedPattern(nil, theme: contrast) == .solid)
            #expect(LumenSkeleton.resolvedPattern(.dots, theme: contrast) == .dots)
        }
    }
}

@MainActor @Test func dotsCardsAndSkeletonsRenderInBothSchemes() {
    for scheme in [LumenColorScheme.light, .dark] {
        let content = VStack {
            LumenCard { LumenText("Body") }
            LumenCard(variant: .muted) { LumenText("Muted") }
            LumenCard(material: .glass) { LumenText("Glass") }
            LumenSkeleton(label: "Loading")
            LumenSkeleton(pattern: .solid)
        }
        .frame(width: 240)
        .lumenThemeScope(.dots, scheme: scheme)
        #expect(ImageRenderer(content: content).cgImage != nil)
    }
}
#endif
