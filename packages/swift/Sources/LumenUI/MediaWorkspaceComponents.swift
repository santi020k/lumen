import SwiftUI

public struct LumenMediaViewportValue: Equatable, Sendable {
    public var zoom: Double
    public var x: Double
    public var y: Double

    public init(zoom: Double = 1, x: Double = 0, y: Double = 0) {
        self.zoom = zoom
        self.x = x
        self.y = y
    }

    public func normalized(maxZoom: Double = 4) -> Self {
        let limit = maxZoom.isFinite ? min(16, max(1, maxZoom)) : 4
        let scale = zoom.isFinite ? min(limit, max(1, zoom)) : 1
        return Self(zoom: scale,
                    x: scale == 1 ? 0 : (x.isFinite ? min(1, max(-1, x)) : 0),
                    y: scale == 1 ? 0 : (y.isFinite ? min(1, max(-1, y)) : 0))
    }

    public func applying(_ action: LumenMediaViewportAction, maxZoom: Double = 4) -> Self {
        var next = normalized(maxZoom: maxZoom)
        switch action {
        case .zoomIn: next.zoom += 0.25
        case .zoomOut: next.zoom -= 0.25
        case .fit: next = Self()
        case .left: next.x -= 0.25
        case .right: next.x += 0.25
        case .up: next.y -= 0.25
        case .down: next.y += 0.25
        }
        return next.normalized(maxZoom: maxZoom)
    }

    public func panning(dx: Double, dy: Double, width: Double, height: Double, maxZoom: Double = 4) -> Self {
        let current = normalized(maxZoom: maxZoom)
        let extent = (current.zoom - 1) / 2
        guard extent > 0, width.isFinite, height.isFinite, width > 0, height > 0 else { return current }
        return Self(zoom: current.zoom,
                    x: current.x + (dx.isFinite ? dx / width / extent : 0),
                    y: current.y + (dy.isFinite ? dy / height / extent : 0)).normalized(maxZoom: maxZoom)
    }

    /// The double-tap step: a zoomed view returns to fit, and a fitted view zooms to `zoom` while
    /// keeping the tapped point under the finger. Points are in stage coordinates at fit.
    public func togglingZoom(atX tapX: Double, y tapY: Double, width: Double, height: Double,
                             zoom target: Double = 2, maxZoom: Double = 4) -> Self {
        let current = normalized(maxZoom: maxZoom)
        if current.zoom > 1 { return Self() }
        let scale = Self(zoom: target.isFinite ? target : 2).normalized(maxZoom: maxZoom).zoom
        guard scale > 1 else { return current }
        func anchor(_ point: Double, _ length: Double) -> Double {
            guard point.isFinite, length.isFinite, length > 0 else { return 0 }
            return 1 - 2 * point / length
        }
        return Self(zoom: scale, x: anchor(tapX, width), y: anchor(tapY, height)).normalized(maxZoom: maxZoom)
    }
}

/// A composition guide drawn over the stage. It stays fixed while the media zooms and pans.
public enum LumenMediaViewportGrid: String, CaseIterable, Sendable {
    case none, thirds, quarters, golden

    /// Where the guide lines sit, as fractions of the stage width and height.
    public var fractions: [Double] {
        switch self {
        case .none: []
        case .thirds: [1.0 / 3, 2.0 / 3]
        case .quarters: [0.25, 0.5, 0.75]
        // 1 / φ² and 1 / φ.
        case .golden: [(3 - 5.0.squareRoot()) / 2, (5.0.squareRoot() - 1) / 2]
        }
    }
}

public enum LumenMediaViewportAction: String, CaseIterable, Sendable {
    case zoomIn, zoomOut, fit, left, right, up, down
}

public struct LumenMediaViewportLabels: Sendable {
    public var zoomIn: String
    public var zoomOut: String
    public var fit: String
    public var left: String
    public var right: String
    public var up: String
    public var down: String

    public init(zoomIn: String = "Zoom in", zoomOut: String = "Zoom out", fit: String = "Fit to view",
                left: String = "Pan left", right: String = "Pan right", up: String = "Pan up", down: String = "Pan down") {
        self.zoomIn = zoomIn
        self.zoomOut = zoomOut
        self.fit = fit
        self.left = left
        self.right = right
        self.up = up
        self.down = down
    }

