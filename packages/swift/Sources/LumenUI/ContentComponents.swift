// cspell:words autoreverses
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// The fill of a loading placeholder, independent of its shape and motion.
public enum LumenSkeletonPattern: Sendable {
    case solid
    case dots
}

public enum LumenSkeletonShape: Sendable {
    case circle
    case rectangle
    case text
}

/// The skeleton pulse (`.ui-skeleton--pulse`): opacity eases from 1 to 0.55 and back over 1.6
/// seconds. Reduce Motion holds the placeholder still at full opacity.
struct LumenSkeletonMotion: Equatable {
    let animates: Bool
    let dimmedOpacity: Double
    /// One full fade out and back, in seconds.
    let cycleDuration: Double

    static let pulseOpacity = 0.55
    static let pulseCycle = 1.6

    static func resolve(reduceMotion: Bool) -> Self {
        reduceMotion
            ? Self(animates: false, dimmedOpacity: 1, cycleDuration: 0)
            : Self(animates: true, dimmedOpacity: pulseOpacity, cycleDuration: pulseCycle)
    }

    func opacity(dimmed: Bool) -> Double { dimmed ? dimmedOpacity : 1 }

    /// Each half of the cycle eases in and out, as the web keyframes do; nil when the pulse is still.
    var animation: Animation? {
        animates ? .easeInOut(duration: cycleDuration / 2).repeatForever(autoreverses: true) : nil
    }
}

public struct LumenSkeleton: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenTheme) private var theme
    @State private var dimmed = false

    private let height: CGFloat
    private let label: String?
    /// Nil follows the theme: dotted in Dots unless contrast is increased, solid elsewhere.
    private let pattern: LumenSkeletonPattern?
    private let shape: LumenSkeletonShape
    private let width: CGFloat?

    /// A placeholder in the theme's default fill: dots in the Dots theme, solid otherwise and under
    /// increased contrast.
    public init(
        width: CGFloat? = nil,
        height: CGFloat = 16,
        shape: LumenSkeletonShape = .text,
        label: String? = nil
    ) {
        self.init(width: width, height: height, shape: shape, resolvedPattern: nil, label: label)
    }

    public init(
        width: CGFloat? = nil,
        height: CGFloat = 16,
        shape: LumenSkeletonShape = .text,
        pattern: LumenSkeletonPattern,
        label: String? = nil
    ) {
        self.init(width: width, height: height, shape: shape, resolvedPattern: pattern, label: label)
    }

    private init(width: CGFloat?, height: CGFloat, shape: LumenSkeletonShape,
                 resolvedPattern pattern: LumenSkeletonPattern?, label: String?) {
        self.pattern = pattern
        self.width = width
        self.height = height.isFinite && height > 0 ? height : 16
        self.shape = shape
        self.label = label
    }

    public var body: some View {
        let motion = LumenSkeletonMotion.resolve(reduceMotion: reduceMotion)
        placeholder
            .opacity(motion.opacity(dimmed: dimmed))
            .frame(maxWidth: fillsAvailableWidth ? .infinity : nil, alignment: .leading)
            .frame(width: resolvedWidth, height: height)
            .accessibilityElement(children: .ignore)
            .accessibilityHidden(label == nil)
            .accessibilityLabel(Text(label ?? ""))
            .accessibilityValue(Text(label == nil ? "" : "Loading"))
            .onAppear { updatePulse(motion) }
            .lumenOnValueChange(of: reduceMotion) { updatePulse(LumenSkeletonMotion.resolve(reduceMotion: $0)) }
    }

    /// Starts the repeating fade, or settles at full opacity without animating when motion is reduced.
    private func updatePulse(_ motion: LumenSkeletonMotion) {
        var still = Transaction(animation: nil)
        still.disablesAnimations = true
        withTransaction(still) { dimmed = false }
        guard let animation = motion.animation else { return }
        withAnimation(animation) { dimmed = true }
    }

    private var fillsAvailableWidth: Bool {
        width == nil && shape != .circle
    }

    private var resolvedWidth: CGFloat? {
        shape == .circle ? height : width
    }

    /// An explicit pattern wins; otherwise the theme picks one. Increased contrast draws the Dots
    /// default solid, as the web does for `prefers-contrast: more`.
    static func resolvedPattern(_ pattern: LumenSkeletonPattern?, theme: LumenTheme) -> LumenSkeletonPattern {
        pattern ?? (theme.dotsTreatments && !theme.increasedContrast ? .dots : .solid)
    }

    @ViewBuilder
    private var placeholder: some View {
        switch Self.resolvedPattern(pattern, theme: theme) {
        case .solid:
            skeletonShape.foregroundStyle(theme.colors.surfaceStrong)
        case .dots:
            let ink = theme.colors.inkMuted.opacity(0.5)
            Canvas { context, size in
                context.fill(Self.dotPath(in: size), with: .color(ink))
            }
            .mask(skeletonShape)
        }
    }

    // Center whole rows and columns, keeping a dot even on very thin lines.
    static func dotPath(in size: CGSize) -> Path {
        var path = Path()
        guard size.width.isFinite, size.height.isFinite, size.width > 0, size.height > 0 else { return path }
        let pitch = max(5, max(size.width, size.height) / 512)
        let columns = max(1, Int(size.width / pitch))
        let rows = max(1, Int(size.height / pitch))
        let left = (size.width - CGFloat(columns - 1) * pitch) / 2
        let top = (size.height - CGFloat(rows - 1) * pitch) / 2
        for row in 0..<rows {
            for column in 0..<columns {
                let x = left + CGFloat(column) * pitch
                let y = top + CGFloat(row) * pitch
                path.addEllipse(in: CGRect(x: x - 1.15, y: y - 1.15, width: 2.3, height: 2.3))
            }
        }
        return path
    }

    @ViewBuilder
    private var skeletonShape: some View {
        switch shape {
        case .circle:
            Circle()
        case .rectangle, .text:
            RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
        }
    }
}

