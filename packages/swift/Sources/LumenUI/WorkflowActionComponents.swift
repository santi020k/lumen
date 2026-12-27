#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// The direction a speed dial opens. `left` and `right` are written for left-to-right layouts and
/// mirror under right-to-left, as leading and trailing do.
public enum LumenSpeedDialDirection: Sendable {
    case up
    case down
    case left
    case right
}

/// The physical side of the trigger the actions open on.
enum LumenSpeedDialSide: Equatable, Sendable {
    case top
    case bottom
    case left
    case right
}

enum LumenSpeedDialPlacement {
    /// The physical side for a direction: up and down are fixed, while left and right swap under
    /// right-to-left layout so the dial keeps opening toward the same reading-relative side.
    static func side(_ direction: LumenSpeedDialDirection, layoutDirection: LayoutDirection) -> LumenSpeedDialSide {
        let mirrored = layoutDirection == .rightToLeft
        switch direction {
        case .up: return .top
        case .down: return .bottom
        case .left: return mirrored ? .right : .left
        case .right: return mirrored ? .left : .right
        }
    }

    /// The SwiftUI edge for a physical side, which SwiftUI mirrors back under right-to-left layout.
    static func edge(_ side: LumenSpeedDialSide, layoutDirection: LayoutDirection) -> Edge {
        let mirrored = layoutDirection == .rightToLeft
        switch side {
        case .top: return .top
        case .bottom: return .bottom
        case .left: return mirrored ? .trailing : .leading
        case .right: return mirrored ? .leading : .trailing
        }
    }

    /// Whether the stack lists the actions in reverse so the first action sits next to the trigger:
    /// a stack above the trigger or before it in reading order ends with its nearest item.
    static func listsNearestLast(_ edge: Edge) -> Bool { edge == .top || edge == .leading }

    /// The physical shift across the opening direction that keeps the stack inside the window.
    ///
    /// The stack centers on the trigger, as on the web. When centering would leave the window, it
    /// lines up with the trigger's edge on that side instead, and it never comes closer than
    /// `padding` to a window edge. `before` and `after` are the trigger's distances to the window's
    /// left and right (or top and bottom) edges; a positive result moves toward `after`.
    static func crossShift(stack: CGFloat, trigger: CGFloat, before: CGFloat, after: CGFloat,
                           padding: CGFloat = LumenSpacing.sm) -> CGFloat {
        guard stack.isFinite, trigger.isFinite, before.isFinite, after.isFinite, padding.isFinite else { return 0 }
        let overflow = (stack - trigger) / 2
        // The smallest shift that keeps the start inside, and the largest that keeps the end inside.
        let lowest = overflow - (before - padding)
        let highest = (after - padding) - overflow
        guard lowest <= highest else { return lowest }
        if lowest <= 0 && highest >= 0 { return 0 }
        let aligned = highest < 0 ? -overflow : overflow
        return min(max(aligned, lowest), highest)
    }
}

/// How far the trigger sits from each edge of its window, in physical points.
struct LumenSpeedDialRoom: Equatable, Sendable {
    var left: CGFloat
    var right: CGFloat
    var top: CGFloat
    var bottom: CGFloat
}

#if os(iOS) || os(visionOS)
/// Reports the trigger's room inside the window's safe area. It measures again whenever SwiftUI
/// updates it, such as when the dial opens, so a scrolled trigger opens with current room.
private struct LumenSpeedDialRoomReader: UIViewRepresentable {
    let room: Binding<LumenSpeedDialRoom?>
    let open: Bool

    func makeUIView(context: Context) -> LumenSpeedDialRoomProbe {
        let probe = LumenSpeedDialRoomProbe()
        probe.isUserInteractionEnabled = false
        probe.room = room
        return probe
    }

    func updateUIView(_ probe: LumenSpeedDialRoomProbe, context: Context) {
        probe.room = room
        probe.report()
    }
}

private final class LumenSpeedDialRoomProbe: UIView {
    var room: Binding<LumenSpeedDialRoom?>?
    private var reported: LumenSpeedDialRoom?

