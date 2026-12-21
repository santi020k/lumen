#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
import SwiftUI

public struct LumenSelectionOption<Value: Hashable>: Identifiable {
    public let description: String?
    public let id: Value
    public let isDisabled: Bool
    public let title: String
    let customLabel: AnyView?
    let accessibilityValue: LumenTextContent?

    public init(
        _ title: String,
        value: Value,
        description: String? = nil,
        isDisabled: Bool = false
    ) {
        self.title = title
        id = value
        self.description = description
        self.isDisabled = isDisabled
        customLabel = nil
        accessibilityValue = nil
    }

    /// The title names the option when its visual label contains icons, counts or
    /// multiple text styles. Keep actions outside this label: the option owns activation.
    @MainActor public init<Label: View>(
        _ title: String,
        value: Value,
        description: String? = nil,
        isDisabled: Bool = false,
        accessibilityValue: LumenTextContent? = nil,
        @ViewBuilder label: () -> Label
    ) {
        self.title = title
        id = value
        self.description = description
        self.isDisabled = isDisabled
        self.accessibilityValue = accessibilityValue
        customLabel = AnyView(label())
    }

    @MainActor @ViewBuilder var label: some View {
        if let customLabel { customLabel } else { Text(verbatim: title) }
    }
}

/// The slot a checkbox or radio mark sits in: as tall as the label's first line, so the mark
/// centers on that line when a description wraps below it, and as wide as the former 24-point mark.
enum LumenSelectionMarkMetrics {
    /// The line height of the label's first line: the system callout is 16 points on touch
    /// platforms and 12 points on macOS.
    #if os(macOS)
    static let lineHeight: CGFloat = 15
    #else
    static let lineHeight: CGFloat = 21
    #endif
    static let width: CGFloat = 24
}

public struct LumenCheckbox: View {
    @Binding private var isChecked: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var markLineHeight: CGFloat = LumenSelectionMarkMetrics.lineHeight

    private let description: String?
    private let label: String
    private let isIndeterminate: Bool
    private var customLabel: AnyView?
    private var optionValue: LumenTextContent?

    public init(_ label: String, isChecked: Binding<Bool>, description: String? = nil,
                isIndeterminate: Bool = false) {
        self.label = label
        _isChecked = isChecked
        self.description = description
        self.isIndeterminate = isIndeterminate
    }

    init(_ option: LumenSelectionOption<String>, isChecked: Binding<Bool>) {
        self.init(option.title, isChecked: isChecked, description: option.description)
        customLabel = option.customLabel
        optionValue = option.accessibilityValue
    }

