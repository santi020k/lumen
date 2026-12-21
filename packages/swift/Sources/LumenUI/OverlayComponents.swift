// cspell:words subheadline
import CoreTransferable
import SwiftUI

private struct LumenAlertDialogModifier: ViewModifier {
    @Binding var isPresented: Bool

    let cancelLabel: LocalizedStringKey
    let confirmDisabled: Bool
    let confirmLabel: LocalizedStringKey
    let confirmLoading: Bool
    let confirmLoadingAccessibilityValue: LumenTextContent
    let confirmRole: ButtonRole?
    let description: LocalizedStringKey?
    let onConfirm: () -> Void
    let title: LocalizedStringKey

    func body(content: Content) -> some View {
        content.alert(title, isPresented: $isPresented) {
            Button(cancelLabel, role: .cancel) {}
            Button(role: confirmRole, action: onConfirm) {
                HStack(spacing: LumenSpacing.sm) {
                    if confirmLoading {
#if os(tvOS)
                        ProgressView()
#else
                        ProgressView()
                            .controlSize(.small)
#endif
                    }
                    Text(confirmLabel)
                }
            }
            .disabled(confirmDisabled || confirmLoading)
            .accessibilityValue(confirmLoading ? confirmLoadingAccessibilityValue.text : Text(""))
        } message: {
            if let description {
                Text(description)
            }
        }
    }
}

public extension View {
    /// Presents a controlled native confirmation alert with explicit cancel and confirm actions.
    func lumenAlertDialog(
        isPresented: Binding<Bool>,
        title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        confirmLabel: LocalizedStringKey,
        cancelLabel: LocalizedStringKey = "Cancel",
        confirmRole: ButtonRole? = nil,
        confirmDisabled: Bool = false,
        confirmLoading: Bool = false,
        confirmLoadingAccessibilityValue: LumenTextContent = .localizedKey("Loading"),
        onConfirm: @escaping () -> Void
    ) -> some View {
        modifier(
            LumenAlertDialogModifier(
                isPresented: isPresented,
                cancelLabel: cancelLabel,
                confirmDisabled: confirmDisabled,
                confirmLabel: confirmLabel,
                confirmLoading: confirmLoading,
                confirmLoadingAccessibilityValue: confirmLoadingAccessibilityValue,
                confirmRole: confirmRole,
                description: description,
                onConfirm: onConfirm,
                title: title
            )
        )
    }
}

private struct LumenSheetModifier<SheetContent: View, Actions: View>: ViewModifier {
    @Binding var isPresented: Bool
    @Environment(\.lumenScopedScheme) var scopedScheme
    @Environment(\.lumenTheme) var theme

    let actions: Actions
    let description: LumenTextContent?
    let closeLabel: LumenTextContent?
    let dismissible: Bool
    let onDismiss: () -> Void
    let sheetContent: SheetContent
    let scrollable: Bool
    let title: LumenTextContent?

    func body(content: Content) -> some View {
        content.sheet(isPresented: $isPresented, onDismiss: onDismiss) {
            LumenSheetLayout(
                title: title,
                description: description,
                scrollable: scrollable,
                sheetContent: sheetContent,
                actions: actions,
                closeLabel: dismissible ? closeLabel : nil,
                onClose: { isPresented = false }
            )
            .background {
                if let scopedScheme {
                    Color.clear.preferredColorScheme(scopedScheme)
                }
            }
            .modifier(LumenPresentationSurface(color: theme.colors.surface))
            .interactiveDismissDisabled(!dismissible)
            .lumenOutsideToolbar()
        }
    }
}

/// Fills a presented sheet with the Lumen surface, as `.ui-sheet` does. iOS 16.4 and its peers
/// recolor the system presentation itself; earlier releases paint the surface edge to edge behind
/// the content. The dimming behind the sheet stays system-owned.
private struct LumenPresentationSurface: ViewModifier {
    let color: Color

    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(iOS 16.4, macOS 13.3, tvOS 16.4, watchOS 9.4, *) {
            content.presentationBackground(color)
        } else {
            content.background { color.ignoresSafeArea() }
        }
    }
}