    public func label(for action: LumenMediaViewportAction) -> String {
        switch action {
        case .zoomIn: zoomIn
        case .zoomOut: zoomOut
        case .fit: fit
        case .left: left
        case .right: right
        case .up: up
        case .down: down
        }
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
/// The application owns media loading and the viewport binding. Zoom is relative to fit.
///
/// Matches `.ui-media-viewport`: a framed muted stage, a zoom readout chip in its top corner and a
/// floating toolbar of ghost icon controls. The toolbar floats over the stage when it fits and sits
/// below it on narrow containers, so every control keeps a 44-point target.
///
/// Double-tapping the stage toggles between fit and `doubleTapZoom` around the tapped point; pinch
/// and drag keep working. Assistive technologies reach the same step through a named action. An
/// optional `grid` draws a fixed composition guide over the stage.
public struct LumenMediaViewport<Content: View>: View {
    @Binding private var value: LumenMediaViewportValue
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    @State private var dragStart: LumenMediaViewportValue?
    @State private var pinchStart: LumenMediaViewportValue?
    private let label: String
    private let maxZoom: Double
    private let ratio: CGFloat
    private let disabled: Bool
    private let labels: LumenMediaViewportLabels
    private let grid: LumenMediaViewportGrid
    private let doubleTapZoom: Double
    private let toggleZoomLabel: String
    private let content: Content

    public init(_ label: String, value: Binding<LumenMediaViewportValue>, maxZoom: Double = 4,
                aspectRatio: CGFloat = 16 / 9, disabled: Bool = false,
                labels: LumenMediaViewportLabels = .init(), @ViewBuilder content: () -> Content) {
        self.init(label, value: value, maxZoom: maxZoom, aspectRatio: aspectRatio, disabled: disabled,
                  labels: labels, grid: .none, content: content)
    }

    public init(_ label: String, value: Binding<LumenMediaViewportValue>, maxZoom: Double = 4,
                aspectRatio: CGFloat = 16 / 9, disabled: Bool = false,
                labels: LumenMediaViewportLabels = .init(), grid: LumenMediaViewportGrid = .none,
                doubleTapZoom: Double = 2, toggleZoomLabel: String = "Toggle zoom",
                @ViewBuilder content: () -> Content) {
        self.label = label
        _value = value
        self.maxZoom = maxZoom
        ratio = aspectRatio.isFinite && (0.1...10).contains(aspectRatio) ? aspectRatio : 16 / 9
        self.disabled = disabled
        self.labels = labels
        self.grid = grid
        self.doubleTapZoom = doubleTapZoom
        self.toggleZoomLabel = toggleZoomLabel
        self.content = content()
    }

    private var current: LumenMediaViewportValue { value.normalized(maxZoom: maxZoom) }
    private var zoomLabel: String { current.zoom.formatted(.percent.locale(locale).precision(.fractionLength(0))) }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            ViewThatFits(in: .horizontal) {
                ZStack(alignment: .bottom) {
                    stage
                    toolbar.padding(LumenMediaViewportMetrics.floatingInset)
                }
                VStack(spacing: LumenSpacing.sm) {
                    stage
                    toolbar
                }
            }
            Text(verbatim: label)
                .lumenFont(size: LumenMediaViewportMetrics.captionSize, relativeTo: .subheadline)
                .foregroundStyle(theme.colors.ink)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityHidden(true)
        }
    }

