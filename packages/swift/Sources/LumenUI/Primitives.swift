import SwiftUI

private struct LumenControlContentColorKey: EnvironmentKey {
    static let defaultValue: Color? = nil
}

/// The foreground a control gives its content; a `LumenIcon` without an explicit color uses it.
extension EnvironmentValues {
    var lumenControlContentColor: Color? {
        get { self[LumenControlContentColorKey.self] }
        set { self[LumenControlContentColorKey.self] = newValue }
    }
}

public enum LumenTextTone: Sendable {
    case danger
    case `default`
    case muted
    case soft
    case success
    case warning
}

public enum LumenTextVariant: Sendable {
    case body
    case caption
    case label
    case title
}

public struct LumenText: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenControlContentColor) private var contentColor
    @ScaledMetric(relativeTo: .title2) private var titleScale: CGFloat = 1

    private let content: LumenTextContent
    private let tone: LumenTextTone
    private let variant: LumenTextVariant

    public init(
        _ content: LocalizedStringKey,
        variant: LumenTextVariant = .body,
        tone: LumenTextTone = .default
    ) {
        self.content = .localized(content)
        self.variant = variant
        self.tone = tone
    }

    public init(
        _ content: LumenTextContent,
        variant: LumenTextVariant = .body,
        tone: LumenTextTone = .default
    ) {
        self.content = content
        self.variant = variant
        self.tone = tone
    }

    public var body: some View {
        content.text
            .tracking(tracking)
            .font(font)
            .foregroundStyle(foregroundColor)
    }

    private var tracking: CGFloat {
        guard variant == .title, theme.headingTracking != 0 else { return 0 }
        return theme.headingTracking * lumenBasePointSize(.title2) * titleScale
    }

    private var font: Font {
        switch variant {
        case .body: theme.textStyles.body
        case .caption: theme.textStyles.caption
        case .label: theme.textStyles.label
        case .title: theme.textStyles.title
        }
    }

    private var foregroundColor: Color {
        switch tone {
        case .danger: theme.statusText(theme.colors.danger)
        case .default: contentColor ?? theme.colors.ink
        case .muted: theme.colors.inkMuted
        case .soft: theme.colors.inkSoft
        case .success: theme.statusText(theme.colors.success)
        case .warning: theme.statusText(theme.colors.warning)
        }
    }
}

public enum LumenSurfacePadding: Sendable {
    case lg
    case md
    case none
    case sm
    case xl

    var value: CGFloat {
        switch self {
        case .lg: LumenSpacing.lg
        case .md: LumenSpacing.md
        case .none: 0
        case .sm: LumenSpacing.sm
        case .xl: LumenSpacing.xl
        }
    }
}

public enum LumenSurfaceRadius: Sendable {
    case size2xl
    case size3xl
    case lg
    case md
    case none
    case sm
    case xl

    var value: CGFloat {
        switch self {
        case .size2xl: LumenRadius.size2xl
        case .size3xl: LumenRadius.size3xl
        case .lg: LumenRadius.lg
        case .md: LumenRadius.md
        case .none: 0
        case .sm: LumenRadius.sm
        case .xl: LumenRadius.xl
        }
    }
}

public enum LumenSurfaceTone: Sendable {
    case canvas
    case muted
    case strong
    case surface
}

public struct LumenSurface<Content: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let padding: LumenSurfacePadding
    private let radius: LumenSurfaceRadius
    private let tone: LumenSurfaceTone
    private let material: LumenSurfaceMaterial

    public init(
        tone: LumenSurfaceTone = .surface,
        padding: LumenSurfacePadding = .md,
        radius: LumenSurfaceRadius = .md,
        material: LumenSurfaceMaterial = .solid,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.padding = padding
        self.radius = radius
        self.tone = tone
        self.material = material
    }

    public var body: some View {
        content
            .padding(padding.value * theme.appearance.spacingScale)
            .modifier(LumenSurfaceBackground(color: backgroundColor, material: material))
            .clipShape(RoundedRectangle(cornerRadius: theme.surfaceRadius(radius), style: .continuous))
    }

    private var backgroundColor: Color {
        switch tone {
        case .canvas: theme.colors.canvas
        case .muted: theme.colors.surfaceMuted
        case .strong: theme.colors.surfaceStrong
        case .surface: theme.colors.surface
        }
    }
}

public enum LumenButtonIntent: Sendable {
    case danger
    /// A surface action with a hairline border and ink label, matching web `.ui-button--outline`.
    case outline
    case primary
    case quiet
    case secondary
    case success
}

public enum LumenButtonTone: Sendable {
    case danger
    case success
}

func lumenReadableButtonForeground(background: Color, preferred: Color) -> Color {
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
    guard let fill = luminance(background) else { return preferred }
    if let ink = luminance(preferred), (max(fill, ink) + 0.05) / (min(fill, ink) + 0.05) >= 4.5 {
        return preferred
    }
    return (fill + 0.05) / 0.05 >= 1.05 / (fill + 0.05) ? .black : .white
}

struct LumenButtonPalette: Equatable {
    let background: Color
    let border: Color
    let foreground: Color
    /// A brand gradient painted over `background`, for primary actions in themes that have one.
    /// Shadows and the increased-contrast fallback keep the solid `background`.
    var gradient: LumenResolvedBrandGradient? = nil

