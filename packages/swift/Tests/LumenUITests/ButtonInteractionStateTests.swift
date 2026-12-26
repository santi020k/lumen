import SwiftUI
import Testing
@testable import LumenUI

private var buttonInteractionThemes: [LumenTheme] {
    [LumenTheme.light, .dark] + [LumenNamedTheme.paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .dots, .santi020k]
        .flatMap { [LumenTheme($0, scheme: .light), LumenTheme($0, scheme: .dark)] }
}

private let buttonInteractionIntents: [LumenButtonIntent] = [.primary, .secondary, .outline, .quiet, .danger, .success]
private let buttonInteractionTones: [LumenButtonTone?] = [nil, .danger, .success]

@Test func disabledAndLoadingActionsIgnorePointerAndPressStates() {
    for theme in buttonInteractionThemes {
        for intent in buttonInteractionIntents {
            for tone in buttonInteractionTones {
                for (hovered, pressed) in [(false, false), (true, false), (false, true), (true, true)] {
                    let disabled = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                        enabled: false, loading: false, hovered: hovered, pressed: pressed)
                    #expect(disabled.palette == LumenButtonPalette.resolve(theme: theme, intent: intent,
                                                                            tone: tone, enabled: false))
                    #expect(disabled.shadow == nil)
                    #expect(disabled.hoverBorder == nil)
                    #expect(disabled.opacity == 1)

                    // A true loading environment means loading alone disabled the native button.
                    // Explicitly disabled buttons receive loading=false from the public component.
                    for enabled in [false, true] {
                        let loading = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                            enabled: enabled, loading: true, hovered: hovered, pressed: pressed)
                        #expect(loading.palette == LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone))
                        #expect(loading.shadow == LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: true))
                        #expect(loading.opacity == LumenButtonPalette.loadingOpacity)
                        #expect(loading.hoverBorder == nil)
                    }
                }
            }
        }
    }
}

@Test func pressingWhileHoveredKeepsTheEstablishedPressedTreatment() {
    for theme in buttonInteractionThemes {
        for intent in buttonInteractionIntents {
            for tone in buttonInteractionTones {
                let pressed = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                    enabled: true, loading: false, hovered: false, pressed: true)
                let hoveredPress = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                    enabled: true, loading: false, hovered: true, pressed: true)
                #expect(hoveredPress == pressed)
                #expect(pressed.hoverBorder == nil)
                #expect(pressed.palette == LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, pressed: true))
                #expect(pressed.shadow == LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: true))
                #expect(pressed.opacity == (LumenButtonPalette.hasPressedPalette(theme: theme, intent: intent, tone: tone) ? 1 : 0.84))
            }
        }
    }
}

@Test func quietHoverPreservesHostOwnedBackgrounds() {
    for theme in buttonInteractionThemes {
        for tone in buttonInteractionTones {
            let hover = LumenButtonVisualState.resolve(theme: theme, intent: .quiet, tone: tone,
                enabled: true, loading: false, hovered: true, pressed: false)
            #expect(hover.palette.background == Color.clear)
            #expect(hover.palette.border == Color.clear)
            #expect(hover.shadow == nil)
            #expect(hover.hoverBorder == nil)
            #expect(hover.opacity == 1)
            if let tone {
                let accent = tone == .danger ? theme.colors.danger : theme.colors.success
                #expect(hover.palette.foreground == theme.toneText(accent, weight: LumenButtonPalette.quietHoveredToneText))
            } else {
                #expect(hover.palette.foreground == theme.colors.ink)
            }
        }
    }
}

