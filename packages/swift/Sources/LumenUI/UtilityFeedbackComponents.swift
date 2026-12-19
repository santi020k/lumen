import SwiftUI
#if os(iOS) || os(tvOS) || os(visionOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

// ToastViewport ported from the web: a queue the host owns and a viewport that shows it. The queue
// rules live in UtilityModels.swift.

/// Posts an assertive VoiceOver announcement that interrupts current speech, as `role="alert"` does.
/// watchOS 9 has no announcement API, so it stays quiet there.
@MainActor
func lumenAnnounceAssertively(_ message: String) {
    let message = message.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !message.isEmpty else { return }
    #if os(visionOS)
    let attributes: [NSAttributedString.Key: Any] = [.accessibilitySpeechAnnouncementPriority: UIAccessibilityPriority.high]
    UIAccessibility.post(notification: .announcement, argument: NSAttributedString(string: message, attributes: attributes))
    #elseif os(iOS) || os(tvOS)
    // iOS 16 and tvOS 16 announcements already interrupt; later versions ask for high priority.
    if #available(iOS 17, tvOS 17, *) {
        let attributes: [NSAttributedString.Key: Any] = [.accessibilitySpeechAnnouncementPriority: UIAccessibilityPriority.high]
        UIAccessibility.post(notification: .announcement, argument: NSAttributedString(string: message, attributes: attributes))
    } else {
        UIAccessibility.post(notification: .announcement, argument: message)
    }
    #elseif os(macOS)
    let application = NSApplication.shared
    NSAccessibility.post(element: application.mainWindow ?? application, notification: .announcementRequested,
                         userInfo: [.announcement: message, .priority: NSAccessibilityPriorityLevel.high.rawValue])
    #elseif os(watchOS)
    if #available(watchOS 10, *) { AccessibilityNotification.Announcement(message).post() }
    #endif
}

// MARK: - Toast queue

/// The toasts a `LumenToastViewport` shows, oldest first. Create one per window, keep it in a
/// `@StateObject`, and show toasts from anywhere on the main actor.
@MainActor
public final class LumenToastQueue: ObservableObject {
    @Published public private(set) var toasts: [LumenToastItem] = []
    private var state = LumenToastQueueState()

    public init() {}

    /// Shows a toast as the newest and returns its id. Showing an id that is already queued
    /// replaces that toast, moves it to the newest place and shows it again.
    ///
    /// - Parameters:
    ///   - duration: Seconds before the toast dismisses itself; zero, negative or non-finite
    ///     durations keep it until it is dismissed.
    ///   - announce: Nil announces destructive toasts assertively and the rest politely.
    @discardableResult
    public func show(_ title: String, description: String? = nil, variant: LumenBannerVariant = .default,
                     duration: TimeInterval = 5, action: LumenToastAction? = nil,
                     announce: LumenToastAnnouncement? = nil, id: String? = nil) -> String {
        show(LumenToastContent(title, description: description, variant: variant, duration: duration, action: action,
                               announce: announce), id: id)
    }

    /// Shows a toast as the newest and returns its id. Showing an id that is already queued
    /// replaces that toast, moves it to the newest place and shows it again.
    @discardableResult
    public func show(_ content: LumenToastContent, id: String? = nil) -> String {
        let resolved = state.show(content, id: id)
        toasts = state.items
        return resolved
    }

    /// Changes a queued toast where it is, restarts its timer and announces it again. Returns
    /// whether the toast was still queued.
    @discardableResult
    public func update(_ id: String, _ change: (inout LumenToastContent) -> Void) -> Bool {
        guard state.update(id, change) else { return false }
        toasts = state.items
        return true
    }

    public func dismiss(_ id: String) {
        state.dismiss(id)
        toasts = state.items
    }

    public func dismissAll() {
        state.dismissAll()
        toasts = state.items
    }
}

// MARK: - Toast viewport

