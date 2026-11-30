import CoreText
import Foundation
import os
import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// A named theme's bundled font family and heading treatment.
///
/// `resource` names a TrueType file in LumenUI's resource bundle. Lumen registers it once for the
/// process and falls back to the system font when the file is missing or cannot be registered.
public struct LumenThemeTypography: Equatable, Sendable {
    public let family: String
    public let resource: String
    /// A CSS-style weight from 100 to 900 for title text.
    public let headingWeight: Int
    /// Letter spacing for title text, in em.
    public let headingTracking: Double

    public init(family: String, resource: String, headingWeight: Int = 700, headingTracking: Double = 0) {
        precondition(!family.isEmpty && !resource.isEmpty)
        precondition((1...1000).contains(headingWeight) && headingTracking.isFinite)
        self.family = family
        self.resource = resource
        self.headingWeight = headingWeight
        self.headingTracking = headingTracking
    }

    var headingFontWeight: Font.Weight {
        switch Int((Double(headingWeight) / 100).rounded()) {
        case ...1: .thin
        case 2: .ultraLight
        case 3: .light
        case 4: .regular
        case 5: .medium
        case 6: .semibold
        case 7: .bold
        case 8: .heavy
        default: .black
        }
    }
}

/// The silhouette of a named theme's labelled and icon buttons.
public enum LumenControlShape: Equatable, Sendable {
    /// Corners follow the theme's small radius.
    case rounded
    /// Fully rounded capsules; square icon buttons become circles.
    case pill
}

/// How a named theme lifts cards and outlined actions from the canvas.
public enum LumenThemeElevation: Equatable, Sendable {
    /// A diffuse shadow tinted with the solid brand color.
    case soft
    /// A hairline ink outline without a blurred shadow.
    case ring
    /// A solid shadow without blur, offset in the line color.
    case offset
}

/// The visual density of a named theme's controls. Hit targets are unchanged.
public enum LumenThemeDensity: Equatable, Sendable {
    case comfortable
    /// Tighter visible chrome inside the same accessible hit target.
    case compact
}

enum LumenFontRegistry {
    private static let registered = OSAllocatedUnfairLock<[String: Bool]>(initialState: [:])

    /// Register a bundled font for the process once and report whether its family can be used.
    @discardableResult
    static func register(_ typography: LumenThemeTypography) -> Bool {
        registered.withLock { cache in
            if let available = cache[typography.resource] { return available }
            if let url = fontURL(typography.resource) {
                var error: Unmanaged<CFError>?
                // Already registered or system-installed families still resolve below.
                if !CTFontManagerRegisterFontsForURL(url as CFURL, .process, &error) {
                    _ = error?.takeRetainedValue()
                }
            }
            let available = isAvailable(family: typography.family)
            cache[typography.resource] = available
            return available
        }
    }

    static func isAvailable(family: String) -> Bool {
        let descriptor = CTFontDescriptorCreateWithAttributes(
            [kCTFontFamilyNameAttribute: family] as CFDictionary
        )
        let mandatory = Set([kCTFontFamilyNameAttribute]) as CFSet
        return CTFontDescriptorCreateMatchingFontDescriptor(descriptor, mandatory) != nil
    }

    private static func fontURL(_ resource: String) -> URL? {
        Bundle.module.url(forResource: resource, withExtension: "ttf")
            ?? Bundle.module.url(forResource: resource, withExtension: "ttf", subdirectory: "Fonts")
    }
}

/// The platform's default point size for a text style, before Dynamic Type scaling.
/// Styles without a mapping use the body size.
func lumenBasePointSize(_ style: Font.TextStyle) -> CGFloat {
    #if canImport(UIKit)
    let platformStyle: UIFont.TextStyle = switch style {
    case .title2: .title2
    case .callout: .callout
    case .caption: .caption1
    default: .body
    }
    #if os(watchOS)
    return UIFont.preferredFont(forTextStyle: platformStyle).pointSize
    #else
    let traits = UITraitCollection(preferredContentSizeCategory: .large)
    return UIFont.preferredFont(forTextStyle: platformStyle, compatibleWith: traits).pointSize
    #endif
    #elseif canImport(AppKit)
    let platformStyle: NSFont.TextStyle = switch style {
    case .title2: .title2
    case .callout: .callout
    case .caption: .caption1
    default: .body
    }
    return NSFont.preferredFont(forTextStyle: platformStyle).pointSize
    #else
    return 17
    #endif
}

/// A bundled family at an explicit weight that scales with Dynamic Type.
func lumenCustomFont(_ family: String, _ style: Font.TextStyle, weight: Font.Weight) -> Font {
    Font.custom(family, size: lumenBasePointSize(style), relativeTo: style).weight(weight)
}

extension LumenTextStyles {
    /// Text styles that use a registered theme family, or system fonts with the heading weight.
    static func resolve(_ typography: LumenThemeTypography, familyAvailable: Bool) -> LumenTextStyles {
        let weight = typography.headingFontWeight
        guard familyAvailable else { return LumenTextStyles(title: .title2.weight(weight)) }
        let family = typography.family
        // Variable fonts default to their design-space origin (Manrope 200, Bricolage 800), so every
        // custom font names its weight explicitly.
        return LumenTextStyles(body: lumenCustomFont(family, .body, weight: .regular),
                               caption: lumenCustomFont(family, .caption, weight: .regular),
                               label: lumenCustomFont(family, .callout, weight: .semibold),
                               title: lumenCustomFont(family, .title2, weight: weight))
    }
}

extension LumenTheme {
    func font(_ style: Font.TextStyle, weight: Font.Weight) -> Font {
        guard let fontFamily else { return Font.system(style).weight(weight) }
        return lumenCustomFont(fontFamily, style, weight: weight)
    }

    /// Title letter spacing in em; zero unless a named theme sets it.
    var headingTracking: CGFloat { named?.typography.map { CGFloat($0.headingTracking) } ?? 0 }

    /// Corner radius for labelled and icon buttons. Rounded rectangles clamp it to a capsule.
    var buttonRadius: CGFloat { named?.controlShape == .pill ? LumenTheme.pillRadius : controlRadius }

    /// Outline width for structural control borders.
    var controlBorderWidth: CGFloat { named?.borderWidth ?? 1 }

    var elevation: LumenThemeElevation? { named?.elevation }

    /// The visible control height for a hit target, tightened only for compact named themes.
    func visibleControlHeight(_ hitTarget: CGFloat) -> CGFloat {
        named?.density == .compact ? max(hitTarget - LumenSpacing.xs, 0) : hitTarget
    }

    static let pillRadius: CGFloat = 999
}

/// Applies a named theme's elevation around a clipped card surface.
struct LumenElevationEffect: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    let cornerRadius: CGFloat

    func body(content: Content) -> some View {
        switch theme.elevation {
        case .soft:
            content.shadow(color: theme.colors.brandSolid.opacity(0.18), radius: 12, x: 0, y: 4)
        case .ring:
            content.overlay {
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(theme.colors.ink.opacity(0.08), lineWidth: 1)
            }
        case .offset:
            content.shadow(color: theme.colors.line, radius: 0, x: 2, y: 2)
        case nil:
            content
        }
    }
}

/// The solid offset shadow outlined actions carry in offset-elevation themes; absent otherwise.
struct LumenOffsetActionShadow: ViewModifier {
    let active: Bool
    let lifted: Bool
    let color: Color

    @ViewBuilder
    func body(content: Content) -> some View {
        if active {
            content.shadow(color: lifted ? color : .clear, radius: 0, x: 2, y: 2)
        } else {
            content
        }
    }
}
