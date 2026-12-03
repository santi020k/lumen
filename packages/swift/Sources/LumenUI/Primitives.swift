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

    /// Share of a tone in secondary tone fills, as `.ui-button--secondary` tones mix 8% into the surface.
    static let toneSecondarySurface = 0.08
    /// Share of a tone in secondary, quiet and link tone text, mixed with ink for contrast.
    static let toneText = 0.55

    /// Disabled actions use flat neutral colors at full opacity instead of a faded fill; quiet
    /// actions only mute their text.
    static func resolve(theme: LumenTheme, intent: LumenButtonIntent, tone: LumenButtonTone?, enabled: Bool = true) -> Self {
        guard enabled else {
            return intent == .quiet
                ? Self(background: .clear, border: .clear, foreground: theme.colors.inkMuted)
                : Self(background: theme.colors.surfaceMuted, border: theme.colors.line, foreground: theme.colors.inkMuted)
        }
        if let tone {
            let accent = tone == .danger ? theme.colors.danger : theme.colors.success
            let foreground = theme.toneText(accent, weight: toneText)
            switch intent {
            case .quiet: return Self(background: .clear, border: .clear, foreground: foreground)
            case .secondary:
                return Self(background: lumenColorMix(accent, toneSecondarySurface, theme.colors.surface),
                            border: .clear, foreground: foreground)
            default: return Self(background: accent, border: accent,
                                 foreground: tone == .danger ? theme.colors.onDanger : theme.successForeground)
            }
        }
        switch intent {
        case .danger: return Self(background: theme.colors.danger, border: theme.colors.danger, foreground: theme.colors.onDanger)
        case .primary: return Self(background: theme.actionFill, border: theme.actionFill, foreground: theme.actionForeground)
        case .quiet: return Self(background: .clear, border: .clear, foreground: theme.colors.inkSoft)
        // Secondary keeps the tinted muted surface as its only edge.
        case .secondary: return Self(background: theme.colors.surfaceMuted, border: .clear, foreground: theme.colors.ink)
        case .success: return Self(background: theme.colors.success, border: theme.colors.success, foreground: theme.successForeground)
        }
    }

    /// Primary actions sit on the theme's small shadow while they can be used.
    static func shadow(theme: LumenTheme, intent: LumenButtonIntent, enabled: Bool) -> LumenResolvedShadow? {
        intent == .primary && enabled ? theme.depthShadow(.sm) : nil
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
    private let label: LocalizedStringKey?
    private let name: LumenIconName?
    private let size: LumenIconSize
    private let systemName: String?

    public init(
        name: LumenIconName,
        size: LumenIconSize = .md,
        color: Color? = nil,
        label: LocalizedStringKey? = nil
    ) {
        self.name = name
        self.systemName = nil
        self.size = size
        self.color = color
        self.label = label
    }

    public init(
        systemName: String,
        size: LumenIconSize = .md,
        color: Color? = nil,
        label: LocalizedStringKey? = nil
    ) {
        self.name = nil
        self.systemName = systemName
        self.size = size
        self.color = color
        self.label = label
    }

    public var body: some View {
        iconImage
            .foregroundStyle(color ?? contentColor ?? theme.colors.ink)
            .frame(width: size.dimension, height: size.dimension)
            .accessibilityHidden(label == nil)
            .accessibilityLabel(label ?? "")
    }

    @ViewBuilder private var iconImage: some View {
        if let name {
            Image(lumenIcon: name)
                .resizable()
                .scaledToFit()
        } else if let systemName {
            Image(systemName: systemName)
                .font(.system(size: size.dimension, weight: .medium))
        }
    }
}

/// Where a component's icon comes from: the shared Lumen catalog or an SF Symbol name. Components
/// that offer both `icon:` and `systemName:` initializers store one source and keep one body.
enum LumenIconSource: Equatable, Sendable {
    case catalog(LumenIconName)
    case system(String)
}

extension LumenIcon {
    init(_ source: LumenIconSource, size: LumenIconSize = .md, color: Color? = nil, label: LocalizedStringKey? = nil) {
        switch source {
        case let .catalog(name): self.init(name: name, size: size, color: color, label: label)
        case let .system(systemName): self.init(systemName: systemName, size: size, color: color, label: label)
        }
    }
}