    /// Share of a tone in secondary tone fills, as `.ui-button--secondary` tones mix 8% into the surface.
    static let toneSecondarySurface = 0.08
    /// Pointer hover strengthens a secondary or outline tone surface without changing its text.
    static let toneHoveredSurface = 0.12
    /// Share of a tone in secondary, quiet and link tone text, mixed with ink for contrast.
    static let toneText = 0.55
    /// Quiet hover moves tone text toward ink while preserving named status-text overrides.
    static let quietHoveredToneText = 0.35
    /// A single stronger edge replaces hover depth in ring and offset themes.
    static let solidHoverBorderForeground = 0.24

    /// Share of brand in a pressed default-theme secondary fill, as `.ui-button--secondary:hover`.
    static let secondaryPressedBrand = 0.12
    /// Opacity of the brand border on a pressed outline action, as `.ui-button--outline:hover`.
    static let outlinePressedBorder = 0.48
    /// Share of a tone in an outline action's border, as tone outlines mix 55% into the line.
    static let toneOutlineBorder = 0.55
    /// Loading actions stay on their palette and dim slightly, matching React Native's loading opacity.
    static let loadingOpacity = 0.8

    /// Disabled actions use flat neutral colors at full opacity instead of a faded fill; quiet
    /// actions only mute their text. Hover keeps solid contrast pairs unchanged and quiet fills
    /// transparent. Pressed treatments take precedence over hover to preserve touch feedback.
    static func resolve(
        theme: LumenTheme, intent: LumenButtonIntent, tone: LumenButtonTone?, enabled: Bool = true,
        pressed: Bool = false, hovered: Bool = false
    ) -> Self {
        guard enabled else {
            return intent == .quiet
                ? Self(background: .clear, border: .clear, foreground: theme.colors.inkMuted)
                : Self(background: theme.colors.surfaceMuted, border: theme.colors.line, foreground: theme.colors.inkMuted)
        }
        let hovered = hovered && !pressed
        if let tone {
            let accent = tone == .danger ? theme.colors.danger : theme.colors.success
            let foreground = theme.toneText(accent, weight: toneText)
            switch intent {
            case .quiet:
                return Self(background: .clear, border: .clear,
                            foreground: hovered ? theme.toneText(accent, weight: quietHoveredToneText) : foreground)
            case .secondary:
                return Self(background: lumenColorMix(accent, hovered ? toneHoveredSurface : toneSecondarySurface,
                                                      theme.colors.surface),
                            border: .clear, foreground: foreground)
            case .outline:
                return Self(background: hovered ? lumenColorMix(accent, toneHoveredSurface, theme.colors.surface)
                                                : theme.colors.surface,
                            border: lumenColorMix(accent, toneOutlineBorder, theme.colors.line), foreground: foreground)
            default: return Self(background: accent, border: accent,
                                 foreground: tone == .danger ? theme.colors.onDanger : theme.successForeground)
            }
        }
        switch intent {
        case .danger: return Self(background: theme.colors.danger, border: theme.colors.danger, foreground: theme.colors.onDanger)
        case .outline:
            return pressed || hovered
                ? Self(background: theme.colors.surface, border: theme.colors.brand.opacity(outlinePressedBorder),
                       foreground: theme.colors.brand)
                : Self(background: theme.colors.surface, border: theme.colors.line, foreground: theme.colors.ink)
        case .primary:
            // A gradient reaches the edge, as the web's transparent border over a border-box fill.
            if let gradient = theme.brandGradient {
                return Self(background: theme.actionFill, border: .clear, foreground: theme.actionForeground,
                            gradient: gradient)
            }
            return Self(background: theme.actionFill, border: theme.actionFill, foreground: theme.actionForeground)
        case .quiet:
            return Self(background: .clear, border: .clear,
                        foreground: hovered ? theme.colors.ink : theme.colors.inkSoft)
        case .secondary:
            // The default theme tints secondary actions with brand; named themes keep the muted surface.
            guard theme.usesDefaultActionTreatment else {
                return Self(background: hovered ? theme.colors.surfaceStrong : theme.colors.surfaceMuted,
                            border: .clear, foreground: theme.colors.ink)
            }
            let fill = pressed || hovered
                ? lumenColorMix(theme.colors.brand, secondaryPressedBrand, theme.colors.surface)
                : theme.colors.brandSoft
            return Self(background: fill, border: .clear, foreground: theme.colors.brand)
        case .success: return Self(background: theme.colors.success, border: theme.colors.success, foreground: theme.successForeground)
        }
    }

    /// Whether pressing changes the palette itself rather than dimming the action.
    static func hasPressedPalette(theme: LumenTheme, intent: LumenButtonIntent, tone: LumenButtonTone?) -> Bool {
        guard tone == nil else { return false }
        return intent == .outline || (intent == .secondary && theme.usesDefaultActionTreatment)
    }

    /// Solid actions gain depth on hover without altering their contrast-fitted colors. Themes
    /// with ring or offset elevation use a hover border instead of adding blurred depth.
    static func shadow(theme: LumenTheme, intent: LumenButtonIntent, enabled: Bool,
                       hovered: Bool = false) -> LumenResolvedShadow? {
        depthLevel(intent: intent, enabled: enabled, hovered: hovered).flatMap { theme.depthShadow($0) }
    }

    /// The depth step an action rests on: small for primary actions, medium for every solid action
    /// on hover, and none for other or disabled actions.
    static func depthLevel(intent: LumenButtonIntent, enabled: Bool, hovered: Bool = false) -> LumenDepthLevel? {
        guard enabled else { return nil }
        if hovered && (intent == .primary || intent == .danger || intent == .success) { return .md }
        return intent == .primary ? .sm : nil
    }
}