    override func didMoveToWindow() {
        super.didMoveToWindow()
        report()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        report()
    }

    func report() {
        guard let window, let room else { return }
        let frame = window.bounds.inset(by: window.safeAreaInsets)
        let rect = convert(bounds, to: window)
        let next = LumenSpeedDialRoom(left: rect.minX - frame.minX, right: frame.maxX - rect.maxX,
                                      top: rect.minY - frame.minY, bottom: frame.maxY - rect.maxY)
        guard next != reported else { return }
        reported = next
        // State changes wait for the current SwiftUI update to finish.
        DispatchQueue.main.async { room.wrappedValue = next }
    }
}
#elseif os(macOS)
/// Reports the trigger's room inside the window's content view. It measures again whenever
/// SwiftUI updates it, such as when the dial opens, so a scrolled trigger opens with current room.
private struct LumenSpeedDialRoomReader: NSViewRepresentable {
    let room: Binding<LumenSpeedDialRoom?>
    let open: Bool

    func makeNSView(context: Context) -> LumenSpeedDialRoomProbe {
        let probe = LumenSpeedDialRoomProbe()
        probe.room = room
        return probe
    }

    func updateNSView(_ probe: LumenSpeedDialRoomProbe, context: Context) {
        probe.room = room
        probe.report()
    }
}

private final class LumenSpeedDialRoomProbe: NSView {
    var room: Binding<LumenSpeedDialRoom?>?
    private var reported: LumenSpeedDialRoom?

    override func hitTest(_ point: NSPoint) -> NSView? { nil }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        report()
    }

    override func layout() {
        super.layout()
        report()
    }

    func report() {
        guard let content = window?.contentView, let room else { return }
        let frame = content.bounds
        let rect = content.convert(bounds, from: self)
        let above = content.isFlipped ? rect.minY - frame.minY : frame.maxY - rect.maxY
        let below = content.isFlipped ? frame.maxY - rect.maxY : rect.minY - frame.minY
        let next = LumenSpeedDialRoom(left: rect.minX - frame.minX, right: frame.maxX - rect.maxX,
                                      top: above, bottom: below)
        guard next != reported else { return }
        reported = next
        // State changes wait for the current SwiftUI update to finish.
        DispatchQueue.main.async { room.wrappedValue = next }
    }
}
#endif

private struct LumenSpeedDialStackSizeKey: PreferenceKey {
    static let defaultValue = CGSize.zero
    static func reduce(value: inout CGSize, nextValue: () -> CGSize) {
        let next = nextValue()
        if next != .zero { value = next }
    }
}

// MARK: - Selection bar

/// `.ui-selection-bar__panel` geometry and type.
enum LumenSelectionBarMetrics {
    static let minHeight: CGFloat = 48
    static let padding: CGFloat = 6
    static let leadingPadding: CGFloat = LumenSpacing.lg
    static let columnGap: CGFloat = LumenSpacing.md
    static let rowGap: CGFloat = LumenSpacing.sm
    static let actionGap: CGFloat = 6
    static let countSize: CGFloat = 14
    static let maxWidth: CGFloat = 768
}