    private var stage: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        return GeometryReader { geometry in
            content
                .frame(width: geometry.size.width, height: geometry.size.height)
                .scaleEffect(current.zoom)
                .offset(x: current.x * (current.zoom - 1) * geometry.size.width / 2,
                        y: current.y * (current.zoom - 1) * geometry.size.height / 2)
                .frame(width: geometry.size.width, height: geometry.size.height)
                .clipped()
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance: 2).onChanged { drag in
                    guard !disabled, current.zoom > 1, pinchStart == nil else { return }
                    let start = dragStart ?? current
                    dragStart = start
                    value = start.panning(dx: drag.translation.width, dy: drag.translation.height,
                                          width: geometry.size.width, height: geometry.size.height, maxZoom: maxZoom)
                }.onEnded { _ in dragStart = nil }, including: disabled || current.zoom <= 1 ? .none : .all)
                .simultaneousGesture(MagnificationGesture().onChanged { scale in
                    guard !disabled else { return }
                    let start = pinchStart ?? current
                    pinchStart = start
                    dragStart = nil
                    value = LumenMediaViewportValue(zoom: start.zoom * scale, x: start.x, y: start.y).normalized(maxZoom: maxZoom)
                }.onEnded { _ in pinchStart = nil }, including: disabled ? .none : .all)
                .simultaneousGesture(SpatialTapGesture(count: 2).onEnded { tap in
                    guard !disabled, pinchStart == nil else { return }
                    dragStart = nil
                    value = current.togglingZoom(atX: tap.location.x, y: tap.location.y,
                                                 width: geometry.size.width, height: geometry.size.height,
                                                 zoom: doubleTapZoom, maxZoom: maxZoom)
                }, including: disabled ? .none : .all)
        }
        .aspectRatio(ratio, contentMode: .fit)
        .frame(minWidth: 0, maxWidth: .infinity)
        .background(theme.colors.surfaceMuted)
        .overlay {
            if grid != .none {
                LumenMediaViewportGridShape(fractions: grid.fractions)
                    .stroke(theme.colors.ink.opacity(LumenMediaViewportMetrics.gridShadowOpacity),
                            lineWidth: LumenMediaViewportMetrics.gridShadowWidth)
                    .overlay(LumenMediaViewportGridShape(fractions: grid.fractions)
                        .stroke(theme.colors.surface.opacity(LumenMediaViewportMetrics.gridLineOpacity),
                                lineWidth: LumenMediaViewportMetrics.gridLineWidth))
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .clipShape(shape)
        .overlay { shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased), lineWidth: theme.appearance.borderWidth) }
        .overlay(alignment: .topTrailing) { zoomChip.padding(LumenMediaViewportMetrics.floatingInset) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(verbatim: zoomLabel))
        .accessibilityAction(named: Text(verbatim: toggleZoomLabel)) {
            guard !disabled else { return }
            value = current.togglingZoom(atX: 0.5, y: 0.5, width: 1, height: 1, zoom: doubleTapZoom, maxZoom: maxZoom)
        }
    }

    private var floatingFill: Color {
        reduceTransparency ? theme.colors.surface : theme.colors.surface.opacity(LumenMediaViewportMetrics.floatingOpacity)
    }

    private var zoomChip: some View {
        Text(verbatim: zoomLabel)
            .font(.system(.caption, design: .monospaced).monospacedDigit())
            .foregroundStyle(theme.colors.inkSoft)
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.vertical, 1)
            .background(Capsule().fill(floatingFill).lumenShadow(theme.depthShadow(.sm)))
            .overlay(Capsule().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
            .accessibilityHidden(true)
    }

    private var toolbar: some View {
        let shape = RoundedRectangle(cornerRadius: theme.controlRadius + LumenMediaViewportMetrics.toolbarPadding + 1,
                                     style: .continuous)
        return LumenFlowLayout(spacing: LumenMediaViewportMetrics.toolbarSpacing) {
            ForEach(LumenMediaViewportAction.allCases, id: \.self) { action in
                LumenGhostIconButton(icon: LumenMediaViewportIcon.resolve(action), label: labels.label(for: action),
                                     visualSize: LumenMediaViewportMetrics.controlVisualSize) {
                    value = current.applying(action, maxZoom: maxZoom)
                }
                .disabled(disabled || current.applying(action, maxZoom: maxZoom) == current)
                .lumenPointerHelp(labels.label(for: action))
                if LumenMediaViewportIcon.endsGroup(action) {
                    Rectangle().fill(theme.colors.line)
                        .frame(width: 1, height: LumenMediaViewportMetrics.separatorHeight)
                        .padding(.horizontal, LumenMediaViewportMetrics.separatorInset)
                        .accessibilityHidden(true)
                }
            }
        }
        .padding(LumenMediaViewportMetrics.toolbarPadding)
        .background(shape.fill(floatingFill).lumenShadow(theme.depthShadow(.md)))
        .overlay(shape.strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
    }
}

/// Viewport chrome from `.ui-media-viewport`: `0.5rem` floating insets, an 88% surface behind the
/// floating chip and toolbar, `0.25rem` toolbar padding and hairlines between the control groups.
enum LumenMediaViewportMetrics {
    static let floatingInset: CGFloat = 8
    static let floatingOpacity = 0.88
    static let toolbarPadding: CGFloat = 4
    /// Controls touch so seven 44-point targets fit a phone-width stage; the visible squares keep gaps.
    static let toolbarSpacing: CGFloat = 0
    static let separatorInset: CGFloat = 2
    static let controlVisualSize: CGFloat = 32
    static let separatorHeight: CGFloat = 20
    static let captionSize: CGFloat = 14
    /// Grid guides: a 1-point surface line over a 3-point ink halo, so they read on light and dark media.
    static let gridLineWidth: CGFloat = 1
    static let gridLineOpacity = 0.72
    static let gridShadowWidth: CGFloat = 3
    static let gridShadowOpacity = 0.18
}
#endif

/// Vertical and horizontal guide lines at the given fractions of the rectangle.
struct LumenMediaViewportGridShape: Shape {
    let fractions: [Double]

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for fraction in fractions where fraction.isFinite && fraction > 0 && fraction < 1 {
            let x = rect.minX + rect.width * fraction
            let y = rect.minY + rect.height * fraction
            path.move(to: CGPoint(x: x, y: rect.minY))
            path.addLine(to: CGPoint(x: x, y: rect.maxY))
            path.move(to: CGPoint(x: rect.minX, y: y))
            path.addLine(to: CGPoint(x: rect.maxX, y: y))
        }
        return path
    }
}