public extension Image {
    /// A shared catalog icon for native containers such as `tabItem`, `Menu`, `Label` and toolbars
    /// that take an `Image`. The asset catalog marks every icon as a template, so it follows the
    /// surrounding tint or foreground style.
    init(lumenIcon name: LumenIconName) {
        self.init(name.assetName, bundle: .module)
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

public struct LumenIconButtonStyle: ButtonStyle {
    @Environment(\.lumenButtonLoading) private var loading
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let size: LumenControlSize

    public init(intent: LumenButtonIntent = .quiet, tone: LumenButtonTone? = nil, size: LumenControlSize = .md) {
        self.intent = intent
        self.tone = tone
        self.size = size
    }

    public func makeBody(configuration: Configuration) -> some View {
        let metrics = LumenIconButtonMetrics.resolve(size, density: density)
        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        // Loading disables the button but keeps its palette, so the spinner stays on the action color.
        let active = isEnabled || loading
        let palette = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, enabled: active)

        configuration.label
            .environment(\.lumenControlContentColor, palette.foreground)
            .foregroundStyle(palette.foreground)
            .frame(width: metrics.touchTarget, height: metrics.touchTarget)
            .background(palette.background)
            .overlay {
                shape.strokeBorder(palette.border, lineWidth: theme.controlBorderWidth)
            }
            .clipShape(shape)
            .background {
                if let shadow = LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: active) {
                    shape.fill(palette.background).lumenShadow(shadow)
                }
            }
            .opacity(isEnabled && !loading && configuration.isPressed ? 0.84 : 1)
    }
}