/// Shared state resolution for labelled and icon actions. Loading disables activation but keeps
/// the enabled resting palette; neither loading nor disabled actions respond to pointer hover.
struct LumenButtonVisualState: Equatable {
    let palette: LumenButtonPalette
    let shadow: LumenResolvedShadow?
    /// The glow layers glow themes draw in place of `shadow`.
    let glow: LumenGlowLayers?
    let hoverBorder: Color?
    let opacity: Double

    static func resolve(theme: LumenTheme, intent: LumenButtonIntent, tone: LumenButtonTone?,
                        enabled: Bool, loading: Bool, hovered: Bool, pressed: Bool) -> Self {
        let active = enabled || loading
        let pressed = enabled && !loading && pressed
        let hovered = enabled && !loading && !pressed && hovered
        let dimsWhilePressed = !LumenButtonPalette.hasPressedPalette(theme: theme, intent: intent, tone: tone)
        let palette = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, enabled: active,
                                                  pressed: pressed, hovered: hovered)
        let shadow = LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: active, hovered: hovered)
        let level = LumenButtonPalette.depthLevel(intent: intent, enabled: active, hovered: hovered)
        let solid = intent == .primary || intent == .danger || intent == .success
        return Self(
            palette: palette,
            shadow: shadow,
            glow: level.flatMap { theme.glowLayers($0) },
            hoverBorder: hovered && solid && shadow == nil
                ? lumenColorMix(palette.foreground, LumenButtonPalette.solidHoverBorderForeground, palette.background)
                : nil,
            opacity: loading ? LumenButtonPalette.loadingOpacity : pressed && dimsWhilePressed ? 0.84 : 1
        )
    }
}

public enum LumenControlSize: Sendable {
    case lg
    case md
    case sm
}

public enum LumenIconSize: Sendable {
    case lg
    case md
    case sm

    var dimension: CGFloat {
        switch self {
        case .lg: 24
        case .md: 20
        case .sm: 16
        }
    }
}

public struct LumenIcon: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenControlContentColor) private var contentColor

    private let color: Color?
    private let tone: LumenMetricTone?
    private let label: LocalizedStringKey?
    private let size: LumenIconSize
    private let source: LumenIconSource

    /// An SF Symbol. Link `LumenIcons` for `init(name:size:color:label:)` with the shared catalog.
    public init(
        systemName: String,
        size: LumenIconSize = .md,
        color: Color? = nil,
        label: LocalizedStringKey? = nil
    ) {
        self.init(.system(systemName), size: size, color: color, label: label)
    }

    /// A status symbol tinted by the surrounding theme. Supply the status in words too.
    public init(
        systemName: String,
        size: LumenIconSize = .md,
        tone: LumenMetricTone,
        label: LocalizedStringKey? = nil
    ) {
        self.init(.system(systemName), size: size, tone: tone, label: label)
    }

    package init(_ source: LumenIconSource, size: LumenIconSize = .md, color: Color? = nil, tone: LumenMetricTone? = nil,
                 label: LocalizedStringKey? = nil) {
        self.source = source
        self.size = size
        self.color = color
        self.tone = tone
        self.label = label
    }

    public var body: some View {
        iconImage
            .foregroundStyle(color ?? tone.map { metricColor($0, theme: theme) } ?? contentColor ?? theme.colors.ink)
            .frame(width: size.dimension, height: size.dimension)
            .accessibilityHidden(label == nil)
            .accessibilityLabel(label ?? "")
    }

    @ViewBuilder private var iconImage: some View {
        switch source {
        case let .asset(name, bundle):
            Image(name, bundle: bundle)
                .resizable()
                .scaledToFit()
        case let .system(systemName):
            Image(systemName: systemName)
                .font(.system(size: size.dimension, weight: .medium))
        }
    }
}

/// Where an icon comes from: an SF Symbol, or a template image in a package asset catalog.
///
/// LumenUI draws its own chrome with SF Symbols, so it ships no images. `LumenIcons` turns a
/// `LumenIconName` into an `.asset` source from its own bundle.
package enum LumenIconSource: Hashable, Sendable {
    case system(String)
    case asset(String, bundle: Bundle)

    /// The icon as an `Image`, for native containers such as `Label` and `Menu`.
    package var image: Image {
        switch self {
        case let .system(name): Image(systemName: name)
        case let .asset(name, bundle): Image(name, bundle: bundle)
        }
    }
}

public struct LumenIconButtonMetrics: Equatable, Sendable {
    public let iconSize: LumenIconSize
    public let touchTarget: CGFloat

    public static func resolve(
        _ size: LumenControlSize,
        density: LumenControlDensity = .platformDefault
    ) -> LumenIconButtonMetrics {
        switch (density, size) {
        case (.compact, .lg): LumenIconButtonMetrics(iconSize: .lg, touchTarget: 40)
        case (.compact, .md): LumenIconButtonMetrics(iconSize: .md, touchTarget: 32)
        case (.compact, .sm): LumenIconButtonMetrics(iconSize: .sm, touchTarget: 28)
        case (.regular, .lg): LumenIconButtonMetrics(iconSize: .lg, touchTarget: 52)
        case (.regular, .md): LumenIconButtonMetrics(iconSize: .md, touchTarget: 44)
        case (.regular, .sm): LumenIconButtonMetrics(iconSize: .sm, touchTarget: 44)
        }
    }
}

private struct LumenButtonLoadingKey: EnvironmentKey {
    static let defaultValue = false
}

private extension EnvironmentValues {
    var lumenButtonLoading: Bool {
        get { self[LumenButtonLoadingKey.self] }
        set { self[LumenButtonLoadingKey.self] = newValue }
    }
}

