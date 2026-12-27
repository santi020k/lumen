#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenImageComparisonMode: String, CaseIterable, Sendable {
    case reveal
    case sideBySide = "side-by-side"
    case before
    case after
}

/// How the reveal stage meets its container.
public enum LumenImageComparisonStage: String, CaseIterable, Sendable {
    /// The muted backing, theme radius and card hairline.
    case framed
    /// Edge-to-edge media without radius, hairline or backing, for photo editors.
    case fullBleed = "full-bleed"
}

/// Where the before and after labels sit.
public enum LumenImageComparisonLabelPlacement: String, CaseIterable, Sendable {
    /// A row under the stage.
    case below
    /// Chips over the top corners of the stage: after on the leading side, before on the trailing side.
    case overlay
}

/// What the reveal handle does.
public enum LumenImageComparisonHandle: String, CaseIterable, Sendable {
    /// The handle only shows the divider; the slider below is the control.
    case decorative
    /// The stage follows horizontal drags and taps, the handle is the adjustable accessibility element
    /// and keyboard target, and the slider below is removed.
    case interactive
}

/// Controlled visible-after fraction with native slider interaction and application-owned images.
public struct LumenImageComparison<Before: View, After: View>: View {
    @Binding private var value: Double
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    @GestureState private var touching = false
    @FocusState private var focused: Bool
    @State private var editing = false
    @State private var session = LumenSliderEditSession()
    private let label: String
    private let beforeLabel: String
    private let afterLabel: String
    private let mode: LumenImageComparisonMode
    private let ratio: CGFloat
    private let before: Before
    private let after: After
    private var stageStyle: LumenImageComparisonStage = .framed
    private var labelStyle: LumenImageComparisonLabelPlacement = .below
    private var handle: LumenImageComparisonHandle = .decorative
    private var editingChanged: ((Bool) -> Void)?
    private var editingCompleted: ((Double, Double) -> Void)?

    public init(_ label: String, value: Binding<Double>, beforeLabel: String = "Before", afterLabel: String = "After",
                aspectRatio: CGFloat = 16 / 9, mode: LumenImageComparisonMode = .reveal, @ViewBuilder before: () -> Before, @ViewBuilder after: () -> After) {
        self.mode = mode
        self.label = label
        _value = value
        self.beforeLabel = beforeLabel
        self.afterLabel = afterLabel
        ratio = aspectRatio.isFinite && (0.1...10).contains(aspectRatio) ? aspectRatio : 16 / 9
        self.before = before()
        self.after = after()
    }
    private var position: Double { LumenImageComparisonMetrics.position(value: value) }
    private var sliderBinding: Binding<Double> { Binding(get: { position }, set: { value = min(1, max(0, $0)) }) }
    private var valueLabel: String {
        let formatter = NumberFormatter()
        formatter.locale = locale
        formatter.numberStyle = .percent
        return afterLabel + " " + (formatter.string(from: NSNumber(value: position)) ?? "")
    }

    /// Opt in to `.fullBleed` for edge-to-edge media. The stage keeps its aspect ratio.
    public func stage(_ stage: LumenImageComparisonStage) -> Self {
        var copy = self
        copy.stageStyle = stage
        return copy
    }

    /// Opt in to `.overlay` to draw the before and after labels over the stage.
    public func labelPlacement(_ placement: LumenImageComparisonLabelPlacement) -> Self {
        var copy = self
        copy.labelStyle = placement
        return copy
    }

    /// Opt in to `.interactive` to drag the divider directly and adjust the handle with assistive
    /// technology or arrow keys instead of the slider below.
    public func revealHandle(_ handle: LumenImageComparisonHandle) -> Self {
        var copy = self
        copy.handle = handle
        return copy
    }

    /// Called when a drag, tap, key press or slider edit begins and ends.
    public func onEditingChanged(_ action: @escaping (Bool) -> Void) -> Self {
        var copy = self
        copy.editingChanged = action
        return copy
    }