/// The catalog glyph for each viewport action, and the hairlines that group zoom, fit and pan.
enum LumenMediaViewportIcon {
    static func resolve(_ action: LumenMediaViewportAction) -> LumenIconSource {
        switch action {
        case .zoomIn: .zoomIn
        case .zoomOut: .zoomOut
        case .fit: .scan
        case .left: .arrowLeft
        case .right: .arrowRight
        case .up: .arrowUp
        case .down: .arrowDown
        }
    }

    static func endsGroup(_ action: LumenMediaViewportAction) -> Bool { action == .zoomOut || action == .fit }
}

public enum LumenMediaThumbnailState: Sendable { case ready, loading, error }

func resolveMediaThumbnailStateLabel(_ state: LumenMediaThumbnailState, label: String) -> String {
    if !label.isEmpty { return label }
    return state == .loading ? "Loading" : "Unavailable"
}

/// A short score drawn as a badge in the thumbnail's bottom leading corner, such as a rating or an
/// aesthetic score. `accessibilityLabel` is the spoken form and defaults to `text`.
public struct LumenMediaThumbnailScore: Equatable, Sendable {
    public var text: String
    public var accessibilityLabel: String
    public var tone: LumenBadgeTone
    public var variant: LumenBadgeVariant

    public init(_ text: String, accessibilityLabel: String? = nil, tone: LumenBadgeTone = .neutral,
                variant: LumenBadgeVariant = .soft) {
        self.text = text
        self.accessibilityLabel = accessibilityLabel.flatMap { $0.isEmpty ? nil : $0 } ?? text
        self.tone = tone
        self.variant = variant
    }
}

/// A contextual thumbnail action. Actions open from a visible "more" trigger on the media, from a
/// long press or secondary click, and from the assistive-technology actions of the tile.
public struct LumenMediaThumbnailAction: Identifiable {
    public let id: String
    public let label: String
    package let icon: LumenIconSource?
    public let isDestructive: Bool
    public let isDisabled: Bool
    let action: () -> Void

    public init(id: String, label: String, systemName: String? = nil, isDestructive: Bool = false,
                isDisabled: Bool = false, action: @escaping () -> Void) {
        self.init(id: id, label: label, source: systemName.map(LumenIconSource.system),
                  isDestructive: isDestructive, isDisabled: isDisabled, action: action)
    }

    package init(id: String, label: String, source: LumenIconSource?, isDestructive: Bool,
                 isDisabled: Bool, action: @escaping () -> Void) {
        self.id = id
        self.label = label
        icon = source
        self.isDestructive = isDestructive
        self.isDisabled = isDisabled
        self.action = action
    }
}

/// What the tile announces after its name: the state while loading or failed, otherwise the order,
/// followed by the spoken score.
func resolveMediaThumbnailAccessibilityValue(state: LumenMediaThumbnailState, stateLabel: String, order: Int?,
                                             score: LumenMediaThumbnailScore?) -> String {
    let lead = state == .ready ? order.map(String.init) : stateLabel
    return [lead, score?.accessibilityLabel].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
}

/// The actions assistive technologies list: enabled ones only, since custom actions can't be disabled.
func resolveMediaThumbnailAccessibilityActions(_ actions: [LumenMediaThumbnailAction], disabled: Bool) -> [LumenMediaThumbnailAction] {
    disabled ? [] : actions.filter { !$0.isDisabled }
}

