#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// Guided steps anchored to host-measured targets. `anchors` are rectangles in the tour content's own
/// coordinate space. On iOS 16.4 and visionOS the tour presents above the whole window, as the web
/// `.ui-tour` does, so its scrim dims everything except an undimmed cutout around the target; other
/// platforms draw the same overlay over the tour content.
public struct LumenTour<Content: View>: View {
    @Binding private var open: Bool
    @Binding private var index: Int
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.isEnabled) private var enabled
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.lumenTheme) private var theme
    @AccessibilityFocusState private var focused: Bool
    @State private var contentOrigin: CGPoint = .zero
    @State private var presented = false
    private let label: String
    private let steps: [LumenTourStep]
    private let anchors: [String: LumenTourRect]
    private let onFinish: (LumenTourStep) -> Void
    private let onDismiss: () -> Void
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let closeLabel: String
    private let previousLabel: String
    private let nextLabel: String
    private let finishLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let disabledLabel: String
    private let loadingLabel: String
    private let unavailableLabel: String
    private let formatProgress: (Int, Int) -> String
    private let content: Content
    public init(_ label: String, steps: [LumenTourStep], anchors: [String: LumenTourRect], open: Binding<Bool>, index: Binding<Int>,
        onFinish: @escaping (LumenTourStep) -> Void, onDismiss: @escaping () -> Void = {}, readOnly: Bool = false, loading: Bool = false, error: String? = nil,
        closeLabel: String = "Close tour", previousLabel: String = "Previous", nextLabel: String = "Next", finishLabel: String = "Finish",
        emptyLabel: String = "No tour steps", invalidLabel: String = "Invalid tour step", disabledLabel: String = "Tour step unavailable",
        loadingLabel: String = "Loading tour", unavailableLabel: String = "Target unavailable", formatProgress: @escaping (Int, Int) -> String = { "\($0 + 1) / \($1)" },
        @ViewBuilder content: () -> Content) {
        self.label = label; self.steps = steps; self.anchors = anchors; _open = open; _index = index
        self.onFinish = onFinish; self.onDismiss = onDismiss; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.closeLabel = closeLabel; self.previousLabel = previousLabel; self.nextLabel = nextLabel; self.finishLabel = finishLabel
        self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel; self.disabledLabel = disabledLabel; self.loadingLabel = loadingLabel
        self.unavailableLabel = unavailableLabel; self.formatProgress = formatProgress; self.content = content()
    }
    private var step: LumenTourStep? { resolveLumenTourStep(steps, index: index) }
    private var status: String? {
        if let error { return error }
        if loading { return loadingLabel }
        if !isLumenTourStepsValid(steps) { return invalidLabel }
        if steps.isEmpty { return emptyLabel }
        guard let step else { return invalidLabel }
        return step.disabled ? disabledLabel : nil
    }
    private var locked: Bool { !enabled || readOnly || status != nil || !open }
    private func close() { open = false; onDismiss() }
    private func navigate(_ target: Int?) { if !locked, let target { index = target } }
    private func advance() {
        guard !locked, let step else { return }
        if let next = moveLumenTourStep(steps, index: index, direction: .next) { index = next } else { onFinish(step) }
    }

    public var body: some View {
        // The content keeps its own look while the tour is open; the scrim blocks it instead of disabling it.
        presenting(
            content
                .allowsHitTesting(!open)
                .accessibilityHidden(open)
                .background { originReader }
        )
    }

    /// Records the content's window position as the tour opens, before the window-level layer appears,
    /// so anchors in content coordinates line up with the cutout.
    private var originReader: some View {
        GeometryReader { proxy in
            Color.clear
                .onAppear {
                    guard open else { return }
                    contentOrigin = proxy.frame(in: .global).origin
                    syncPresentation(true)
                }
                .lumenOnValueChange(of: open) { shown in
                    if shown { contentOrigin = proxy.frame(in: .global).origin }
                    syncPresentation(shown)
                }
        }
        .accessibilityHidden(true)
    }

    @ViewBuilder private func presenting<Base: View>(_ base: Base) -> some View {
        #if os(iOS) || os(visionOS)
        if #available(iOS 16.4, *) {
            base
                .fullScreenCover(isPresented: Binding(get: { presented }, set: { shown in
                    presented = shown
                    if !shown && open { close() }
                })) {
                    tourLayer(inPlace: false)
                        .environment(\.lumenTheme, theme)
                        .presentationBackground(.clear)
                        .lumenOutsideToolbar()
                }
        } else {
            base.overlay { if open { tourLayer(inPlace: true).lumenOutsideToolbar() } }
        }
        #else
        base.overlay { if open { tourLayer(inPlace: true).lumenOutsideToolbar() } }
        #endif
    }

    /// The overlay replaces the system cover transition with its own unanimated appearance.
    private func syncPresentation(_ shown: Bool) {
        var transaction = Transaction()
        transaction.disablesAnimations = true
        withTransaction(transaction) { presented = shown }
    }

    /// Lays the scrim, cutout and panel out in left-to-right window geometry; the panel restores the
    /// reading direction for its own content.
    private func tourLayer(inPlace: Bool) -> some View {
        GeometryReader { proxy in
            let frame = proxy.frame(in: .global)
            let viewport = LumenTourRect(x: 0, y: 0, width: Double(proxy.size.width), height: Double(proxy.size.height))
            let anchor = status == nil ? step.flatMap { anchors[$0.targetId] } : nil
            let shift = inPlace ? CGPoint.zero : CGPoint(x: contentOrigin.x - frame.minX, y: contentOrigin.y - frame.minY)
            let layout = resolveLumenTourLayout(anchor.map { $0.offsetBy(dx: Double(shift.x), dy: Double(shift.y)) }, viewport: viewport)
            let spotlight = layout?.highlight.map { LumenTourSpotlight.resolve(around: $0, theme: theme) }
            let scrim = LumenScrim.resolve(scheme: theme.scheme, reduceTransparency: reduceTransparency).fill
            ZStack(alignment: .topLeading) {
                LumenTourScrimShape(cutout: spotlight?.rect, cornerRadius: spotlight?.cornerRadius ?? 0,
                                    outset: inPlace ? 0 : LumenTourMetrics.windowOutset)
                    .fill(scrim, style: FillStyle(eoFill: true))
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                Color.clear.contentShape(Rectangle()).onTapGesture { close() }.accessibilityHidden(true)
                if let spotlight {
                    RoundedRectangle(cornerRadius: spotlight.cornerRadius, style: .continuous)
                        .strokeBorder(theme.colors.brand, lineWidth: LumenTourMetrics.ringWidth)
                        .frame(width: spotlight.rect.width, height: spotlight.rect.height)
                        .offset(x: spotlight.rect.minX, y: spotlight.rect.minY)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
                if let panelRect = layout?.panel {
                    let placement = LumenTourPanelPlacement.resolve(panel: panelRect, highlight: layout?.highlight)
                    panel(unavailable: layout?.highlight == nil)
                        .frame(width: CGFloat(panelRect.width), height: CGFloat(panelRect.height), alignment: placement.alignment)
                        .offset(x: CGFloat(panelRect.x), y: CGFloat(panelRect.y))
                }
            }
            .environment(\.layoutDirection, .leftToRight)
            .environment(\.isEnabled, true)
        }
        .accessibilityElement(children: .contain).accessibilityLabel(label).accessibilityAddTraits(.isModal)
    }

    /// A popover fitted to its content: a bold title with a small muted counter, the step text, a quiet
    /// Back action and a filled Next or Finish action. Content taller than the offered slot scrolls.
    private func panel(unavailable: Bool) -> some View {
        ViewThatFits(in: .vertical) {
            panelContent(unavailable: unavailable)
            ScrollView { panelContent(unavailable: unavailable) }
        }
        .modifier(LumenPanelChrome(radius: .md, depth: .lg, usesCardBorder: true))
        .environment(\.layoutDirection, layoutDirection)
        .task(id: status ?? step?.id ?? label) { focused = true }
    }

    private func panelContent(unavailable: Bool) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                VStack(alignment: .leading, spacing: LumenTourMetrics.counterSpacing) {
                    Text(verbatim: status ?? step?.title ?? label)
                        .lumenFont(size: LumenTourMetrics.titleSize, weight: .semibold, relativeTo: .headline)
                        .foregroundStyle(theme.colors.ink)
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityAddTraits(.isHeader)
                        .accessibilityFocused($focused)
                    if status == nil {
                        Text(verbatim: formatProgress(index, steps.count))
                            .lumenFont(size: LumenTourMetrics.counterSize, relativeTo: .caption, monospacedDigits: true)
                            .foregroundStyle(theme.colors.inkMuted)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                LumenGhostIconButton(icon: .x, label: closeLabel, visualSize: LumenTourMetrics.closeVisualSize, action: close)
                    .keyboardShortcut(.escape, modifiers: [])
                    .lumenPointerHelp(closeLabel)
                    .padding(.top, -LumenTourMetrics.closeInset)
                    .padding(.trailing, -LumenTourMetrics.closeInset)
            }
            if status == nil, let step {
                Text(verbatim: step.content)
                    .lumenFont(size: LumenTourMetrics.contentSize, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.inkSoft)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, LumenSpacing.sm)
                if unavailable {
                    Text(verbatim: unavailableLabel)
                        .lumenFont(size: LumenTourMetrics.counterSize, relativeTo: .caption)
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.top, LumenSpacing.xs)
                }
                let previous = moveLumenTourStep(steps, index: index, direction: .previous)
                let last = moveLumenTourStep(steps, index: index, direction: .next) == nil
                HStack(spacing: LumenSpacing.sm) {
                    if previous != nil {
                        LumenButton(.verbatim(previousLabel), intent: .quiet, disabled: locked) { navigate(previous) }
                    }
                    Spacer(minLength: 0)
                    LumenButton(.verbatim(last ? finishLabel : nextLabel), disabled: locked, action: advance)
                }
                .padding(.top, LumenSpacing.lg)
            }
        }
        .padding(LumenTourMetrics.panelPadding)
    }
}