public enum LumenGraphicSize: Sendable {
    case lg
    case md
    case sm

    var dimension: CGFloat {
        switch self {
        case .lg: LumenGraphics.lgFrameSize
        case .md: LumenGraphics.mdFrameSize
        case .sm: LumenGraphics.smFrameSize
        }
    }
}

public enum LumenGraphicTone: Sendable {
    case accent
    case brand
    case neutral
}

public enum LumenGraphicVariant: Sendable {
    case glow
    case grid
    case orbit
}

public struct LumenGraphic<Content: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let label: String?
    private let size: LumenGraphicSize
    private let tone: LumenGraphicTone
    private let variant: LumenGraphicVariant

    public init(
        label: String? = nil,
        size: LumenGraphicSize = .md,
        tone: LumenGraphicTone = .brand,
        variant: LumenGraphicVariant = .orbit,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.size = size
        self.tone = tone
        self.variant = variant
        self.content = content()
    }

    public var body: some View {
        ZStack {
            graphicLayer
            content
        }
        .frame(width: size.dimension, height: size.dimension)
        .clipped()
        .accessibilityElement(children: label == nil ? .ignore : .combine)
        .accessibilityHidden(label == nil)
        .accessibilityLabel(Text(label ?? ""))
    }

    private var color: Color {
        switch tone {
        case .accent: theme.colors.accent
        case .brand: theme.colors.brand
        case .neutral: theme.colors.inkMuted
        }
    }

    @ViewBuilder
    private var graphicLayer: some View {
        switch variant {
        case .glow:
            Circle()
                .fill(
                    RadialGradient(
                        colors: [color.opacity(0.3), color.opacity(0)],
                        center: .center,
                        startRadius: 0,
                        endRadius: size.dimension * 0.42
                    )
                )
                .padding(size.dimension * 0.08)
        case .grid:
            Canvas { context, canvasSize in
                var path = Path()
                for index in 0...6 {
                    let position = CGFloat(index) * canvasSize.width / 6
                    path.move(to: CGPoint(x: position, y: 0))
                    path.addLine(to: CGPoint(x: position, y: canvasSize.height))
                    path.move(to: CGPoint(x: 0, y: position))
                    path.addLine(to: CGPoint(x: canvasSize.width, y: position))
                }
                context.stroke(path, with: .color(color.opacity(0.18)), lineWidth: 1)
            }
            .padding(size.dimension * 0.12)
        case .orbit:
            Canvas { context, canvasSize in
                let bounds = CGRect(origin: .zero, size: canvasSize)
                for ratio in [0.9, 0.62, 0.34] {
                    let inset = canvasSize.width * (1 - ratio) / 2
                    context.stroke(
                        Path(ellipseIn: bounds.insetBy(dx: inset, dy: inset)),
                        with: .color(color.opacity(0.24)),
                        lineWidth: 1
                    )
                }
                var axes = Path()
                axes.move(to: CGPoint(x: canvasSize.width * 0.14, y: canvasSize.height / 2))
                axes.addLine(to: CGPoint(x: canvasSize.width * 0.86, y: canvasSize.height / 2))
                axes.move(to: CGPoint(x: canvasSize.width / 2, y: canvasSize.height * 0.14))
                axes.addLine(to: CGPoint(x: canvasSize.width / 2, y: canvasSize.height * 0.86))
                context.stroke(axes, with: .color(color.opacity(0.18)), lineWidth: 1)
            }
        }
    }
}