/// A photo-picker tile from `.ui-media-thumbnail`: the image is the surface, selection is an inset
/// brand ring with a solid brand check badge, the order sits in a chip in the opposite corner, and the
/// caption is one quiet truncated line. The tile is `9rem` wide unless its container is narrower.
///
/// An optional `score` sits in a badge at the bottom leading corner of the media. `actions` add a
/// visible "more" trigger at the bottom trailing corner, a context menu and accessibility actions;
/// they stay available while the media loads or fails, so hosts can offer retry or removal.
public struct LumenMediaThumbnail<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let selected: Bool
    private let order: Int?
    private let state: LumenMediaThumbnailState
    private let stateLabel: String
    private let disabled: Bool
    private let score: LumenMediaThumbnailScore?
    private let actions: [LumenMediaThumbnailAction]
    private let actionsLabel: String
    private let onSelectionChange: (Bool) -> Void
    private let content: Content

    public init(_ label: String, selected: Bool, order: Int? = nil,
                state: LumenMediaThumbnailState = .ready, stateLabel: String = "",
                disabled: Bool = false, onSelectionChange: @escaping (Bool) -> Void,
                @ViewBuilder content: () -> Content) {
        self.init(label, selected: selected, order: order, state: state, stateLabel: stateLabel,
                  disabled: disabled, score: nil, onSelectionChange: onSelectionChange, content: content)
    }

    public init(_ label: String, selected: Bool, order: Int? = nil,
                state: LumenMediaThumbnailState = .ready, stateLabel: String = "",
                disabled: Bool = false, score: LumenMediaThumbnailScore? = nil,
                actions: [LumenMediaThumbnailAction] = [], actionsLabel: String = "More actions",
                onSelectionChange: @escaping (Bool) -> Void,
                @ViewBuilder content: () -> Content) {
        self.label = label
        self.selected = selected
        self.order = order.flatMap { $0 > 0 ? $0 : nil }
        self.state = state
        self.stateLabel = resolveMediaThumbnailStateLabel(state, label: stateLabel)
        self.disabled = disabled
        self.score = score.flatMap { $0.text.isEmpty ? nil : $0 }
        self.actions = actions
        self.actionsLabel = actionsLabel
        self.onSelectionChange = onSelectionChange
        self.content = content()
    }

    public var body: some View {
        let chrome = LumenMediaThumbnailChrome.resolve(theme: theme, selected: selected, state: state)
        Button(action: { onSelectionChange(!selected) }) {
            VStack(alignment: .leading, spacing: LumenMediaThumbnailChrome.captionSpacing) {
                media(chrome)
                Text(verbatim: label)
                    .lumenFont(size: LumenMediaThumbnailChrome.labelSize, weight: .medium, relativeTo: .footnote)
                    .foregroundStyle(theme.colors.ink)
                    .lineLimit(1)
                    .truncationMode(.tail)
                    .padding(.horizontal, LumenMediaThumbnailChrome.captionInset)
                if state != .ready {
                    Text(verbatim: stateLabel)
                        .lumenFont(size: LumenMediaThumbnailChrome.stateSize, relativeTo: .caption)
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, LumenMediaThumbnailChrome.captionInset)
                }
            }
            .padding(LumenMediaThumbnailChrome.tilePadding)
            .frame(idealWidth: LumenMediaThumbnailChrome.tileWidth, maxWidth: LumenMediaThumbnailChrome.tileWidth, alignment: .leading)
        }
        .buttonStyle(LumenMediaThumbnailButtonStyle())
        .disabled(disabled || state != .ready)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(verbatim: resolveMediaThumbnailAccessibilityValue(
            state: state, stateLabel: stateLabel, order: order, score: score)))
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityActions {
            ForEach(resolveMediaThumbnailAccessibilityActions(actions, disabled: disabled)) { item in
                Button(item.label, action: item.action)
            }
        }
        #if os(iOS) || os(macOS) || os(visionOS)
        .modifier(LumenMediaThumbnailContextMenu(actions: disabled ? [] : actions))
        .overlayPreferenceValue(LumenMediaThumbnailMediaBounds.self) { anchor in
            if let anchor, !actions.isEmpty {
                GeometryReader { proxy in
                    let rect = proxy[anchor]
                    let reach = LumenMediaThumbnailChrome.badgeInset + LumenMediaThumbnailChrome.actionSize / 2
                    LumenMediaThumbnailActionsTrigger(actions: actions, label: actionsLabel)
                        .disabled(disabled)
                        .position(x: rect.maxX - reach, y: rect.maxY - reach)
                }
            }
        }
        #endif
    }

    private func media(_ chrome: LumenMediaThumbnailChrome) -> some View {
        let radius = LumenMediaThumbnailChrome.mediaRadius(theme: theme)
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        return Color.clear
            .aspectRatio(1, contentMode: .fit)
            .overlay { content.grayscale(chrome.grayscale).opacity(chrome.mediaOpacity) }
            .background(theme.colors.surfaceMuted)
            .clipShape(shape)
            .overlay {
                if chrome.selected {
                    shape.strokeBorder(chrome.ring, lineWidth: LumenMediaThumbnailChrome.ringWidth)
                    RoundedRectangle(cornerRadius: max(radius - LumenMediaThumbnailChrome.ringWidth, 0), style: .continuous)
                        .strokeBorder(chrome.innerRing, lineWidth: LumenMediaThumbnailChrome.ringWidth)
                        .padding(LumenMediaThumbnailChrome.ringWidth)
                } else {
                    shape.strokeBorder(chrome.hairline, lineWidth: 1)
                }
            }
            .overlay(alignment: .topLeading) {
                if chrome.selected { checkBadge(chrome).padding(LumenMediaThumbnailChrome.badgeInset) }
            }
            .overlay(alignment: .topTrailing) {
                if let order { orderChip(order).padding(LumenMediaThumbnailChrome.badgeInset) }
            }
            .overlay(alignment: .bottomLeading) {
                if let score {
                    LumenBadge(.verbatim(score.text), tone: score.tone, variant: score.variant)
                        .lineLimit(1)
                        .padding(LumenMediaThumbnailChrome.badgeInset)
                        .padding(.trailing, actions.isEmpty ? 0 : LumenMediaThumbnailChrome.actionSize + LumenMediaThumbnailChrome.badgeInset)
                }
            }
            .anchorPreference(key: LumenMediaThumbnailMediaBounds.self, value: .bounds) { $0 }
            .accessibilityHidden(true)
    }

    private func checkBadge(_ chrome: LumenMediaThumbnailChrome) -> some View {
        ZStack {
            Circle().fill(chrome.badgeFill)
            LumenIconSource.check.image
                .resizable()
                .scaledToFit()
                .frame(width: LumenMediaThumbnailChrome.checkGlyphSize, height: LumenMediaThumbnailChrome.checkGlyphSize)
                .foregroundStyle(chrome.badgeForeground)
        }
        .frame(width: LumenMediaThumbnailChrome.badgeSize, height: LumenMediaThumbnailChrome.badgeSize)
        .overlay(Circle().strokeBorder(theme.colors.surface, lineWidth: 2).padding(-2))
    }

    private func orderChip(_ order: Int) -> some View {
        Text(verbatim: String(order))
            .lumenFont(size: LumenMediaThumbnailChrome.stateSize, weight: .semibold, relativeTo: .caption, monospacedDigits: true)
            .foregroundStyle(theme.colors.ink)
            .padding(.horizontal, LumenMediaThumbnailChrome.orderPadding)
            .frame(minWidth: LumenMediaThumbnailChrome.badgeSize, minHeight: LumenMediaThumbnailChrome.badgeSize)
            .background(Capsule().fill(theme.colors.surface.opacity(LumenMediaThumbnailChrome.orderFillOpacity))
                .lumenShadow(theme.depthShadow(.sm)))
    }
}