/// Sheet type and frame from `.ui-dialog`: an 18-point semibold title, a 14-point description,
/// and one 1.5rem frame whose facing region edges split into 0.75rem halves.
enum LumenSheetMetrics {
    static let titleSize: CGFloat = 18
    static let descriptionSize: CGFloat = 14
    /// `0.375rem` between the title and description.
    static let headingSpacing: CGFloat = 6
    static let framePadding: CGFloat = LumenSpacing.xl
    static let regionGap: CGFloat = LumenSpacing.md
}

/// Whether a scrolling body hides content above or below its viewport. The web dialog draws its
/// header hairline only once the body scrolls away from the top, and its footer hairline only while
/// more content waits below.
struct LumenScrollEdges: Equatable {
    var contentAbove: Bool
    var contentBelow: Bool

    static let none = Self(contentAbove: false, contentBelow: false)

    /// `offset` is how far the content has scrolled from its top. A half-point tolerance absorbs
    /// layout rounding, and an unmeasured viewport reports no hidden content.
    static func resolve(offset: CGFloat, contentHeight: CGFloat, viewportHeight: CGFloat) -> Self {
        let tolerance: CGFloat = 0.5
        guard offset.isFinite, contentHeight.isFinite, viewportHeight.isFinite, viewportHeight > 0,
              contentHeight > viewportHeight + tolerance else { return .none }
        return Self(contentAbove: offset > tolerance,
                    contentBelow: contentHeight - offset - viewportHeight > tolerance)
    }
}

private let lumenSheetScrollSpace = "LumenSheetScrollFrame"

/// A heading, scrolling body and actions in one frame, with full-width header and footer hairlines
/// that appear only while the body scrolls beneath them. The hairlines keep their space when hidden,
/// so content never shifts as they appear.
private struct LumenSheetScrollFrame<Header: View, Region: View, Footer: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    @State private var contentFrame: CGRect = .zero
    @State private var viewportHeight: CGFloat = 0

    let hasHeader: Bool
    let hasFooter: Bool
    let header: Header
    let region: Region
    let footer: Footer

    var body: some View {
        let edges = LumenScrollEdges.resolve(offset: -contentFrame.minY, contentHeight: contentFrame.height,
                                             viewportHeight: viewportHeight)
        let divider = theme.cardBorder(increasedContrast: contrast == .increased)
        let frame = LumenSheetMetrics.framePadding
        let gap = LumenSheetMetrics.regionGap
        VStack(alignment: .leading, spacing: 0) {
            if hasHeader {
                header
                    .padding([.horizontal, .top], frame)
                    .padding(.bottom, gap)
                LumenHairline(color: edges.contentAbove ? divider : .clear)
            }
            ScrollView {
                region
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, frame)
                    .padding(.top, hasHeader ? gap : frame)
                    .padding(.bottom, hasFooter ? gap : frame)
                    .onGeometryChange(for: CGRect.self) { proxy in
                        proxy.frame(in: .named(lumenSheetScrollSpace))
                    } action: { frame in
                        contentFrame = frame
                    }
            }
            .coordinateSpace(name: lumenSheetScrollSpace)
            .onGeometryChange(for: CGFloat.self) { proxy in
                proxy.size.height
            } action: { height in
                viewportHeight = height
            }
            if hasFooter {
                LumenHairline(color: edges.contentBelow ? divider : .clear)
                footer
                    .padding(.top, gap)
                    .padding([.horizontal, .bottom], frame)
            }
        }
    }
}

/// Keeps ordinary sheet actions outside the scrolling body and prioritizes readability at large text sizes.
struct LumenSheetLayout<SheetContent: View, Actions: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme
#if os(iOS)
    @Environment(\.verticalSizeClass) private var verticalSizeClass
