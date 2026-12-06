import SwiftUI

public enum LumenWatchTone: Sendable {
    case accent
    case brand
    case danger
    case neutral
    case success
    case warning
}

public struct LumenWatchProgressValue: Equatable, Sendable {
    public let maximum: Double
    public let value: Double

    public static func resolve(_ value: Double, maximum: Double) -> LumenWatchProgressValue {
        let safeMaximum = maximum.isFinite && maximum > 0 ? maximum : 1
        let safeValue = value.isFinite ? min(max(value, 0), safeMaximum) : 0
        return LumenWatchProgressValue(maximum: safeMaximum, value: safeValue)
    }

    public var fraction: Double {
        value / maximum
    }

    var accessibilityPercentage: Int {
        Int(fraction * 100)
    }
}

public struct LumenWatchActionMetrics: Equatable, Sendable {
    public let dimension: CGFloat
    public let ringWidth: CGFloat

    public static func resolve(dimension: CGFloat, ringWidth: CGFloat) -> LumenWatchActionMetrics {
        let safeDimension = dimension.isFinite ? min(max(dimension, 44), 180) : 120
        let safeRingWidth = ringWidth.isFinite ? min(max(ringWidth, 2), 12) : 4
        return LumenWatchActionMetrics(dimension: safeDimension, ringWidth: safeRingWidth)
    }
}

func lumenWatchColor(_ palette: LumenColorPalette, tone: LumenWatchTone) -> Color {
    switch tone {
    case .accent:
        palette.accent
    case .brand:
        palette.brandSolid
    case .danger:
        palette.danger
    case .neutral:
        palette.inkMuted
    case .success:
        palette.success
    case .warning:
        palette.warning
    }
}

struct LumenWatchActionState: Equatable {
    let enabled: Bool
    let loading: Bool

    var canActivate: Bool { enabled && !loading }
    var showsLoading: Bool { enabled && loading }

    func perform(_ action: () -> Void) {
        if canActivate { action() }
    }
}

struct LumenWatchActionPalette: Equatable {
    let fill: Color
    let foreground: Color

    static func resolve(theme: LumenTheme, tone: LumenWatchTone, enabled: Bool) -> Self {
        guard enabled else {
            return Self(fill: theme.colors.surfaceStrong, foreground: theme.colors.inkMuted)
        }
        let fill: Color = switch tone {
        case .brand: theme.actionFill
        case .neutral: theme.colors.surfaceStrong
        default: lumenWatchColor(theme.colors, tone: tone)
        }
        let preferred: Color = switch tone {
        case .brand: theme.actionForeground
        case .danger: theme.colors.onDanger
        case .success: theme.successForeground
        case .accent, .neutral, .warning: theme.colors.ink
        }
        return Self(fill: fill, foreground: lumenReadableButtonForeground(background: fill, preferred: preferred))
    }
}

private extension LumenWatchTone {
    var role: LumenToneRole {
        switch self {
        case .accent: .accent
        case .brand: .brand
        case .danger: .danger
        case .neutral: .neutral
        case .success: .success
        case .warning: .warning
        }
    }
}

func lumenWatchTextColor(_ theme: LumenTheme, tone: LumenWatchTone) -> Color {
    switch tone {
    case .neutral, .warning: theme.colors.ink
    default: theme.toneText(tone.role.color(in: theme), weight: 0.55)
    }
}

/// The catalog icon beside a watch status: the caption size, scaled with Dynamic Type.
enum LumenWatchStatusMetrics {
    static let iconSize: CGFloat = 14
}

#if os(watchOS)
public struct LumenWatchActionButton<Label: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.isLuminanceReduced) private var isLuminanceReduced
    @Environment(\.lumenTheme) private var theme

    private let accessibilityLabel: LumenTextContent
    private let action: () -> Void
    private let dimension: CGFloat
    private let enabled: Bool
    private let label: Label
    private let loading: Bool
    private let loadingAccessibilityValue: LumenTextContent
    private let tone: LumenWatchTone

    public init(
        _ accessibilityLabel: LocalizedStringKey,
        tone: LumenWatchTone = .brand,
        dimension: CGFloat = 120,
        enabled: Bool = true,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        action: @escaping () -> Void,
        @ViewBuilder label: () -> Label
    ) {
        self.init(.localized(accessibilityLabel), tone: tone, dimension: dimension, enabled: enabled,
                  loading: loading, loadingAccessibilityValue: loadingAccessibilityValue, action: action, label: label)
    }

    public init(
        _ accessibilityLabel: LumenTextContent,
        tone: LumenWatchTone = .brand,
        dimension: CGFloat = 120,
        enabled: Bool = true,
        loading: Bool = false,
        loadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        action: @escaping () -> Void,
        @ViewBuilder label: () -> Label
    ) {
        self.accessibilityLabel = accessibilityLabel
        self.tone = tone
        self.dimension = dimension
        self.enabled = enabled
        self.loading = loading
        self.loadingAccessibilityValue = loadingAccessibilityValue
        self.action = action
        self.label = label()
    }

    public var body: some View {
        let metrics = LumenWatchActionMetrics.resolve(dimension: dimension, ringWidth: 4)
        let state = LumenWatchActionState(enabled: enabled && isEnabled, loading: loading)
        let palette = LumenWatchActionPalette.resolve(theme: theme, tone: tone, enabled: state.enabled)

        Button { state.perform(action) } label: {
            label
                .opacity(state.showsLoading ? 0 : 1)
                .overlay {
                    if state.showsLoading {
                        if reduceMotion || isLuminanceReduced {
                            LumenIcon(name: .hourglass, size: .lg)
                        } else {
                            LumenSpinner(loadingAccessibilityValue, tint: palette.foreground)
                                .environment(\.isEnabled, true)
                        }
                    }
                }
                .foregroundStyle(palette.foreground)
                .environment(\.lumenControlContentColor, palette.foreground)
                .frame(width: metrics.dimension, height: metrics.dimension)
                .background(palette.fill, in: Circle())
                .accessibilityHidden(true)
        }
        .buttonStyle(.plain)
        .disabled(!state.canActivate)
        .accessibilityLabel(accessibilityLabel.text)
        .accessibilityValue(state.showsLoading ? loadingAccessibilityValue.text : Text(""))
    }
}