/// Thumbnail colors and geometry. Selection draws a 2-point brand ring with a 2-point surface ring
/// inside it; failed media turn grayscale at 55% opacity; unselected media keep an 8% ink hairline.
struct LumenMediaThumbnailChrome: Equatable {
    let selected: Bool
    let ring: Color
    let innerRing: Color
    let badgeFill: Color
    let badgeForeground: Color
    let hairline: Color
    let grayscale: Double
    let mediaOpacity: Double

    /// `--ui-media-thumbnail-size: 9rem`.
    static let tileWidth: CGFloat = 144
    static let tilePadding: CGFloat = 4
    static let captionSpacing: CGFloat = 6
    static let captionInset: CGFloat = 2
    static let labelSize: CGFloat = 13
    static let stateSize: CGFloat = 12
    static let ringWidth: CGFloat = 2
    static let badgeSize: CGFloat = 22
    static let checkGlyphSize: CGFloat = 14
    /// Badges sit `0.625rem` from the tile edge, inside its `0.25rem` padding.
    static let badgeInset: CGFloat = 6
    static let orderPadding: CGFloat = 6
    static let orderFillOpacity = 0.92
    static let failedOpacity = 0.55
    /// The visible "more" trigger: a 26-point surface disc inside a 44-point target.
    static let actionSize: CGFloat = 26
    static let actionGlyphSize: CGFloat = 16
    static let actionHitTarget: CGFloat = 44

    static func mediaRadius(theme: LumenTheme) -> CGFloat {
        max(4, theme.surfaceRadius(.md) - 4)
    }

    static func resolve(theme: LumenTheme, selected: Bool, state: LumenMediaThumbnailState) -> Self {
        Self(selected: selected, ring: theme.colors.brand, innerRing: theme.colors.surface.opacity(0.85),
             badgeFill: theme.colors.brandSolid, badgeForeground: theme.colors.onBrand,
             hairline: theme.colors.ink.opacity(0.08), grayscale: state == .error ? 1 : 0,
             mediaOpacity: state == .error ? failedOpacity : 1)
    }
}

/// The media rectangle, so the actions trigger can sit on it outside the tile's button.
private struct LumenMediaThumbnailMediaBounds: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil

    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

#if os(iOS) || os(macOS) || os(visionOS)
/// Menu rows for thumbnail actions, with destructive roles and disabled rows preserved.
private struct LumenMediaThumbnailMenuItems: View {
    let actions: [LumenMediaThumbnailAction]

    var body: some View {
        ForEach(actions) { item in
            Button(role: item.isDestructive ? .destructive : nil, action: item.action) {
                if let icon = item.icon {
                    SwiftUI.Label { Text(verbatim: item.label) } icon: { icon.image }
                } else {
                    Text(verbatim: item.label)
                }
            }
            .disabled(item.isDisabled)
        }
    }
}

private struct LumenMediaThumbnailContextMenu: ViewModifier {
    let actions: [LumenMediaThumbnailAction]

    @ViewBuilder
    func body(content: Content) -> some View {
        if actions.isEmpty {
            content
        } else {
            content.contextMenu { LumenMediaThumbnailMenuItems(actions: actions) }
        }
    }
}

