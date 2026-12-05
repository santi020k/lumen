// cspell:words subheadline
import SwiftUI

public enum LumenEmptyStateLayout: Sendable {
    case compact
    case `default`
    case page
}

/// Empty and error state panels, matching the web `.ui-empty` and `.ui-error-state`.
enum LumenStatePanelMetrics {
    /// The empty panel's dashed border mixes 35% of the muted ink into the line.
    static let emptyBorderWeight = 0.35
    /// The empty panel's fill is the muted surface at 55% over the surface.
    static let emptyFillWeight = 0.55
    /// The dash pattern of the empty panel's 1-point border.
    static let emptyDash: [CGFloat] = [4, 3]
    static let emptyPadding: CGFloat = LumenSpacing.size2xl
    static let emptyCompactPadding: CGFloat = LumenSpacing.md
    static let errorPadding: CGFloat = LumenSpacing.size2xl
    static let errorCompactPadding: CGFloat = 20
    static let errorPagePadding: CGFloat = LumenSpacing.size3xl
    static let errorGap: CGFloat = 20
}

/// The quiet dashed panel behind an empty state.
struct LumenEmptyStateStyle: Equatable {
    let fill: Color
    let border: Color

    static func resolve(theme: LumenTheme) -> Self {
        Self(fill: lumenColorMix(theme.colors.surfaceMuted, LumenStatePanelMetrics.emptyFillWeight, theme.colors.surface),
             border: lumenColorMix(theme.colors.inkMuted, LumenStatePanelMetrics.emptyBorderWeight, theme.colors.line))
    }
}

public struct LumenEmptyState<Actions: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let actions: Actions
    private let description: LumenTextContent?
    private let layout: LumenEmptyStateLayout
    private let icon: LumenIconSource
    private let illustration: AnyView?
    private let title: LumenTextContent

    public init(
        _ title: LocalizedStringKey,
        systemName: String,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: .system(systemName), description: description.map(LumenTextContent.localized),
                  layout: layout, illustration: nil, actions: actions)
    }

    public init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: .catalog(icon), description: description.map(LumenTextContent.localized),
                  layout: layout, illustration: nil, actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        systemName: String,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: .system(systemName), description: description,
                  layout: layout, illustration: nil, actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: .catalog(icon), description: description,
                  layout: layout, illustration: nil, actions: actions)
    }

    #if os(iOS) || os(macOS) || os(visionOS)
    /// An illustration replaces the decorative icon on platforms with Lumen illustration support.
    public init(
        _ title: LocalizedStringKey,
        systemName: String,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: .system(systemName), description: description.map(LumenTextContent.localized),
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }

    public init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), source: .catalog(icon), description: description.map(LumenTextContent.localized),
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        systemName: String,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: .system(systemName), description: description,
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, source: .catalog(icon), description: description,
                  layout: layout,
                  illustration: illustration.map { AnyView(LumenIllustration(variant: $0, size: .sm)) },
                  actions: actions)
    }
    #endif

    private init(
        _ title: LumenTextContent,
        source: LumenIconSource,
        description: LumenTextContent?,
        layout: LumenEmptyStateLayout,
        illustration: AnyView?,
        actions: () -> Actions
    ) {
        self.title = title
        icon = source
        self.description = description
        self.layout = layout
        self.illustration = illustration
        self.actions = actions()
    }

    /// A centered panel with a dashed border on a faint muted fill. Page layouts drop the panel and
    /// fill the available height instead.
    public var body: some View {
        let style = LumenEmptyStateStyle.resolve(theme: theme)
        let compact = layout == .compact
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(compact ? .md : .lg), style: .continuous)
        VStack(spacing: compact ? LumenSpacing.sm : LumenSpacing.md) {
            if let illustration {
                illustration
            } else {
                LumenIcon(icon, size: compact ? .md : .lg, color: theme.colors.inkMuted)
            }

            VStack(spacing: LumenSpacing.xs + 2) {
                title.text
                    .font(theme.font(.headline, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)

                if let description {
                    description.text
                        .font(theme.font(.callout, weight: .regular))
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            actions
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: layout == .page ? 520 : 440)
        .padding(compact ? LumenStatePanelMetrics.emptyCompactPadding : LumenStatePanelMetrics.emptyPadding)
        .frame(maxWidth: .infinity, maxHeight: layout == .page ? .infinity : nil)
        .background {
            if layout != .page {
                shape.fill(style.fill)
            }
        }
        .overlay {
            if layout != .page {
                shape.strokeBorder(style.border, style: StrokeStyle(lineWidth: 1, dash: LumenStatePanelMetrics.emptyDash))
                    .allowsHitTesting(false)
            }
        }
        .accessibilityElement(children: .contain)
    }
}

public extension LumenEmptyState where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        systemName: String,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, systemName: systemName, description: description, layout: layout) {
            EmptyView()
        }
    }

    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, icon: icon, description: description, layout: layout) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        systemName: String,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, systemName: systemName, description: description, layout: layout) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default
    ) {
        self.init(title, icon: icon, description: description, layout: layout) {
            EmptyView()
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenEmptyState where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        systemName: String,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, systemName: systemName, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }

    init(
        _ title: LocalizedStringKey,
        icon: LumenIconName,
        description: LocalizedStringKey? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, icon: icon, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        systemName: String,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, systemName: systemName, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }

    init(
        _ title: LumenTextContent,
        icon: LumenIconName,
        description: LumenTextContent? = nil,
        layout: LumenEmptyStateLayout = .default,
        illustration: LumenIllustrationVariant?
    ) {
        self.init(title, icon: icon, description: description, layout: layout, illustration: illustration) {
            EmptyView()
        }
    }
}
#endif

