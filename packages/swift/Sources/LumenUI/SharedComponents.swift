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
        let halftone = LumenCardHalftone.resolve(theme: theme, variant: variant, material: resolvedMaterial,
                                                 increasedContrast: contrast == .increased)
        let card = content
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(padding.value * theme.appearance.spacingScale)
            // Drawn between the fill and the content, so it never changes layout or covers text.
            .background(alignment: .top) {
                if let halftone {
                    LumenCardHalftoneLayer(halftone: halftone)
                }
            }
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

    /// Interactive cards travel half the distance of smaller controls.
    static func scale(pressed: Bool, reduceMotion: Bool, intensity: LumenMotionIntensity) -> CGFloat {
        pressed && !reduceMotion ? (1 + intensity.pressScale) / 2 : 1
    }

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

/// The Dots halftone edge (`dots.css`): still brand dots that fade out over the top band of a
/// standard raised card. Muted, tonal and glass cards stay flat, and increased contrast drops it.
struct LumenCardHalftone: Equatable {
    static let band: CGFloat = 16
    static let pitch: CGFloat = 6
    /// The solid core of the web's `radial-gradient(circle closest-side, … 70%, transparent)` tile.
    static let dotDiameter: CGFloat = pitch * 0.7
    static let lightOpacity = 0.3
    static let darkOpacity = 0.38

    let color: Color
    let opacity: Double

    static func resolve(theme: LumenTheme, variant: LumenCardVariant, material: LumenSurfaceMaterial,
                        increasedContrast: Bool) -> Self? {
        guard theme.dotsTreatments, variant == .default, material == .solid,
              theme.appearance.material == .solid, !increasedContrast, !theme.increasedContrast else { return nil }
        return Self(color: theme.colors.brandSolid, opacity: theme.scheme == .dark ? darkOpacity : lightOpacity)
    }

    /// The opacity of a dot centered `y` points below the card's top edge; zero past the band.
    func opacity(atY y: CGFloat) -> Double {
        guard y.isFinite, y >= 0 else { return 0 }
        return opacity * Double(max(0, 1 - y / Self.band))
    }

    /// Dot centers in rows from the top edge, as the web tiles its pattern from the top-left corner.
    static func grid(width: CGFloat) -> (columns: [CGFloat], rows: [CGFloat]) {
        guard width.isFinite, width > 0 else { return ([], []) }
        let columns = (0..<Int((width / pitch).rounded(.up))).map { pitch / 2 + CGFloat($0) * pitch }
        let rows = (0..<Int((band / pitch).rounded(.up))).map { pitch / 2 + CGFloat($0) * pitch }
        return (columns, rows)
    }
}

private struct LumenCardHalftoneLayer: View {
    let halftone: LumenCardHalftone

    var body: some View {
        Canvas { context, size in
            let grid = LumenCardHalftone.grid(width: size.width)
            let diameter = LumenCardHalftone.dotDiameter
            for y in grid.rows {
                let opacity = halftone.opacity(atY: y)
                guard opacity > 0 else { continue }
                var path = Path()
                for x in grid.columns {
                    path.addEllipse(in: CGRect(x: x - diameter / 2, y: y - diameter / 2, width: diameter, height: diameter))
                }
                context.fill(path, with: .color(halftone.color.opacity(opacity)))
            }
        }
        .frame(height: LumenCardHalftone.band)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

private struct LumenCardButtonStyle: ButtonStyle {
    let cornerRadius: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        LumenCardButtonBody(configuration: configuration, cornerRadius: cornerRadius)
    }
}

private struct LumenCardButtonBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var intensity
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let cornerRadius: CGFloat

    var body: some View {
        let pressed = isEnabled && configuration.isPressed
        let active = isEnabled && (hovering || pressed)
        let border = pressed ? theme.colors.inkSoft : lumenColorMix(theme.colors.ink, 0.25, theme.colors.line)
        let scale = LumenCardSurface.scale(pressed: pressed, reduceMotion: reduceMotion, intensity: intensity)
        configuration.label
            // The inset edge also signals a press when Reduce Motion is enabled.
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(active ? border : .clear, lineWidth: theme.appearance.borderWidth)
            }
            .scaleEffect(scale)
            .animation(reduceMotion || !isEnabled ? nil : intensity.pressSpring.animation, value: scale)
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

/// Geometry of a segmented progress track: equal rounded cells split by narrow transparent gaps.
/// The fill runs continuously through the cells, so a value can end partway through one.
enum LumenProgressSegments {
    static let maximum = 24
    static let preferredGap: CGFloat = 3

    /// One cell draws the plain track; requests are bounded to 1 through 24.
    static func count(_ requested: Int) -> Int { min(maximum, Swift.max(1, requested)) }

    /// The gap narrows on small tracks so every cell stays at least as wide as a gap.
    static func gap(width: CGFloat, count: Int) -> CGFloat {
        let cells = self.count(count)
        guard cells > 1, width.isFinite, width > 0 else { return 0 }
        return min(preferredGap, width / CGFloat(2 * cells - 1))
    }

    static func cellWidth(width: CGFloat, count: Int) -> CGFloat {
        let cells = self.count(count)
        guard width.isFinite, width > 0 else { return 0 }
        return (width - CGFloat(cells - 1) * gap(width: width, count: cells)) / CGFloat(cells)
    }