/// The visible "more" trigger: a surface disc with a hairline and soft shadow, so it reads on any
/// image, inside a 44-point target that keeps its own accessible name.
private struct LumenMediaThumbnailActionsTrigger: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    let actions: [LumenMediaThumbnailAction]
    let label: String

    var body: some View {
        Menu {
            LumenMediaThumbnailMenuItems(actions: actions)
        } label: {
            LumenGlyph(.system("ellipsis"), size: LumenMediaThumbnailChrome.actionGlyphSize, relativeTo: .caption,
                       color: theme.colors.ink)
                .frame(width: LumenMediaThumbnailChrome.actionSize, height: LumenMediaThumbnailChrome.actionSize)
                .background(Circle().fill(theme.colors.surface.opacity(LumenMediaThumbnailChrome.orderFillOpacity))
                    .lumenShadow(theme.depthShadow(.sm)))
                .overlay(Circle().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
                .frame(width: LumenMediaThumbnailChrome.actionHitTarget, height: LumenMediaThumbnailChrome.actionHitTarget)
                .contentShape(Rectangle())
        }
        .menuStyle(.button)
        .menuIndicator(.hidden)
        .buttonStyle(.plain)
        .fixedSize()
        .opacity(isEnabled ? 1 : LumenQuietControlMetrics.disabledOpacity)
        .accessibilityLabel(Text(verbatim: label))
        .lumenPointerHelp(label)
    }
}
#endif

/// The tile drops button chrome: no fill at rest and a muted fill while pressed or hovered.
private struct LumenMediaThumbnailButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenMediaThumbnailButtonBody(configuration: configuration)
    }
}

private struct LumenMediaThumbnailButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .background {
                RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
                    .fill(isEnabled && (configuration.isPressed || hovering) ? theme.colors.surfaceMuted : .clear)
            }
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}

/// A horizontal strip of thumbnails from `.ui-media-filmstrip`: a semibold heading with a muted
/// selection count, then items that share the tallest item's height, so actions placed under each
/// thumbnail line up.
public struct LumenMediaFilmstrip<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let selectionLabel: String
    private let content: Content

    public init(_ label: String, selectionLabel: String, @ViewBuilder content: () -> Content) {
        self.label = label
        self.selectionLabel = selectionLabel
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                Text(verbatim: label)
                    .lumenFont(size: 14, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                    .accessibilityAddTraits(.isHeader)
                Spacer(minLength: 0)
                Text(verbatim: selectionLabel)
                    .lumenFont(size: 13, relativeTo: .footnote, monospacedDigits: true)
                    .foregroundStyle(theme.colors.inkMuted)
            }
            ScrollView(.horizontal, showsIndicators: false) {
                LumenEqualHeightRow(spacing: LumenSpacing.xs) { content }
                    .padding(LumenSpacing.xs)
            }
        }
    }
}

/// Places items left to right at their ideal widths and offers each the tallest item's height, so
/// flexible items stretch to a shared bottom edge.
struct LumenEqualHeightRow: Layout {
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let width = sizes.map(\.width).reduce(0, +) + spacing * CGFloat(max(sizes.count - 1, 0))
        return CGSize(width: width, height: sizes.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for subview in subviews {
            let width = subview.sizeThatFits(.unspecified).width
            subview.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading,
                          proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width + spacing
        }
    }
}

/// One tool in a `LumenToolPalette`. `isModified` marks a tool whose adjustment differs from its
/// default; `isDisabled` keeps the tool visible but unavailable.
public struct LumenToolPaletteItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    package let icon: LumenIconSource
    public let isModified: Bool
    public let isDisabled: Bool

    public init(id: String, label: String, systemName: String, isModified: Bool = false, isDisabled: Bool = false) {
        self.init(id: id, label: label, source: .system(systemName), isModified: isModified, isDisabled: isDisabled)
    }

    package init(id: String, label: String, source: LumenIconSource, isModified: Bool, isDisabled: Bool) {
        self.id = id
        self.label = label
        icon = source
        self.isModified = isModified
        self.isDisabled = isDisabled
    }
}

/// The next palette selection: an enabled, known tool becomes selected; anything else keeps the
/// current selection.
func lumenToolPaletteSelection(current: String?, choosing id: String, tools: [LumenToolPaletteItem]) -> String? {
    guard let tool = tools.first(where: { $0.id == id }), !tool.isDisabled else { return current }
    return tool.id
}

