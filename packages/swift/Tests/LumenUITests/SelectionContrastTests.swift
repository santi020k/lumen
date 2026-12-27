#if os(iOS) || os(macOS) || os(visionOS)
import Foundation
import SwiftUI
import Testing
@testable import LumenUI

private func selectionContrast(_ foreground: Color, _ background: Color) throws -> Double {
    func luminance(_ color: Color) throws -> Double {
        let rgb = try #require(LumenRGB(color))
        #expect(rgb.alpha == 1)
        let channels = [rgb.red, rgb.green, rgb.blue].map { channel in
            let value = channel / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    let ink = try luminance(foreground)
    let fill = try luminance(background)
    return (max(ink, fill) + 0.05) / (min(ink, fill) + 0.05)
}

@Test func completedStepChecksRemainReadableInEveryTheme() throws {
    let named: [LumenNamedTheme] = [.paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .dots, .santi020k]
    for scheme in [LumenColorScheme.light, .dark] {
        let themes = [scheme == .light ? LumenTheme.light : .dark]
            + named.map { LumenTheme($0, scheme: scheme) }
        for theme in themes {
            let completed = LumenStepperStyle.resolve(.complete, theme: theme)
            #expect(completed.showsCheck)
            #expect(try selectionContrast(completed.markerForeground, completed.markerFill) >= 3)
            #expect(completed.connector == theme.colors.brand)
        }
    }
}

@Test func mediaToolbarDividersContrastWithTheLocalOpaqueSurface() throws {
    let named: [LumenNamedTheme] = [.paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .dots, .santi020k]
    for definition in named {
        let toolbar = definition.overridingColors { colors, _ in colors.overriding(line: colors.inkSoft) }
        for scheme in [LumenColorScheme.light, .dark] {
            let theme = LumenTheme(toolbar, scheme: scheme)
            #expect(try selectionContrast(theme.colors.line, theme.colors.surface) >= 3)
            #expect(theme.colors.surface == LumenTheme(definition, scheme: scheme).colors.surface)
        }
    }
}

@Test func selectedMediaChecksRemainReadableInEveryTheme() throws {
    let named: [LumenNamedTheme] = [.paper, .luminous, .voltage, .signal, .classic, .studio, .mono, .aura, .dots, .santi020k]
    for scheme in [LumenColorScheme.light, .dark] {
        let themes = [scheme == .light ? LumenTheme.light : .dark]
            + named.map { LumenTheme($0, scheme: scheme) }
        for theme in themes {
            for state in [LumenMediaThumbnailState.ready, .loading, .error] {
                let selected = LumenMediaThumbnailChrome.resolve(theme: theme, selected: true, state: state)
                #expect(selected.selected)
                #expect(try selectionContrast(selected.badgeForeground, selected.badgeFill) >= 3)
                #expect(selected.ring == theme.colors.brand)
            }
        }
    }
}
#endif
