// cspell:words subheadline
import SwiftUI
#if os(iOS) || os(tvOS) || os(visionOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

// MARK: - Shared chrome

/// Posts a polite VoiceOver announcement: it queues behind current speech instead of interrupting
/// it, as an `aria-live="polite"` region does. watchOS 9 has no announcement API, so it stays quiet.
@MainActor
func lumenAnnouncePolitely(_ message: String) {
    let message = message.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !message.isEmpty else { return }
    #if os(visionOS)
    let attributes: [NSAttributedString.Key: Any] = [.accessibilitySpeechAnnouncementPriority: UIAccessibilityPriority.default]
    UIAccessibility.post(notification: .announcement, argument: NSAttributedString(string: message, attributes: attributes))
    #elseif os(iOS) || os(tvOS)
    // Default priority queues behind current speech; iOS 16 and tvOS 16 ask for the queue directly.
    let attributes: [NSAttributedString.Key: Any]
    if #available(iOS 17, tvOS 17, *) {
        attributes = [.accessibilitySpeechAnnouncementPriority: UIAccessibilityPriority.default]
    } else {
        attributes = [.accessibilitySpeechQueueAnnouncement: true]
    }
    UIAccessibility.post(notification: .announcement, argument: NSAttributedString(string: message, attributes: attributes))
    #elseif os(macOS)
    let application = NSApplication.shared
    NSAccessibility.post(element: application.mainWindow ?? application, notification: .announcementRequested,
                         userInfo: [.announcement: message, .priority: NSAccessibilityPriorityLevel.medium.rawValue])
    #elseif os(watchOS)
    if #available(watchOS 10, *) { AccessibilityNotification.Announcement(message).post() }
    #endif
}

extension View {
    /// Announces `message` politely each time it changes, never when the view first appears, so a
    /// transcript of finished replies stays quiet while it loads or scrolls.
    func lumenAnnouncesChanges(of message: String) -> some View {
        lumenOnValueChange(of: message) { lumenAnnouncePolitely($0) }
    }

    /// Marks content as busy while it streams. SwiftUI has no `aria-busy`, so the content reports
    /// frequent updates and assistive technologies poll it instead of reading every change. The
    /// trait toggles in place, so the content keeps its identity and state when streaming ends.
    func lumenBusy(_ busy: Bool) -> some View {
        accessibilityAddTraits(busy ? .updatesFrequently : [])
    }
}

/// Web type sizes in points with the line heights the AI surfaces use. Line spacing is the extra
/// leading SwiftUI adds between lines on top of the font's own line height.
enum LumenAITypeMetrics {
    /// `0.875rem` reply and message text.
    static let bodySize: CGFloat = 14
    /// `line-height: 1.5` on a 14-point line.
    static let messageLineSpacing: CGFloat = 4
    /// `.ui-prose` replies use `line-height: 1.7`.
    static let proseLineSpacing: CGFloat = 7
    /// `0.75rem` stream status text.
    static let captionSize: CGFloat = 12
    /// `0.8125rem` citation and suggestion text.
    static let footnoteSize: CGFloat = 13
}

// MARK: - Message

/// `.ui-message` geometry: the message is the bubble when it has no Bubble child.
enum LumenMessageMetrics {
    /// `max-width: min(44rem, 85%)`.
    static let maxWidthFraction: CGFloat = 0.85
    static let verticalPadding: CGFloat = LumenSpacing.sm
    /// `0.875rem`.
    static let horizontalPadding: CGFloat = 14
    /// `calc(var(--ui-radius-lg) + 0.25rem)`.
    static let radiusOffset: CGFloat = LumenSpacing.xs
    static let avatarSize: CGFloat = 32
    /// Centers the avatar on the first line of a one-line bubble.
    static let avatarTopOffset: CGFloat = LumenSpacing.xs
}

/// Message fills: the assistant answer on the muted surface, the person's own message on brand soft.
struct LumenMessageBubbleStyle: Equatable {
    let fill: Color
    let foreground: Color

