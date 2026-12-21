import SwiftUI

public enum LumenCardVariant: Sendable {
    case accent
    case `default`
    case destructive
    case muted
    case success
    case warning
}

public struct LumenCard<Content: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    private let action: (() -> Void)?
    private let content: Content
    private let padding: LumenSurfacePadding
    private let radius: LumenSurfaceRadius
    private let variant: LumenCardVariant
    private let material: LumenSurfaceMaterial

    public init(
        variant: LumenCardVariant = .default,
        padding: LumenSurfacePadding = .xl,
        radius: LumenSurfaceRadius = .lg,
        action: (() -> Void)? = nil,
        material: LumenSurfaceMaterial = .solid,
        @ViewBuilder content: () -> Content
    ) {
        self.variant = variant
        self.padding = padding
        self.radius = radius
        self.action = action
        self.material = material
        self.content = content()
    }

    public var body: some View {
        Group {
            if let action {
                Button(action: action) {
                    cardSurface
                }
                .buttonStyle(LumenCardButtonStyle(cornerRadius: theme.surfaceRadius(radius)))
            } else {
                cardSurface
            }
        }
    }

    @ViewBuilder
    private var cardSurface: some View {
        let cornerRadius = theme.surfaceRadius(radius)
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        let resolvedMaterial = variant == .default ? material : .solid
        let surface = LumenCardSurface.resolve(theme: theme, variant: variant, increasedContrast: contrast == .increased)
        let card = content
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(padding.value * theme.appearance.spacingScale)
            .modifier(LumenSurfaceBackground(color: surface.fill, material: resolvedMaterial))
            .clipShape(shape)
            // An inside border stays whole; a centered stroke lost its outer half to the clip.
            .overlay { shape.strokeBorder(surface.border, lineWidth: theme.appearance.borderWidth) }

        // Tonal groups have no floating edge, so muted cards skip elevation entirely.
        if variant == .muted {
            card
        } else {
            card.modifier(LumenElevationEffect(cornerRadius: cornerRadius,
                                               shadowFill: resolvedMaterial == .glass ? nil : surface.fill))
        }
    }
}

/// Card fill and border for a variant. Status variants use opaque tone surfaces.
struct LumenCardSurface: Equatable {
    let fill: Color
    let border: Color

    static func resolve(theme: LumenTheme, variant: LumenCardVariant, increasedContrast: Bool) -> Self {
        let role: LumenToneRole
        switch variant {
        case .default:
            return Self(fill: theme.colors.surface, border: theme.cardBorder(increasedContrast: increasedContrast))
        case .muted:
            return Self(fill: theme.colors.surfaceMuted, border: increasedContrast ? theme.colors.line : .clear)
        case .accent: role = .accent
        case .destructive: role = .danger
        case .success: role = .success
        case .warning: role = .warning
        }
        let surface = theme.toneSurface(role)
        return Self(fill: surface.fill, border: surface.border)
    }
}

private struct LumenCardButtonStyle: ButtonStyle {
    let cornerRadius: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        LumenCardButtonBody(configuration: configuration, cornerRadius: cornerRadius)
    }
}

private struct LumenCardButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let cornerRadius: CGFloat

    var body: some View {
        let pressed = isEnabled && configuration.isPressed
        let active = isEnabled && (hovering || pressed)
        let border = pressed ? theme.colors.inkSoft : lumenColorMix(theme.colors.ink, 0.25, theme.colors.line)
        configuration.label
            // An inset edge signals interaction without dimming content or moving the card.
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(active ? border : .clear, lineWidth: theme.appearance.borderWidth)
            }
            .lumenHover($hovering)
    }
}

public enum LumenAlertVariant: Sendable {
    case `default`
    case destructive
    case success
    case warning
}

public struct LumenAlert<Content: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let variant: LumenAlertVariant

    public init(
        variant: LumenAlertVariant = .default,
        @ViewBuilder content: () -> Content
    ) {
        self.variant = variant
        self.content = content()
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        let surface = LumenStatusSurface.resolve(theme: theme, role: role)

        // Text stays in ink on every tone; the opaque tinted surface carries the status.
        HStack(alignment: .top, spacing: LumenSpacing.md) {
            LumenIcon(statusIcon, size: .md, color: theme.colors.ink)
            content.frame(maxWidth: .infinity, alignment: .leading)
        }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, LumenSpacing.lg)
            .padding(.vertical, LumenSpacing.md)
            .foregroundStyle(theme.colors.ink)
            .background { shape.fill(surface.fill).lumenShadow(surface.shadow) }
            .overlay {
                if role == nil { shape.strokeBorder(surface.border, lineWidth: theme.appearance.borderWidth) }
            }
    }

    private var statusIcon: LumenIconSource {
        switch variant {
        case .default: .info
        case .destructive: .octagonX
        case .success: .circleCheck
        case .warning: .triangleExclamationPoint
        }
    }

    private var role: LumenToneRole? {
        switch variant {
        case .default: nil
        case .destructive: .danger
        case .success: .success
        case .warning: .warning
        }
    }
}