public enum LumenErrorStateKind: Sendable {
    case error
    case offline
}

public enum LumenErrorStateLayout: Sendable {
    case compact
    case `default`
    case page
}

/// A recoverable application or content failure.
///
/// The caller owns retry behavior and should post a platform accessibility announcement when
/// replacing existing content with this state. The state itself keeps its title and recovery
/// actions discoverable without posting repeated announcements during SwiftUI updates.
public struct LumenErrorState<Graphic: View, Actions: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme

    private let actions: Actions
    private let description: LumenTextContent?
    private let graphic: Graphic
    private let kind: LumenErrorStateKind
    private let layout: LumenErrorStateLayout
    private let reference: String?
    private let referenceLabel: LumenTextContent
    private let title: LumenTextContent

    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LocalizedStringKey = "Reference",
        @ViewBuilder graphic: () -> Graphic,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), description: description.map(LumenTextContent.localized), kind: kind,
                  layout: layout, reference: reference, referenceLabel: .localized(referenceLabel),
                  graphic: graphic, actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        description: LumenTextContent? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LumenTextContent = .localizedKey("Reference"),
        @ViewBuilder graphic: () -> Graphic,
        @ViewBuilder actions: () -> Actions
    ) {
        self.title = title
        self.description = description
        self.kind = kind
        self.layout = layout
        self.reference = reference
        self.referenceLabel = referenceLabel
        self.graphic = graphic()
        self.actions = actions()
    }

    /// A calm, centered panel on the neutral surface; the tone lives on the graphic. Page layouts
    /// drop the panel frame and fill the available height.
    public var body: some View {
        let compact = layout == .compact
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(compact ? .md : .lg), style: .continuous)
        VStack(spacing: compact ? LumenSpacing.md : LumenStatePanelMetrics.errorGap) {
            graphic
                .foregroundStyle(toneColor)

            VStack(spacing: LumenSpacing.sm) {
                title.text
                    .font(theme.font(.headline, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)
                    .accessibilityAddTraits(.isHeader)

                if let description {
                    description.text
                        .font(theme.font(.callout, weight: .regular))
                        .foregroundStyle(theme.colors.inkSoft)
                        .fixedSize(horizontal: false, vertical: true)
                }

                if let reference {
                    HStack(spacing: LumenSpacing.xs) {
                        referenceLabel.text
                            .foregroundStyle(theme.colors.inkMuted)
                        Text(verbatim: reference)
                            .foregroundStyle(theme.colors.inkSoft)
                    }
                    .font(.caption.monospaced())
                    #if os(iOS) || os(macOS) || os(visionOS)
                    .textSelection(.enabled)
                    #endif
                }
            }

            actions
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: 520, maxHeight: layout == .page ? .infinity : nil)
        .padding(padding)
        .frame(maxWidth: .infinity, maxHeight: layout == .page ? .infinity : nil)
        .background {
            if layout != .page {
                shape.fill(theme.colors.surface)
            }
        }
        .overlay {
            if layout != .page {
                shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                                   lineWidth: theme.appearance.borderWidth)
                    .allowsHitTesting(false)
            }
        }
        .accessibilityElement(children: .contain)
    }

    private var padding: CGFloat {
        switch layout {
        case .compact: LumenStatePanelMetrics.errorCompactPadding
        case .default: LumenStatePanelMetrics.errorPadding
        case .page: LumenStatePanelMetrics.errorPagePadding
        }
    }

    /// Danger for failures and the muted ink for offline states, as the web `--ui-error-state-tone`.
    private var toneColor: Color {
        kind == .offline ? theme.colors.inkMuted : theme.colors.danger
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenErrorState where Graphic == LumenIllustration {
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LocalizedStringKey = "Reference",
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(
            title,
            description: description,
            kind: kind,
            layout: layout,
            reference: reference,
            referenceLabel: referenceLabel,
            graphic: {
                LumenIllustration(
                    variant: kind == .error ? .error : .offline,
                    size: layout == .compact ? .sm : .md
                )
            },
            actions: actions
        )
    }
}

