#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// A section of contextual help. Supply localized strings and an optional decorative icon: an SF
/// Symbol here, or a catalog icon through `LumenIcons`.
public struct LumenTooltipTopic: Equatable, Sendable {
    public let title: String?
    public let text: String
    package let icon: LumenIconSource?

    public init(title: String? = nil, text: String, systemName: String? = nil) {
        self.init(title: title, text: text, source: systemName.map(LumenIconSource.system))
    }

    package init(title: String?, text: String, source: LumenIconSource?) {
        self.title = title?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty == false ? title : nil
        self.text = text
        self.icon = source
    }
}

struct LumenTooltipContent {
    let label: String
    let topics: [LumenTooltipTopic]

    init(label: String, topics: [LumenTooltipTopic]) {
        self.label = label
        self.topics = topics.filter { !$0.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
    }

    var hasLabel: Bool { !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }

    func canShow(enabled: Bool, disabled: Bool) -> Bool {
        enabled && !disabled && hasLabel && !topics.isEmpty
    }
}

/// A labeled help anchor with controlled native popover presentation.
public struct LumenTooltip: View {
    @Binding private var isPresented: Bool
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.dynamicTypeSize) private var textSize
    @State private var opensAbove = false
    @FocusState private var triggerFocused: Bool
    @AccessibilityFocusState private var triggerAccessibilityFocused: Bool
    private let content: LumenTooltipContent
    private let disabled: Bool
    private let dismissLabel: String
    private let icon: LumenIconSource?

    public init(_ label: String, text: String, isPresented: Binding<Bool>, disabled: Bool = false,
                dismissLabel: String = "Dismiss help") {
        self.init(label, source: nil, topics: [.init(text: text)], isPresented: isPresented, disabled: disabled,
                  dismissLabel: dismissLabel)
    }

    /// An icon-only help button with an SF Symbol. The label is its accessible name. Activating the
    /// button opens the help. `LumenIcons` adds the same initializer with a catalog `icon:`.
    public init(_ label: String, systemName: String, text: String, isPresented: Binding<Bool>,
                disabled: Bool = false, dismissLabel: String = "Dismiss help") {
        self.init(label, source: .system(systemName), topics: [.init(text: text)], isPresented: isPresented,
                  disabled: disabled, dismissLabel: dismissLabel)
    }

    /// Show one or more sections from an icon button. Blank explanations are omitted.
    public init(_ label: String, systemName: String = "info.circle", topics: [LumenTooltipTopic],
                isPresented: Binding<Bool>, disabled: Bool = false, dismissLabel: String = "Dismiss help") {
        self.init(label, source: .system(systemName), topics: topics, isPresented: isPresented, disabled: disabled,
                  dismissLabel: dismissLabel)
    }

    package init(_ label: String, source: LumenIconSource?, topics: [LumenTooltipTopic], isPresented: Binding<Bool>,
                 disabled: Bool, dismissLabel: String) {
        content = LumenTooltipContent(label: label, topics: topics)
        self.icon = source
        _isPresented = isPresented
        self.disabled = disabled
        self.dismissLabel = dismissLabel
    }

    private var canShow: Bool { content.canShow(enabled: enabled, disabled: disabled) }
    private var presentation: Binding<Bool> {
        Binding(get: { isPresented && canShow }, set: { next in
            if !next || canShow { isPresented = next }
        })
    }

    public var body: some View {
        if content.hasLabel {
            trigger
                .onGeometryChange(for: Bool.self) { proxy in
                    // The scroll viewport is in the anchor's coordinates, including in split views.
                    guard #available(iOS 17, macOS 14, *), let viewport = proxy.bounds(of: .scrollView) else {
                        return false
                    }
                    return viewport.midY < proxy.size.height / 2
                } action: { above in
                    opensAbove = above
                }
                .popover(isPresented: presentation, attachmentAnchor: .point(opensAbove ? .top : .bottom),
                         arrowEdge: opensAbove ? .bottom : .top) {
                    LumenTooltipPanel(topics: content.topics, dismissLabel: dismissLabel) { isPresented = false }
                        .environment(\.lumenTheme, theme)
                        .environment(\.dynamicTypeSize, textSize)
                }
        }
    }

    @ViewBuilder
    private var trigger: some View {
        if let icon {
            LumenIconButton(icon, label: .verbatim(content.label), size: .sm, disabled: !canShow, action: toggle)
                .background {
                    if presentation.wrappedValue {
                        Circle().fill(theme.colors.brandSoft).frame(width: 30, height: 30)
                    }
                }
                .focused($triggerFocused)
                .accessibilityFocused($triggerAccessibilityFocused)
                .lumenOnValueChange(of: presentation.wrappedValue) { open in
                    if !open && canShow {
                        triggerFocused = true
                        triggerAccessibilityFocused = true
                    }
                }
        } else {
            LumenButton(disabled: !canShow, action: toggle) { Text(content.label) }
                .accessibilityLabel(Text(content.label)).accessibilityHint(Text(content.topics.first?.text ?? ""))
                .onLongPressGesture { if canShow { isPresented = true } }
                .onHover { hovering in if canShow && hovering { isPresented = true } }
        }
    }

    private func toggle() {
        if canShow { isPresented.toggle() }
    }
}

private struct LumenTooltipPanel: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenControlDensity) private var density
    let topics: [LumenTooltipTopic]
    let dismissLabel: String
    let dismiss: () -> Void

    var body: some View {
        LumenPopoverViewport {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                ForEach(topics.indices, id: \.self) { index in
                    section(topics[index], first: index == 0)
                }
            }
            .environment(\.lumenControlContentColor, theme.colors.ink)
            .foregroundStyle(theme.colors.ink)
            .font(theme.font(.subheadline, weight: .regular))
            .multilineTextAlignment(.leading)
            .lineLimit(nil)
            .lineSpacing(1)
        }
        .accessibilityAction(.escape, dismiss)
    }

    private func section(_ topic: LumenTooltipTopic, first: Bool) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            HStack(alignment: topic.title == nil ? .top : .center, spacing: LumenSpacing.sm) {
                if let icon = topic.icon { LumenIcon(icon, size: .sm, color: theme.colors.brand) }
                if let title = topic.title {
                    LumenText(.verbatim(title), variant: .label)
                        .accessibilityAddTraits(.isHeader)
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    explanation(topic.text)
                }
                if first { closeButton }
            }
            if topic.title != nil { explanation(topic.text) }
        }
    }

    private func explanation(_ text: String) -> some View {
        Text(verbatim: text)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var closeButton: some View {
        // Keep the touch target intact while the visible circle lines up with the heading.
        let inset = density == .regular ? LumenSpacing.sm : 0
        return LumenIconButton(.x, label: .verbatim(dismissLabel), size: .sm, action: dismiss)
            .background { Circle().fill(theme.colors.ink.opacity(0.12)).frame(width: 26, height: 26) }
            .padding(.trailing, -inset)
            .padding(.vertical, -inset)
    }
}
#endif