/// Shows a `LumenToastQueue` as a stack of `LumenToast`s in a corner or along an edge of the safe
/// area, 16 points in. Place it over the app's content once, or use `.lumenToastViewport(_:)`.
///
/// The newest toast sits nearest the edge, and when more than `maxCount` are queued the oldest close
/// first. A toast pauses its timer while it is touched or hovered, or while its title, description,
/// action or dismiss button holds keyboard, focus-engine or VoiceOver focus, and resumes with the
/// time left. While VoiceOver runs, toasts with an action stay until they are dismissed. Each toast
/// is announced when it appears and when it changes, as its `announce` asks. On compact widths, left
/// and right placements span the width.
public struct LumenToastViewport: View {
    @ObservedObject private var queue: LumenToastQueue
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.layoutDirection) private var layoutDirection
    private let placement: LumenToastPlacement
    private let maxCount: Int
    private let label: String
    private let dismissLabel: String

    public init(queue: LumenToastQueue, placement: LumenToastPlacement = .bottomCenter, maxCount: Int = 3,
                label: String = "Notifications", dismissLabel: String = "Dismiss notification") {
        self.queue = queue
        self.placement = placement
        self.maxCount = maxCount
        self.label = label
        self.dismissLabel = dismissLabel
    }

    public var body: some View {
        let limit = LumenToastRules.maxCount(maxCount)
        let visible = Array(queue.toasts.suffix(limit))
        let ordered = LumenToastRules.drawingOrder(visible, placement: placement)
        GeometryReader { proxy in
            let width = LumenToastViewportMetrics.width(available: proxy.size.width, placement: placement)
            VStack(spacing: LumenToastViewportMetrics.gap) {
                ForEach(ordered) { item in
                    LumenToastViewportRow(item: item, top: placement.isTop, dismissLabel: dismissLabel) { id in
                        queue.dismiss(id)
                    }
                    .transition(transition)
                }
            }
            .frame(width: width)
            .environment(\.layoutDirection, layoutDirection)
            // The stack, not the full-screen viewport, is the "Notifications" group, and only while it
            // has toasts.
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: label))
            .accessibilityHidden(ordered.isEmpty)
            .padding(LumenToastViewportMetrics.inset)
            .frame(width: proxy.size.width, height: proxy.size.height, alignment: placement.alignment)
            // Placements are physical, so the stack keeps its side under right-to-left layout.
            .environment(\.layoutDirection, .leftToRight)
        }
        .animation(reduceMotion ? .easeOut(duration: LumenMotion.standardDuration) : motionIntensity.moveSpring.animation,
                   value: visible.map(\.id))
        .onAppear(perform: closeOverflow)
        .lumenOnValueChange(of: queue.toasts.map(\.id)) { _ in closeOverflow() }
    }

    /// Web `.ui-tvp` motion: a toast fades in over 160 ms while it slides in on the move spring, and
    /// leaves over 240 ms, both scaled by the motion intensity.
    private var transition: AnyTransition {
        guard !reduceMotion else { return .opacity }
        let direction: CGFloat = placement.isTop ? -1 : 1
        let fade = LumenMotion.standardEasing.animation(duration: motionIntensity.seconds(.standard))
        let exit = LumenMotion.standardEasing.animation(
            duration: LumenToastViewportMetrics.exitDuration * motionIntensity.durationScale
        )
        return .asymmetric(
            insertion: AnyTransition.opacity.animation(fade)
                .combined(with: AnyTransition.offset(y: LumenToastViewportMetrics.entranceOffset * direction)
                    .animation(motionIntensity.moveSpring.animation)),
            removal: AnyTransition.opacity
                .combined(with: .offset(y: LumenToastViewportMetrics.exitOffset * direction))
                .combined(with: .scale(scale: LumenToastViewportMetrics.exitScale))
                .animation(exit)
        )
    }

    private func closeOverflow() {
        for id in LumenToastRules.overflow(queue.toasts.map(\.id), maxCount: maxCount) {
            queue.dismiss(id)
        }
    }
}

