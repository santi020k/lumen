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
    private let content: Content

    public init(_ label: String, value: Binding<LumenMediaViewportValue>, maxZoom: Double = 4,
                aspectRatio: CGFloat = 16 / 9, disabled: Bool = false,
                labels: LumenMediaViewportLabels = .init(), @ViewBuilder content: () -> Content) {
        self.label = label
        _value = value
        self.maxZoom = maxZoom
        ratio = aspectRatio.isFinite && (0.1...10).contains(aspectRatio) ? aspectRatio : 16 / 9
        self.disabled = disabled
        self.labels = labels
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
        }
        .aspectRatio(ratio, contentMode: .fit)
        .frame(minWidth: 0, maxWidth: .infinity)
        .background(theme.colors.surfaceMuted)
        .clipShape(shape)
        .overlay { shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased), lineWidth: theme.appearance.borderWidth) }
        .overlay(alignment: .topTrailing) { zoomChip.padding(LumenMediaViewportMetrics.floatingInset) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(verbatim: zoomLabel))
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
}
#endif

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

/// A photo-picker tile from `.ui-media-thumbnail`: the image is the surface, selection is an inset
/// brand ring with a solid brand check badge, the order sits in a chip in the opposite corner, and the
/// caption is one quiet truncated line. The tile is `9rem` wide unless its container is narrower.
public struct LumenMediaThumbnail<Content: View>: View {
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let selected: Bool
    private let order: Int?
    private let state: LumenMediaThumbnailState
    private let stateLabel: String
    private let disabled: Bool
    private let onSelectionChange: (Bool) -> Void
    private let content: Content

    public init(_ label: String, selected: Bool, order: Int? = nil,
                state: LumenMediaThumbnailState = .ready, stateLabel: String = "",
                disabled: Bool = false, onSelectionChange: @escaping (Bool) -> Void,
                @ViewBuilder content: () -> Content) {
        self.label = label
        self.selected = selected
        self.order = order.flatMap { $0 > 0 ? $0 : nil }
        self.state = state
        self.stateLabel = resolveMediaThumbnailStateLabel(state, label: stateLabel)
        self.disabled = disabled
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
        .accessibilityValue(Text(verbatim: state == .ready ? order.map(String.init) ?? "" : stateLabel))
        .accessibilityAddTraits(selected ? .isSelected : [])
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