/// Tour popover geometry from `.ui-tour__popover`: `1rem` padding, a `0.9375rem` semibold title and
/// `0.875rem` soft content.
enum LumenTourMetrics {
    static let panelPadding: CGFloat = 16
    static let titleSize: CGFloat = 15
    static let contentSize: CGFloat = 14
    static let counterSize: CGFloat = 12
    static let counterSpacing: CGFloat = 2
    static let closeVisualSize: CGFloat = 28
    /// Pulls the close button's 44-point target into the corner padding.
    static let closeInset: CGFloat = 12
    /// Space between the target and the spotlight edge.
    static let spotlightPadding: CGFloat = 4
    static let ringWidth: CGFloat = 2
    /// How far a window-level scrim reaches past the safe area, to cover bars and the home indicator.
    static let windowOutset: CGFloat = 200
}

/// The undimmed cutout around a target: the target grown by a small gap, rounded one gap past the
/// control radius so it follows the target's own corners.
struct LumenTourSpotlight: Equatable {
    let rect: CGRect
    let cornerRadius: CGFloat

    static func resolve(around target: LumenTourRect, theme: LumenTheme) -> Self {
        let gap = LumenTourMetrics.spotlightPadding
        let rect = CGRect(x: target.x, y: target.y, width: target.width, height: target.height).insetBy(dx: -gap, dy: -gap)
        return Self(rect: rect, cornerRadius: theme.controlRadius + gap)
    }
}

/// Where the fitted popover sits inside the layout's panel slot: against the target's edge below or
/// above it, or centered when no target is visible.
struct LumenTourPanelPlacement: Equatable {
    let alignment: Alignment

    static func resolve(panel: LumenTourRect, highlight: LumenTourRect?) -> Self {
        guard let highlight else { return Self(alignment: .center) }
        return Self(alignment: panel.y >= highlight.y + highlight.height ? .top : .bottom)
    }
}

/// The scrim: a rectangle reaching `outset` past the bounds with an even-odd hole for the cutout.
struct LumenTourScrimShape: Shape {
    let cutout: CGRect?
    let cornerRadius: CGFloat
    let outset: CGFloat

    func path(in rect: CGRect) -> Path {
        var path = Path(rect.insetBy(dx: -outset, dy: -outset))
        if let cutout {
            path.addRoundedRect(in: cutout, cornerSize: CGSize(width: cornerRadius, height: cornerRadius), style: .continuous)
        }
        return path
    }
}

extension LumenTourRect {
    func offsetBy(dx: Double, dy: Double) -> Self { Self(x: x + dx, y: y + dy, width: width, height: height) }
}
#endif