    /// Where the fill ends in track space. Whole cells end at a cell's trailing edge, and the
    /// remainder covers the same share of the next cell.
    static func fillExtent(fraction: Double, width: CGFloat, count: Int) -> CGFloat {
        let cells = self.count(count)
        guard width.isFinite, width > 0 else { return 0 }
        let safeFraction = fraction.isFinite ? min(1, Swift.max(0, fraction)) : 0
        let filled = safeFraction * Double(cells)
        let whole = min(Double(cells - 1), filled.rounded(.down))
        let extent = CGFloat(filled) * cellWidth(width: width, count: cells) + CGFloat(whole) * gap(width: width, count: cells)
        return min(width, extent)
    }
}

public struct LumenProgress: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var intensity
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale

    private let label: LumenTextContent
    private let formatPercent: ((Double, Locale) -> String)?
    private let progress: LumenProgressValue
    private let segments: Int

    public init(value: Double = 0, max: Double = 100, label: String? = nil) {
        self.init(value: value, max: max, label: label, segments: 1)
    }

    public init(
        value: Double = 0,
        max: Double = 100,
        label: LumenTextContent,
        formatPercent: ((Double, Locale) -> String)? = nil
    ) {
        self.init(value: value, max: max, label: label, segments: 1, formatPercent: formatPercent)
    }

    /// - Parameter segments: Splits the track into this many equal cells, from 1 (a plain
    ///   track) through 24.
    public init(
        value: Double = 0,
        max: Double = 100,
        label: String? = nil,
        segments: Int
    ) {
        self.init(value: value, max: max, label: label.map(LumenTextContent.verbatim) ?? .localizedKey("Progress"),
                  segments: segments)
    }

    /// VoiceOver reads the supplied name and a localized percentage. Custom formatters
    /// receive a normalized fraction (0 through 1) and the current SwiftUI locale.
    public init(
        value: Double = 0,
        max: Double = 100,
        label: LumenTextContent,
        segments: Int,
        formatPercent: ((Double, Locale) -> String)? = nil
    ) {
        progress = LumenProgressValue.resolve(value: value, max: max)
        self.label = label
        self.segments = LumenProgressSegments.count(segments)
        self.formatPercent = formatPercent
    }

    private var fillAnimation: Animation? {
        reduceMotion ? nil : LumenMotion.standardEasing.animation(duration: intensity.seconds(.standard))
    }

    public var body: some View {
        GeometryReader { geometry in
            if segments > 1 {
                // Cells mask one continuous track, so the gradient spans the whole filled run.
                ZStack(alignment: .leading) {
                    Rectangle().fill(theme.colors.surfaceStrong)
                    LumenBrandFill(shape: Rectangle(), solid: theme.colors.brandSolid, gradient: theme.brandGradient)
                        .frame(width: LumenProgressSegments.fillExtent(fraction: progress.fraction,
                                                                       width: geometry.size.width, count: segments))
                        .animation(fillAnimation, value: progress.fraction)
                }
                .mask(alignment: .leading) {
                    HStack(spacing: LumenProgressSegments.gap(width: geometry.size.width, count: segments)) {
                        ForEach(0..<segments, id: \.self) { _ in Capsule() }
                    }
                }
            } else {
                ZStack(alignment: .leading) {
                    Capsule().fill(theme.colors.surfaceStrong)
                    // The gradient spans the filled bar, as `.ui-progress__bar` sizes its background.
                    LumenBrandFill(shape: Capsule(), solid: theme.colors.brandSolid, gradient: theme.brandGradient)
                        .frame(width: geometry.size.width * progress.fraction)
                        .animation(fillAnimation, value: progress.fraction)
                }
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

    /// A round avatar uses half its side. A rounded square takes the theme's medium surface
    /// radius, capped so a large theme radius can't turn it back into a circle's outline.
    func cornerRadius(rounded: Bool, themeRadius: CGFloat) -> CGFloat {
        let half = dimension / 2
        guard rounded else { return half }
        let cap = dimension / 4
        return themeRadius.isFinite ? min(cap, Swift.max(0, themeRadius)) : cap
    }
}

public struct LumenAvatar: View {
    @Environment(\.lumenTheme) private var theme

    private let fallback: String
    private let image: Image?
    private let label: String?
    private let size: LumenAvatarSize
    private let rounded: Bool

    public init(
        image: Image? = nil,
        fallback: String = "?",
        size: LumenAvatarSize = .md,
        label: String? = nil
    ) {
        self.init(image: image, fallback: fallback, size: size, label: label, rounded: false)
    }

    /// - Parameter rounded: Draws a rounded square with the theme's medium radius instead of a circle.
    public init(
        image: Image? = nil,
        fallback: String = "?",
        size: LumenAvatarSize = .md,
        label: String? = nil,
        rounded: Bool
    ) {
        self.image = image
        self.fallback = fallback
        self.size = size
        self.label = label
        self.rounded = rounded
    }

    // A corner radius of half the side is an exact circle, so one shape type serves both looks.
    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: size.cornerRadius(rounded: rounded, themeRadius: theme.surfaceRadius(.md)),
                         style: rounded ? .continuous : .circular)
    }

    public var body: some View {
        ZStack {
            shape.fill(theme.colors.surfaceMuted)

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
        .clipShape(shape)
        .overlay {
            shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityHidden(label == nil)
        .accessibilityLabel(Text(label ?? ""))
    }
}