public extension LumenErrorState where Graphic == LumenIllustration, Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LocalizedStringKey = "Reference"
    ) {
        self.init(
            title,
            description: description,
            kind: kind,
            layout: layout,
            reference: reference,
            referenceLabel: referenceLabel,
            actions: { EmptyView() }
        )
    }
}
#endif

#if os(iOS) || os(macOS) || os(visionOS)
public extension LumenErrorState where Graphic == LumenIllustration {
    init(
        _ title: LumenTextContent,
        description: LumenTextContent? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LumenTextContent = .localizedKey("Reference"),
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(
            title,
            description: description,
            kind: kind,
            layout: layout,
            reference: reference,
            referenceLabel: referenceLabel,
            graphic: {
                LumenIllustration(
                    variant: kind == .error ? .error : .offline,
                    size: layout == .compact ? .sm : .md
                )
            },
            actions: actions
        )
    }
}

public extension LumenErrorState where Graphic == LumenIllustration, Actions == EmptyView {
    init(
        _ title: LumenTextContent,
        description: LumenTextContent? = nil,
        kind: LumenErrorStateKind = .error,
        layout: LumenErrorStateLayout = .default,
        reference: String? = nil,
        referenceLabel: LumenTextContent = .localizedKey("Reference")
    ) {
        self.init(
            title,
            description: description,
            kind: kind,
            layout: layout,
            reference: reference,
            referenceLabel: referenceLabel,
            actions: { EmptyView() }
        )
    }
}
#endif

public struct LumenListRow<Leading: View, Content: View, Trailing: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool
    @State private var hovering = false
    @State private var pressed = false
    private let action: (() -> Void)?
    private let content: Content
    private let isSelected: Bool
    private let leading: Leading
    private let trailing: Trailing

    /// A row with leading identity, flexible content and trailing accessories.
    ///
    /// With `action`, the leading and content area becomes one button and a tap anywhere else on
    /// the row runs the same action, while controls in `trailing` keep their own taps and
    /// accessibility. `isSelected` draws the selected fill and adds the selected trait.
    public init(
        isSelected: Bool = false,
        action: (() -> Void)? = nil,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder content: () -> Content,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.isSelected = isSelected
        self.action = action
        self.leading = leading()
        self.content = content()
        self.trailing = trailing()
    }

    public var body: some View {
        let stacked = dynamicTypeSize.isAccessibilitySize
        let layout = stacked
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.md))
            : AnyLayout(HStackLayout(alignment: .center, spacing: LumenSpacing.md))
        let interactive = action != nil && isEnabled
        let fill = LumenRowFill.resolve(theme: theme, selected: isSelected,
                                        highlighted: interactive && (pressed || hovering || focused))

        let row = layout {
            primary(layout)

            trailing
                .fixedSize(horizontal: !stacked, vertical: false)
        }
        .padding(.horizontal, LumenSpacing.lg)
        .padding(.vertical, LumenSpacing.md)
        .background {
            RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous).fill(fill)
        }
        .contentShape(Rectangle())

        if let action {
            // The row stays a plain group, so modifiers applied to it reach the row button.
            row
                .onTapGesture { if isEnabled { action() } }
                .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
                .lumenHover($hovering)
        } else {
            row.accessibilityElement(children: .contain)
        }
    }

    /// Leading identity and content: the row button when the row has an action, or one selected
    /// element when only selected.
    @ViewBuilder
    private func primary(_ layout: AnyLayout) -> some View {
        let area = layout {
            leading
                .fixedSize()

            content
                .frame(maxWidth: .infinity, alignment: .leading)
        }

        if let action {
            Button(action: action) {
                area.contentShape(Rectangle())
            }
            .buttonStyle(LumenListRowButtonStyle(pressed: $pressed))
            .focused($focused)
            .accessibilityAddTraits(isSelected ? .isSelected : [])
        } else if isSelected {
            area
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isSelected)
        } else {
            area
        }
    }
}