public enum LumenBackdropIntensity: Sendable {
    case medium
    case strong
    case subtle

    var opacity: Double {
        switch self {
        case .medium: 0.68
        case .strong: 1
        case .subtle: 0.4
        }
    }
}

public enum LumenBackdropTone: Sendable {
    case accent
    case brand
    case neutral
}

public enum LumenBackdropVariant: Sendable {
    case aurora
    case dots
    case grid
    case rays
}

public struct LumenBackdrop<Content: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let intensity: LumenBackdropIntensity
    private let tone: LumenBackdropTone
    private let variant: LumenBackdropVariant

    public init(
        intensity: LumenBackdropIntensity = .medium,
        tone: LumenBackdropTone = .brand,
        variant: LumenBackdropVariant = .aurora,
        @ViewBuilder content: () -> Content
    ) {
        self.intensity = intensity
        self.tone = tone
        self.variant = variant
        self.content = content()
    }

    public var body: some View {
        ZStack {
            backdropLayer
                .opacity(intensity.opacity)
                .accessibilityHidden(true)
            content
        }
        .clipped()
    }

    private var color: Color {
        switch tone {
        case .accent: theme.colors.accent
        case .brand: theme.colors.brand
        case .neutral: theme.colors.inkMuted
        }
    }

    private var secondaryColor: Color {
        tone == .neutral ? theme.colors.surfaceStrong : theme.colors.accent
    }

    @ViewBuilder
    private var backdropLayer: some View {
        switch variant {
        case .aurora:
            GeometryReader { proxy in
                Circle()
                    .fill(color.opacity(0.22))
                    .frame(width: proxy.size.width * 0.72)
                    .offset(x: -proxy.size.width * 0.2, y: -proxy.size.height * 0.46)
                Circle()
                    .fill(secondaryColor.opacity(0.18))
                    .frame(width: proxy.size.width * 0.62)
                    .offset(x: proxy.size.width * 0.58, y: proxy.size.height * 0.44)
            }
        case .dots:
            Canvas { context, canvasSize in
                for row in 0..<6 {
                    for column in 0..<8 {
                        let point = CGPoint(
                            x: (CGFloat(column) + 0.5) * canvasSize.width / 8,
                            y: (CGFloat(row) + 0.5) * canvasSize.height / 6
                        )
                        context.fill(
                            Path(ellipseIn: CGRect(x: point.x - 1.5, y: point.y - 1.5, width: 3, height: 3)),
                            with: .color(color.opacity(0.28))
                        )
                    }
                }
            }
        case .grid:
            Canvas { context, canvasSize in
                var path = Path()
                for index in 0...6 {
                    let x = CGFloat(index) * canvasSize.width / 6
                    let y = CGFloat(index) * canvasSize.height / 6
                    path.move(to: CGPoint(x: x, y: 0))
                    path.addLine(to: CGPoint(x: x, y: canvasSize.height))
                    path.move(to: CGPoint(x: 0, y: y))
                    path.addLine(to: CGPoint(x: canvasSize.width, y: y))
                }
                context.stroke(path, with: .color(color.opacity(0.18)), lineWidth: 1)
            }
        case .rays:
            Canvas { context, canvasSize in
                var path = Path()
                let center = CGPoint(x: canvasSize.width / 2, y: canvasSize.height / 2)
                let radius = sqrt(
                    canvasSize.width * canvasSize.width + canvasSize.height * canvasSize.height
                )
                for index in 0..<12 {
                    let angle = CGFloat(index) * .pi / 6
                    path.move(to: center)
                    path.addLine(to: CGPoint(
                        x: center.x + cos(angle) * radius,
                        y: center.y + sin(angle) * radius
                    ))
                }
                context.stroke(path, with: .color(color.opacity(0.2)), lineWidth: 1)
            }
        }
    }
}

public enum LumenIllustrationSize: Sendable {
    case lg
    case md
    case sm