    static func resolve(_ sender: LumenMessageSender, theme: LumenTheme) -> Self {
        Self(fill: sender == .user ? theme.colors.brandSoft : theme.colors.surfaceMuted, foreground: theme.colors.ink)
    }
}

/// Caps one child at a share of the proposed width while the child keeps its own fitted size, so a
/// short message hugs its text and a long one wraps at 85% of the column.
struct LumenMessageWidthLayout: Layout {
    var fraction: CGFloat = LumenMessageMetrics.maxWidthFraction

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let child = subviews.first else { return .zero }
        return child.sizeThatFits(ProposedViewSize(width: proposal.width.map { $0 * fraction }, height: proposal.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: bounds.height))
    }
}

/// One chat message row. The assistant aligns to the leading edge and the person to the trailing
/// edge; an optional avatar sits on the outer side. Content keeps its reading order, so links and
/// buttons inside the message stay individually reachable.
public struct LumenMessage<Content: View, Avatar: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let sender: LumenMessageSender
    private let content: Content
    private let avatar: Avatar
    private let hasAvatar: Bool

    public init(
        from sender: LumenMessageSender = .assistant,
        @ViewBuilder content: () -> Content,
        @ViewBuilder avatar: () -> Avatar
    ) {
        self.sender = sender
        self.content = content()
        self.avatar = avatar()
        hasAvatar = true
    }

    public init(from sender: LumenMessageSender = .assistant, @ViewBuilder content: () -> Content) where Avatar == EmptyView {
        self.sender = sender
        self.content = content()
        avatar = EmptyView()
        hasAvatar = false
    }

    public var body: some View {
        LumenMessageWidthLayout {
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                if hasAvatar && sender == .assistant { avatarSlot }
                bubble
                if hasAvatar && sender == .user { avatarSlot }
            }
        }
        .frame(maxWidth: .infinity, alignment: sender == .user ? .trailing : .leading)
        .accessibilityElement(children: .contain)
    }

    private var bubble: some View {
        let style = LumenMessageBubbleStyle.resolve(sender, theme: theme)
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg) + LumenMessageMetrics.radiusOffset,
                                     style: .continuous)
        return content
            .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
            .lineSpacing(LumenAITypeMetrics.messageLineSpacing)
            .foregroundStyle(style.foreground)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.vertical, LumenMessageMetrics.verticalPadding)
            .padding(.horizontal, LumenMessageMetrics.horizontalPadding)
            .background(style.fill, in: shape)
    }

    private var avatarSlot: some View {
        avatar
            .frame(width: LumenMessageMetrics.avatarSize, height: LumenMessageMetrics.avatarSize)
            .padding(.top, LumenMessageMetrics.avatarTopOffset)
    }
}

public extension LumenMessage where Content == Text, Avatar == EmptyView {
    /// A text message. The string is shown verbatim, so Markdown characters stay literal.
    init(_ text: String, from sender: LumenMessageSender = .assistant) {
        self.init(from: sender) { Text(verbatim: text) }
    }

    init(_ text: LumenTextContent, from sender: LumenMessageSender = .assistant) {
        self.init(from: sender) { text.text }
    }
}

// MARK: - Stream message

/// The status dot and text of a streamed reply. Errors color both the dot and the text.
struct LumenStreamStatusStyle: Equatable {
    let dot: Color
    let label: Color
    let pulses: Bool

    static func resolve(_ status: LumenStreamStatus, theme: LumenTheme) -> Self {
        switch status {
        case .streaming: Self(dot: theme.colors.brand, label: theme.colors.inkMuted, pulses: true)
        case .complete: Self(dot: theme.colors.success, label: theme.colors.inkMuted, pulses: false)
        case .error:
            Self(dot: theme.statusText(theme.colors.danger), label: theme.statusText(theme.colors.danger), pulses: false)
        case .idle, .canceled: Self(dot: theme.colors.inkMuted, label: theme.colors.inkMuted, pulses: false)
        }
    }
}