/// A bulk-action bar for a selection: the pluralized count, host actions and a clear action.
///
/// The bar draws nothing while `count` is 0 (negative counts are 0). Count changes are announced
/// politely, at most once per `announceDelay` seconds (capped at 60; a negative or non-finite delay
/// uses 0.75) with the latest count last; the first value is silent and dropping to 0 announces
/// `clearedLabel`. `onClear` should empty the host's selection.
/// The host places the bar, typically pinned above the bottom safe area with
/// `.safeAreaInset(edge: .bottom)`; the panel hugs its content up to 768 points and centers itself.
public struct LumenSelectionBar<Actions: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    @State private var previousCount: Int
    @State private var announcer = LumenThrottledAnnouncement()
    @State private var flush: Task<Void, Never>?

    private let count: Int
    private let label: ((Int) -> String)?
    private let regionLabel: String
    private let clearLabel: String
    private let clearedLabel: String
    private let announceDelay: Double
    private let onClear: (() -> Void)?
    private let actions: Actions

    /// - Parameters:
    ///   - label: Formats the visible count. Defaults to "{count} selected" with the environment
    ///     locale's digits.
    ///   - regionLabel: The accessible name of the bar.
    public init(
        count: Int,
        label: ((Int) -> String)? = nil,
        regionLabel: String = "Selection actions",
        clearLabel: String = "Clear selection",
        clearedLabel: String = "Selection cleared",
        announceDelay: Double = 0.75,
        onClear: (() -> Void)? = nil,
        @ViewBuilder actions: () -> Actions
    ) {
        let count = LumenSelectionBarCopy.count(count)
        self.count = count
        _previousCount = State(initialValue: count)
        self.label = label
        self.regionLabel = regionLabel
        self.clearLabel = clearLabel
        self.clearedLabel = clearedLabel
        self.announceDelay = LumenSelectionBarCopy.delay(announceDelay)
        self.onClear = onClear
        self.actions = actions()
    }

    private var hasActions: Bool { Actions.self != EmptyView.self }

    public var body: some View {
        // The stack stays in place at 0, so it still observes the count that hides the panel.
        ZStack {
            if count > 0 {
                panel
            }
        }
        .lumenOnValueChange(of: count) { next in
            announce(next)
        }
        .onDisappear {
            flush?.cancel()
            announcer.cancel()
        }
    }

    private func countText(_ value: Int) -> String {
        if let label { return label(value) }
        return LumenCountTemplate.selected.format(value, locale: locale)
    }

    private func announce(_ next: Int) {
        let message = LumenSelectionBarCopy.announcement(previous: previousCount, next: next,
                                                         countText: countText(next), clearedLabel: clearedLabel)
        previousCount = next
        guard let message, announcer.enqueue(message) else { return }
        let delay = LumenSelectionBarCopy.nanoseconds(announceDelay)
        flush = Task { @MainActor in
            do { try await Task.sleep(nanoseconds: delay) } catch { return }
            if let latest = announcer.flush() { lumenAnnouncePolitely(latest) }
        }
    }

    private var panel: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)
        return ViewThatFits(in: .horizontal) {
            HStack(spacing: LumenSelectionBarMetrics.columnGap) {
                countLabel
                if hasActions {
                    HStack(spacing: LumenSelectionBarMetrics.actionGap) { actions }
                }
                clearButton
            }
            // Like the web panel's wrap: the count and actions keep the first row and clear moves to
            // the trailing end of the next.
            VStack(alignment: .trailing, spacing: LumenSelectionBarMetrics.rowGap) {
                HStack(spacing: LumenSelectionBarMetrics.columnGap) {
                    countLabel
                    if hasActions {
                        HStack(spacing: LumenSelectionBarMetrics.actionGap) { actions }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                clearButton
            }
            VStack(alignment: .leading, spacing: LumenSelectionBarMetrics.rowGap) {
                HStack(spacing: LumenSelectionBarMetrics.columnGap) {
                    countLabel
                    Spacer(minLength: 0)
                    clearButton
                }
                if hasActions {
                    LumenFlowLayout(spacing: LumenSelectionBarMetrics.actionGap) { actions }
                }
            }
        }
        .padding(.vertical, LumenSelectionBarMetrics.padding)
        .padding(.leading, LumenSelectionBarMetrics.leadingPadding)
        .padding(.trailing, LumenSelectionBarMetrics.padding)
        .frame(minHeight: LumenSelectionBarMetrics.minHeight)
        .background {
            shape.fill(theme.colors.surface).lumenShadow(theme.depthShadow(.lg))
        }
        .overlay {
            shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased),
                               lineWidth: theme.appearance.borderWidth)
                .allowsHitTesting(false)
        }
        .frame(maxWidth: LumenSelectionBarMetrics.maxWidth)
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: regionLabel))
    }

    private var countLabel: some View {
        Text(verbatim: countText(count))
            .lumenFont(size: LumenSelectionBarMetrics.countSize, weight: .semibold, relativeTo: .subheadline,
                       monospacedDigits: true)
            .foregroundStyle(theme.colors.ink)
            .lineLimit(1)
            .fixedSize()
    }

    @ViewBuilder private var clearButton: some View {
        if let onClear {
            LumenButton(.verbatim(clearLabel), intent: .quiet, size: .sm, action: onClear)
        }
    }
}