public struct LumenWatchProgressRing<Content: View>: View {
    @Environment(\.isLuminanceReduced) private var isLuminanceReduced
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let lineWidth: CGFloat
    private let maximum: Double
    private let tone: LumenWatchTone
    private let value: Double

    public init(
        value: Double,
        maximum: Double = 1,
        tone: LumenWatchTone = .brand,
        lineWidth: CGFloat = 4,
        @ViewBuilder content: () -> Content
    ) {
        self.value = value
        self.maximum = maximum
        self.tone = tone
        self.lineWidth = lineWidth
        self.content = content()
    }

    public var body: some View {
        let progress = LumenWatchProgressValue.resolve(value, maximum: maximum)
        let metrics = LumenWatchActionMetrics.resolve(dimension: 120, ringWidth: lineWidth)

        ZStack {
            if !isLuminanceReduced {
                Circle()
                    .stroke(theme.colors.line.opacity(0.5), lineWidth: metrics.ringWidth)
                    .accessibilityHidden(true)
                Circle()
                    .trim(from: 0, to: progress.fraction)
                    .stroke(
                        lumenWatchColor(theme.colors, tone: tone),
                        style: StrokeStyle(lineWidth: metrics.ringWidth, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                    .accessibilityHidden(true)
            }
            content
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text("Progress"))
        .accessibilityValue(Text("\(progress.accessibilityPercentage) percent"))
    }
}

public struct LumenWatchStatus: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    private let icon: LumenIconSource?
    private let title: LocalizedStringKey
    private let tone: LumenWatchTone

    public init(
        _ title: LocalizedStringKey,
        systemName: String? = nil,
        tone: LumenWatchTone = .neutral
    ) {
        self.title = title
        icon = systemName.map(LumenIconSource.system)
        self.tone = tone
    }

    /// A status led by a decorative icon from the shared Lumen catalog.
    public init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        tone: LumenWatchTone = .neutral
    ) {
        self.title = title
        self.icon = .catalog(icon)
        self.tone = tone
    }

    public var body: some View {
        let surface = theme.toneSurface(tone.role)
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
        Group {
            switch icon {
            case let .system(systemName)?:
                Label(title, systemImage: systemName)
            case let .catalog(name)?:
                // Catalog icons follow the caption text size, as the SF Symbol label does.
                Label {
                    Text(title)
                } icon: {
                    LumenGlyph(name, size: LumenWatchStatusMetrics.iconSize, relativeTo: .caption2)
                }
            case nil:
                Text(title)
            }
        }
        .font(theme.font(.caption2, weight: .semibold))
        .foregroundStyle(lumenWatchTextColor(theme, tone: tone))
        .fixedSize(horizontal: false, vertical: true)
        .padding(.horizontal, LumenSpacing.sm)
        .padding(.vertical, LumenSpacing.xs)
        .background(surface.fill, in: shape)
        .overlay {
            shape.strokeBorder(contrast == .increased ? theme.colors.inkSoft : surface.border,
                               lineWidth: contrast == .increased ? 2 : theme.appearance.borderWidth)
                .allowsHitTesting(false)
        }
        .accessibilityElement(children: .combine)
    }
}

public struct LumenWatchMetric: View {
    @Environment(\.lumenTheme) private var theme

    private let detail: LocalizedStringKey?
    private let label: LocalizedStringKey
    private let tone: LumenWatchTone
    private let value: String

    public init(
        _ label: LocalizedStringKey,
        value: String,
        detail: LocalizedStringKey? = nil,
        tone: LumenWatchTone = .neutral
    ) {
        self.label = label
        self.value = value
        self.detail = detail
        self.tone = tone
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            Text(label)
                .font(theme.font(.caption2, weight: .regular))
                .foregroundStyle(theme.colors.inkMuted)
            Text(value)
                .font(theme.font(.body, weight: .bold))
                .monospacedDigit()
                .foregroundStyle(lumenWatchTextColor(theme, tone: tone))
            if let detail {
                Text(detail)
                    .font(theme.font(.caption2, weight: .regular))
                    .foregroundStyle(theme.colors.inkSoft)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(LumenSpacing.sm)
        .modifier(LumenPanelChrome())
        .accessibilityElement(children: .combine)
    }
}

public struct LumenWatchListRow<Content: View, Leading: View, Trailing: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let leading: Leading
    private let trailing: Trailing

    public init(
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder content: () -> Content,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.leading = leading()
        self.content = content()
        self.trailing = trailing()
    }

    public var body: some View {
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(alignment: .center, spacing: LumenSpacing.sm))
        layout {
            leading
            content
                .frame(maxWidth: .infinity, alignment: .leading)
            trailing
        }
        .font(theme.textStyles.caption)
        .foregroundStyle(theme.colors.ink)
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(LumenSpacing.sm)
        .modifier(LumenPanelChrome())
    }
}

public extension LumenWatchListRow where Leading == EmptyView, Trailing == EmptyView {
    init(@ViewBuilder content: () -> Content) {
        self.init(leading: { EmptyView() }, content: content, trailing: { EmptyView() })
    }
}
#endif