/// The streaming pulse (`ui-skeleton-pulse` at 1.2 seconds): opacity eases from 1 to 0.55 and back.
enum LumenStreamPulse {
    static let cycle: TimeInterval = 1.2
    static let dimmedOpacity = 0.55

    static func opacity(at time: TimeInterval) -> Double {
        guard time.isFinite else { return 1 }
        let elapsed = time.truncatingRemainder(dividingBy: cycle)
        let phase = (elapsed < 0 ? elapsed + cycle : elapsed) / cycle
        let half = phase < 0.5 ? phase * 2 : (phase - 0.5) * 2
        // Each half eases in and out, as the keyframe timing function does.
        let eased = half * half * (3 - 2 * half)
        let depth = 1 - dimmedOpacity
        return phase < 0.5 ? 1 - depth * eased : dimmedOpacity + depth * eased
    }
}

struct LumenStreamStatusDot: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .caption) private var size: CGFloat = 6
    let style: LumenStreamStatusStyle

    var body: some View {
        let animates = style.pulses && !reduceMotion
        TimelineView(.animation(minimumInterval: nil, paused: !animates)) { context in
            Circle()
                .fill(style.dot)
                .frame(width: size, height: size)
                .opacity(animates ? LumenStreamPulse.opacity(at: context.date.timeIntervalSinceReferenceDate) : 1)
        }
        .accessibilityHidden(true)
    }
}

/// An assistant reply without a bubble: the content across the column, a quiet status line with
/// optional actions, then optional sources. The status text is announced politely when it changes;
/// the streamed content is never announced as it grows.
public struct LumenStreamMessage<Content: View, Actions: View, Sources: View>: View {
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let status: LumenStreamStatus
    private let statusLabel: String
    private let content: Content
    private let actions: Actions
    private let sources: Sources

    public init(
        _ label: String = "Assistant",
        status: LumenStreamStatus = .idle,
        statusLabel: String,
        @ViewBuilder content: () -> Content,
        @ViewBuilder actions: () -> Actions,
        @ViewBuilder sources: () -> Sources
    ) {
        self.label = label
        self.status = status
        self.statusLabel = statusLabel
        self.content = content()
        self.actions = actions()
        self.sources = sources()
    }

    public var body: some View {
        let style = LumenStreamStatusStyle.resolve(status, theme: theme)
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            content
                .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                .lineSpacing(LumenAITypeMetrics.proseLineSpacing)
                .foregroundStyle(theme.colors.inkSoft)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .lumenBusy(status == .streaming)
            statusRow(style)
            sources
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .lumenAnnouncesChanges(of: statusLabel)
    }

    /// The status line and actions share a row; large text and the watch stack them instead.
    private func statusRow(_ style: LumenStreamStatusStyle) -> some View {
        let layout = stacksStatusRow
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
            : AnyLayout(HStackLayout(alignment: .center, spacing: LumenSpacing.sm))
        return layout {
            HStack(spacing: 6) {
                LumenStreamStatusDot(style: style)
                Text(verbatim: statusLabel)
                    .lumenFont(size: LumenAITypeMetrics.captionSize, relativeTo: .caption)
                    .foregroundStyle(style.label)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .combine)
            actions
        }
    }

    private var stacksStatusRow: Bool {
        #if os(watchOS)
        true
        #else
        dynamicTypeSize.isAccessibilitySize
        #endif
    }
}

public extension LumenStreamMessage where Actions == EmptyView, Sources == EmptyView {
    init(_ label: String = "Assistant", status: LumenStreamStatus = .idle, statusLabel: String,
         @ViewBuilder content: () -> Content) {
        self.init(label, status: status, statusLabel: statusLabel, content: content, actions: { EmptyView() },
                  sources: { EmptyView() })
    }
}