    /// Called once per completed edit that changed the value, with the value before it began and the
    /// final value. Register one undo entry here.
    public func onEditingCompleted(_ action: @escaping (_ initial: Double, _ final: Double) -> Void) -> Self {
        var copy = self
        copy.editingCompleted = action
        return copy
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if mode == .reveal {
                revealStage
                if labelStyle == .below {
                    HStack(spacing: LumenSpacing.lg) {
                        frameLabel(afterLabel)
                        Spacer(minLength: 0)
                        frameLabel(beforeLabel)
                    }
                }
                if handle == .decorative {
                    revealSlider.accessibilityLabel(Text(verbatim: label))
                }
            } else {
                Text(verbatim: label)
                alternatePreview
            }
        }
    }

    /// The stage draws left to right with explicit mirroring, as the drawn slider does: after fills from
    /// the leading edge. The media and labels keep the host direction.
    private var revealStage: some View {
        let rightToLeft = direction == .rightToLeft
        let interactive = handle == .interactive
        return GeometryReader { geometry in
            let width = geometry.size.width
            ZStack {
                before.frame(width: width, height: geometry.size.height).clipped()
                    .environment(\.layoutDirection, direction)
                after.frame(width: width, height: geometry.size.height).clipped()
                    .environment(\.layoutDirection, direction)
                    .mask(alignment: rightToLeft ? .trailing : .leading) {
                        Rectangle().frame(width: width * position)
                    }
                LumenImageComparisonDivider()
                    .frame(height: geometry.size.height)
                    .position(x: LumenImageComparisonMetrics.dividerX(position: position, width: width, rightToLeft: rightToLeft),
                              y: geometry.size.height / 2)
                if labelStyle == .overlay {
                    overlayLabels.environment(\.layoutDirection, direction)
                }
            }
            .contentShape(Rectangle())
            .simultaneousGesture(stageDrag(width: width, rightToLeft: rightToLeft), including: interactive ? .all : .subviews)
        }
        .environment(\.layoutDirection, .leftToRight)
        .aspectRatio(ratio, contentMode: .fit)
        .modifier(LumenImageComparisonFrame(fullBleed: stageStyle == .fullBleed))
        .lumenOnValueChange(of: touching) { active in
            // A drag the page's scroll view takes over ends without `onEnded`.
            if !active && editing { endEditing() }
        }
        .modifier(LumenImageComparisonStageAccessibility(
            interactive: interactive, label: label, value: valueLabel, focused: $focused,
            enabled: isEnabled && !editing, rightToLeft: rightToLeft, currentPosition: position, adjust: adjust
        ))
    }

    private var overlayLabels: some View {
        HStack(alignment: .top, spacing: LumenSpacing.sm) {
            overlayLabel(afterLabel)
            Spacer(minLength: 0)
            overlayLabel(beforeLabel)
        }
        .padding(LumenSpacing.sm)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .allowsHitTesting(false)
    }

    private var revealSlider: LumenSlider {
        let slider = LumenSlider("\(label)", value: sliderBinding, in: 0...1, step: 0.01, valueLabel: valueLabel,
                                 onEditingChanged: { editingChanged?($0) })
        guard let editingCompleted else { return slider }
        return slider.onEditingCompleted(editingCompleted)
    }

    private func stageDrag(width: CGFloat, rightToLeft: Bool) -> some Gesture {
        DragGesture(minimumDistance: 0)
            .updating($touching) { _, state, _ in state = true }
            .onChanged { drag in
                guard isEnabled else { return }
                if !editing {
                    guard LumenSliderMetrics.dragAxis(translation: drag.translation) == .horizontal else { return }
                    beginEditing()
                }
                move(to: drag.location.x, width: width, rightToLeft: rightToLeft)
            }
            .onEnded { drag in
                guard isEnabled else { return }
                if editing {
                    move(to: drag.location.x, width: width, rightToLeft: rightToLeft)
                    endEditing()
                } else if LumenSliderMetrics.dragAxis(translation: drag.translation) == nil {
                    // A tap moves the divider to the touched point.
                    beginEditing()
                    move(to: drag.location.x, width: width, rightToLeft: rightToLeft)
                    endEditing()
                }
            }
    }

    private func beginEditing() {
        focused = true
        editing = true
        session.begin(at: position)
        editingChanged?(true)
    }

    private func endEditing() {
        editing = false
        if let change = session.end(at: position) { editingCompleted?(change.initial, change.final) }
        editingChanged?(false)
    }

    private func move(to x: CGFloat, width: CGFloat, rightToLeft: Bool) {
        let next = LumenImageComparisonMetrics.position(atX: x, width: width, rightToLeft: rightToLeft)
        if next != position { value = next }
    }

    /// One assistive adjustment or key press is one complete edit.
    private func adjust(_ next: Double) {
        let start = position
        let target = min(1, max(0, next))
        guard isEnabled, target != start else { return }
        editingChanged?(true)
        value = target
        editingChanged?(false)
        editingCompleted?(start, target)
    }

    @ViewBuilder private var alternatePreview: some View {
        switch mode {
        case .sideBySide:
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                labeledPreview(before, label: beforeLabel)
                labeledPreview(after, label: afterLabel)
            }
        case .before:
            labeledPreview(before, label: beforeLabel)
        case .after:
            labeledPreview(after, label: afterLabel)
        case .reveal:
            EmptyView()
        }
    }

    private func labeledPreview<Content: View>(_ content: Content, label: String) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            content
                .frame(maxWidth: .infinity)
                .aspectRatio(ratio, contentMode: .fit)
                .clipped()
                .modifier(LumenImageComparisonFrame(fullBleed: stageStyle == .fullBleed))
                .accessibilityHidden(true)
            frameLabel(label)
        }
    }

    private func frameLabel(_ text: String) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenImageComparisonMetrics.labelSize, relativeTo: .footnote)
            .foregroundStyle(theme.colors.inkSoft)
    }

    /// A surface chip that stays legible over any photo.
    private func overlayLabel(_ text: String) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenImageComparisonMetrics.overlayLabelSize, relativeTo: .caption)
            .foregroundStyle(theme.colors.ink)
            .lineLimit(1)
            .padding(.horizontal, LumenSpacing.sm)
            .padding(.vertical, LumenSpacing.xs)
            .background(theme.colors.surface.opacity(LumenImageComparisonMetrics.overlayLabelOpacity), in: Capsule())
    }
}