extension View {
    /// Shows `queue` in a `LumenToastViewport` over this view.
    public func lumenToastViewport(_ queue: LumenToastQueue, placement: LumenToastPlacement = .bottomCenter,
                                   maxCount: Int = 3, label: String = "Notifications",
                                   dismissLabel: String = "Dismiss notification") -> some View {
        overlay {
            LumenToastViewport(queue: queue, placement: placement, maxCount: maxCount, label: label,
                               dismissLabel: dismissLabel)
        }
    }
}

/// Web `.ui-tvp` metrics.
enum LumenToastViewportMetrics {
    static let inset: CGFloat = LumenSpacing.lg
    static let gap: CGFloat = LumenSpacing.sm
    /// `width: min(24rem, 100vw - 2rem)`.
    static let maxWidth: CGFloat = 384
    /// Narrower viewports stretch left and right placements across the width.
    static let compactWidth: CGFloat = 600
    static let entranceOffset: CGFloat = 12
    static let exitOffset: CGFloat = 8
    static let exitScale: CGFloat = 0.98
    /// The web viewport removes a closed toast after 240 ms.
    static let exitDuration: Double = 0.24

    static func width(available: CGFloat, placement: LumenToastPlacement) -> CGFloat {
        let inner = Swift.max(available - 2 * inset, 0)
        if available < compactWidth && !placement.isCenter { return inner }
        return Swift.min(maxWidth, inner)
    }
}

extension LumenToastPlacement {
    var alignment: Alignment {
        switch self {
        case .topLeft: .topLeading
        case .topCenter: .top
        case .topRight: .topTrailing
        case .bottomLeft: .bottomLeading
        case .bottomCenter: .bottom
        case .bottomRight: .bottomTrailing
        }
    }
}

/// Keys a toast's timer: a new revision restarts it, and pausing or holding stops it.
private struct LumenToastTimerKey: Equatable {
    let revision: Int
    let paused: Bool
    let holds: Bool
}

private struct LumenToastViewportRow: View {
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @State private var countdown: LumenToastCountdown?
    @State private var hovering = false
    @FocusState private var focus: LumenToastFocusTarget?
    @AccessibilityFocusState private var accessibilityFocus: LumenToastFocusTarget?
    #if !os(tvOS)
    @GestureState private var touching = false
    #endif
    let item: LumenToastItem
    let top: Bool
    let dismissLabel: String
    let onDismiss: (String) -> Void

    var body: some View {
        let content = item.content
        LumenToast(.verbatim(content.resolvedTitle), description: content.resolvedDescription.map(LumenTextContent.verbatim),
                   variant: content.variant, onDismiss: dismiss, dismissLabel: .verbatim(dismissLabel)) {
            if let action = content.action {
                LumenButton(.verbatim(action.label), intent: .secondary, size: .sm) {
                    action.action()
                    dismiss()
                }
                .modifier(LumenToastFocusTracking(target: .action))
            }
        }
        .environment(\.lumenToastFocusHook,
                     LumenToastFocusHook(focus: $focus, accessibilityFocus: $accessibilityFocus))
        .lumenHover($hovering)
        .modifier(LumenToastTouchPause(touching: touchBinding))
        .modifier(LumenToastEscape(dismiss: dismiss))
        .accessibilityAction(.escape, dismiss)
        .onAppear(perform: announce)
        .lumenOnValueChange(of: item.revision) { _ in announce() }
        .task(id: timerKey) { await runTimer() }
    }

    private var timerKey: LumenToastTimerKey {
        LumenToastTimerKey(revision: item.revision, paused: paused,
                           holds: LumenToastRules.holds(voiceOver: voiceOver, hasAction: item.content.action != nil))
    }

    private var paused: Bool {
        #if os(tvOS)
        let touching = false
        #endif
        return LumenToastRules.paused(hovering: hovering, touching: touching,
                                      focused: focus != nil || accessibilityFocus != nil)
    }