/// Reports the row button's pressed state so the whole row, trailing slot included, takes the fill.
private struct LumenListRowButtonStyle: ButtonStyle {
    @Binding var pressed: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .lumenOnValueChange(of: configuration.isPressed) { pressed = $0 }
    }
}

public extension LumenListRow where Trailing == EmptyView {
    init(
        isSelected: Bool = false,
        action: (() -> Void)? = nil,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder content: () -> Content
    ) {
        self.init(isSelected: isSelected, action: action, leading: leading, content: content) {
            EmptyView()
        }
    }
}

public enum LumenBannerVariant: Sendable {
    case accent
    case `default`
    case destructive
    case success
    case warning
}

public struct LumenBanner<Actions: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let actions: Actions
    private let description: LocalizedStringKey?
    private let onDismiss: (() -> Void)?
    private let icon: LumenIconSource?
    private let title: LocalizedStringKey
    private let variant: LumenBannerVariant

    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        systemName: String? = nil,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, description: description, source: systemName.map(LumenIconSource.system), variant: variant,
                  onDismiss: onDismiss, actions: actions)
    }

    /// A banner led by an icon from the shared Lumen catalog instead of its tone's default icon.
    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(title, description: description, source: .catalog(icon), variant: variant, onDismiss: onDismiss,
                  actions: actions)
    }

    private init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey?,
        source: LumenIconSource?,
        variant: LumenBannerVariant,
        onDismiss: (() -> Void)?,
        actions: () -> Actions
    ) {
        self.title = title
        self.description = description
        icon = source
        self.variant = variant
        self.onDismiss = onDismiss
        self.actions = actions()
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        // An even hairline on an opaque surface; the leading tone icon carries the status.
        let surface = LumenStatusSurface.resolve(theme: theme, role: variant.toneRole, depth: nil)

        ViewThatFits(in: .horizontal) {
            horizontalContent
            verticalContent
        }
        .padding(.horizontal, LumenSpacing.lg)
        .padding(.vertical, LumenSpacing.md)
        .background { shape.fill(surface.fill) }
        .overlay { shape.strokeBorder(surface.border, lineWidth: theme.appearance.borderWidth) }
        .accessibilityElement(children: .contain)
    }

    private var message: some View {
        HStack(alignment: .top, spacing: LumenSpacing.md) {
            LumenIcon(
                icon ?? .catalog(LumenStatusIcon.resolve(variant.metricTone)),
                size: .md,
                color: accentColor
            )

            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(title)
                    .font(theme.font(.callout, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)

                if let description {
                    Text(description)
                        .font(theme.font(.caption, weight: .regular))
                        .foregroundStyle(theme.colors.inkSoft)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var dismissButton: some View {
        Group {
            if let onDismiss {
                LumenIconButton(
                    name: .x,
                    label: "Dismiss",
                    intent: .quiet,
                    size: .sm,
                    action: onDismiss
                )
            }
        }
    }

    private var horizontalContent: some View {
        HStack(alignment: .center, spacing: LumenSpacing.md) {
            message
            actions
            dismissButton
        }
    }

    private var verticalContent: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                message
                dismissButton
            }
            actions
        }
    }

    private var accentColor: Color {
        switch variant {
        case .accent: theme.colors.accent
        case .default: theme.colors.brand
        case .destructive: theme.colors.danger
        case .success: theme.colors.success
        case .warning: theme.colors.warning
        }
    }
}