/// The opaque surface of an alert, toast or banner. Neutral surfaces sit on the given depth;
/// toned surfaces stay flat, except floating surfaces that request depth for every tone.
struct LumenStatusSurface: Equatable {
    let fill: Color
    let border: Color
    let shadow: LumenResolvedShadow?

    static func resolve(theme: LumenTheme, role: LumenToneRole?, depth: LumenDepthLevel? = .sm,
                        tonedDepth: Bool = false) -> Self {
        let shadow = depth.flatMap { theme.depthShadow($0) }
        guard let role else {
            return Self(fill: theme.colors.surface, border: theme.colors.line, shadow: shadow)
        }
        let surface = theme.toneSurface(role)
        return Self(fill: surface.fill, border: surface.border, shadow: tonedDepth ? shadow : nil)
    }
}

public struct LumenProgressValue: Equatable, Sendable {
    public let max: Double
    public let value: Double

    public var fraction: Double { value / max }

    func percent(in locale: Locale, format: ((Double, Locale) -> String)?) -> String {
        format?(fraction, locale) ?? fraction.formatted(.percent.precision(.fractionLength(0)).locale(locale))
    }

    public static func resolve(value: Double, max: Double) -> LumenProgressValue {
        let safeMax = max.isFinite && max > 0 ? max : 100
        let finiteValue = value.isFinite ? value : 0
        let safeValue = min(safeMax, Swift.max(0, finiteValue))

        return LumenProgressValue(max: safeMax, value: safeValue)
    }
}

public struct LumenProgress: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: LumenTextContent
    private let formatPercent: ((Double, Locale) -> String)?
    private let progress: LumenProgressValue

    public init(
        value: Double = 0,
        max: Double = 100,
        label: String? = nil
    ) {
        self.init(value: value, max: max, label: label.map(LumenTextContent.verbatim) ?? .localizedKey("Progress"))
    }

    /// VoiceOver reads the supplied name and a localized percentage. Custom formatters
    /// receive a normalized fraction (0 through 1) and the current SwiftUI locale.
    public init(
        value: Double = 0,
        max: Double = 100,
        label: LumenTextContent,
        formatPercent: ((Double, Locale) -> String)? = nil
    ) {
        progress = LumenProgressValue.resolve(value: value, max: max)
        self.label = label
        self.formatPercent = formatPercent
    }

    public var body: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                Capsule().fill(theme.colors.surfaceStrong)
                // The gradient spans the filled bar, as `.ui-progress__bar` sizes its background.
                LumenBrandFill(shape: Capsule(), solid: theme.colors.brandSolid, gradient: theme.brandGradient)
                    .frame(width: geometry.size.width * progress.fraction)
            }
        }
        .frame(height: LumenSpacing.sm)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label.text)
        .accessibilityValue(Text(verbatim: progress.percent(in: locale, format: formatPercent)))
    }
}

public enum LumenAvatarSize: Sendable {
    case lg
    case md
    case sm

    var dimension: CGFloat {
        switch self {
        case .lg: 56
        case .md: 40
        case .sm: 32
        }
    }

    /// Initials size. The web avatar is the 2.5rem size with 0.875rem initials; the other sizes keep
    /// that proportion on whole points.
    var fallbackFontSize: CGFloat {
        switch self {
        case .lg: 20
        case .md: 14
        case .sm: 12
        }
    }
}

public struct LumenAvatar: View {
    @Environment(\.lumenTheme) private var theme

    private let fallback: String
    private let image: Image?
    private let label: String?
    private let size: LumenAvatarSize

    public init(
        image: Image? = nil,
        fallback: String = "?",
        size: LumenAvatarSize = .md,
        label: String? = nil
    ) {
        self.image = image
        self.fallback = fallback
        self.size = size
        self.label = label
    }

    public var body: some View {
        ZStack {
            Circle().fill(theme.colors.surfaceMuted)

            if let image {
                image
                    .resizable()
                    .scaledToFill()
            } else {
                // `.ui-avatar`: bold ink initials that shrink rather than spill out of the circle.
                Text(fallback)
                    .lumenFont(size: size.fallbackFontSize, weight: .bold, relativeTo: .callout)
                    .foregroundStyle(theme.colors.ink)
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .padding(.horizontal, LumenSpacing.xs / 2)
            }
        }
        .frame(width: size.dimension, height: size.dimension)
        .clipShape(Circle())
        .overlay {
            Circle().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityHidden(label == nil)
        .accessibilityLabel(Text(label ?? ""))
    }
}
