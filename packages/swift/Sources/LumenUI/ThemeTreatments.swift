// cspell:words subheadline Insettable
import CoreText
import Foundation
import os
import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// A named theme's font family and heading treatment.
///
/// Themes draw text in `family` only once the family is enabled in `LumenFontRegistry`, for example
/// by `LumenFonts.register()`. Until then they use the system font with the same heading weight.
public struct LumenThemeTypography: Equatable, Sendable {
    public let family: String
    /// Optional title face. Missing or disabled families fall back to the body face.
    public let headingFamily: String?
    /// A CSS-style weight from 100 to 900 for title text.
    public let headingWeight: Int
    /// Letter spacing for title text, in em.
    public let headingTracking: Double

    public init(family: String, headingWeight: Int = 700, headingTracking: Double = 0) {
        self.init(family: family, headingFamily: nil, headingWeight: headingWeight, headingTracking: headingTracking)
    }

    public init(family: String, headingFamily: String?, headingWeight: Int = 700, headingTracking: Double = 0) {
        precondition(!family.isEmpty)
        precondition(headingFamily?.isEmpty != true)
        precondition((1...1000).contains(headingWeight) && headingTracking.isFinite)
        self.family = family
        self.headingFamily = headingFamily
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
    /// Brand-tinted light: a brand hairline around raised layers, a lit top edge in dark schemes, and
    /// brand ambient light or bloom on menus, popovers and hovered actions.
    case glow
}

/// The visual density of a named theme's controls. Hit targets are unchanged.
public enum LumenThemeDensity: Equatable, Sendable {
    case comfortable
    /// Tighter visible chrome inside the same accessible hit target.
    case compact
}

/// The font families Lumen themes may draw text in.
///
/// LumenUI ships no fonts. A theme that names a family, such as Inter for the foundation presets,
/// uses the system font until that family is enabled here. `LumenFonts.register()` enables the
/// bundled faces. To use a family your app ships, register it with Core Text or `UIAppFonts`, then
/// enable it. Enable families at launch, before the first theme is built: a theme resolves its
/// fonts once, when it is created.
public enum LumenFontRegistry {
    private static let enabled = OSAllocatedUnfairLock<Set<String>>(initialState: [])

    /// Let themes draw text in `family`. Returns false, and changes nothing, when Core Text can't
    /// find the family.
    @discardableResult
    public static func enable(family: String) -> Bool {
        guard isInstalled(family: family) else { return false }
        enabled.withLock { _ = $0.insert(family) }
        return true
    }

    /// Whether themes draw text in `family` instead of the system font.
    public static func isEnabled(family: String) -> Bool {
        enabled.withLock { $0.contains(family) }
    }