extension LumenBannerVariant {
    /// The status tone behind a banner variant, which picks its default icon as on Compose.
    var metricTone: LumenMetricTone {
        switch self {
        case .accent: .accent
        case .default: .brand
        case .destructive: .danger
        case .success: .success
        case .warning: .warning
        }
    }
}

public extension LumenBanner where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        systemName: String? = nil,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil
    ) {
        self.init(
            title,
            description: description,
            systemName: systemName,
            variant: variant,
            onDismiss: onDismiss
        ) {
            EmptyView()
        }
    }

    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        variant: LumenBannerVariant = .default,
        onDismiss: (() -> Void)? = nil
    ) {
        self.init(title, description: description, icon: icon, variant: variant, onDismiss: onDismiss) {
            EmptyView()
        }
    }
}

public enum LumenMetricTone: Sendable {
    case accent
    case brand
    case danger
    case neutral
    case success
    case warning
}

/// The default status icon for each tone, shared with the Compose and React Native adapters.
enum LumenStatusIcon {
    static func resolve(_ tone: LumenMetricTone) -> LumenIconName {
        switch tone {
        case .accent, .brand: .info
        case .danger: .octagonX
        case .neutral: .circle
        case .success: .circleCheck
        case .warning: .triangleExclamationPoint
        }
    }
}

public enum LumenStatDensity: Sendable {
    case compact
    case `default`
}

/// Stat colors. The value stays ink by default; brand stats use the brand, and status tones mix
/// 55% of the hue with ink so the value keeps AA contrast. The icon tile takes the brand soft fill,
/// or the tone at 12% over the surface, and the icon follows the value color.
struct LumenStatStyle: Equatable {
    let value: Color
    let iconFill: Color
    let icon: Color

    static let toneTextWeight = 0.55
    static let iconTileWeight = 0.12

    static func resolve(theme: LumenTheme, tone: LumenMetricTone) -> Self {
        switch tone {
        case .brand:
            return Self(value: theme.colors.brand, iconFill: theme.colors.brandSoft, icon: theme.colors.brand)
        case .neutral:
            // The web's default stat: an ink value beside a brand icon on the brand-soft tile.
            return Self(value: theme.colors.ink, iconFill: theme.colors.brandSoft, icon: theme.colors.brand)
        case .accent, .danger, .success, .warning:
            let hue = tone.toneRole.color(in: theme)
            let text = theme.toneText(hue, weight: toneTextWeight)
            return Self(value: text, iconFill: lumenColorMix(hue, iconTileWeight, theme.colors.surface), icon: text)
        }
    }
}

enum LumenStatMetrics {
    static let padding: CGFloat = 20
    static let compactPadding: CGFloat = LumenSpacing.md
    static let valueSize: CGFloat = 28
    static let compactValueSize: CGFloat = 22
    static let iconTileSize: CGFloat = 32
    /// The web value tracking (`--ui-heading-tracking`, -0.02em) unless a named theme sets its own.
    static func valueTracking(_ theme: LumenTheme) -> CGFloat {
        theme.named?.typography.map { CGFloat($0.headingTracking) } ?? -0.02
    }
}