/// macOS indeterminate native indicators ignore tint. Keep ProgressView semantics while drawing
/// its indicator in the requested token color; other platforms retain the native tinted style.
private struct LumenProgressTint: ViewModifier {
    let color: Color

    func body(content: Content) -> some View {
        content
            .tint(color)
#if os(macOS)
            .progressViewStyle(LumenMacSpinnerStyle(color: color))
#endif
    }
}

#if os(macOS)
private struct LumenMacSpinnerStyle: ProgressViewStyle {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.controlSize) private var controlSize
    let color: Color

    func makeBody(configuration: Configuration) -> some View {
        let motion = LumenSpinnerMotion.resolve(reduceMotion: reduceMotion)
        let lineWidth = diameter / 8
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: !motion.animates)) { context in
            Circle()
                .trim(from: 0, to: 0.75)
                .stroke(color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .padding(lineWidth / 2)
                .rotationEffect(motion.rotation(at: context.date.timeIntervalSinceReferenceDate))
        }
        .frame(width: diameter, height: diameter)
    }

    private var diameter: CGFloat {
        switch controlSize {
        case .mini: 12
        case .small: 16
        case .regular: 20
        case .large: 32
        default: 32
        }
    }
}

/// Reuse the timeline-driven motion pattern from streaming status dots. Reduce Motion pauses the
/// timeline and keeps an opaque, stationary arc, including when the preference changes mid-cycle.
struct LumenSpinnerMotion {
    let animates: Bool

    static func resolve(reduceMotion: Bool) -> Self { Self(animates: !reduceMotion) }

    func rotation(at time: TimeInterval) -> Angle {
        guard animates, time.isFinite else { return .degrees(-90) }
        let cycle = LumenMotion.sceneDuration
        let elapsed = time.truncatingRemainder(dividingBy: cycle)
        let phase = (elapsed < 0 ? elapsed + cycle : elapsed) / cycle
        return .degrees(phase * 360 - 90)
    }
}
#endif

public struct LumenIconButtonStyle: ButtonStyle {
    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let size: LumenControlSize

    public init(intent: LumenButtonIntent = .quiet, tone: LumenButtonTone? = nil, size: LumenControlSize = .md) {
        self.intent = intent
        self.tone = tone
        self.size = size
    }

    public func makeBody(configuration: Configuration) -> some View {
        LumenIconButtonBody(configuration: configuration, intent: intent, tone: tone, size: size)
    }
}

private struct LumenIconButtonBody: View {
    @Environment(\.lumenButtonLoading) private var loading
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenToolbarScope) private var toolbar
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let intent: LumenButtonIntent
    let tone: LumenButtonTone?
    let size: LumenControlSize

    var body: some View {
        let metrics = LumenIconButtonMetrics.resolve(size, density: density)
        // Inside a toolbar the button is the compact 32-point control whatever its size.
        let side = toolbar == nil ? metrics.touchTarget : LumenToolbarMetrics.controlSize
        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        let state = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone, enabled: isEnabled,
                                                   loading: loading, hovered: hovering, pressed: configuration.isPressed)
        let palette = state.palette

        configuration.label
            .environment(\.lumenControlContentColor, palette.foreground)
            .foregroundStyle(palette.foreground)
            .frame(width: side, height: side)
            .background { LumenBrandFill(shape: Rectangle(), solid: palette.background, gradient: palette.gradient) }
            .overlay {
                shape.strokeBorder(state.hoverBorder ?? palette.border, lineWidth: theme.controlBorderWidth)
            }
            .clipShape(shape)
            // The copy that casts the shadow stays solid; glow themes cast their layers instead.
            .background {
                if let shadow = state.shadow, state.glow == nil {
                    shape.fill(palette.background).lumenShadow(shadow)
                }
            }
            .modifier(LumenGlowEffect(shape: shape, layers: state.glow, shadowFill: palette.background,
                                      borderWidth: theme.controlBorderWidth, edgeHeight: theme.buttonRadius))
            .modifier(LumenToolbarHitTarget(scope: toolbar))
            .opacity(state.opacity)
            .lumenHover($hovering)
    }
}

