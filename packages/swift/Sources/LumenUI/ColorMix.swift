import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// sRGB channels on a 0-255 scale with a 0-1 alpha.
struct LumenRGB: Equatable, Sendable {
    let red: Double
    let green: Double
    let blue: Double
    let alpha: Double

    init(red: Double, green: Double, blue: Double, alpha: Double = 1) {
        self.red = red
        self.green = green
        self.blue = blue
        self.alpha = alpha
    }

    /// Resolve a color to sRGB, or nil when the platform cannot express it there.
    init?(_ color: Color) {
        #if canImport(UIKit)
        var red: CGFloat = 0
        var green: CGFloat = 0
        var blue: CGFloat = 0
        var alpha: CGFloat = 0
        guard UIColor(color).getRed(&red, green: &green, blue: &blue, alpha: &alpha) else { return nil }
        #elseif canImport(AppKit)
        guard let resolved = NSColor(color).usingColorSpace(.sRGB) else { return nil }
        let red = resolved.redComponent
        let green = resolved.greenComponent
        let blue = resolved.blueComponent
        let alpha = resolved.alphaComponent
        #endif
        #if canImport(UIKit) || canImport(AppKit)
        // Extended sRGB can leave the unit range; CSS clamps to the sRGB gamut before mixing.
        func byte(_ channel: CGFloat) -> Double { min(max(Double(channel), 0), 1) * 255 }
        self.init(red: byte(red), green: byte(green), blue: byte(blue), alpha: min(max(Double(alpha), 0), 1))
        #else
        return nil
        #endif
    }

    var color: Color {
        Color(.sRGB, red: red / 255, green: green / 255, blue: blue / 255, opacity: alpha)
    }

    /// CSS `color-mix(in srgb, first weight, second)` for opaque colors, quantized like an 8-bit
    /// renderer: every channel is round(first × weight + second × (1 − weight)).
    static func mix(_ first: LumenRGB, _ weight: Double, _ second: LumenRGB) -> LumenRGB {
        let weight = weight.isFinite ? min(max(weight, 0), 1) : 0
        func channel(_ a: Double, _ b: Double) -> Double { (a * weight + b * (1 - weight)).rounded() }
        return LumenRGB(red: channel(first.red, second.red), green: channel(first.green, second.green),
                        blue: channel(first.blue, second.blue))
    }
}

/// An opaque color matching CSS `color-mix(in srgb, first weight, second)`, with `weight` from 0 to 1.
/// When either color cannot be resolved to sRGB, the dominant color is returned unchanged.
func lumenColorMix(_ first: Color, _ weight: Double, _ second: Color) -> Color {
    guard let a = LumenRGB(first), let b = LumenRGB(second) else { return weight >= 0.5 ? first : second }
    return LumenRGB.mix(a, weight, b).color
}

/// A hue that tints an opaque surface, such as a status alert or a toned stat.
enum LumenToneRole: Sendable {
    case accent
    case brand
    case danger
    case neutral
    case success
    case warning

    func color(in theme: LumenTheme) -> Color {
        switch self {
        case .accent: theme.colors.accent
        case .brand: theme.colors.brand
        case .danger: theme.colors.danger
        case .neutral: theme.colors.inkMuted
        case .success: theme.colors.success
        case .warning: theme.colors.warning
        }
    }

    /// Share of the tone in the surface fill. Accent, brand and neutral have no token of their own
    /// and share the danger and success weights.
    var surfaceWeight: Double {
        switch self {
        case .success: LumenColorMix.successToneSurface
        case .warning: LumenColorMix.warningToneSurface
        case .accent, .brand, .danger, .neutral: LumenColorMix.dangerToneSurface
        }
    }

    /// Share of the tone in the border, mixed into the theme line.
    var borderWeight: Double {
        switch self {
        case .success: LumenColorMix.successToneBorder
        case .warning: LumenColorMix.warningToneBorder
        case .accent, .brand, .danger, .neutral: LumenColorMix.dangerToneBorder
        }
    }
}

/// The opaque fill and hairline border of a toned surface, so a floating surface never shows the
/// content behind it.
struct LumenToneSurface: Equatable {
    let fill: Color
    let border: Color
}

extension LumenTheme {
    func toneSurface(_ role: LumenToneRole) -> LumenToneSurface {
        let tone = role.color(in: self)
        return LumenToneSurface(fill: lumenColorMix(tone, role.surfaceWeight, colors.surface),
                                border: lumenColorMix(tone, role.borderWeight, colors.line))
    }

    /// Status-colored text that keeps contrast on tinted surfaces: the hue mixed with ink, unless
    /// the named theme sets its own status text color.
    func toneText(_ status: Color, weight: Double) -> Color {
        (scheme == .dark ? named?.darkStatusText : named?.lightStatusText)
            ?? lumenColorMix(status, weight, colors.ink)
    }
}