    var dimension: CGFloat {
        switch self {
        case .lg: LumenGraphics.lgIllustrationSize
        case .md: LumenGraphics.mdIllustrationSize
        case .sm: LumenGraphics.smIllustrationSize
        }
    }
}

public enum LumenIllustrationTone: Sendable {
    case accent
    case auto
    case brand
    case neutral
}

public enum LumenIllustrationVariant: Sendable {
    case empty
    case error
    case offline
    case success
}

public struct LumenIllustration: View {
    @Environment(\.lumenTheme) private var theme

    private let label: String?
    private let size: LumenIllustrationSize
    private let tone: LumenIllustrationTone
    private let variant: LumenIllustrationVariant

    public init(
        variant: LumenIllustrationVariant = .empty,
        tone: LumenIllustrationTone = .auto,
        size: LumenIllustrationSize = .md,
        label: String? = nil
    ) {
        self.variant = variant
        self.tone = tone
        self.size = size
        self.label = label
    }

    public var body: some View {
        Canvas { context, canvasSize in
            let scale = min(canvasSize.width, canvasSize.height) / 120
            let lineWidth = max(2, LumenGraphics.standardStrokeWidth * scale)
            let bounds = CGRect(origin: .zero, size: canvasSize)
            context.fill(
                Path(ellipseIn: bounds.insetBy(dx: 11 * scale, dy: 11 * scale)),
                with: .color(color.opacity(LumenGraphics.washOpacity))
            )
            drawArtwork(context: &context, scale: scale, lineWidth: lineWidth)
        }
        .frame(width: size.dimension, height: size.dimension)
        .accessibilityElement(children: .ignore)
        .accessibilityHidden(label == nil)
        .accessibilityLabel(Text(label ?? ""))
    }

    private var color: Color {
        switch tone {
        case .accent: theme.colors.accent
        case .brand: theme.colors.brand
        case .neutral: theme.colors.inkMuted
        case .auto:
            switch variant {
            case .empty: theme.colors.brand
            case .error: theme.colors.danger
            case .offline: theme.colors.inkMuted
            case .success: theme.colors.success
            }
        }
    }

    private func drawArtwork(context: inout GraphicsContext, scale: CGFloat, lineWidth: CGFloat) {
        let style = StrokeStyle(lineWidth: lineWidth, lineCap: .round, lineJoin: .round)

        for element in lumenIllustrationArtwork(for: variant) {
            context.stroke(
                illustrationPath(for: element, scale: scale),
                with: .color(color),
                style: style
            )
        }
    }

    private func illustrationPath(
        for element: LumenIllustrationElement,
        scale: CGFloat
    ) -> Path {
        switch element {
        case let .circle(cx, cy, radius):
            Path(
                ellipseIn: CGRect(
                    x: (cx - radius) * scale,
                    y: (cy - radius) * scale,
                    width: radius * 2 * scale,
                    height: radius * 2 * scale
                )
            )
        case let .roundedRect(x, y, width, height, radius):
            Path(
                roundedRect: CGRect(
                    x: x * scale,
                    y: y * scale,
                    width: width * scale,
                    height: height * scale
                ),
                cornerRadius: radius * scale
            )
        case let .line(points):
            pointPath(points, scale: scale, closesPath: false)
        case let .polygon(points):
            pointPath(points, scale: scale, closesPath: true)
        case let .polyline(points):
            pointPath(points, scale: scale, closesPath: false)
        }
    }

    private func pointPath(
        _ points: [CGFloat],
        scale: CGFloat,
        closesPath: Bool
    ) -> Path {
        var path = Path()

        guard points.count >= 4 else { return path }

        path.move(to: CGPoint(x: points[0] * scale, y: points[1] * scale))

        for index in stride(from: 2, to: points.count, by: 2) {
            path.addLine(to: CGPoint(x: points[index] * scale, y: points[index + 1] * scale))
        }

        if closesPath { path.closeSubpath() }

        return path
    }
}

/// Disclosure geometry, matching the web `.ui-accordion` item.
enum LumenDisclosureMetrics {
    static let headerMinHeight: CGFloat = 56
    static let inset: CGFloat = LumenSpacing.lg
    static let indicatorSize: CGFloat = 32
    static let glyphSize: CGFloat = 16
}

/// The neutral circle that holds the disclosure chevron. The chevron points down while collapsed
/// and turns over while expanded.
struct LumenDisclosureIndicatorStyle: Equatable {
    let fill: Color
    let icon: Color
    let rotation: Double