public struct LumenStat: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenStatGroupPlacement) private var groupPlacement
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .title) private var valueSize: CGFloat = LumenStatMetrics.valueSize
    @ScaledMetric(relativeTo: .title2) private var compactValueSize: CGFloat = LumenStatMetrics.compactValueSize
    @ScaledMetric(relativeTo: .footnote) private var iconTileSize: CGFloat = LumenStatMetrics.iconTileSize

    private let detail: LocalizedStringKey?
    private let density: LumenStatDensity
    private let label: LocalizedStringKey
    private let icon: LumenIconSource?
    private let tone: LumenMetricTone
    private let value: String
    private let trend: LumenStatTrend?

    public init(
        _ label: LocalizedStringKey,
        value: String,
        detail: LocalizedStringKey? = nil,
        density: LumenStatDensity = .default,
        systemName: String? = nil,
        tone: LumenMetricTone = .neutral,
        trend: LumenStatTrend? = nil
    ) {
        self.init(label, value: value, detail: detail, density: density, source: systemName.map(LumenIconSource.system),
                  tone: tone, trend: trend)
    }

    /// A stat whose icon tile shows an icon from the shared Lumen catalog.
    public init(
        _ label: LocalizedStringKey,
        value: String,
        detail: LocalizedStringKey? = nil,
        density: LumenStatDensity = .default,
        icon: LumenIconName,
        tone: LumenMetricTone = .neutral,
        trend: LumenStatTrend? = nil
    ) {
        self.init(label, value: value, detail: detail, density: density, source: .catalog(icon), tone: tone,
                  trend: trend)
    }

    private init(
        _ label: LocalizedStringKey,
        value: String,
        detail: LocalizedStringKey?,
        density: LumenStatDensity,
        source: LumenIconSource?,
        tone: LumenMetricTone,
        trend: LumenStatTrend?
    ) {
        self.label = label
        self.value = value
        self.detail = detail
        self.density = density
        icon = source
        self.tone = tone
        self.trend = trend
    }

    /// A card that reads label, value, then description, on a neutral surface; the tone colors the
    /// value and icon only.
    public var body: some View {
        let style = LumenStatStyle.resolve(theme: theme, tone: tone)
        let size = density == .compact ? compactValueSize : valueSize
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            HStack(alignment: .center, spacing: LumenSpacing.sm) {
                Text(label)
                    .font(theme.font(.footnote, weight: .medium))
                    .foregroundStyle(theme.colors.inkMuted)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let icon {
                    // The tile closes the label row without making it taller.
                    LumenIcon(icon, size: .sm, color: style.icon)
                        .frame(width: iconTileSize, height: iconTileSize)
                        .background(style.iconFill, in: RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous))
                        .padding(.vertical, -LumenSpacing.xs)
                }
            }

            Text(value)
                .font(theme.font(size: size, weight: .semibold))
                .tracking(size * LumenStatMetrics.valueTracking(theme))
                .monospacedDigit()
                .foregroundStyle(style.value)
                .padding(.bottom, detail == nil && trend == nil ? 0 : LumenSpacing.xs)

            if let trend { LumenStatTrendPill(trend: trend) }

            if let detail {
                Text(detail)
                    .font(theme.font(.footnote, weight: .regular))
                    .foregroundStyle(theme.colors.inkMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        // A stat in a group fills its grid cell; a divided group draws the frame for it.
        .frame(maxWidth: .infinity, maxHeight: groupPlacement == .standalone ? nil : .infinity, alignment: .topLeading)
        .padding(density == .compact ? LumenStatMetrics.compactPadding : LumenStatMetrics.padding)
        .background { if groupPlacement != .divided { shape.fill(theme.colors.surface) } }
        .overlay {
            if groupPlacement != .divided {
                shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                                   lineWidth: theme.appearance.borderWidth)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

extension LumenMetricTone {
    var toneRole: LumenToneRole {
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

public struct LumenGauge: View {
    @Environment(\.lumenTheme) private var theme

    private let label: LocalizedStringKey
    private let progress: LumenProgressValue
    private let icon: LumenIconSource?
    private let tone: LumenMetricTone
    private let valueLabel: String
    private let segments: Int?

    public init(
        _ label: LocalizedStringKey,
        value: Double,
        max: Double = 100,
        valueLabel: String,
        systemName: String? = nil,
        tone: LumenMetricTone = .brand,
        segments: Int? = nil
    ) {
        self.init(label, value: value, max: max, valueLabel: valueLabel, source: systemName.map(LumenIconSource.system),
                  tone: tone, segments: segments)
    }

    /// A gauge with an icon from the shared Lumen catalog above its value.
    public init(
        _ label: LocalizedStringKey,
        value: Double,
        max: Double = 100,
        valueLabel: String,
        icon: LumenIconName,
        tone: LumenMetricTone = .brand,
        segments: Int? = nil
    ) {
        self.init(label, value: value, max: max, valueLabel: valueLabel, source: .catalog(icon), tone: tone, segments: segments)
    }

    private init(
        _ label: LocalizedStringKey,
        value: Double,
        max: Double,
        valueLabel: String,
        source: LumenIconSource?,
        tone: LumenMetricTone,
        segments: Int?
    ) {
        self.label = label
        progress = LumenProgressValue.resolve(value: value, max: max)
        self.valueLabel = valueLabel
        icon = source
        self.tone = tone
        self.segments = segments
    }

    public var body: some View {
        VStack(spacing: LumenSpacing.md) {
            ZStack {
                let arcs = lumenGaugeArcs(fraction: progress.fraction, segments: segments)
                ForEach(Array(arcs.enumerated()), id: \.offset) { _, arc in
                    Circle()
                        .trim(from: arc.start, to: arc.end)
                        .stroke(theme.colors.surfaceStrong, lineWidth: 10)
                        .rotationEffect(.degrees(-90))
                    if arc.filledEnd > arc.start {
                        Circle()
                            .trim(from: arc.start, to: arc.filledEnd)
                            .stroke(accentColor, style: StrokeStyle(lineWidth: 10, lineCap: arcs.count == 1 ? .round : .butt))
                            .rotationEffect(.degrees(-90))
                    }
                }

                VStack(spacing: LumenSpacing.xs) {
                    if let icon {
                        LumenIcon(icon, size: .md, color: accentColor)
                    }
                    Text(valueLabel)
                        .font(.headline.monospacedDigit())
                        .foregroundStyle(theme.colors.ink)
                }
            }
            .frame(width: 108, height: 108)

            Text(label)
                .font(.caption.weight(.semibold))
                .foregroundStyle(theme.colors.inkSoft)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(label))
        .accessibilityValue(Text(valueLabel))
    }

    private var accentColor: Color {
        metricColor(tone, theme: theme)
    }
}

public struct LumenSectionHeader<Actions: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme

    private let actions: Actions
    private let count: String?
    private let subtitle: LumenTextContent?
    private let title: LumenTextContent
    private let leading: AnyView?

    public init(
        _ title: LocalizedStringKey,
        subtitle: LocalizedStringKey? = nil,
        count: String? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), subtitle: subtitle.map(LumenTextContent.localized), count: count, actions: actions)
    }

    public init(
        _ title: LumenTextContent,
        subtitle: LumenTextContent? = nil,
        count: String? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        self.leading = nil
        self.title = title
        self.subtitle = subtitle
        self.count = count
        self.actions = actions()
    }

    /// Decorative leading content stays outside the accessibility name; the title names the section.
    public init<Leading: View>(
        _ title: LumenTextContent,
        subtitle: LumenTextContent? = nil,
        count: String? = nil,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder actions: () -> Actions
    ) {
        self.leading = AnyView(leading())
        self.title = title
        self.subtitle = subtitle
        self.count = count
        self.actions = actions()
    }

    public init<Leading: View>(
        _ title: LocalizedStringKey,
        subtitle: LocalizedStringKey? = nil,
        count: String? = nil,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder actions: () -> Actions
    ) {
        self.init(.localized(title), subtitle: subtitle.map(LumenTextContent.localized), count: count,
                  leading: leading, actions: actions)
    }

    // `.ui-section-header`: an 18-point bold ink title with tightened tracking, a count pill, a
    // 14-point muted description, and quiet trailing actions 0.75rem × 1rem away.
    public var body: some View {
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.md))
            : AnyLayout(HStackLayout(alignment: .top, spacing: LumenSpacing.lg))

        layout {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                    if let leading { leading.accessibilityHidden(true) }
                    HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                        title.text
                            .lumenFont(size: LumenSectionHeaderMetrics.titleSize, weight: .bold, relativeTo: .title3,
                                       tracking: LumenSectionHeaderMetrics.titleTracking)
                            .foregroundStyle(theme.colors.ink)

                        if let count {
                            LumenCountPill(text: count)
                        }
                    }
                    // The title and count read as one heading for the VoiceOver headings rotor; the
                    // description and actions stay separate elements after it.
                    .accessibilityElement(children: .combine)
                    .accessibilityAddTraits(LumenSectionHeaderMetrics.titleTraits)
                }

                if let subtitle {
                    subtitle.text
                        .lumenFont(size: LumenSectionHeaderMetrics.descriptionSize, relativeTo: .subheadline)
                        .foregroundStyle(theme.colors.inkMuted)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            // Plain buttons read as quiet actions; Lumen buttons keep their own intent.
            actions
                .buttonStyle(LumenButtonStyle(intent: .quiet, size: .sm))
        }
        .accessibilityElement(children: .contain)
    }
}