    #if os(tvOS)
    private var touchBinding: GestureState<Bool>? { nil }
    #else
    private var touchBinding: GestureState<Bool>? { $touching }
    #endif

    private func dismiss() {
        onDismiss(item.id)
    }

    private func announce() {
        let content = item.content
        switch content.resolvedAnnouncement {
        case .polite: lumenAnnouncePolitely(content.announcementText)
        case .assertive: lumenAnnounceAssertively(content.announcementText)
        case .off: break
        }
    }

    /// Counts down the time left, pausing while the toast is touched, hovered or focused.
    private func runTimer() async {
        guard let duration = LumenToastRules.duration(item.content.duration),
              !LumenToastRules.holds(voiceOver: voiceOver, hasAction: item.content.action != nil) else {
            countdown = nil
            return
        }
        let now = Date()
        var current = countdown.flatMap { $0.revision == item.revision ? $0 : nil }
            ?? LumenToastCountdown(revision: item.revision, duration: duration)
        if paused {
            current.pause(at: now)
            countdown = current
            return
        }
        current.resume(at: now)
        countdown = current
        try? await Task.sleep(nanoseconds: LumenTaskDelay.nanoseconds(current.remaining(at: now)))
        guard !Task.isCancelled else { return }
        dismiss()
    }
}

/// The parts of a toast that can hold focus.
enum LumenToastFocusTarget: Hashable, Sendable {
    case title
    case description
    case action
    case dismiss
}

/// Set by the toast viewport so `LumenToast` reports which of its parts holds keyboard,
/// focus-engine or VoiceOver focus. A toast outside a viewport has none and tracks nothing.
struct LumenToastFocusHook {
    let focus: FocusState<LumenToastFocusTarget?>.Binding
    let accessibilityFocus: AccessibilityFocusState<LumenToastFocusTarget?>.Binding
}

private struct LumenToastFocusHookKey: EnvironmentKey {
    static var defaultValue: LumenToastFocusHook? { nil }
}

extension EnvironmentValues {
    var lumenToastFocusHook: LumenToastFocusHook? {
        get { self[LumenToastFocusHookKey.self] }
        set { self[LumenToastFocusHookKey.self] = newValue }
    }
}

/// Binds one part of a toast to the viewport's focus hook: VoiceOver focus always, and keyboard or
/// focus-engine focus for the controls that can take it.
struct LumenToastFocusTracking: ViewModifier {
    @Environment(\.lumenToastFocusHook) private var hook
    let target: LumenToastFocusTarget

    @ViewBuilder
    func body(content: Content) -> some View {
        if let hook {
            switch target {
            case .title, .description:
                content.accessibilityFocused(hook.accessibilityFocus, equals: target)
            case .action, .dismiss:
                content
                    .focused(hook.focus, equals: target)
                    .accessibilityFocused(hook.accessibilityFocus, equals: target)
            }
        } else {
            content
        }
    }
}

/// Pauses a toast while a finger rests on it. tvOS has no touch, so it adds nothing there.
private struct LumenToastTouchPause: ViewModifier {
    #if os(tvOS)
    let touching: GestureState<Bool>?

    func body(content: Content) -> some View { content }
    #else
    let touching: GestureState<Bool>?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let touching {
            content.simultaneousGesture(
                DragGesture(minimumDistance: 0).updating(touching) { _, state, _ in state = true }
            )
        } else {
            content
        }
    }
    #endif
}

/// Escape on a hardware keyboard dismisses the toast that holds focus.
private struct LumenToastEscape: ViewModifier {
    let dismiss: () -> Void

    @ViewBuilder
    func body(content: Content) -> some View {
        #if os(iOS) || os(macOS) || os(visionOS)
        if #available(iOS 17, macOS 14, *) {
            content.onKeyPress(.escape) {
                dismiss()
                return .handled
            }
        } else {
            content
        }
        #else
        content
        #endif
    }
}