    static func resolve(theme: LumenTheme, expanded: Bool) -> Self {
        Self(fill: theme.colors.surfaceMuted, icon: theme.colors.inkSoft, rotation: expanded ? 180 : 0)
    }
}

/// The disclosure header: no fill at rest and the muted fill while pressed or hovered.
private struct LumenDisclosureHeaderStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenDisclosureHeaderBody(configuration: configuration)
    }
}

private struct LumenDisclosureHeaderBody: View {
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .background(configuration.isPressed || hovering ? theme.colors.surfaceMuted : .clear)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

public struct LumenDisclosure<Content: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var indicatorSize: CGFloat = LumenDisclosureMetrics.indicatorSize
    @State private var internalIsExpanded: Bool

    private let content: Content
    private let customLabel: AnyView?
    private let description: String?
    private let externalIsExpanded: Binding<Bool>?
    private let title: String?

    public init(
        _ title: String,
        isExpanded: Binding<Bool>,
        description: String? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.customLabel = nil
        self.description = description
        self.externalIsExpanded = isExpanded
        _internalIsExpanded = State(initialValue: isExpanded.wrappedValue)
        self.title = title
    }

    public init(
        _ title: String,
        initiallyExpanded: Bool = false,
        description: String? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.customLabel = nil
        self.description = description
        self.externalIsExpanded = nil
        _internalIsExpanded = State(initialValue: initiallyExpanded)
        self.title = title
    }

    public init<Label: View>(
        isExpanded: Binding<Bool>,
        @ViewBuilder label: () -> Label,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.customLabel = AnyView(label())
        self.description = nil
        self.externalIsExpanded = isExpanded
        _internalIsExpanded = State(initialValue: isExpanded.wrappedValue)
        self.title = nil
    }

    public init<Label: View>(
        initiallyExpanded: Bool = false,
        @ViewBuilder label: () -> Label,
        @ViewBuilder content: () -> Content
    ) {
        self.content = content()
        self.customLabel = AnyView(label())
        self.description = nil
        self.externalIsExpanded = nil
        _internalIsExpanded = State(initialValue: initiallyExpanded)
        self.title = nil
    }

    /// A surface panel with a pressable header row and a neutral chevron indicator. The body
    /// follows the header directly, without a divider.
    public var body: some View {
        let expanded = expansionBinding.wrappedValue
        let indicator = LumenDisclosureIndicatorStyle.resolve(theme: theme, expanded: expanded)
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)
        VStack(alignment: .leading, spacing: 0) {
            Button {
                LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                    expansionBinding.wrappedValue.toggle()
                }
            } label: {
                HStack(alignment: .center, spacing: LumenSpacing.md) {
                    disclosureLabel
                        .font(theme.font(.callout, weight: .semibold))
                        .foregroundStyle(theme.colors.ink)
                        .multilineTextAlignment(.leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    LumenGlyph(.chevronDown, size: LumenDisclosureMetrics.glyphSize, relativeTo: .callout,
                               color: indicator.icon, rotation: .degrees(indicator.rotation))
                        .frame(width: indicatorSize, height: indicatorSize)
                        .background(indicator.fill, in: Circle())
                        .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration),
                                   value: expanded)
                }
                .padding(LumenDisclosureMetrics.inset)
                .frame(maxWidth: .infinity, minHeight: LumenDisclosureMetrics.headerMinHeight, alignment: .leading)
            }
            .buttonStyle(LumenDisclosureHeaderStyle())
            .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))

            if expanded {
                content
                    .font(theme.font(.callout, weight: .regular))
                    .foregroundStyle(theme.colors.inkSoft)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, LumenDisclosureMetrics.inset)
                    .padding(.bottom, LumenDisclosureMetrics.inset)
                    .lumenDisclosureBody()
            }
        }
        // A controlled binding animates the panel the same way a tap does.
        .lumenDisclosureMotion(expanded)
        .background(theme.colors.surface)
        .clipShape(shape)
        .overlay {
            shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                               lineWidth: theme.appearance.borderWidth)
                .allowsHitTesting(false)
        }
    }

    private var expansionBinding: Binding<Bool> {
        externalIsExpanded ?? Binding(
            get: { internalIsExpanded },
            set: { internalIsExpanded = $0 }
        )
    }

    @ViewBuilder
    private var disclosureLabel: some View {
        if let customLabel {
            customLabel
        } else if let title {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(title)
                    .font(theme.font(.callout, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)

                if let description {
                    Text(description)
                        .font(theme.font(.caption, weight: .regular))
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }
}
#endif