@Test func outlineAndSecondaryHoverUseTheirPairedThemeColors() {
    for theme in buttonInteractionThemes {
        let outline = LumenButtonPalette.resolve(theme: theme, intent: .outline, tone: nil, hovered: true)
        #expect(outline.background == theme.colors.surface)
        #expect(outline.foreground == theme.colors.brand)
        #expect(outline.border == theme.colors.brand.opacity(LumenButtonPalette.outlinePressedBorder))
        let secondary = LumenButtonPalette.resolve(theme: theme, intent: .secondary, tone: nil, hovered: true)
        if theme.usesDefaultActionTreatment {
            #expect(secondary.background == lumenColorMix(theme.colors.brand, LumenButtonPalette.secondaryPressedBrand, theme.colors.surface))
            #expect(secondary.foreground == theme.colors.brand)
        } else {
            #expect(secondary.background == theme.colors.surfaceStrong)
            #expect(secondary.foreground == theme.colors.ink)
        }
        for tone in [LumenButtonTone.danger, .success] {
            let accent = tone == .danger ? theme.colors.danger : theme.colors.success
            for intent in [LumenButtonIntent.secondary, .outline] {
                let hover = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, hovered: true)
                #expect(hover.background == lumenColorMix(accent, LumenButtonPalette.toneHoveredSurface, theme.colors.surface))
                #expect(hover.foreground == theme.toneText(accent, weight: LumenButtonPalette.toneText))
            }
        }
    }
}

@Test func solidHoverPreservesContrastFittedColorsAndThemeElevation() {
    for theme in buttonInteractionThemes {
        for intent in [LumenButtonIntent.primary, .danger, .success] {
            for tone in buttonInteractionTones {
                let rest = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone)
                let hover = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                    enabled: true, loading: false, hovered: true, pressed: false)
                #expect(hover.palette == rest)
                #expect(hover.opacity == 1)
                #expect(hover.shadow == theme.depthShadow(.md))
                if hover.shadow != nil { #expect(hover.hoverBorder == nil) }
            }
        }
        let primary = LumenButtonPalette.resolve(theme: theme, intent: .primary, tone: nil, hovered: true)
        #expect(primary.background == theme.actionFill)
        #expect(primary.foreground == theme.actionForeground)
    }
}

@Test func defaultSolidHoverKeepsItsReadableForeground() {
    for theme in [LumenTheme.light, .dark] {
        for intent in [LumenButtonIntent.primary, .danger, .success] {
            for tone in buttonInteractionTones {
                let hover = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                    enabled: true, loading: false, hovered: true, pressed: false)
                #expect(lumenReadableButtonForeground(background: hover.palette.background,
                                                       preferred: hover.palette.foreground) == hover.palette.foreground)
            }
        }
    }
}

@Test func quietDangerHoverKeepsTextContrastOnClassicDarkStrongSurfaces() throws {
    let theme = LumenTheme(.classic, scheme: .dark)
    let hover = LumenButtonVisualState.resolve(theme: theme, intent: .quiet, tone: .danger,
        enabled: true, loading: false, hovered: true, pressed: false)
    let contrast = try #require(buttonInteractionContrastRatio(hover.palette.foreground, theme.colors.surfaceStrong))
    #expect(contrast >= 4.5)
}

@Test func solidHoverRemainsVisibleWithoutDepthShadows() {
    for definition in [LumenNamedTheme.voltage, .signal, .studio] {
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(definition, scheme: scheme)
            for intent in [LumenButtonIntent.primary, .danger, .success] {
                for tone in buttonInteractionTones {
                    let resting = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                        enabled: true, loading: false, hovered: false, pressed: false)
                    let hover = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone,
                        enabled: true, loading: false, hovered: true, pressed: false)
                    #expect(hover.shadow == nil)
                    #expect(resting.hoverBorder == nil)
                    #expect(hover.hoverBorder != nil)
                    #expect(hover.hoverBorder != resting.palette.border)
                    if theme.elevation == .offset { #expect(hover.hoverBorder != theme.colors.line) }
                    #expect(hover.palette == resting.palette)
                }
            }
        }
    }
}

private func buttonInteractionContrastRatio(_ foreground: Color, _ background: Color) -> Double? {
    func luminance(_ color: Color) -> Double? {
        guard let space = CGColorSpace(name: CGColorSpace.sRGB),
              let rgb = color.cgColor?.converted(to: space, intent: .defaultIntent, options: nil),
              let channels = rgb.components, channels.count >= 3 else { return nil }
        func linear(_ channel: CGFloat) -> Double {
            let value = Double(channel)
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return linear(channels[0]) * 0.2126 + linear(channels[1]) * 0.7152 + linear(channels[2]) * 0.0722
    }
    guard let foreground = luminance(foreground), let background = luminance(background) else { return nil }
    return (max(foreground, background) + 0.05) / (min(foreground, background) + 0.05)
}