    public var body: some View {
        Button { isChecked = lumenCheckboxNextValue(isChecked: isChecked, isIndeterminate: isIndeterminate) } label: {
            HStack(alignment: .top, spacing: LumenSpacing.md) {
                LumenCheckIndicator(checked: isChecked, indeterminate: isIndeterminate)
                    .frame(width: LumenSelectionMarkMetrics.width, height: markLineHeight)

                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    Group {
                        if let customLabel { customLabel } else { Text(verbatim: label) }
                    }
                    .font(theme.font(.callout, weight: .semibold))
                    .foregroundStyle(theme.colors.ink)
                    if let description {
                        Text(description)
                            .font(theme.font(.caption, weight: .regular))
                            .foregroundStyle(theme.colors.inkMuted)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .frame(
                minHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight,
                alignment: .topLeading
            )
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .opacity(isEnabled ? 1 : 0.52)
        .accessibilityLabel(Text(label))
        .accessibilityValue(Text(isIndeterminate ? "Mixed" : isChecked ? "Checked" : "Not checked"))
        .accessibilityHint(optionValue?.text ?? Text(""))
    }
}

/// Activating a mixed checkbox selects it; the host then clears its controlled mixed state.
func lumenCheckboxNextValue(isChecked: Bool, isIndeterminate: Bool) -> Bool {
    isIndeterminate || !isChecked
}

public struct LumenRadioGroup<Value: Hashable>: View {
    @Binding private var selection: Value
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var markLineHeight: CGFloat = LumenSelectionMarkMetrics.lineHeight

    private let label: String
    private let options: [LumenSelectionOption<Value>]

    public init(_ label: String, selection: Binding<Value>, options: [LumenSelectionOption<Value>]) {
        self.label = label
        _selection = selection
        self.options = options
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(label).font(theme.font(.callout, weight: .semibold)).foregroundStyle(theme.colors.ink)
            ForEach(options) { option in
                let isSelected = selection == option.id

                Button { selection = option.id } label: {
                    HStack(alignment: .top, spacing: LumenSpacing.md) {
                        LumenRadioIndicator(selected: isSelected)
                            .frame(width: LumenSelectionMarkMetrics.width, height: markLineHeight)
                        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                            option.label.font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.ink)
                            if let description = option.description {
                                Text(description)
                                    .font(theme.font(.caption, weight: .regular))
                                    .foregroundStyle(theme.colors.inkMuted)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .frame(
                        minHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight,
                        alignment: .topLeading
                    )
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(option.isDisabled)
                .opacity(option.isDisabled || !isEnabled ? 0.52 : 1)
                .accessibilityLabel(Text(option.title))
                .accessibilityValue(option.accessibilityValue?.text ?? Text(isSelected ? "Selected" : "Not selected"))
                .accessibilityAddTraits(isSelected ? .isSelected : [])
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }
}

/// Segmented control geometry from `.ui-segmented`: a 3-point track inset and gap around options
/// with 0.375rem × 0.875rem padding. Options keep a 44-point hit target by extending two points
/// past the visible track.
enum LumenSegmentedMetrics {
    static let trackRadius: CGFloat = 8
    static let optionRadius: CGFloat = 6
    static let trackPadding: CGFloat = 3
    static let gap: CGFloat = 3
    static let optionVerticalPadding: CGFloat = 6
    static let optionHorizontalPadding: CGFloat = 14
    static let optionMinHeight: CGFloat = 32
    static let hitOutset: CGFloat = 2
    /// Option labels are `0.875rem` at weight 500.
    static let labelSize: CGFloat = 14
    /// How far a label may shrink before it truncates, when options outgrow a narrow track.
    static let minimumLabelScale: CGFloat = 0.8

    /// The selected option's lift: `0 1px 2px` ink at 12%, absent in flat and outline themes.
    static func selectedShadow(theme: LumenTheme) -> LumenResolvedShadow? {
        guard theme.depthShadow(.sm) != nil else { return nil }
        return LumenResolvedShadow(color: theme.colors.ink, opacity: 0.12, radius: 1, x: 0, y: 1)
    }
}

/// Places segmented options at their natural widths, as the web's inline-flex `.ui-segmented`
/// does, so the track hugs its options. When they outgrow the offered width, only the widest
/// options narrow, down to a shared cap, and their labels scale down before they would truncate.
struct LumenSegmentedLayout: Layout {
    let spacing: CGFloat

    /// Option widths for the offered width. Options that fit keep their natural widths; otherwise
    /// every option wider than a common cap narrows to that cap, which fills the width exactly.
    static func widths(natural: [CGFloat], available: CGFloat?, spacing: CGFloat) -> [CGFloat] {
        guard !natural.isEmpty else { return [] }
        let gaps = spacing * CGFloat(natural.count - 1)
        guard let available, available.isFinite, natural.reduce(0, +) + gaps > available else { return natural }
        var remaining = max(0, available - gaps)
        var open = natural.count
        for width in natural.sorted() {
            guard width * CGFloat(open) > remaining else {
                remaining -= width
                open -= 1
                continue
            }
            break
        }
        let cap = open > 0 ? remaining / CGFloat(open) : 0
        return natural.map { min($0, cap) }
    }

    private func widths(_ subviews: Subviews, proposal: ProposedViewSize) -> [CGFloat] {
        Self.widths(natural: subviews.map { $0.sizeThatFits(.unspecified).width }, available: proposal.width,
                    spacing: spacing)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let widths = widths(subviews, proposal: proposal)
        let height = zip(subviews, widths)
            .map { $0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }
            .max() ?? 0
        return CGSize(width: widths.reduce(0, +) + spacing * CGFloat(max(0, widths.count - 1)), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (subview, width) in zip(subviews, widths(subviews, proposal: proposal)) {
            subview.place(at: CGPoint(x: x, y: bounds.minY), anchor: .topLeading,
                          proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width + spacing
        }
    }
}

public struct LumenSegmentedControl<Value: Hashable>: View {
    @Binding private var selection: Value
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let label: String
    private let options: [LumenSelectionOption<Value>]
    private let showsLabel: Bool

    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        showsLabel: Bool = true
    ) {
        self.label = label
        _selection = selection
        self.options = options
        self.showsLabel = showsLabel
    }

    public var body: some View {
        let border = theme.controlBorderWidth
        let inset = LumenSegmentedMetrics.trackPadding + border
        let outset = LumenSegmentedMetrics.hitOutset
        let trackShape = RoundedRectangle(cornerRadius: LumenSegmentedMetrics.trackRadius, style: .continuous)

        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if showsLabel {
                Text(label).lumenFieldLabel()
            }
            ViewThatFits(in: .horizontal) {
                if !dynamicTypeSize.isAccessibilitySize {
                    LumenSegmentedLayout(spacing: LumenSegmentedMetrics.gap) {
                        ForEach(options) { option in
                            segment(option, inset: inset, outset: outset, stacked: false)
                        }
                    }
                }
                VStack(spacing: LumenSegmentedMetrics.gap) {
                    ForEach(options) { option in
                        segment(option, inset: inset, outset: outset, stacked: true)
                    }
                }
            }
            .padding(.horizontal, inset)
            .background {
                trackShape.fill(theme.colors.surfaceStrong)
                    .overlay { trackShape.strokeBorder(theme.colors.line, lineWidth: border) }
                    .padding(.vertical, outset)
            }
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: selection)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(label))
        }
    }

    private func segment(_ option: LumenSelectionOption<Value>, inset: CGFloat, outset: CGFloat, stacked: Bool) -> some View {
        let isSelected = selection == option.id
        return Button { selection = option.id } label: {
            option.label
                .lumenFont(size: LumenSegmentedMetrics.labelSize, weight: .medium, relativeTo: .subheadline)
                .lineLimit(stacked ? nil : 1)
                .minimumScaleFactor(LumenSegmentedMetrics.minimumLabelScale)
                .padding(.vertical, LumenSegmentedMetrics.optionVerticalPadding)
                .padding(.horizontal, LumenSegmentedMetrics.optionHorizontalPadding)
                .frame(maxWidth: .infinity, minHeight: LumenSegmentedMetrics.optionMinHeight)
        }
        .buttonStyle(LumenSelectionButtonStyle(
            isSelected: isSelected,
            cornerRadius: LumenSegmentedMetrics.optionRadius,
            verticalHitPadding: inset + outset,
            trackFill: theme.colors.surfaceStrong,
            selectedShadow: LumenSegmentedMetrics.selectedShadow(theme: theme)
        ))
        .disabled(option.isDisabled)
        .opacity(option.isDisabled || !isEnabled ? LumenQuietControlMetrics.disabledOpacity : 1)
        .accessibilityLabel(Text(option.title))
        .accessibilityValue(option.accessibilityValue?.text ?? Text(isSelected ? "Selected" : "Not selected"))
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}

/// Tab list geometry from `.ui-tabs`: a muted track with a 4-point inset and gap, and tabs that
/// are 36 points tall with 0.45rem × 0.75rem padding. The track inset is also the hit padding,
/// so each tab keeps a 44-point target.
enum LumenTabsMetrics {
    static let trackInset: CGFloat = 4
    static let gap: CGFloat = 4
    static let tabMinHeight: CGFloat = 36
    static let tabVerticalPadding: CGFloat = 7
    static let tabHorizontalPadding: CGFloat = 12
    static let panelSpacing: CGFloat = LumenSpacing.lg
}

public struct LumenTabs<Value: Hashable, Content: View>: View {
    @Binding private var selection: Value
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    #if os(macOS)
    @Environment(\.layoutDirection) private var layoutDirection
    @FocusState private var focusedTab: Value?
    #endif

    private let content: (Value) -> Content
    private let label: String
    private let options: [LumenSelectionOption<Value>]

    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        @ViewBuilder content: @escaping (Value) -> Content
    ) {
        self.label = label
        _selection = selection
        self.options = options
        self.content = content
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenTabsMetrics.panelSpacing) {
            // The track hugs its tabs and scrolls only when they overflow the available width.
            ViewThatFits(in: .horizontal) {
                tabList
                ScrollViewReader { proxy in
                    ScrollView(.horizontal, showsIndicators: false) { tabList }
                    #if os(visionOS)
                    .onChange(of: selection) { _, selected in
                        withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.2)) {
                            proxy.scrollTo(selected, anchor: .center)
                        }
                    }
                    #else
                    .onChange(of: selection) { selected in
                        withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.2)) {
                            proxy.scrollTo(selected, anchor: .center)
                        }
                    }
                    #endif
                }
            }

            content(selection)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .contain)
                .accessibilityLabel(Text("\(selectedTitle) tab panel"))
        }
    }

    private var tabList: some View {
        let track = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)

        return HStack(spacing: LumenTabsMetrics.gap) {
            ForEach(options) { option in
                tab(option)
            }
        }
        .padding(.horizontal, LumenTabsMetrics.trackInset)
        .background {
            track.fill(theme.colors.surfaceMuted)
                // The web track keeps a transparent edge; increased contrast makes it visible.
                .overlay {
                    track.strokeBorder(contrast == .increased ? theme.colors.line : .clear,
                                       lineWidth: theme.appearance.borderWidth)
                }
        }
        .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }

    private func tab(_ option: LumenSelectionOption<Value>) -> some View {
        let isSelected = selection == option.id
        let button = Button { selection = option.id } label: {
            // Selection changes the fill, not the weight, so labels never shift.
            option.label
                .font(theme.font(.callout, weight: .semibold))
                .lineLimit(1)
                .fixedSize(horizontal: true, vertical: false)
                .padding(.vertical, LumenTabsMetrics.tabVerticalPadding)
                .padding(.horizontal, LumenTabsMetrics.tabHorizontalPadding)
                .frame(minHeight: LumenTabsMetrics.tabMinHeight)
        }
        .buttonStyle(LumenSelectionButtonStyle(
            isSelected: isSelected,
            cornerRadius: theme.surfaceRadius(.sm),
            verticalHitPadding: LumenTabsMetrics.trackInset,
            trackFill: theme.colors.surfaceMuted,
            selectedShadow: theme.depthShadow(.sm)
        ))
        .disabled(option.isDisabled)
        .opacity(option.isDisabled || !isEnabled ? 0.52 : 1)
        .id(option.id)
        .accessibilityLabel(Text(option.title))
        .accessibilityValue(option.accessibilityValue?.text ?? Text(isSelected ? "Selected" : "Not selected"))
        .accessibilityAddTraits(isSelected ? .isSelected : [])

        #if os(macOS)
        return keyboardTab(button, option: option)
        #else
        return button
        #endif
    }

    #if os(macOS)
    @ViewBuilder
    private func keyboardTab(_ button: some View, option: LumenSelectionOption<Value>) -> some View {
        let enabled = isEnabled && !option.isDisabled
        let tabWithRing = button.overlay {
            if enabled && focusedTab == option.id {
                RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
                    .strokeBorder(theme.colors.brand, lineWidth: 2)
                    .padding(.vertical, LumenTabsMetrics.trackInset)
                    .allowsHitTesting(false)
            }
        }

        if #available(macOS 14, *) {
            tabWithRing
                .focusable(enabled, interactions: .edit)
                .focused($focusedTab, equals: option.id)
                .focusEffectDisabled()
                .onKeyPress(keys: [.leftArrow, .rightArrow, .space, .return]) { press in
                    guard enabled, focusedTab == option.id,
                          press.modifiers.intersection([.command, .control, .option, .shift]).isEmpty else {
                        return .ignored
                    }
                    if press.key == .space || press.key == .return {
                        selection = option.id
                        return .handled
                    }
                    return moveFocus(from: option.id, movingRight: press.key == .rightArrow) ? .handled : .ignored
                }
        } else {
            tabWithRing.focusable(enabled).focused($focusedTab, equals: option.id).onMoveCommand { direction in
                guard enabled, focusedTab == option.id else { return }
                switch direction {
                case .left: _ = moveFocus(from: option.id, movingRight: false)
                case .right: _ = moveFocus(from: option.id, movingRight: true)
                default: break
                }
            }
        }
    }

    private func moveFocus(from current: Value, movingRight: Bool) -> Bool {
        guard let next = lumenAdjacentTab(
            options: options, from: current, movingRight: movingRight, layoutDirection: layoutDirection
        ) else { return false }
        selection = next
        focusedTab = next
        return true
    }
    #endif

    private var selectedTitle: String {
        options.first(where: { $0.id == selection })?.title ?? String(describing: selection)
    }
}