/// The reveal stage is decorative by default. As the interactive handle, it is one adjustable element
/// with the slider's label and value, and a keyboard target for the arrow keys.
private struct LumenImageComparisonStageAccessibility: ViewModifier {
    let interactive: Bool
    let label: String
    let value: String
    var focused: FocusState<Bool>.Binding
    let enabled: Bool
    let rightToLeft: Bool
    /// The normalized visible-after fraction.
    let currentPosition: Double
    let adjust: (Double) -> Void
    @Environment(\.lumenTheme) private var theme

    @ViewBuilder
    func body(content: Content) -> some View {
        if interactive {
            keyboard(content
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: label))
                .accessibilityValue(Text(verbatim: value))
                .accessibilityAdjustableAction { direction in
                    switch direction {
                    case .increment: adjust(currentPosition + LumenImageComparisonMetrics.adjustmentStep)
                    case .decrement: adjust(currentPosition - LumenImageComparisonMetrics.adjustmentStep)
                    @unknown default: break
                    }
                })
        } else {
            content.accessibilityHidden(true)
        }
    }

    @ViewBuilder
    private func keyboard<Focusable: View>(_ content: Focusable) -> some View {
        if #available(iOS 17, macOS 14, *) {
            content.focusable(enabled, interactions: .edit)
                .focused(focused)
                .focusEffectDisabled()
                .overlay {
                    if focused.wrappedValue && enabled {
                        Rectangle().strokeBorder(theme.colors.brand, lineWidth: 2).allowsHitTesting(false)
                    }
                }
                .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { press in
                    guard focused.wrappedValue, enabled,
                          LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: press.modifiers) else { return .ignored }
                    let direction: LumenSliderMetrics.KeyboardDirection = switch press.key {
                    case .leftArrow: .left
                    case .rightArrow: .right
                    case .upArrow: .up
                    default: .down
                    }
                    adjust(LumenSliderMetrics.keyboardValue(currentPosition, in: 0...1, step: 0.01,
                                                            direction: direction, rightToLeft: rightToLeft))
                    return .handled
                }
        } else {
            content
        }
    }
}