public extension LumenStreamMessage where Sources == EmptyView {
    init(_ label: String = "Assistant", status: LumenStreamStatus = .idle, statusLabel: String,
         @ViewBuilder content: () -> Content, @ViewBuilder actions: () -> Actions) {
        self.init(label, status: status, statusLabel: statusLabel, content: content, actions: actions,
                  sources: { EmptyView() })
    }
}

public extension LumenStreamMessage where Actions == EmptyView {
    init(_ label: String = "Assistant", status: LumenStreamStatus = .idle, statusLabel: String,
         @ViewBuilder content: () -> Content, @ViewBuilder sources: () -> Sources) {
        self.init(label, status: status, statusLabel: statusLabel, content: content, actions: { EmptyView() },
                  sources: sources)
    }
}

// MARK: - Approval card

/// A request for a person's decision before an assistant acts. The card only reports the answer:
/// the host updates `status` and `statusLabel`, and must still authorize the operation itself.
public struct LumenApprovalCard<Content: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let requestId: String
    private let status: LumenApprovalStatus
    private let statusLabel: String
    private let approveLabel: String
    private let rejectLabel: String
    private let disabled: Bool
    private let onResponse: (String, LumenApprovalResponse) -> Void
    private let content: Content

    public init(
        _ label: String,
        requestId: String,
        status: LumenApprovalStatus = .pending,
        statusLabel: String,
        approveLabel: String = "Approve",
        rejectLabel: String = "Reject",
        disabled: Bool = false,
        onResponse: @escaping (String, LumenApprovalResponse) -> Void,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.requestId = requestId
        self.status = status
        self.statusLabel = statusLabel
        self.approveLabel = approveLabel
        self.rejectLabel = rejectLabel
        self.disabled = disabled
        self.onResponse = onResponse
        self.content = content()
    }

    public var body: some View {
        let inactive = isLumenApprovalDisabled(requestId: requestId, status: status, disabled: disabled || !isEnabled)
        LumenCard {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                Text(verbatim: label)
                    .lumenFont(size: LumenAITypeMetrics.bodySize, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                    .fixedSize(horizontal: false, vertical: true)
                content
                    .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                Text(verbatim: statusLabel)
                    .lumenFont(size: LumenAITypeMetrics.bodySize, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.inkSoft)
                    .fixedSize(horizontal: false, vertical: true)
                LumenButtonGroup {
                    LumenButton(.verbatim(approveLabel), intent: .primary, disabled: inactive) { respond(.approve) }
                    LumenButton(.verbatim(rejectLabel), intent: .secondary, disabled: inactive) { respond(.reject) }
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .lumenAnnouncesChanges(of: statusLabel)
    }

    private func respond(_ response: LumenApprovalResponse) {
        guard !isLumenApprovalDisabled(requestId: requestId, status: status, disabled: disabled || !isEnabled) else { return }
        onResponse(requestId, response)
    }
}

public extension LumenApprovalCard where Content == EmptyView {
    init(_ label: String, requestId: String, status: LumenApprovalStatus = .pending, statusLabel: String,
         approveLabel: String = "Approve", rejectLabel: String = "Reject", disabled: Bool = false,
         onResponse: @escaping (String, LumenApprovalResponse) -> Void) {
        self.init(label, requestId: requestId, status: status, statusLabel: statusLabel, approveLabel: approveLabel,
                  rejectLabel: rejectLabel, disabled: disabled, onResponse: onResponse) { EmptyView() }
    }
}

// MARK: - Source citation

/// `.ui-source-citation` geometry: a compact pill with a globe mark.
enum LumenSourceCitationMetrics {
    static let glyphSize: CGFloat = 13
    static let glyphOpacity = 0.75
    static let spacing: CGFloat = 5
    static let verticalPadding: CGFloat = 1
    static let leadingPadding: CGFloat = 7
    static let trailingPadding: CGFloat = 8
    /// `line-height: 1.25rem`.
    static let lineHeight: CGFloat = 20
}

/// The citation pill: the soft ink on the muted surface, and the strong surface with ink while a
/// link is pressed or hovered.
struct LumenSourceCitationStyle: Equatable {
    let fill: Color
    let foreground: Color

    static func resolve(theme: LumenTheme, highlighted: Bool) -> Self {
        highlighted
            ? Self(fill: theme.colors.surfaceStrong, foreground: theme.colors.ink)
            : Self(fill: theme.colors.surfaceMuted, foreground: theme.colors.inkSoft)
    }
}

private struct LumenSourceCitationChip: View {
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .footnote) private var lineHeight: CGFloat = LumenSourceCitationMetrics.lineHeight
    let label: String
    let highlighted: Bool

    var body: some View {
        let style = LumenSourceCitationStyle.resolve(theme: theme, highlighted: highlighted)
        HStack(spacing: LumenSourceCitationMetrics.spacing) {
            LumenGlyph(.globe, size: LumenSourceCitationMetrics.glyphSize, relativeTo: .footnote,
                       color: style.foreground)
                .opacity(LumenSourceCitationMetrics.glyphOpacity)
            Text(verbatim: label)
                .lumenFont(size: LumenAITypeMetrics.footnoteSize, weight: .medium, relativeTo: .footnote)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(minHeight: lineHeight)
        }
        .foregroundStyle(style.foreground)
        .padding(.vertical, LumenSourceCitationMetrics.verticalPadding)
        .padding(.leading, LumenSourceCitationMetrics.leadingPadding)
        .padding(.trailing, LumenSourceCitationMetrics.trailingPadding)
        .background(style.fill, in: Capsule())
    }
}

/// A pressable AI control that reports its pressed or hovered state to its label through the
/// environment, so the label can recolor itself. The hit target grows to the 44-point minimum
/// around the visible content without changing how that content looks.
struct LumenAIHighlightButtonStyle: ButtonStyle {
    var alignment: Alignment = .center

    func makeBody(configuration: Configuration) -> some View {
        LumenAIHighlightButtonBody(configuration: configuration, alignment: alignment)
    }
}

private struct LumenAIHighlightButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let alignment: Alignment

    var body: some View {
        configuration.label
            .environment(\.lumenAIHighlighted, isEnabled && (configuration.isPressed || hovering))
            .frame(minHeight: LumenQuietControlMetrics.hitTarget, alignment: alignment)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

private struct LumenAIHighlightedKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// True while the enclosing ``LumenAIHighlightButtonStyle`` button is pressed or hovered.
    var lumenAIHighlighted: Bool {
        get { self[LumenAIHighlightedKey.self] }
        set { self[LumenAIHighlightedKey.self] = newValue }
    }
}

private struct LumenSourceCitationLinkLabel: View {
    @Environment(\.lumenAIHighlighted) private var highlighted
    let label: String

    var body: some View {
        LumenSourceCitationChip(label: label, highlighted: highlighted)
    }
}

/// A compact source chip. A safe `http` or `https` destination makes it a link that opens through
/// the environment's `openURL`, so hosts can route it in-app; anything else renders the same chip as
/// inert text. tvOS has no web browser, so citations there are always inert.
public struct LumenSourceCitation: View {
    private let label: String
    private let destination: URL?

    public init(_ label: String, href: String?) {
        self.label = label
        destination = Self.platformDestination(resolveLumenCitationURL(href))
    }

    public init(_ label: String, url: URL?) {
        self.label = label
        destination = Self.platformDestination(resolveLumenCitationURL(url?.absoluteString))
    }

    public var body: some View {
        if let destination {
            Link(destination: destination) { LumenSourceCitationLinkLabel(label: label) }
                .buttonStyle(LumenAIHighlightButtonStyle())
                .accessibilityLabel(Text(verbatim: label))
        } else {
            LumenSourceCitationChip(label: label, highlighted: false)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: label))
        }
    }

    private static func platformDestination(_ url: URL?) -> URL? {
        #if os(tvOS)
        nil
        #else
        url
        #endif
    }
}