public struct LumenIconButton: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenToolbarScope) private var toolbar

    private let action: () -> Void
    private let disabled: Bool
    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let label: LumenTextContent
    private let loading: Bool
    private let loadingAccessibilityValue: LumenTextContent
    private let role: ButtonRole?
    private let size: LumenControlSize
    private let source: LumenIconSource

    /// An SF Symbol button. Link `LumenIcons` for the `name:` initializers with the shared catalog.
    public init(
        systemName: String,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(.system(systemName), label: .localized(label), intent: intent, tone: tone, size: size,
                  role: role, loading: loading, loadingAccessibilityValue: loadingAccessibilityValue,
                  disabled: disabled, action: action)
    }

    public init(
        systemName: String,
        label: LumenTextContent,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(.system(systemName), label: label, intent: intent, tone: tone, size: size,
                  role: role, loading: loading, loadingAccessibilityValue: loadingAccessibilityValue,
                  disabled: disabled, action: action)
    }

    package init(
        _ source: LumenIconSource,
        label: LumenTextContent,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.source = source
        self.label = label
        self.intent = intent
        self.tone = tone
        self.size = size
        self.role = role
        self.loading = loading
        self.loadingAccessibilityValue = loadingAccessibilityValue
        self.disabled = disabled
        self.action = action
    }

    public var body: some View {
        let metrics = LumenIconButtonMetrics.resolve(size, density: density)
        let iconSize: LumenIconSize = toolbar == nil ? metrics.iconSize : .sm
        let target = toolbar == nil ? metrics.touchTarget : LumenToolbarMetrics.controlSize

        Button(role: role, action: action) {
            buttonContent(size: iconSize)
                .frame(width: iconSize.dimension, height: iconSize.dimension)
                // Expose the button's target to accessibility even when the glyph becomes a spinner.
                .frame(width: target, height: target)
                .contentShape(Rectangle())
        }
        .buttonStyle(LumenIconButtonStyle(intent: intent, tone: tone, size: size))
        .disabled(disabled || loading)
        .environment(\.lumenButtonLoading, loading && !disabled && isEnabled)
        .accessibilityLabel(label.text)
        .accessibilityValue(loading ? loadingAccessibilityValue.text : Text(""))
    }

    @ViewBuilder private func buttonContent(size: LumenIconSize) -> some View {
        if loading {
#if os(tvOS)
            ProgressView()
                .environment(\.isEnabled, true)
                .modifier(LumenProgressTint(color: foregroundColor))
#else
            ProgressView()
                .environment(\.isEnabled, true)
                .controlSize(.small)
                .modifier(LumenProgressTint(color: foregroundColor))
#if os(macOS)
                .accessibilityHidden(true)
#endif
#endif
        } else {
            icon(size: size)
        }
    }

    private func icon(size: LumenIconSize) -> some View {
        LumenIcon(source, size: size)
    }

    private var foregroundColor: Color {
        LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, enabled: isEnabled && !disabled).foreground
    }
}

public struct LumenButtonMetrics: Equatable, Sendable {
    public let horizontalPadding: CGFloat
    public let minHeight: CGFloat

    public static func resolve(
        _ size: LumenControlSize,
        density: LumenControlDensity = .platformDefault
    ) -> LumenButtonMetrics {
        switch (density, size) {
        case (.compact, .lg):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.lg, minHeight: 40)
        case (.compact, .md):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.md, minHeight: 32)
        case (.compact, .sm):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.md, minHeight: 28)
        case (.regular, .lg):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.xl, minHeight: LumenControlMetrics.lgHeight)
        case (.regular, .md):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.lg, minHeight: LumenControlMetrics.mdHeight)
        case (.regular, .sm):
            LumenButtonMetrics(horizontalPadding: LumenSpacing.md, minHeight: LumenControlMetrics.smHeight)
        }
    }
}

private struct LumenButtonInsetKey: EnvironmentKey {
    static let defaultValue: CGFloat? = nil
}

private extension EnvironmentValues {
    var lumenButtonInset: CGFloat? {
        get { self[LumenButtonInsetKey.self] }
        set { self[LumenButtonInsetKey.self] = newValue }
    }
}

public extension View {
    /// Override horizontal label insets for Lumen buttons, including zero for flush quiet actions.
    func lumenButtonHorizontalInset(_ points: CGFloat?) -> some View {
        environment(\.lumenButtonInset, points.map { $0.isFinite ? max(0, $0) : 0 })
    }
}

extension LumenButtonMetrics {
    var minimumTouchHeight: CGFloat {
        #if os(iOS) || os(visionOS) || os(watchOS)
        max(44, minHeight)
        #else
        minHeight
        #endif
    }
}

public struct LumenButtonStyle: ButtonStyle {
    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let size: LumenControlSize

    public init(
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md
    ) {
        self.intent = intent
        self.tone = tone
        self.size = size
    }

    public func makeBody(configuration: Configuration) -> some View {
        LumenButtonBody(configuration: configuration, intent: intent, tone: tone, size: size)
    }
}

private struct LumenButtonBody: View {
    @Environment(\.lumenButtonInset) private var inset
    @Environment(\.lumenButtonLoading) private var loading
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenToolbarScope) private var toolbar
    @ScaledMetric(relativeTo: .footnote) private var toolbarFontSize = LumenToolbarMetrics.fontSize
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let intent: LumenButtonIntent
    let tone: LumenButtonTone?
    let size: LumenControlSize

    var body: some View {
        let metrics = LumenButtonMetrics.resolve(size, density: density)
        // Inside a toolbar the button is the compact 32-point control whatever its size, and a
        // vertical toolbar stretches it to the toolbar's width.
        let compact = toolbar != nil

        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        let outlined = theme.elevation == .offset && intent != .quiet
        let state = LumenButtonVisualState.resolve(theme: theme, intent: intent, tone: tone, enabled: isEnabled,
                                                   loading: loading, hovered: hovering, pressed: configuration.isPressed)
        let palette = state.palette

        configuration.label
            .environment(\.lumenControlContentColor, palette.foreground)
            .font(compact ? toolbarFont(outlined: outlined) : labelFont(outlined: outlined))
            .foregroundStyle(palette.foreground)
            .frame(minHeight: compact ? LumenToolbarMetrics.controlSize : theme.visibleControlHeight(metrics.minHeight))
            .padding(.horizontal, compact
                ? LumenToolbarMetrics.horizontalPadding(borderWidth: theme.controlBorderWidth)
                : (inset ?? metrics.horizontalPadding))
            .frame(minWidth: compact ? LumenToolbarMetrics.controlSize : nil,
                   maxWidth: toolbar?.vertical == true ? .infinity : nil)
            .background { LumenBrandFill(shape: Rectangle(), solid: palette.background, gradient: palette.gradient) }
            .overlay {
                shape.strokeBorder(state.hoverBorder ?? (outlined ? theme.colors.line : palette.border),
                                   lineWidth: theme.controlBorderWidth)
            }
            .clipShape(shape)
            // The copy that casts the shadow stays solid; glow themes cast their layers instead.
            .background {
                if let shadow = state.shadow, state.glow == nil {
                    shape.fill(palette.background).lumenShadow(shadow)
                }
            }
            .modifier(LumenGlowEffect(shape: shape, layers: state.glow, shadowFill: palette.background,
                                      borderWidth: theme.controlBorderWidth, edgeHeight: theme.buttonRadius))
            // Offset-elevation themes give outlined actions a solid shadow that drops while pressed.
            .modifier(LumenOffsetActionShadow(active: outlined, lifted: isEnabled && !configuration.isPressed,
                                              color: theme.colors.line))
            // Compact themes tighten the chrome while the hit target keeps its full height.
            .frame(minHeight: compact ? nil : metrics.minimumTouchHeight)
            .contentShape(shape)
            .modifier(LumenToolbarHitTarget(scope: toolbar))
            .opacity(state.opacity)
            .lumenHover($hovering)
    }

    private func labelFont(outlined: Bool) -> Font {
        let weight: Font.Weight = outlined ? .bold : .semibold
        guard theme.fontFamily != nil else { return size == .lg ? .body.weight(weight) : .callout.weight(weight) }
        return theme.font(size == .lg ? .body : .callout, weight: weight)
    }

    /// Toolbar labels are 13 points; quiet (ghost) actions drop to medium weight like the web toolbar.
    private func toolbarFont(outlined: Bool) -> Font {
        let weight: Font.Weight = intent == .quiet ? .medium : (outlined ? .bold : .semibold)
        return theme.font(size: toolbarFontSize, weight: weight)
    }
}