public extension LumenSelectionBar where Actions == EmptyView {
    init(
        count: Int,
        label: ((Int) -> String)? = nil,
        regionLabel: String = "Selection actions",
        clearLabel: String = "Clear selection",
        clearedLabel: String = "Selection cleared",
        announceDelay: Double = 0.75,
        onClear: (() -> Void)? = nil
    ) {
        self.init(count: count, label: label, regionLabel: regionLabel, clearLabel: clearLabel,
                  clearedLabel: clearedLabel, announceDelay: announceDelay, onClear: onClear) { EmptyView() }
    }
}

// MARK: - Speed dial

/// One speed dial action. `value` defaults to the label and is what `onAction` receives.
public struct LumenSpeedDialAction: Identifiable, Equatable, Sendable {
    public let label: String
    public let value: String
    /// The leading icon: an SF Symbol here, or a catalog icon through `LumenIcons`.
    package let icon: LumenIconSource?

    public var id: String { value }

    public init(_ label: String, value: String? = nil, systemName: String? = nil) {
        self.init(label, value: value, source: systemName.map(LumenIconSource.system))
    }

    package init(_ label: String, value: String?, source: LumenIconSource?) {
        self.label = label
        self.value = value ?? label
        icon = source
    }
}

/// `.ui-speed-dial` geometry, type and motion.
enum LumenSpeedDialMetrics {
    static let triggerSize: CGFloat = 56
    static let plusSize: CGFloat = 20
    static let plusStroke: CGFloat = 2
    static let gap: CGFloat = 10
    static let actionMinHeight: CGFloat = 40
    static let actionGap: CGFloat = LumenSpacing.sm
    static let actionVerticalPadding: CGFloat = LumenSpacing.sm
    static let actionLeadingPadding: CGFloat = 10
    static let actionTrailingPadding: CGFloat = 14
    static let actionIconSize: CGFloat = 28
    static let actionGlyphSize: CGFloat = 16
    static let actionTextSize: CGFloat = 13
    static let actionSurfaceOpacity = 0.96
    static let pressedScale: CGFloat = 0.97
    static let closedStackScale: CGFloat = 0.96
    static let closedActionScale: CGFloat = 0.97
    static let closedActionOffset: CGFloat = LumenSpacing.xs
    static let triggerBorderOpacity = 0.62
    static let actionPressedBorderOpacity = 0.38
    /// Delay between consecutive actions while they open.
    static let stagger: Double = 0.035
    /// An outside press anywhere in this square around the dial closes it.
    static let scrimSize: CGFloat = 10_000

    static let emphasized = Animation.timingCurve(LumenMotion.emphasizedEasing.x1, LumenMotion.emphasizedEasing.y1,
                                                  LumenMotion.emphasizedEasing.x2, LumenMotion.emphasizedEasing.y2,
                                                  duration: LumenMotion.slowDuration)
}

private enum LumenSpeedDialFocus: Hashable {
    case trigger
    case action(Int)
}