/// Section header type sizes from `.ui-section-header` at its compact container width.
enum LumenSectionHeaderMetrics {
    /// `1.125rem`.
    static let titleSize: CGFloat = 18
    /// `-0.01em`.
    static let titleTracking: CGFloat = -0.01
    /// `0.875rem`.
    static let descriptionSize: CGFloat = 14
    /// The title is the section's heading, as the web header's heading element.
    static let titleTraits: AccessibilityTraits = .isHeader
}

public extension LumenSectionHeader where Actions == EmptyView {
    init(
        _ title: LocalizedStringKey,
        subtitle: LocalizedStringKey? = nil,
        count: String? = nil
    ) {
        self.init(title, subtitle: subtitle, count: count) {
            EmptyView()
        }
    }
}

public extension LumenSectionHeader where Actions == EmptyView {
    init(
        _ title: LumenTextContent,
        subtitle: LumenTextContent? = nil,
        count: String? = nil
    ) {
        self.init(title, subtitle: subtitle, count: count) {
            EmptyView()
        }
    }
}

public struct LumenStatusBar<Trailing: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let message: LocalizedStringKey
    private let icon: LumenIconSource?
    private let tone: LumenMetricTone
    private let trailing: Trailing

    public init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(message, tone: tone, source: nil, trailing: trailing)
    }

    public init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        systemName: String?,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(message, tone: tone, source: systemName.map(LumenIconSource.system), trailing: trailing)
    }

    /// A status bar led by an icon from the shared Lumen catalog instead of its tone's default icon.
    public init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        icon: LumenIconName,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(message, tone: tone, source: .catalog(icon), trailing: trailing)
    }

    private init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone,
        source: LumenIconSource?,
        trailing: () -> Trailing
    ) {
        self.message = message
        self.tone = tone
        icon = source
        self.trailing = trailing()
    }

    public var body: some View {
        HStack(alignment: .top, spacing: LumenSpacing.sm) {
            LumenIcon(
                icon ?? .catalog(LumenStatusIcon.resolve(tone)),
                size: .sm,
                color: metricColor(tone, theme: theme)
            )

            Text(message)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .layoutPriority(1)

            trailing
                .fixedSize(horizontal: true, vertical: false)
        }
        .font(.caption)
        .foregroundStyle(theme.colors.inkSoft)
        .padding(.horizontal, LumenSpacing.lg)
        .frame(minHeight: 36)
        .background(theme.colors.surfaceMuted)
        .accessibilityElement(children: .contain)
    }
}

public extension LumenStatusBar where Trailing == EmptyView {
    init(_ message: LocalizedStringKey, tone: LumenMetricTone = .neutral) {
        self.init(message, tone: tone) {
            EmptyView()
        }
    }

    init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        systemName: String?
    ) {
        self.init(message, tone: tone, systemName: systemName) {
            EmptyView()
        }
    }

    init(
        _ message: LocalizedStringKey,
        tone: LumenMetricTone = .neutral,
        icon: LumenIconName
    ) {
        self.init(message, tone: tone, icon: icon) {
            EmptyView()
        }
    }
}

private func metricColor(_ tone: LumenMetricTone, theme: LumenTheme) -> Color {
    switch tone {
    case .accent: theme.colors.accent
    case .brand: theme.colors.brand
    case .danger: theme.colors.danger
    case .neutral: theme.colors.inkMuted
    case .success: theme.colors.success
    case .warning: theme.colors.warning
    }
}