/// Comparison geometry from `.ui-image-comparison`: a 2-point surface divider outlined by 20% ink, and
/// a 36-point surface handle with a hairline border, a soft shadow and a `chevrons-left-right` glyph.
enum LumenImageComparisonMetrics {
    static let dividerWidth: CGFloat = 2
    static let dividerOutline: CGFloat = 1
    static let dividerOutlineOpacity = 0.2
    static let handleSize: CGFloat = 36
    static let handleGlyphSize: CGFloat = 16
    static let handleShadowOpacity = 0.18
    static let handleShadowRadius: CGFloat = 5
    static let handleShadowY: CGFloat = 2
    static let labelSize: CGFloat = 13
    static let overlayLabelSize: CGFloat = 12
    static let overlayLabelOpacity = 0.88
    /// One assistive increment moves the divider five percent.
    static let adjustmentStep = 0.05

    /// The visible-after fraction, clamped; a non-finite value is the midpoint.
    static func position(value: Double) -> Double {
        value.isFinite ? min(1, max(0, value)) : 0.5
    }

    /// The divider's left-to-right x. After fills from the leading edge, so right-to-left mirrors it.
    static func dividerX(position: Double, width: CGFloat, rightToLeft: Bool) -> CGFloat {
        width * CGFloat(rightToLeft ? 1 - position : position)
    }

    /// The fraction under a touch at left-to-right `x`, the inverse of `dividerX`.
    static func position(atX x: CGFloat, width: CGFloat, rightToLeft: Bool) -> Double {
        guard width > 0, width.isFinite, x.isFinite else { return 0.5 }
        let shown = min(1, max(0, Double(x / width)))
        return rightToLeft ? 1 - shown : shown
    }
}

/// The reveal divider: a full-height hairline with a round handle at its middle. It is decorative;
/// the slider below is the accessible control.
struct LumenImageComparisonDivider: View {
    @Environment(\.lumenTheme) private var theme

    var body: some View {
        let metrics = LumenImageComparisonMetrics.self
        ZStack {
            Rectangle().fill(theme.colors.ink.opacity(metrics.dividerOutlineOpacity))
                .frame(width: metrics.dividerWidth + metrics.dividerOutline * 2)
            Rectangle().fill(theme.colors.surface).frame(width: metrics.dividerWidth)
            Circle().fill(theme.colors.surface)
                .overlay(Circle().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
                .frame(width: metrics.handleSize, height: metrics.handleSize)
                .shadow(color: theme.colors.ink.opacity(metrics.handleShadowOpacity), radius: metrics.handleShadowRadius,
                        x: 0, y: metrics.handleShadowY)
            LumenGlyph(.chevronsLeftRight, size: metrics.handleGlyphSize, relativeTo: .body, color: theme.colors.ink)
        }
        .frame(width: metrics.handleSize)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The comparison frame: the muted surface behind the media, the theme radius and the card hairline.
/// A full-bleed stage only clips the media to its bounds.
private struct LumenImageComparisonFrame: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    var fullBleed = false

    @ViewBuilder
    func body(content: Content) -> some View {
        if fullBleed {
            content.clipped()
        } else {
            let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
            content
                .background(theme.colors.surfaceMuted)
                .clipShape(shape)
                .overlay { shape.strokeBorder(theme.cardBorder(increasedContrast: contrast == .increased), lineWidth: theme.appearance.borderWidth) }
        }
    }
}
#endif