/// A floating action button that opens a short stack of labelled actions.
///
/// The trigger is named by `label` and reports its expanded state; pass `isExpanded` to own it. The
/// actions open toward `direction`, the first one next to the trigger. Choosing an action closes the
/// dial, then calls `onAction` with its value. A press outside, Escape and the accessibility escape
/// gesture also close it. Opening moves accessibility and keyboard focus to the first action;
/// closing returns it to the trigger. Reduce Motion removes the transitions. Leave room for the
/// open actions on the chosen side: they float over neighboring content without changing layout.
/// Across that side they center on the trigger, or line up with its edge to stay inside the window.
/// A repeated action value keeps only its first action.
public struct LumenSpeedDial: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.lumenTheme) private var theme
    @State private var internalExpanded = false
    @State private var stackSize = CGSize.zero
    @State private var room: LumenSpeedDialRoom?
    @AccessibilityFocusState private var accessibilityFocus: LumenSpeedDialFocus?
    @FocusState private var keyboardFocus: LumenSpeedDialFocus?

    private let label: String
    let actions: [LumenSpeedDialAction]
    private let direction: LumenSpeedDialDirection
    private let externalExpanded: Binding<Bool>?
    private let onAction: (String) -> Void

    public init(
        _ label: String = "Actions",
        actions: [LumenSpeedDialAction],
        direction: LumenSpeedDialDirection = .up,
        isExpanded: Binding<Bool>? = nil,
        onAction: @escaping (String) -> Void
    ) {
        self.label = label
        // Values identify actions, so a repeated value keeps only its first action.
        self.actions = lumenFirstOccurrences(actions) { $0.value }
        self.direction = direction
        externalExpanded = isExpanded
        self.onAction = onAction
    }

    private var expansion: Binding<Bool> { externalExpanded ?? $internalExpanded }

    public var body: some View {
        let open = expansion.wrappedValue
        let edge = LumenSpeedDialPlacement.edge(
            LumenSpeedDialPlacement.side(direction, layoutDirection: layoutDirection),
            layoutDirection: layoutDirection
        )
        trigger(open: open)
            .overlay(alignment: Self.stackAlignment(edge)) {
                stack(edge: edge, open: open)
                    .fixedSize()
                    .background(GeometryReader { proxy in
                        Color.clear.preference(key: LumenSpeedDialStackSizeKey.self, value: proxy.size)
                    })
                    .offset(crossOffset(edge: edge))
                    .padding(Self.paddingEdge(edge), LumenSpeedDialMetrics.triggerSize + LumenSpeedDialMetrics.gap)
            }
            .onPreferenceChange(LumenSpeedDialStackSizeKey.self) { stackSize = $0 }
            .background {
                LumenSpeedDialRoomReader(room: $room, open: open)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
            .background {
                if open {
                    Color.clear
                        .frame(width: LumenSpeedDialMetrics.scrimSize, height: LumenSpeedDialMetrics.scrimSize)
                        .contentShape(Rectangle())
                        .onTapGesture { close() }
                        .accessibilityHidden(true)
                    Button(action: close) { EmptyView() }
                        .keyboardShortcut(.escape, modifiers: [])
                        .frame(width: 0, height: 0)
                        .opacity(0)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
            .lumenOnValueChange(of: open) { isOpen in
                moveFocus(open: isOpen)
            }
    }

    private func toggle() {
        expansion.wrappedValue.toggle()
    }

    private func close() {
        guard expansion.wrappedValue else { return }
        expansion.wrappedValue = false
    }

    private func select(_ action: LumenSpeedDialAction) {
        close()
        onAction(action.value)
    }

    private func moveFocus(open: Bool) {
        if open {
            guard !actions.isEmpty else { return }
            accessibilityFocus = .action(0)
            if keyboardFocus != nil { keyboardFocus = .action(0) }
        } else {
            accessibilityFocus = .trigger
            if keyboardFocus != nil { keyboardFocus = .trigger }
        }
    }

    private func trigger(open: Bool) -> some View {
        Button(action: toggle) {
            ZStack {
                RoundedRectangle(cornerRadius: LumenSpeedDialMetrics.plusStroke / 2)
                    .fill(theme.colors.onBrand)
                    .frame(width: LumenSpeedDialMetrics.plusStroke, height: LumenSpeedDialMetrics.plusSize)
                RoundedRectangle(cornerRadius: LumenSpeedDialMetrics.plusStroke / 2)
                    .fill(theme.colors.onBrand)
                    .frame(width: LumenSpeedDialMetrics.plusSize, height: LumenSpeedDialMetrics.plusStroke)
            }
            .rotationEffect(.degrees(open ? 45 : 0))
            .animation(reduceMotion ? nil : LumenSpeedDialMetrics.emphasized, value: open)
        }
        .buttonStyle(LumenSpeedDialTriggerStyle())
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(open ? Text("Expanded") : Text("Collapsed"))
        .accessibilityFocused($accessibilityFocus, equals: .trigger)
        .focused($keyboardFocus, equals: .trigger)
    }

    @ViewBuilder
    private func stack(edge: Edge, open: Bool) -> some View {
        let order = Array(actions.indices)
        let displayed = LumenSpeedDialPlacement.listsNearestLast(edge) ? Array(order.reversed()) : order
        Group {
            if edge == .top || edge == .bottom {
                VStack(alignment: .trailing, spacing: LumenSpeedDialMetrics.gap) {
                    ForEach(displayed, id: \.self) { index in actionButton(index, open: open) }
                }
            } else {
                HStack(spacing: LumenSpeedDialMetrics.gap) {
                    ForEach(displayed, id: \.self) { index in actionButton(index, open: open) }
                }
            }
        }
        .scaleEffect(open ? 1 : LumenSpeedDialMetrics.closedStackScale, anchor: Self.scaleAnchor(edge))
        .animation(reduceMotion ? nil : LumenSpeedDialMetrics.emphasized, value: open)
        .allowsHitTesting(open)
        .disabled(!open)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityHidden(!open)
        .accessibilityAction(.escape) { close() }
    }

    private func actionButton(_ index: Int, open: Bool) -> some View {
        let action = actions[index]
        let delay = Double(index) * LumenSpeedDialMetrics.stagger
        return Button {
            select(action)
        } label: {
            LumenSpeedDialActionLabel(action: action)
        }
        .buttonStyle(LumenSpeedDialActionStyle())
        .accessibilityLabel(Text(verbatim: action.label))
        .accessibilityFocused($accessibilityFocus, equals: .action(index))
        .focused($keyboardFocus, equals: .action(index))
        .opacity(open ? 1 : 0)
        .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration).delay(open ? delay : 0), value: open)
        .scaleEffect(open ? 1 : LumenSpeedDialMetrics.closedActionScale)
        .offset(y: open ? 0 : LumenSpeedDialMetrics.closedActionOffset)
        .animation(reduceMotion ? nil : LumenSpeedDialMetrics.emphasized.delay(open ? delay : 0), value: open)
    }

    /// Keeps the stack inside the window across the opening direction. SwiftUI mirrors horizontal
    /// offsets under right-to-left layout, so the physical shift flips with it.
    private func crossOffset(edge: Edge) -> CGSize {
        guard let room, stackSize != .zero else { return .zero }
        let trigger = LumenSpeedDialMetrics.triggerSize
        if edge == .top || edge == .bottom {
            let shift = LumenSpeedDialPlacement.crossShift(stack: stackSize.width, trigger: trigger,
                                                           before: room.left, after: room.right)
            return CGSize(width: layoutDirection == .rightToLeft ? -shift : shift, height: 0)
        }
        let shift = LumenSpeedDialPlacement.crossShift(stack: stackSize.height, trigger: trigger,
                                                       before: room.top, after: room.bottom)
        return CGSize(width: 0, height: shift)
    }

    private static func stackAlignment(_ edge: Edge) -> Alignment {
        switch edge {
        case .top: .bottom
        case .bottom: .top
        case .leading: .trailing
        case .trailing: .leading
        }
    }

    private static func paddingEdge(_ edge: Edge) -> Edge.Set {
        switch edge {
        case .top: .bottom
        case .bottom: .top
        case .leading: .trailing
        case .trailing: .leading
        }
    }

    private static func scaleAnchor(_ edge: Edge) -> UnitPoint {
        switch edge {
        case .top: .bottom
        case .bottom: .top
        case .leading: .trailing
        case .trailing: .leading
        }
    }
}

