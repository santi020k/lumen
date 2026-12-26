#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI
import Testing
@testable import LumenUI

#if os(macOS)
@Test func tabsSkipDisabledOptionsAndWrapInLayoutOrder() {
    let options = [
        LumenSelectionOption("Overview", value: 0),
        LumenSelectionOption("Unavailable", value: 1, isDisabled: true),
        LumenSelectionOption("History", value: 2),
        LumenSelectionOption("Settings", value: 3)
    ]
    #expect(lumenAdjacentTab(options: options, from: 0, movingRight: true, layoutDirection: .leftToRight) == 2)
    #expect(lumenAdjacentTab(options: options, from: 0, movingRight: false, layoutDirection: .leftToRight) == 3)
    #expect(lumenAdjacentTab(options: options, from: 3, movingRight: true, layoutDirection: .leftToRight) == 0)
    #expect(lumenAdjacentTab(options: options, from: 2, movingRight: true, layoutDirection: .rightToLeft) == 0)
    #expect(lumenAdjacentTab(options: options, from: 2, movingRight: false, layoutDirection: .rightToLeft) == 3)
}

@Test func tabsKeepFocusWhenThereIsNoEnabledNeighbor() {
    let options = [
        LumenSelectionOption("Overview", value: 0),
        LumenSelectionOption("Unavailable", value: 1, isDisabled: true)
    ]
    #expect(lumenAdjacentTab(options: options, from: 0, movingRight: true, layoutDirection: .leftToRight) == nil)
    #expect(lumenAdjacentTab(options: [], from: 0, movingRight: true, layoutDirection: .leftToRight) == nil)
    #expect(lumenAdjacentTab(options: options, from: 1, movingRight: true, layoutDirection: .leftToRight) == nil)
}
#endif

@Test func selectionHoverDoesNotImpersonateSelection() {
    for theme in selectionInteractionThemes {
        for track in [theme.colors.surfaceMuted, theme.colors.surfaceStrong] {
            let resting = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: track, selected: false, enabled: true, hovered: false, pressed: false
            )
            let hovering = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: track, selected: false, enabled: true, hovered: true, pressed: false
            )
            let selected = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: track, selected: true, enabled: true, hovered: false, pressed: false
            )
            #expect(hovering.fill != resting.fill)
            #expect(hovering.fill != selected.fill)
            #expect(hovering.foreground == theme.colors.ink)
            #expect(selected.fill == theme.colors.surface)
        }
    }
}

@Test func disabledSelectionIgnoresPointerAndPressState() {
    for theme in selectionInteractionThemes {
        for selected in [false, true] {
            let resting = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: theme.colors.surfaceMuted, selected: selected,
                enabled: false, hovered: false, pressed: false
            )
            for hovered in [false, true] {
                for pressed in [false, true] {
                    #expect(LumenSelectionInteractionPalette.resolve(
                        theme: theme, trackFill: theme.colors.surfaceMuted, selected: selected,
                        enabled: false, hovered: hovered, pressed: pressed
                    ) == resting)
                }
            }
        }
    }
}

@Test func selectionPressWinsOverHoverAndKeepsSelectedSurface() {
    for theme in selectionInteractionThemes {
        for selected in [false, true] {
            let press = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: theme.colors.surfaceStrong, selected: selected,
                enabled: true, hovered: false, pressed: true
            )
            let both = LumenSelectionInteractionPalette.resolve(
                theme: theme, trackFill: theme.colors.surfaceStrong, selected: selected,
                enabled: true, hovered: true, pressed: true
            )
            #expect(press == both)
            #expect(press.border == theme.colors.inkSoft)
            if selected { #expect(press.fill == theme.colors.surface) }
        }
    }
}

private var selectionInteractionThemes: [LumenTheme] {
    [.light, .dark] + [LumenNamedTheme.paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .dots, .santi020k]
        .flatMap { definition in
            [LumenTheme(definition, scheme: .light), LumenTheme(definition, scheme: .dark)]
        }
}
#endif