#endif

    let title: LumenTextContent?
    let description: LumenTextContent?
    let scrollable: Bool
    let sheetContent: SheetContent
    let actions: Actions
    var closeLabel: LumenTextContent? = nil
    var onClose: () -> Void = {}

    private var hasHeading: Bool { title != nil || description != nil || closeLabel != nil }
    private var hasActions: Bool { Actions.self != EmptyView.self }

    @ViewBuilder private var heading: some View {
        if hasHeading {
            HStack(alignment: .top, spacing: LumenSpacing.md) {
                VStack(alignment: .leading, spacing: LumenSheetMetrics.headingSpacing) {
                    if let title {
                        title.text
                            .lumenFont(size: LumenSheetMetrics.titleSize, weight: .semibold, relativeTo: .title3)
                            .foregroundStyle(theme.colors.ink)
                            .accessibilityAddTraits(.isHeader)
                    }
                    if let description {
                        description.text
                            .lumenFont(size: LumenSheetMetrics.descriptionSize, relativeTo: .subheadline)
                            .foregroundStyle(theme.colors.inkSoft)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading)
                if let closeLabel {
                    Button(action: onClose) {
                        LumenGlyph(.x, size: LumenQuietControlMetrics.ghostGlyphSize)
                    }
                    .buttonStyle(LumenGhostIconButtonStyle())
                    .accessibilityLabel(closeLabel.text)
                }
            }
        }
    }

    private var footer: some View {
        actions.frame(maxWidth: .infinity, alignment: .trailing)
    }

    private var needsWholeSheetScrolling: Bool {
        if dynamicTypeSize.isAccessibilitySize { return true }
#if os(iOS)
        return verticalSizeClass == .compact
#else
        return false
#endif
    }

    var body: some View {
        Group {
            if scrollable && needsWholeSheetScrolling {
                ScrollView {
                    VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                        heading
                        sheetContent
                        footer
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(LumenSheetMetrics.framePadding)
            } else if scrollable {
                LumenSheetScrollFrame(hasHeader: hasHeading, hasFooter: hasActions, header: heading,
                                      region: sheetContent, footer: footer)
            } else {
                VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                    heading
                    sheetContent
                    footer
                }
                .padding(LumenSheetMetrics.framePadding)
            }
        }
        .foregroundStyle(theme.colors.ink)
    }
}

public extension View {
    /// Presents application-owned content in a native sheet with an optional heading and actions.
    func lumenSheet<SheetContent: View, Actions: View>(
        isPresented: Binding<Bool>,
        title: LocalizedStringKey? = nil,
        description: LocalizedStringKey? = nil,
        dismissible: Bool = true,
        scrollable: Bool = true,
        closeLabel: LocalizedStringKey? = nil,
        onDismiss: @escaping () -> Void = {},
        @ViewBuilder actions: () -> Actions,
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        lumenSheetContent(
            isPresented: isPresented,
            title: title.map(LumenTextContent.localized),
            description: description.map(LumenTextContent.localized),
            dismissible: dismissible,
            scrollable: scrollable,
            closeLabel: closeLabel.map(LumenTextContent.localized),
            onDismiss: onDismiss,
            actions: actions,
            content: content
        )
    }

    internal func lumenSheetContent<SheetContent: View, Actions: View>(
        isPresented: Binding<Bool>,
        title: LumenTextContent? = nil,
        description: LumenTextContent? = nil,
        dismissible: Bool = true,
        scrollable: Bool = true,
        closeLabel: LumenTextContent? = nil,
        onDismiss: @escaping () -> Void = {},
        @ViewBuilder actions: () -> Actions,
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        modifier(
            LumenSheetModifier(
                isPresented: isPresented,
                actions: actions(),
                description: description,
                closeLabel: closeLabel,
                dismissible: dismissible,
                onDismiss: onDismiss,
                sheetContent: content(),
                scrollable: scrollable,
                title: title
            )
        )
    }

    func lumenSheet<SheetContent: View>(
        isPresented: Binding<Bool>,
        title: LocalizedStringKey? = nil,
        description: LocalizedStringKey? = nil,
        dismissible: Bool = true,
        scrollable: Bool = true,
        closeLabel: LocalizedStringKey? = nil,
        onDismiss: @escaping () -> Void = {},
        @ViewBuilder content: () -> SheetContent
    ) -> some View {
        lumenSheet(
            isPresented: isPresented,
            title: title,
            description: description,
            dismissible: dismissible,
            scrollable: scrollable,
            closeLabel: closeLabel,
            onDismiss: onDismiss,
            actions: { EmptyView() },
            content: content
        )
    }
}

public struct LumenMenuItem {
    fileprivate let action: () -> Void
    fileprivate let disabled: Bool
    fileprivate let role: ButtonRole?
    fileprivate let icon: LumenIconSource?
    fileprivate let title: LocalizedStringKey