public struct LumenIconButton: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme

    private let action: () -> Void
    private let disabled: Bool
    private let intent: LumenButtonIntent
    private let tone: LumenButtonTone?
    private let label: LocalizedStringKey
    private let loading: Bool
    private let loadingAccessibilityValue: LumenTextContent
    private let name: LumenIconName?
    private let role: ButtonRole?
    private let size: LumenControlSize
    private let systemName: String?

    public init(
        name: LumenIconName,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            name: name,
            label: label,
            intent: intent,
            tone: tone,
            size: size,
            role: nil,
            loading: false,
            disabled: disabled,
            action: action
        )
    }

    public init(
        name: LumenIconName,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole?,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            name: name,
            label: label,
            intent: intent,
            tone: tone,
            size: size,
            role: role,
            loading: false,
            disabled: disabled,
            action: action
        )
    }

    public init(
        name: LumenIconName,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.name = name
        self.systemName = nil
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

    public init(
        systemName: String,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            systemName: systemName,
            label: label,
            intent: intent,
            tone: tone,
            size: size,
            role: nil,
            loading: false,
            disabled: disabled,
            action: action
        )
    }

    public init(
        systemName: String,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole?,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            systemName: systemName,
            label: label,
            intent: intent,
            tone: tone,
            size: size,
            role: role,
            loading: false,
            disabled: disabled,
            action: action
        )
    }

    public init(
        systemName: String,
        label: LocalizedStringKey,
        intent: LumenButtonIntent = .quiet,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        role: ButtonRole? = nil,
        loading: Bool,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.name = nil
        self.systemName = systemName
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

        Button(role: role, action: action) {
            buttonContent(size: metrics.iconSize)
                .frame(width: metrics.iconSize.dimension, height: metrics.iconSize.dimension)
        }
        .buttonStyle(LumenIconButtonStyle(intent: intent, tone: tone, size: size))
        .disabled(disabled || loading)
        .environment(\.lumenButtonLoading, loading && !disabled && isEnabled)
        .accessibilityLabel(label)
        .accessibilityValue(loading ? loadingAccessibilityValue.text : Text(""))
    }

    @ViewBuilder private func buttonContent(size: LumenIconSize) -> some View {
        if loading {
#if os(tvOS)
            ProgressView()
                .environment(\.isEnabled, true)
                .tint(foregroundColor)
#else
            ProgressView()
                .environment(\.isEnabled, true)
                .controlSize(.small)
                .tint(foregroundColor)
#endif
        } else {
            icon(size: size)
        }
    }

    @ViewBuilder private func icon(size: LumenIconSize) -> some View {
        if let name {
            LumenIcon(name: name, size: size, color: foregroundColor)
        } else if let systemName {
            LumenIcon(systemName: systemName, size: size, color: foregroundColor)
        }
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

public struct LumenButtonStyle: ButtonStyle {
    @Environment(\.lumenButtonLoading) private var loading
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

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
        let metrics = LumenButtonMetrics.resolve(size, density: density)

        let shape = RoundedRectangle(cornerRadius: theme.buttonRadius, style: .continuous)
        let outlined = theme.elevation == .offset && intent != .quiet
        // Loading disables the button but keeps its palette, so the spinner stays on the action color.
        let active = isEnabled || loading
        let palette = LumenButtonPalette.resolve(theme: theme, intent: intent, tone: tone, enabled: active)

        configuration.label
            .environment(\.lumenControlContentColor, palette.foreground)
            .font(labelFont(outlined: outlined))
            .foregroundStyle(palette.foreground)
            .frame(minHeight: theme.visibleControlHeight(metrics.minHeight))
            .padding(.horizontal, metrics.horizontalPadding)
            .background(palette.background)
            .overlay {
                shape.strokeBorder(outlined ? theme.colors.line : palette.border, lineWidth: theme.controlBorderWidth)
            }
            .clipShape(shape)
            .background {
                if let shadow = LumenButtonPalette.shadow(theme: theme, intent: intent, enabled: active) {
                    shape.fill(palette.background).lumenShadow(shadow)
                }
            }
            // Offset-elevation themes give outlined actions a solid shadow that drops while pressed.
            .modifier(LumenOffsetActionShadow(active: outlined, lifted: isEnabled && !configuration.isPressed,
                                              color: theme.colors.line))
            // Compact themes tighten the chrome while the hit target keeps its full height.
            .frame(minHeight: metrics.minHeight)
            .contentShape(shape)
            .opacity(isEnabled && !loading && configuration.isPressed ? 0.84 : 1)
    }

    private func labelFont(outlined: Bool) -> Font {
        let weight: Font.Weight = outlined ? .bold : .semibold
        guard theme.fontFamily != nil else { return size == .lg ? .body.weight(weight) : .callout.weight(weight) }
        return theme.font(size == .lg ? .body : .callout, weight: weight)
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
    private let loadingAccessibilityValue: LumenTextContent
    private let role: ButtonRole?
    private let size: LumenControlSize

    public init(
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        disabled: Bool = false,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> Label
    ) {
        self.init(
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: .localizedKey("Loading"),
            disabled: disabled,
            action: action,
            label: label
        )
    }

    public init(
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void,
        @ViewBuilder label: () -> Label
    ) {
        self.init(
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: loadingAccessibilityValue,
            role: nil,
            disabled: disabled,
            action: action,
            label: label
        )
    }

    public init(
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole?,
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

    public var body: some View {
        Button(role: role, action: action) {
            label
                .opacity(loading ? 0 : 1)
                .overlay {
                    if loading {
#if os(tvOS)
                        ProgressView()
                            .environment(\.isEnabled, true)
                            .tint(foregroundColor)
                            .accessibilityHidden(true)
#else
                        ProgressView()
                            .environment(\.isEnabled, true)
                            .controlSize(.small)
                            .tint(foregroundColor)
                            .accessibilityHidden(true)
#endif
                    }
                }
        }
        .buttonStyle(LumenButtonStyle(intent: intent, tone: tone, size: size))
        .disabled(disabled || loading)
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
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            title,
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: .localizedKey("Loading"),
            disabled: disabled,
            action: action
        )
    }

    init(
        _ title: LocalizedStringKey,
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            title,
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: loadingAccessibilityValue,
            role: nil,
            disabled: disabled,
            action: action
        )
    }

    init(
        _ title: LocalizedStringKey,
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole?,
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
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            title,
            intent: intent,
            tone: tone,
            size: size,
            loading: loading,
            loadingAccessibilityValue: loadingAccessibilityValue,
            role: nil,
            disabled: disabled,
            action: action
        )
    }

    init(
        _ title: LumenTextContent,
        intent: LumenButtonIntent = .primary,
        tone: LumenButtonTone? = nil,
        size: LumenControlSize = .md,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        role: ButtonRole?,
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

public struct LumenTextField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool

    private let error: Bool
    private let errorMessage: LumenTextContent?
    private let size: LumenControlSize
    private let title: LumenTextContent

    public init(
        _ title: String,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: String? = nil
    ) {
        self.title = .verbatim(title)
        _text = text
        self.size = size
        self.error = error
        self.errorMessage = errorMessage.map(LumenTextContent.verbatim)
    }

    public init(
        _ title: LumenTextContent,
        text: Binding<String>,
        size: LumenControlSize = .md,
        error: Bool = false,
        errorMessage: LumenTextContent? = nil
    ) {
        self.title = title
        _text = text
        self.size = size
        self.error = error
        self.errorMessage = errorMessage
    }

    public var body: some View {
        let validationMessage = error || errorMessage != nil
            ? errorMessage ?? .localized(LocalizedStringKey("Invalid value"))
            : nil
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: focused, invalid: validationMessage != nil,
                                              readOnly: false, disabled: !isEnabled)

        TextField(text: $text) {
            title.text
        }
            .textFieldStyle(.plain)
            .font(theme.font(size == .lg ? .body : .callout, weight: .regular))
            .foregroundStyle(chrome.foreground)
            .focused($focused)
            .frame(minHeight: LumenFieldMetrics.minHeight(size, density: density))
            .padding(.horizontal, LumenSpacing.md)
            .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: theme.controlRadius))
            .lumenAccessibilityHint(validationMessage)
            .accessibilityValue(Text(verbatim: text))
    }
}