/// The trigger: a 56-point brand circle that brightens while pressed or hovered and presses in
/// slightly, with a brand glow under it.
private struct LumenSpeedDialTriggerStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenSpeedDialTriggerBody(configuration: configuration)
    }
}

private struct LumenSpeedDialTriggerBody: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let active = configuration.isPressed || hovering
        configuration.label
            .frame(width: LumenSpeedDialMetrics.triggerSize, height: LumenSpeedDialMetrics.triggerSize)
            .background {
                Circle()
                    .fill(active ? theme.colors.brand : theme.colors.brandSolid)
                    .shadow(color: theme.colors.ink.opacity(0.14), radius: 1, x: 0, y: 1)
                    .shadow(color: theme.colors.brand.opacity(0.28), radius: 12, x: 0, y: 10)
            }
            .overlay {
                Circle().strokeBorder(theme.colors.brand.opacity(LumenSpeedDialMetrics.triggerBorderOpacity),
                                      lineWidth: theme.appearance.borderWidth)
            }
            .contentShape(Circle())
            .scaleEffect(configuration.isPressed && !reduceMotion ? LumenSpeedDialMetrics.pressedScale : 1)
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: configuration.isPressed)
            .lumenHover($hovering)
    }
}

private struct LumenSpeedDialHighlightedKey: EnvironmentKey {
    static let defaultValue = false
}