#if os(macOS)
func lumenAdjacentTab<Value: Hashable>(
    options: [LumenSelectionOption<Value>], from current: Value, movingRight: Bool, layoutDirection: LayoutDirection
) -> Value? {
    let enabled = options.filter { !$0.isDisabled }
    guard enabled.count > 1, let index = enabled.firstIndex(where: { $0.id == current }) else { return nil }
    let step = movingRight == (layoutDirection == .leftToRight) ? 1 : -1
    return enabled[(index + step + enabled.count) % enabled.count].id
}
#endif

/// Hover stays on the track's neutral palette; only selection gets the raised surface.
struct LumenSelectionInteractionPalette: Equatable {
    let fill: Color
    let border: Color
    let foreground: Color

    static func resolve(theme: LumenTheme, trackFill: Color, selected: Bool,
                        enabled: Bool, hovered: Bool, pressed: Bool) -> Self {
        let active = enabled && (hovered || pressed)
        let fill: Color
        if selected {
            fill = theme.colors.surface
        } else if active {
            fill = lumenColorMix(theme.colors.ink, pressed ? 0.10 : 0.06, trackFill)
        } else {
            fill = .clear
        }
        return Self(fill: fill,
                    border: active ? (pressed ? theme.colors.inkSoft : theme.colors.line) : .clear,
                    foreground: selected || active ? theme.colors.ink : theme.colors.inkSoft)
    }
}

private struct LumenSelectionButtonStyle: ButtonStyle {
    let isSelected: Bool
    let cornerRadius: CGFloat
    let verticalHitPadding: CGFloat
    let trackFill: Color
    let selectedShadow: LumenResolvedShadow?

    func makeBody(configuration: Configuration) -> some View {
        LumenSelectionButtonBody(configuration: configuration, style: self)
    }
}

private struct LumenSelectionButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let style: LumenSelectionButtonStyle

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous)
        let palette = LumenSelectionInteractionPalette.resolve(
            theme: theme, trackFill: style.trackFill, selected: style.isSelected,
            enabled: isEnabled, hovered: hovering, pressed: configuration.isPressed
        )
        configuration.label
            .foregroundStyle(palette.foreground)
            .background {
                shape.fill(palette.fill)
                    .lumenShadow(style.isSelected ? style.selectedShadow : nil)
            }
            .overlay { shape.strokeBorder(palette.border, lineWidth: theme.controlBorderWidth) }
            // The surrounding track inset stays part of the target, outside the visible chrome.
            .padding(.vertical, style.verticalHitPadding)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}
#endif