/// Tool colors: selection fills brand soft with a brand hairline and ink content, like a pressed
/// toggle button; the modified dot is the solid brand; disabled tools fade.
struct LumenToolPaletteChrome: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color
    let dot: Color
    let opacity: Double

    /// A 40-point icon well, an 8-point dot and a 64-point minimum tool width; the target stays 44 points.
    static let wellSize: CGFloat = 40
    static let glyphSize: CGFloat = 20
    static let dotSize: CGFloat = 8
    static let minWidth: CGFloat = 64
    static let labelSize: CGFloat = 12
    static let selectedBorderOpacity = 0.28

    static func resolve(theme: LumenTheme, selected: Bool, highlighted: Bool, disabled: Bool) -> Self {
        Self(fill: selected ? theme.colors.brandSoft : (highlighted && !disabled ? theme.colors.surfaceMuted : .clear),
             border: selected ? theme.colors.brand.opacity(selectedBorderOpacity) : .clear,
             foreground: selected ? theme.colors.ink : theme.colors.inkSoft,
             dot: theme.colors.brandSolid,
             opacity: disabled ? LumenQuietControlMetrics.disabledOpacity : 1)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)
/// A horizontally scrolling row of editing tools, such as crop, light and color. Each tool shows its
/// icon in a rounded well above a short label; the selected tool fills brand soft, a modified tool
/// carries a brand dot, and disabled tools fade and ignore input. Assistive technologies read each
/// tool as a button with its selected trait and `modifiedLabel` as its value.
public struct LumenToolPalette: View {
    @Binding private var selection: String?
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let tools: [LumenToolPaletteItem]
    private let modifiedLabel: String

    public init(_ label: String, selection: Binding<String?>, tools: [LumenToolPaletteItem],
                modifiedLabel: String = "Modified") {
        self.label = label
        _selection = selection
        self.tools = tools
        self.modifiedLabel = modifiedLabel
    }

    public var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(alignment: .top, spacing: LumenSpacing.xs) {
                    ForEach(tools) { tool in
                        toolButton(tool).id(tool.id)
                    }
                }
                .padding(LumenSpacing.xs)
            }
            .onAppear { if let selection { proxy.scrollTo(selection) } }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
    }

    private func toolButton(_ tool: LumenToolPaletteItem) -> some View {
        let selected = selection == tool.id
        return Button {
            selection = lumenToolPaletteSelection(current: selection, choosing: tool.id, tools: tools)
        } label: {
            Text(verbatim: tool.label)
        }
        .buttonStyle(LumenToolPaletteButtonStyle(icon: tool.icon, selected: selected, modified: tool.isModified,
                                                 disabled: tool.isDisabled))
        .disabled(tool.isDisabled)
        .accessibilityLabel(Text(verbatim: tool.label))
        .accessibilityValue(Text(verbatim: tool.isModified ? modifiedLabel : ""))
        .accessibilityAddTraits(selected ? .isSelected : [])
        .lumenPointerHelp(tool.label)
    }
}

private struct LumenToolPaletteButtonStyle: ButtonStyle {
    let icon: LumenIconSource
    let selected: Bool
    let modified: Bool
    let disabled: Bool

    func makeBody(configuration: Configuration) -> some View {
        LumenToolPaletteButtonBody(configuration: configuration, icon: icon, selected: selected,
                                   modified: modified, disabled: disabled)
    }
}

private struct LumenToolPaletteButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let icon: LumenIconSource
    let selected: Bool
    let modified: Bool
    let disabled: Bool

    var body: some View {
        let chrome = LumenToolPaletteChrome.resolve(theme: theme, selected: selected,
                                                    highlighted: configuration.isPressed || hovering,
                                                    disabled: disabled || !isEnabled)
        let shape = RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
        VStack(spacing: LumenSpacing.xs) {
            LumenGlyph(icon, size: LumenToolPaletteChrome.glyphSize, color: chrome.foreground)
                .frame(width: LumenToolPaletteChrome.wellSize, height: LumenToolPaletteChrome.wellSize)
                .background(shape.fill(chrome.fill))
                .overlay(shape.strokeBorder(chrome.border, lineWidth: 1))
                .overlay(alignment: .topTrailing) {
                    if modified {
                        Circle().fill(chrome.dot)
                            .frame(width: LumenToolPaletteChrome.dotSize, height: LumenToolPaletteChrome.dotSize)
                            .overlay(Circle().strokeBorder(theme.colors.surface, lineWidth: 1.5).padding(-1.5))
                            .offset(x: 2, y: -2)
                            .accessibilityHidden(true)
                    }
                }
            configuration.label
                .lumenFont(size: LumenToolPaletteChrome.labelSize, weight: selected ? .semibold : .medium, relativeTo: .caption)
                .foregroundStyle(chrome.foreground)
                .lineLimit(1)
        }
        .frame(minWidth: LumenToolPaletteChrome.minWidth, minHeight: LumenQuietControlMetrics.hitTarget)
        .contentShape(Rectangle())
        .opacity(chrome.opacity)
        .lumenHover($hovering)
        .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: selected)
    }
}
#endif