public struct LumenButton<Label: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let action: () -> Void
    private let disabled: Bool
    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let label: Label
    private let loading: Bool
    private var showsLoadingSpinner = true
    private var disablesWhileLoading = true
    private let loadingAccessibilityValue: LumenTextContent
    private let role: ButtonRole?
    private let size: LumenControlSize

    public init(
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole? = nil,
        disabled: Bool = false,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> Label
    ) {
        self.action = action
        self.disabled = disabled
        self.intent = intent
        self.tone = tone
        self.label = label()
        self.loading = loading
        self.loadingAccessibilityValue = loadingAccessibilityValue
        self.role = role
        self.size = size
    }

    /// Keep the loading announcement even when the host supplies its own indicator or
    /// the action remains available. Explicit and inherited disabled states still win.
    public func loadingPresentation(showsSpinner: Bool = true, disablesInteraction: Bool = true) -> Self {
        var copy = self
        copy.showsLoadingSpinner = showsSpinner
        copy.disablesWhileLoading = disablesInteraction
        return copy
    }

    public var body: some View {
        Button(role: role, action: action) {
            // Loading keeps the visible label and adds a leading spinner, as web `.ui-button--loading`.
            HStack(spacing: LumenSpacing.sm) {
                if loading && showsLoadingSpinner {
#if os(tvOS)
                    ProgressView()
                        .environment(\.isEnabled, true)
                        .modifier(LumenProgressTint(color: foregroundColor))
                        .accessibilityHidden(true)
#else
                    ProgressView()
                        .environment(\.isEnabled, true)
                        .controlSize(.small)
                        .modifier(LumenProgressTint(color: foregroundColor))
                        .accessibilityHidden(true)
#endif
                }
                label
            }
        }
        .buttonStyle(LumenButtonStyle(intent: intent, tone: tone, size: size))
        .disabled(disabled || (loading && disablesWhileLoading))
        .environment(\.lumenButtonLoading, loading && !disabled && isEnabled)
        .accessibilityValue(loading ? loadingAccessibilityValue.text : Text(""))
    }

    private var foregroundColor: Color {
        LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, enabled: isEnabled && !disabled).foreground
    }
}

public extension LumenButton where Label == Text {
    init(
        _ title: LocalizedStringKey,
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole? = nil,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: loadingAccessibilityValue,
            role: role,
            disabled: disabled,
            action: action
        ) {
            Text(title)
        }
    }

    init(
        _ title: LumenTextContent,
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole? = nil,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: loadingAccessibilityValue,
            role: role,
            disabled: disabled,
            action: action
        ) {
            title.text
        }
    }
}

