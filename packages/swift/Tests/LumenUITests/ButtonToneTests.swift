import SwiftUI
import Testing
@testable import LumenUI

@Test func buttonTonePreservesHierarchyAndThemeStatusOverrides() {
    for definition in [LumenNamedTheme.paper, .luminous, .voltage, .signal, .studio, .mono, .aura, .dots, .santi020k] {
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(definition, scheme: scheme)
            for tone in [LumenButtonTone.danger, .success] {
                let accent = tone == .danger ? theme.colors.danger : theme.colors.success
                // Tone text mixes 55% of the hue into ink unless the theme overrides status text.
                let toneText = theme.toneText(accent, weight: LumenButtonPalette.toneText)
                let quiet = LumenButtonPalette.resolve(theme: theme, intent: .quiet, tone: tone)
                #expect(quiet.background == Color.clear)
                #expect(quiet.border == Color.clear)
                #expect(quiet.foreground == toneText)
                let secondary = LumenButtonPalette.resolve(theme: theme, intent: .secondary, tone: tone)
                #expect(secondary.background == lumenColorMix(accent, LumenButtonPalette.toneSecondarySurface,
                                                              theme.colors.surface))
                #expect(secondary.border == Color.clear)
                #expect(secondary.foreground == toneText)
                let primary = LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: tone)
                #expect(primary.background == accent)
                #expect(primary.foreground == (tone == .danger ? theme.colors.onDanger : theme.successForeground))
            }
            #expect(LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: nil).background == theme.actionFill)
            #expect(LumenButtonPalette.resolve(theme: theme, intent: .danger, tone: nil).foreground == theme.colors.onDanger)
        }
    }
    let site = LumenTheme(.santi020k, scheme: .light)
    #expect(LumenButtonPalette.resolve(theme: site, intent: .quiet, tone: .danger).foreground
        == site.statusText(site.colors.danger))
    // Studio fills primary actions with ink and keeps its blue for links and selection.
    for scheme in [LumenColorScheme.light, .dark] {
        let studio = LumenTheme(.studio, scheme: scheme)
        let primary = LumenButtonPalette.resolve(theme: studio, intent: .primary, tone: nil)
        #expect(primary.background == studio.colors.ink)
        #expect(primary.foreground == studio.colors.onBrand)
        #expect(primary.background != studio.colors.brand)
    }
}

@MainActor @Test func buttonToneComposesWithRolesLoadingAndSystemStyles() {
    _ = LumenButton("Remove", intent: .quiet, tone: .danger, role: .destructive) {}
    _ = LumenButton("Connect", intent: .primary, tone: .success, loading: true) {}
    _ = LumenButton(intent: .secondary, tone: .danger, role: .destructive) {} label: { Text("Delete") }
    _ = LumenIconButton(systemName: "trash", label: "Remove", intent: .quiet, tone: .danger, role: .destructive) {}
    _ = LumenButtonStyle(intent: .secondary, tone: .danger)
    _ = LumenIconButtonStyle(intent: .quiet, tone: .success)
}

@Test func solidSuccessUsesReadableDefaultInk() {
    #expect(lumenReadableButtonForeground(background: Color(red: 0.349, green: 0.773, blue: 0.573), preferred: .white) == Color.black)
    #expect(lumenReadableButtonForeground(background: Color(red: 0.102, green: 0.439, blue: 0.294), preferred: .white) == Color.white)
}