    public init(
        _ title: LocalizedStringKey,
        systemName: String? = nil,
        role: ButtonRole? = nil,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(title, source: systemName.map(LumenIconSource.system), role: role, disabled: disabled, action: action)
    }

    package init(
        _ title: LocalizedStringKey,
        source: LumenIconSource?,
        role: ButtonRole?,
        disabled: Bool,
        action: @escaping () -> Void
    ) {
        self.title = title
        icon = source
        self.role = role
        self.disabled = disabled
        self.action = action
    }
}

/// A native anchored menu that preserves disabled and destructive action semantics.
#if !os(watchOS)
@available(tvOS 17.0, *)
public struct LumenMenu<MenuLabel: View>: View {
    private let items: [LumenMenuItem]
    private let label: MenuLabel
    private let accessibleName: LumenTextContent?

    public init(
        items: [LumenMenuItem],
        @ViewBuilder label: () -> MenuLabel
    ) {
        self.items = items
        self.label = label()
        self.accessibleName = nil
    }

    /// Names the native menu trigger when its visual label is decorative.
    public init(
        items: [LumenMenuItem],
        accessibilityLabel: LumenTextContent,
        @ViewBuilder label: () -> MenuLabel
    ) {
        self.items = items
        self.label = label()
        self.accessibleName = accessibilityLabel
    }

    public var body: some View {
        let menu = Menu {
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                Button(role: item.role, action: item.action) {
                    switch item.icon {
                    case let .system(systemName)?:
                        SwiftUI.Label(item.title, systemImage: systemName)
                    case let icon?:
                        SwiftUI.Label { Text(item.title) } icon: { icon.image }
                    case nil:
                        Text(item.title)
                    }
                }
                .disabled(item.disabled)
            }
        } label: {
            label
        }
        if let accessibleName {
            menu.accessibilityLabel(accessibleName.text)
        } else {
            menu
        }
    }
}
#endif

/// A Lumen-styled button backed by SwiftUI's native ShareLink presentation.
#if !os(tvOS)
public struct LumenShareButton: View {
    private let shareLink: (Alignment?) -> AnyView
    private var alignment: Alignment?

    /// Expands the label inside the styled ShareLink, including its background and hit target.
    public func fullWidth(alignment: Alignment = .center) -> Self {
        var copy = self
        copy.alignment = alignment
        return copy
    }

    public init<Label: View>(
        item: String,
        @ViewBuilder label: () -> Label
    ) {
        let content = label()
        shareLink = { alignment in
            AnyView(ShareLink(item: item) {
                content.frame(maxWidth: alignment == nil ? nil : .infinity, alignment: alignment ?? .center)
            })
        }
    }

    public init<Label: View>(
        item: URL,
        @ViewBuilder label: () -> Label
    ) {
        let content = label()
        shareLink = { alignment in
            AnyView(ShareLink(item: item) {
                content.frame(maxWidth: alignment == nil ? nil : .infinity, alignment: alignment ?? .center)
            })
        }
    }

    @available(tvOS, unavailable)
    public init<
        Item: Transferable,
        PreviewImage: Transferable,
        PreviewIcon: Transferable,
        Label: View
    >(
        item: Item,
        preview: SharePreview<PreviewImage, PreviewIcon>,
        @ViewBuilder label: () -> Label
    ) {
        let content = label()
        shareLink = { alignment in
            AnyView(ShareLink(item: item, preview: preview) {
                content.frame(maxWidth: alignment == nil ? nil : .infinity, alignment: alignment ?? .center)
            })
        }
    }

    public init(_ label: LocalizedStringKey = "Share", item: String) {
        self.init(item: item) {
            Text(label)
        }
    }

    public init(_ label: LocalizedStringKey = "Share", item: URL) {
        self.init(item: item) {
            Text(label)
        }
    }

    public init(_ label: LumenTextContent, item: URL) {
        self.init(item: item) { label.text }
    }

    public init(_ label: LumenTextContent, item: String) {
        self.init(item: item) { label.text }
    }

    public var body: some View {
        shareLink(alignment)
            .buttonStyle(LumenButtonStyle(intent: .secondary))
    }
}
#endif