/// A native text field. `characterLimit` adds grapheme validation and a counter without truncating edits.
public struct LumenTextField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool

    private let characterLimit: Int?
    private let characterCountLabel: ((LumenCharacterCountSnapshot) -> LumenTextContent)?
    private let error: Bool
    private let errorMessage: LumenTextContent?
    private let readOnly: Bool
    private let size: LumenControlSize
    private let title: LumenTextContent
    private let appearance: LumenTextFieldAppearance?
    private var keepsLabel = false
    private var placeholder: LumenTextContent?

    /// Keeps the title visible above the field while it holds text, instead of only as the
    /// placeholder that typing hides. `placeholder` then fills the empty field, such as an example
    /// value; nil leaves the empty field blank, so the title isn't drawn twice. The title stays the
    /// accessible name either way. Off by default.
    public func persistentLabel(placeholder: String? = nil) -> Self {
        var copy = self
        copy.keepsLabel = true
        copy.placeholder = placeholder.map(LumenTextContent.verbatim)
        return copy
    }

    public init(
        _ title: String,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: String? = nil,
        readOnly: Bool = false,
        characterLimit: Int? = nil,
        characterCountLabel: ((LumenCharacterCountSnapshot) -> LumenTextContent)? = nil
    ) {
        self.init(title, text: text, size: size, error: error, errorMessage: errorMessage, readOnly: readOnly,
                  appearance: nil, characterLimit: characterLimit, characterCountLabel: characterCountLabel)
    }

    /// `appearance` nil follows the surrounding `lumenFieldVariant`; a value overrides it for this field.
    public init(
        _ title: String,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: String? = nil,
        readOnly: Bool = false,
        appearance: LumenTextFieldAppearance?,
        characterLimit: Int? = nil,
        characterCountLabel: ((LumenCharacterCountSnapshot) -> LumenTextContent)? = nil
    ) {
        self.appearance = appearance
        self.title = .verbatim(title)
        _text = text
        self.characterLimit = characterLimit
        self.characterCountLabel = characterCountLabel
        self.size = size
        self.error = error
        self.errorMessage = errorMessage.map(LumenTextContent.verbatim)
        self.readOnly = readOnly
    }

    public init(
        _ title: LumenTextContent,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: LumenTextContent? = nil,
        readOnly: Bool = false,
        characterLimit: Int? = nil,
        characterCountLabel: ((LumenCharacterCountSnapshot) -> LumenTextContent)? = nil
    ) {
        self.init(title, text: text, size: size, error: error, errorMessage: errorMessage, readOnly: readOnly,
                  appearance: nil, characterLimit: characterLimit, characterCountLabel: characterCountLabel)
    }

    public init(
        _ title: LumenTextContent,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: LumenTextContent? = nil,
        readOnly: Bool = false,
        appearance: LumenTextFieldAppearance?,
        characterLimit: Int? = nil,
        characterCountLabel: ((LumenCharacterCountSnapshot) -> LumenTextContent)? = nil
    ) {
        self.appearance = appearance
        self.title = title
        _text = text
        self.characterLimit = characterLimit
        self.characterCountLabel = characterCountLabel
        self.size = size
        self.error = error
        self.errorMessage = errorMessage
        self.readOnly = readOnly
    }

    private var characterCount: LumenCharacterCountSnapshot {
        LumenCharacterCountSnapshot(text: text, max: characterLimit)
    }

    private var countLabel: LumenTextContent? { characterCount.label(format: characterCountLabel) }

    private var validationMessage: LumenTextContent? {
        if error || errorMessage != nil { return errorMessage ?? .localizedKey("Invalid value") }
        return characterCount.isOverLimit ? countLabel : nil
    }

    public var body: some View {
        Group {
            if characterCount.max != nil || keepsLabel {
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    if keepsLabel {
                        // The field already speaks the title as its name.
                        title.text.lumenFieldLabel()
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityHidden(true)
                    }
                    field
                    if characterCount.max != nil {
                        LumenCharacterCountCaption(snapshot: characterCount, label: countLabel)
                            .modifier(LumenFieldCellInset())
                    }
                }
            } else {
                field
            }
        }
        .modifier(LumenFieldCell())
        .modifier(LumenTextFieldAppearanceModifier(appearance: appearance))
    }

    /// The empty-field prompt in muted ink, which keeps the placeholder readable against every field
    /// look instead of the system's fainter placeholder gray.
    private var prompt: Text? {
        let content: LumenTextContent? = keepsLabel ? placeholder : title
        guard let content else { return nil }
        return LumenFieldPrompt.text(content.text, color: theme.colors.inkMuted)
    }

    private var field: some View {
        let state = LumenFieldState(focused: focused, invalid: validationMessage != nil, readOnly: readOnly,
                                    disabled: !isEnabled)

        return TextField(text: lumenEditableTextBinding($text, readOnly: readOnly, enabled: isEnabled),
                         prompt: prompt ?? Text(verbatim: "")) {
            title.text
        }
            .textFieldStyle(.plain)
            .font(theme.font(size == .lg ? .body : .callout, weight: .regular))
            .foregroundStyle(state.foreground(theme))
            .focused($focused)
            .disabled(readOnly || !isEnabled)
            .lumenAccessibilityHint(validationMessage)
            .accessibilityValue(Text(verbatim: text))
            .modifier(LumenFieldValueInset())
            .modifier(LumenFieldFrame(state, minHeight: LumenFieldMetrics.minHeight(size, density: density)))
    }
}

/// Placeholder text colored where the platform lets a prompt carry a foreground style; earlier
/// systems keep the system placeholder color.
enum LumenFieldPrompt {
    static func text(_ text: Text, color: Color) -> Text {
        if #available(iOS 17, macOS 14, tvOS 17, watchOS 10, visionOS 1, *) {
            return text.foregroundStyle(color)
        }
        return text
    }
}

/// Sets the field variant for one field when it has an explicit appearance; nil leaves the
/// surrounding variant in place.
private struct LumenTextFieldAppearanceModifier: ViewModifier {
    @Environment(\.lumenFieldVariant) private var inherited
    let appearance: LumenTextFieldAppearance?

    func body(content: Content) -> some View {
        content.environment(\.lumenFieldVariant, appearance?.fieldVariant ?? inherited)
    }
}

public enum LumenBadgeTone: Sendable {
    case accent
    case danger
    case neutral
    case success
    case warning
}

public enum LumenBadgeVariant: Sendable {
    case soft
    case solid
    case outline
}

public struct LumenBadge: View {
    @Environment(\.lumenTheme) private var theme

    private let content: LumenTextContent
    private let tone: LumenBadgeTone
    private let variant: LumenBadgeVariant
    private var accessory: AnyView?