public enum LumenBadgeTone: Sendable {
    case accent
    case danger
    case neutral
    case success
    case warning
}

public struct LumenBadge: View {
    @Environment(\.lumenTheme) private var theme

    private let content: LumenTextContent
    private let tone: LumenBadgeTone

    public init(
        _ content: LocalizedStringKey,
        tone: LumenBadgeTone = .neutral
    ) {
        self.content = .localized(content)
        self.tone = tone
    }

    public init(
        _ content: LumenTextContent,
        tone: LumenBadgeTone = .neutral
    ) {
        self.content = content
        self.tone = tone
    }

    public var body: some View {
        let palette = LumenBadgePalette.resolve(theme: theme, tone: tone)

        content.text
            .font(theme.font(.caption, weight: .semibold))
            .foregroundStyle(palette.foreground)
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.vertical, LumenSpacing.xs)
            .background(Capsule().fill(palette.fill))
            .overlay(Capsule().strokeBorder(palette.border, lineWidth: 1))
    }
}

/// Badge colors: opaque tone surfaces with hairline borders, and text that keeps contrast on them.
struct LumenBadgePalette: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color

    /// Share of the success hue in success badge text, as `.ui-badge--success` mixes 65% into ink.
    static let successText = 0.65

    static func resolve(theme: LumenTheme, tone: LumenBadgeTone) -> Self {
        let role: LumenToneRole
        let foreground: Color
        switch tone {
        case .neutral:
            return Self(fill: theme.colors.surfaceMuted, border: theme.colors.line, foreground: theme.colors.inkSoft)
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
        return Self(fill: surface.fill, border: surface.border, foreground: foreground)
    }
}

public struct LumenDivider: View {
    @Environment(\.lumenTheme) private var theme

    public init() {}

    public var body: some View {
        Rectangle()
            .fill(theme.colors.line)
            .frame(height: 1)
            .accessibilityHidden(true)
    }
}

public struct LumenSpinner: View {
    @Environment(\.lumenTheme) private var theme

    private let label: LumenTextContent
    private let tint: Color?

    public init(_ label: LocalizedStringKey = "Loading") {
        self.init(label, tint: nil)
    }

    public init(_ label: LocalizedStringKey = "Loading", tint: Color?) {
        self.label = .localized(label)
        self.tint = tint
    }

    public init(_ label: LumenTextContent) {
        self.init(label, tint: nil)
    }

    public init(_ label: LumenTextContent, tint: Color?) {
        self.label = label
        self.tint = tint
    }

    public var body: some View {
        ProgressView()
            .tint(tint ?? theme.colors.brand)
            .accessibilityLabel(label.text)
    }
}
