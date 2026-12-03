// cspell:words subheadline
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
    case .title3: .title3
    case .headline: .headline
    case .callout: .callout
    case .subheadline: .subheadline
    case .footnote: .footnote
    case .caption: .caption1
    case .caption2: .caption2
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
    case .title3: .title3
    case .headline: .headline
    case .callout: .callout
    case .subheadline: .subheadline
    case .footnote: .footnote
    case .caption: .caption1
    case .caption2: .caption2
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

    /// The theme family at an explicit point size. Pass a `@ScaledMetric` size so the text still
    /// follows Dynamic Type.
    func font(size: CGFloat, weight: Font.Weight) -> Font {
        guard let fontFamily else { return Font.system(size: size, weight: weight) }
        return Font.custom(fontFamily, fixedSize: size).weight(weight)
    }

    /// Title letter spacing in em; zero unless a named theme sets it.
    var headingTracking: CGFloat { named?.typography.map { CGFloat($0.headingTracking) } ?? 0 }

    /// Corner radius for labelled and icon buttons. Rounded rectangles clamp it to a capsule.
    var buttonRadius: CGFloat { named?.controlShape == .pill ? LumenTheme.pillRadius : controlRadius }

    /// Outline width for structural control borders.
    var controlBorderWidth: CGFloat { named?.borderWidth ?? 1 }

    var elevation: LumenThemeElevation? { named?.elevation }

    /// Whether the theme takes the default Lumen theme's v6 component treatments, such as brand-tinted
    /// secondary actions and semibold field labels. Named themes and the glass preset keep their own,
    /// as web scopes those rules to the default theme.
    var usesDefaultActionTreatment: Bool { named == nil && appearance.material == .solid }

    /// The visible control height for a hit target, tightened only for compact named themes.
    func visibleControlHeight(_ hitTarget: CGFloat) -> CGFloat {
        named?.density == .compact ? max(hitTarget - LumenSpacing.xs, 0) : hitTarget
    }

    static let pillRadius: CGFloat = 999
}

/// A step of the shared depth scale (`--ui-shadow-sm`, `-md`, `-lg`).
enum LumenDepthLevel: Sendable {
    case sm
    case md
    case lg
}

extension LumenShadowScale {
    subscript(level: LumenDepthLevel) -> LumenShadowToken {
        switch level {
        case .sm: sm
        case .md: md
        case .lg: lg
        }
    }
}

/// A SwiftUI shadow resolved from a token. SwiftUI draws a radius of half the CSS blur and has no spread.
struct LumenResolvedShadow: Equatable, Sendable {
    let color: Color
    let opacity: Double
    let radius: CGFloat
    let x: CGFloat
    let y: CGFloat

    init(color: Color, opacity: Double, radius: CGFloat, x: CGFloat, y: CGFloat) {
        self.color = color
        self.opacity = opacity
        self.radius = radius
        self.x = x
        self.y = y
    }

    init(_ token: LumenShadowToken, opacityScale: Double = 1) {
        self.init(color: token.color, opacity: min(token.opacity * opacityScale, 1),
                  radius: token.blur / 2, x: token.x, y: token.y)
    }
}

extension LumenTheme {
    /// The shared depth token for the active scheme, faded by the appearance's elevation scale.
    /// Themes with zero elevation return nil.
    func tokenShadow(_ level: LumenDepthLevel) -> LumenResolvedShadow? {
        let scale = Double(appearance.elevationScale)
        guard scale > 0 else { return nil }
        let tokens = scheme == .dark ? LumenShadows.dark : LumenShadows.light
        return LumenResolvedShadow(tokens[level], opacityScale: scale)
    }

    /// Blurred depth for controls, alerts and floating surfaces. Ring and offset themes keep their
    /// outline treatments instead, so they draw no blur here.
    func depthShadow(_ level: LumenDepthLevel) -> LumenResolvedShadow? {
        switch elevation {
        case nil, .soft: tokenShadow(level)
        case .ring, .offset: nil
        }
    }

    /// Card depth. Soft themes tint light cards with the solid brand; a dark solid brand is near-white
    /// and would glow, so dark soft cards use the shared dark token.
    func cardShadow(_ level: LumenDepthLevel) -> LumenResolvedShadow? {
        guard named?.flatCards != true else { return nil }
        guard elevation == .soft, scheme == .light else { return depthShadow(level) }
        return LumenResolvedShadow(color: colors.brandSolid, opacity: 0.18, radius: 12, x: 0, y: 4)
    }

    /// Cards sit a step lighter than controls: the line mixed toward the surface. Themes with their
    /// own elevation, and increased contrast, keep the full line.
    func cardBorder(increasedContrast: Bool) -> Color {
        guard elevation == nil, named?.flatCards != true, !increasedContrast else { return colors.line }
        return lumenColorMix(colors.line, LumenColorMix.cardBorder, colors.surface)
    }
}

extension View {
    /// Draws a resolved shadow, or a transparent one so the view keeps its identity when depth changes.
    func lumenShadow(_ shadow: LumenResolvedShadow?) -> some View {
        self.shadow(color: shadow.map { $0.color.opacity($0.opacity) } ?? .clear,
                    radius: shadow?.radius ?? 0, x: shadow?.x ?? 0, y: shadow?.y ?? 0)
    }
}

/// Applies a theme's card elevation around a clipped card surface.
///
/// Blurred and offset depth is cast by an opaque copy of the card shape behind the content, so text
/// inside the card never picks up a shadow. A nil `shadowFill` keeps the surface flat; glass cards
/// use it because a material carries its own depth.
struct LumenElevationEffect: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    let cornerRadius: CGFloat
    var level: LumenDepthLevel = .sm
    let shadowFill: Color?

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        switch theme.named?.flatCards == true ? nil : theme.elevation {
        case .ring:
            content.overlay {
                shape.strokeBorder(theme.colors.ink.opacity(0.08), lineWidth: 1)
            }
        case .offset:
            content.background {
                if shadowFill != nil {
                    shape.fill(theme.colors.line).offset(x: 2, y: 2)
                }
            }
        case nil, .soft:
            content.background {
                if let shadowFill, let shadow = theme.cardShadow(level) {
                    shape.fill(shadowFill).lumenShadow(shadow)
                }
            }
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