private extension EnvironmentValues {
    var lumenSpeedDialHighlighted: Bool {
        get { self[LumenSpeedDialHighlightedKey.self] }
        set { self[LumenSpeedDialHighlightedKey.self] = newValue }
    }
}

/// An action pill: an optional icon in a brand-soft circle and a one-line label on a nearly opaque
/// surface. It keeps a 44-point hit target around the 40-point pill.
private struct LumenSpeedDialActionLabel: View {
    @Environment(\.lumenSpeedDialHighlighted) private var highlighted
    @Environment(\.lumenTheme) private var theme
    let action: LumenSpeedDialAction

    var body: some View {
        let shape = Capsule()
        HStack(spacing: LumenSpeedDialMetrics.actionGap) {
            if let icon = action.icon {
                LumenGlyph(icon, size: LumenSpeedDialMetrics.actionGlyphSize, relativeTo: .footnote,
                           color: theme.colors.brand)
                    .frame(width: LumenSpeedDialMetrics.actionIconSize, height: LumenSpeedDialMetrics.actionIconSize)
                    .background(Circle().fill(theme.colors.brandSoft))
            }
            Text(verbatim: action.label)
                .lumenFont(size: LumenSpeedDialMetrics.actionTextSize, weight: .semibold, relativeTo: .footnote)
                .foregroundStyle(highlighted ? theme.colors.brand : theme.colors.ink)
                .lineLimit(1)
                .fixedSize()
        }
        .padding(.vertical, LumenSpeedDialMetrics.actionVerticalPadding)
        .padding(.leading, action.icon == nil ? LumenSpeedDialMetrics.actionTrailingPadding
                                              : LumenSpeedDialMetrics.actionLeadingPadding)
        .padding(.trailing, LumenSpeedDialMetrics.actionTrailingPadding)
        .frame(minHeight: LumenSpeedDialMetrics.actionMinHeight)
        .background {
            shape
                .fill(highlighted ? theme.colors.brandSoft
                                  : theme.colors.surface.opacity(LumenSpeedDialMetrics.actionSurfaceOpacity))
                .shadow(color: theme.colors.ink.opacity(0.08), radius: 1, x: 0, y: 1)
                .shadow(color: theme.colors.ink.opacity(0.12), radius: 10, x: 0, y: 8)
        }
        .overlay {
            shape.strokeBorder(highlighted ? theme.colors.brand.opacity(LumenSpeedDialMetrics.actionPressedBorderOpacity)
                                           : theme.colors.line,
                               lineWidth: theme.appearance.borderWidth)
        }
    }
}

private struct LumenSpeedDialActionStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenSpeedDialActionBody(configuration: configuration)
    }
}

private struct LumenSpeedDialActionBody: View {
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .environment(\.lumenSpeedDialHighlighted, configuration.isPressed || hovering)
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

#endif