    static func isInstalled(family: String) -> Bool {
        let descriptor = CTFontDescriptorCreateWithAttributes(
            [kCTFontFamilyNameAttribute: family] as CFDictionary
        )
        let mandatory = Set([kCTFontFamilyNameAttribute]) as CFSet
        return CTFontDescriptorCreateMatchingFontDescriptor(descriptor, mandatory) != nil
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

/// A theme family at an explicit weight that scales with Dynamic Type.
func lumenCustomFont(_ family: String, _ style: Font.TextStyle, weight: Font.Weight) -> Font {
    Font.custom(family, size: lumenBasePointSize(style), relativeTo: style).weight(weight)
}

extension LumenTextStyles {
    /// Text styles that use an enabled theme family, or system fonts with the heading weight.
    static func resolve(_ typography: LumenThemeTypography, familyAvailable: Bool,
                        headingFamily: String? = nil) -> LumenTextStyles {
        let weight = typography.headingFontWeight
        let title = (headingFamily ?? (familyAvailable ? typography.family : nil))
            .map { lumenCustomFont($0, .title2, weight: weight) } ?? .title2.weight(weight)
        guard familyAvailable else { return LumenTextStyles(title: title) }
        let family = typography.family
        // Variable fonts default to their design-space origin (Manrope 200, Bricolage 800), so every
        // custom font names its weight explicitly.
        return LumenTextStyles(body: lumenCustomFont(family, .body, weight: .regular),
                               caption: lumenCustomFont(family, .caption, weight: .regular),
                               label: lumenCustomFont(family, .callout, weight: .semibold),
                               title: title)
    }
}

extension LumenTheme {
    func family(for style: Font.TextStyle) -> String? {
        switch style {
        case .largeTitle, .title, .title2, .title3, .headline: headingFontFamily ?? fontFamily
        default: fontFamily
        }
    }

    func font(_ style: Font.TextStyle, weight: Font.Weight) -> Font {
        guard let fontFamily = family(for: style) else { return Font.system(style).weight(weight) }
        return lumenCustomFont(fontFamily, style, weight: weight)
    }

    /// The theme family at an explicit point size. Pass a `@ScaledMetric` size so the text still
    /// follows Dynamic Type.
    func font(size: CGFloat, weight: Font.Weight, relativeTo style: Font.TextStyle = .body) -> Font {
        guard let fontFamily = family(for: style) else { return Font.system(size: size, weight: weight) }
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

/// The glow elevation at one depth step, from the web's `--ui-shadow-*` in glow themes. SwiftUI
/// shadows have no spread or inset, so the brand hairline (`0 0 0 1px`) is a stroke just outside the
/// edge and the dark lit top edge (`inset 0 1px 0`) is a fading stroke just inside the border.
struct LumenGlowLayers: Equatable, Sendable {
    /// The solid brand the hairline draws at `hairlineOpacity`.
    let hairline: Color
    let hairlineOpacity: Double
    /// White opacity of the lit top edge, in dark schemes only.
    let topEdgeOpacity: Double?
    /// Drop shadows, each cast by its own copy of the surface so no layer shades another. Views that
    /// cast a single shadow use the last one.
    let shadows: [LumenResolvedShadow]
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
    /// outline treatments instead, so they draw no blur here. Glow themes cast the last layer of the
    /// step's glow, or the shared token at the small dark step, which has no drop shadow of its own.
    func depthShadow(_ level: LumenDepthLevel) -> LumenResolvedShadow? {
        switch elevation {
        case nil, .soft: tokenShadow(level)
        case .ring, .offset: nil
        case .glow: glowLayers(level)?.shadows.last ?? tokenShadow(level)
        }
    }

    /// The glow elevation at one depth step, or nil when the theme doesn't glow. Light schemes pair the
    /// brand hairline with a neutral contact shadow and brand ambient light; dark schemes add the lit
    /// top edge, a centered brand bloom and a deep neutral shadow. SwiftUI radii are half the CSS blur,
    /// and spreads have no SwiftUI equivalent.
    func glowLayers(_ level: LumenDepthLevel) -> LumenGlowLayers? {
        guard elevation == .glow else { return nil }
        let brand = colors.brandSolid
        if scheme == .dark {
            // `0 12px 32px -12px` black, `0 0 24px -6px` and `0 0 48px -12px` brand.
            let depth = LumenResolvedShadow(color: .black, opacity: 0.6, radius: 16, x: 0, y: 12)
            let bloom = LumenResolvedShadow(color: brand, opacity: 0.35, radius: 12, x: 0, y: 0)
            let wideBloom = LumenResolvedShadow(color: brand, opacity: 0.4, radius: 24, x: 0, y: 0)
            let shadows: [LumenResolvedShadow] = switch level {
            case .sm: []
            case .md: [depth, bloom]
            case .lg: [depth, bloom, wideBloom]
            }
            return LumenGlowLayers(hairline: brand, hairlineOpacity: 0.22, topEdgeOpacity: 0.08, shadows: shadows)
        }
        // `0 1px 2px` ink, `0 8px 24px -8px` and `0 24px 56px -16px` brand.
        let contact = LumenResolvedShadow(color: colors.ink, opacity: 0.06, radius: 1, x: 0, y: 1)
        let ambient = LumenResolvedShadow(color: brand, opacity: 0.22, radius: 12, x: 0, y: 8)
        let wideAmbient = LumenResolvedShadow(color: brand, opacity: 0.28, radius: 28, x: 0, y: 24)
        let shadows: [LumenResolvedShadow] = switch level {
        case .sm: [contact]
        case .md: [contact, ambient]
        case .lg: [contact, ambient, wideAmbient]
        }
        return LumenGlowLayers(hairline: brand, hairlineOpacity: 0.1, topEdgeOpacity: nil, shadows: shadows)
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
        case .glow:
            content.modifier(LumenGlowEffect(shape: shape, layers: theme.glowLayers(level), shadowFill: shadowFill,
                                             borderWidth: theme.appearance.borderWidth, edgeHeight: cornerRadius))
        case nil, .soft:
            content.background {
                if let shadowFill, let shadow = theme.cardShadow(level) {
                    shape.fill(shadowFill).lumenShadow(shadow)
                }
            }
        }
    }
}

/// Draws glow layers around a surface shape. Drop shadows come from opaque copies of the shape behind
/// the content, so text inside never picks up a shadow; a nil `shadowFill` keeps only the strokes, as
/// glass surfaces carry their own depth. The hairline sits just outside the edge, and the lit top edge
/// sits inside the border and fades out within `edgeHeight`. Nil layers draw nothing, and the view
/// keeps its identity either way.
struct LumenGlowEffect<S: InsettableShape>: ViewModifier {
    let shape: S
    let layers: LumenGlowLayers?
    let shadowFill: Color?
    var borderWidth: CGFloat = 1
    var edgeHeight: CGFloat = 12

    func body(content: Content) -> some View {
        content
            .background {
                if let layers, let shadowFill {
                    ZStack {
                        ForEach(Array(layers.shadows.enumerated()), id: \.offset) { _, shadow in
                            shape.fill(shadowFill).lumenShadow(shadow)
                        }
                    }
                }
            }
            .overlay {
                if let layers {
                    ZStack {
                        if let edge = layers.topEdgeOpacity {
                            shape.inset(by: borderWidth)
                                .strokeBorder(Color.white.opacity(edge), lineWidth: 1)
                                .mask(alignment: .top) {
                                    LinearGradient(colors: [.white, .clear], startPoint: .top, endPoint: .bottom)
                                        .frame(height: min(max(edgeHeight, 2), 24))
                                }
                        }
                        shape.inset(by: -1)
                            .strokeBorder(layers.hairline.opacity(layers.hairlineOpacity), lineWidth: 1)
                    }
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                }
            }
    }
}

/// Casts a depth step behind an opaque surface: glow layers in glow themes, otherwise the theme's
/// single depth shadow. A nil level keeps the surface flat.
struct LumenSurfaceDepth<S: InsettableShape>: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    let shape: S
    let level: LumenDepthLevel?
    let fill: Color
    var borderWidth: CGFloat = 1
    var edgeHeight: CGFloat = 12

    func body(content: Content) -> some View {
        let glow = level.flatMap { theme.glowLayers($0) }
        content
            .background {
                shape.fill(fill).lumenShadow(glow == nil ? level.flatMap { theme.depthShadow($0) } : nil)
            }
            .modifier(LumenGlowEffect(shape: shape, layers: glow, shadowFill: fill,
                                      borderWidth: borderWidth, edgeHeight: edgeHeight))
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