    /// Decorative leading content shares the badge foreground. The text remains its name.
    public func accessory<Accessory: View>(@ViewBuilder _ accessory: () -> Accessory) -> Self {
        var copy = self
        copy.accessory = AnyView(accessory())
        return copy
    }

    public init(
        _ content: LocalizedStringKey,
        tone: LumenBadgeTone = .neutral,
        variant: LumenBadgeVariant = .soft
    ) {
        self.content = .localized(content)
        self.tone = tone
        self.variant = variant
    }

    public init(
        _ content: LumenTextContent,
        tone: LumenBadgeTone = .neutral,
        variant: LumenBadgeVariant = .soft
    ) {
        self.content = content
        self.tone = tone
        self.variant = variant
    }

    public var body: some View {
        let palette = LumenBadgePalette.resolve(theme: theme, tone: tone, variant: variant)

        HStack(spacing: LumenSpacing.xs) {
            if let accessory {
                accessory.environment(\.lumenControlContentColor, palette.foreground)
                    .accessibilityHidden(true)
            }
            content.text
        }
        .font(theme.font(.caption, weight: .semibold))
        .foregroundStyle(palette.foreground)
        .padding(.horizontal, LumenSpacing.sm)
        .padding(.vertical, LumenSpacing.xs)
        .background { LumenBrandFill(shape: Capsule(), solid: palette.fill, gradient: palette.gradient) }
        .overlay(Capsule().strokeBorder(palette.border, lineWidth: 1))
    }
}

/// Badge colors: opaque tone surfaces with hairline borders, and text that keeps contrast on them.
struct LumenBadgePalette: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color
    /// The brand gradient over `fill` on the solid brand badge, `.ui-badge--default` on the web.
    var gradient: LumenResolvedBrandGradient? = nil

    /// Share of the success hue in success badge text, as `.ui-badge--success` mixes 65% into ink.
    static let successText = 0.65

    static func resolve(theme: LumenTheme, tone: LumenBadgeTone, variant: LumenBadgeVariant = .soft) -> Self {
        if variant == .solid {
            let fill: Color
            let foreground: Color
            var gradient: LumenResolvedBrandGradient?
            switch tone {
            case .neutral:
                fill = theme.colors.brandSolid
                foreground = theme.colors.onBrand
                gradient = theme.brandGradient
            case .danger:
                fill = theme.colors.danger
                foreground = theme.colors.onDanger
            case .accent:
                fill = theme.colors.accent
                foreground = lumenReadableButtonForeground(background: fill, preferred: theme.colors.onBrand)
            case .success:
                fill = theme.colors.success
                foreground = lumenReadableButtonForeground(background: fill, preferred: theme.colors.onBrand)
            case .warning:
                fill = theme.colors.warning
                foreground = lumenReadableButtonForeground(background: fill, preferred: theme.colors.onBrand)
            }
            // A gradient reaches the edge, as the web's transparent badge border.
            return Self(fill: fill, border: gradient == nil ? fill : .clear, foreground: foreground, gradient: gradient)
        }
        let role: LumenToneRole
        let foreground: Color
        switch tone {
        case .neutral:
            return Self(fill: variant == .outline ? .clear : theme.colors.surfaceMuted,
                        border: theme.colors.line, foreground: theme.colors.inkSoft)
        case .accent:
            role = .accent
            foreground = theme.colors.accent
        case .danger:
            role = .danger
            foreground = theme.statusText(theme.colors.danger)
        case .success:
            role = .success
            foreground = theme.toneText(theme.colors.success, weight: successText)
        case .warning:
            // Warning hues are too light for small text, so warning badges read in ink.
            role = .warning
            foreground = theme.statusText(theme.colors.ink)
        }
        let surface = theme.toneSurface(role)
        return Self(fill: variant == .outline ? .clear : surface.fill, border: surface.border, foreground: foreground)
    }
}

public struct LumenDivider: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenToolbarScope) private var toolbar

    private let orientation: Axis

    /// Horizontal by default. Give vertical dividers a host height, or use them in a bounded row.
    /// Inside a `LumenToolbar` a divider separates groups: a 20-point hairline across a row, or a
    /// full-width one in a column, whatever its own orientation.
    public init(orientation: Axis = .horizontal) {
        self.orientation = orientation
    }

    public var body: some View {
        if let toolbar {
            Rectangle()
                .fill(theme.colors.line)
                .frame(width: toolbar.vertical ? nil : 1, height: toolbar.vertical ? 1 : LumenToolbarMetrics.separatorLength)
                .frame(maxWidth: toolbar.vertical ? .infinity : nil)
                .padding(toolbar.vertical ? .vertical : .horizontal, LumenToolbarMetrics.separatorMargin)
                .accessibilityHidden(true)
        } else {
            Rectangle()
                .fill(theme.colors.line)
                .frame(width: orientation == .vertical ? 1 : nil, height: orientation == .horizontal ? 1 : nil)
                .accessibilityHidden(true)
        }
    }
}

public struct LumenSpinner: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenControlContentColor) private var contentColor

    private let label: LumenTextContent
    private let tint: Color?

    public init(_ label: LocalizedStringKey = "Loading", tint: Color? = nil) {
        self.label = .localized(label)
        self.tint = tint
    }

    public init(_ label: LumenTextContent, tint: Color? = nil) {
        self.label = label
        self.tint = tint
    }

    public var body: some View {
        ProgressView()
            .modifier(LumenProgressTint(color: tint ?? contentColor ?? theme.colors.brand))
            .accessibilityLabel(label.text)
    }
}
