#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
import SwiftUI

public struct LumenSelectionOption<Value: Hashable>: Identifiable {
    public let description: String?
    public let id: Value
    public let isDisabled: Bool
    public let title: String
    let customLabel: AnyView?
    let accessibilityValue: LumenTextContent?
    /// A decorative icon that radio groups and tabs draw beside or above the title.
    var iconView: AnyView?
    /// A short count or status that tabs draw after the title, such as "3".
    public private(set) var badgeText: String?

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

    /// Adds a decorative icon. Radio groups draw it beside the title, or above it in tiles; tabs
    /// draw it with `LumenTabsLabelStyle.icon` or `.iconAndTitle`. The title stays the accessible name.
    @MainActor public func icon<Icon: View>(@ViewBuilder _ icon: () -> Icon) -> Self {
        var copy = self
        copy.iconView = AnyView(icon().accessibilityHidden(true))
        return copy
    }

    /// Adds a short badge, such as an unread count, that tabs draw after the title and read after
    /// the selection state. Nil or an empty string removes it.
    public func badge(_ text: String?) -> Self {
        var copy = self
        copy.badgeText = text.flatMap { $0.isEmpty ? nil : $0 }
        return copy
    }

    /// The option's own value, else the selection state followed by the badge.
    func spokenValue(selected: Bool) -> Text {
        if let accessibilityValue { return accessibilityValue.text }
        let state = Text(selected ? "Selected" : "Not selected")
        guard let badge = badgeText else { return state }
        return state + Text(verbatim: ", \(badge)")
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
    private let appearance: LumenCheckboxAppearance?
    private var customLabel: AnyView?
    private var optionValue: LumenTextContent?
    private var outline = LumenCheckboxMarkShape.square
    private var arrangement = LumenCheckboxLayout.inline

    /// Sets the outline of the mark. `square` is the default.
    public func markShape(_ shape: LumenCheckboxMarkShape) -> Self {
        var copy = self
        copy.outline = shape
        return copy
    }

    /// Sets how the mark, label and description are arranged. `inline` is the default.
    public func layout(_ layout: LumenCheckboxLayout) -> Self {
        var copy = self
        copy.arrangement = layout
        return copy
    }

    public init(_ label: String, isChecked: Binding<Bool>, description: String? = nil,
                isIndeterminate: Bool = false) {
        self.init(label, isChecked: isChecked, description: description, isIndeterminate: isIndeterminate,
                  appearance: nil)
    }

    /// `appearance` nil keeps the default mark.
    public init(_ label: String, isChecked: Binding<Bool>, description: String? = nil,
                isIndeterminate: Bool = false, appearance: LumenCheckboxAppearance?) {
        self.label = label
        _isChecked = isChecked
        self.description = description
        self.isIndeterminate = isIndeterminate
        self.appearance = appearance
    }

    init(_ option: LumenSelectionOption<String>, isChecked: Binding<Bool>) {
        self.init(option.title, isChecked: isChecked, description: option.description)
        customLabel = option.customLabel
        optionValue = option.accessibilityValue
    }

    public var body: some View {
        let marked = isChecked || isIndeterminate
        let frame = LumenSelectionFramePalette.resolve(theme: theme, framed: arrangement == .card, selected: marked)
        Button { isChecked = lumenCheckboxNextValue(isChecked: isChecked, isIndeterminate: isIndeterminate) } label: {
            HStack(alignment: .top, spacing: appearance == .compact ? LumenSpacing.sm : LumenSpacing.md) {
                if arrangement != .row { mark }
                labelText
                if arrangement == .row { mark }
            }
            .padding(frame == nil ? 0 : LumenSpacing.md)
            .padding(.vertical, arrangement == .row ? LumenSpacing.sm : 0)
            .frame(
                minHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight,
                alignment: .topLeading
            )
            .background {
                if let frame {
                    let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
                    shape.fill(frame.fill)
                        .overlay { shape.strokeBorder(frame.border, lineWidth: theme.controlBorderWidth) }
                }
            }
            .overlay(alignment: .bottom) {
                if arrangement == .row {
                    Rectangle().fill(theme.colors.line).frame(height: theme.appearance.borderWidth)
                }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .opacity(isEnabled ? 1 : 0.52)
        .accessibilityLabel(Text(label))
        .accessibilityValue(Text(isIndeterminate ? "Mixed" : isChecked ? "Checked" : "Not checked"))
        .accessibilityHint(optionValue?.text ?? Text(""))
    }

    private var mark: some View {
        LumenCheckIndicator(checked: isChecked, indeterminate: isIndeterminate, appearance: appearance,
                            shape: outline)
            .frame(width: LumenSelectionMarkMetrics.width, height: markLineHeight)
    }

    private var labelText: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            Group {
                if let customLabel { customLabel } else { Text(verbatim: label) }
            }
            .font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(theme.colors.ink)
            if let description {
                Text(description)
                    .font(theme.font(.caption, weight: .regular))
                    // Cards and descriptive rows lead with their text, so it takes the softer ink.
                    .foregroundStyle(arrangement == .inline ? theme.colors.inkMuted : theme.colors.inkSoft)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// The frame behind a selectable card or tile: a line-edged surface at rest and a brand-soft fill
/// with a brand edge when selected. Unframed layouts draw none.
struct LumenSelectionFramePalette: Equatable {
    let fill: Color
    let border: Color

    static func resolve(theme: LumenTheme, framed: Bool, selected: Bool) -> Self? {
        guard framed else { return nil }
        return selected
            ? Self(fill: theme.colors.brandSoft, border: theme.colors.brand)
            : Self(fill: theme.colors.surface, border: theme.colors.line)
    }
}

/// Activating a mixed checkbox selects it; the host then clears its controlled mixed state.
func lumenCheckboxNextValue(isChecked: Bool, isIndeterminate: Bool) -> Bool {
    isIndeterminate || !isChecked
}

/// The framed row behind each option of a `row` radio group: a line-edged surface at rest and a
/// brand-soft fill with a brand edge when selected. Other appearances draw no row.
struct LumenRadioRowPalette: Equatable {
    let fill: Color
    let border: Color

    static func resolve(theme: LumenTheme, appearance: LumenRadioGroupAppearance?, selected: Bool) -> Self? {
        guard appearance == .row else { return nil }
        return selected
            ? Self(fill: theme.colors.brandSoft, border: theme.colors.brand)
            : Self(fill: theme.colors.surface, border: theme.colors.line)
    }
}

public struct LumenRadioGroup<Value: Hashable>: View {
    @Binding private var selection: Value
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @ScaledMetric(relativeTo: .callout) private var markLineHeight: CGFloat = LumenSelectionMarkMetrics.lineHeight

    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private let label: String
    private let options: [LumenSelectionOption<Value>]
    private let appearance: LumenRadioGroupAppearance?
    private var arrangement = LumenRadioGroupLayout.vertical

    /// Sets how the options are arranged. `vertical` is the default.
    public func layout(_ layout: LumenRadioGroupLayout) -> Self {
        var copy = self
        copy.arrangement = layout
        return copy
    }

    public init(_ label: String, selection: Binding<Value>, options: [LumenSelectionOption<Value>]) {
        self.init(label, selection: selection, options: options, appearance: nil)
    }

    /// `appearance` nil keeps the default ring marks.
    public init(_ label: String, selection: Binding<Value>, options: [LumenSelectionOption<Value>],
                appearance: LumenRadioGroupAppearance?) {
        self.label = label
        _selection = selection
        self.options = options
        self.appearance = appearance
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(label).font(theme.font(.callout, weight: .semibold)).foregroundStyle(theme.colors.ink)
            switch arrangement {
            case .vertical:
                stack(horizontal: false)
            case .horizontal:
                if dynamicTypeSize.isAccessibilitySize {
                    stack(horizontal: false)
                } else {
                    ViewThatFits(in: .horizontal) {
                        stack(horizontal: true)
                        stack(horizontal: false)
                    }
                }
            case .tiles:
                LumenRadioTileLayout(minimum: dynamicTypeSize.isAccessibilitySize ? 240 : 132) {
                    ForEach(options) { option in tile(option) }
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }

    private func stack(horizontal: Bool) -> some View {
        let stackLayout = horizontal
            ? AnyLayout(HStackLayout(alignment: .top, spacing: LumenSpacing.lg))
            : AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.sm))
        return stackLayout {
            ForEach(options) { option in row(option, fills: !horizontal) }
        }
    }

    private func mark(_ selected: Bool) -> some View {
        LumenRadioIndicator(selected: selected, solid: appearance == .solid)
            .frame(width: LumenSelectionMarkMetrics.width, height: markLineHeight)
    }

    private func optionText(_ option: LumenSelectionOption<Value>, fills: Bool) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            option.label.font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.ink)
            if let description = option.description {
                Text(description)
                    .font(theme.font(.caption, weight: .regular))
                    .foregroundStyle(theme.colors.inkMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: fills ? .infinity : nil, alignment: .leading)
    }

    private func row(_ option: LumenSelectionOption<Value>, fills: Bool) -> some View {
        let isSelected = selection == option.id
        let row = LumenRadioRowPalette.resolve(theme: theme, appearance: appearance, selected: isSelected)
        return choice(option) {
            HStack(alignment: .top, spacing: LumenSpacing.md) {
                if appearance != .trailing { mark(isSelected) }
                if let icon = option.iconView {
                    icon.foregroundStyle(isSelected ? theme.colors.brand : theme.colors.inkSoft)
                        .frame(minHeight: markLineHeight)
                }
                optionText(option, fills: fills)
                if appearance == .trailing { mark(isSelected) }
            }
            .padding(row == nil ? 0 : LumenSpacing.md)
            .frame(
                minHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight,
                alignment: .topLeading
            )
            .background {
                if let row {
                    let shape = RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
                    shape.fill(row.fill)
                        .overlay { shape.strokeBorder(row.border, lineWidth: theme.controlBorderWidth) }
                }
            }
        }
    }

    /// A framed tile: the icon and mark on the first line, then the title and description.
    private func tile(_ option: LumenSelectionOption<Value>) -> some View {
        let isSelected = selection == option.id
        let frame = LumenSelectionFramePalette.resolve(theme: theme, framed: true, selected: isSelected)
        return choice(option) {
            VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                HStack(alignment: .top, spacing: LumenSpacing.sm) {
                    if let icon = option.iconView {
                        icon.foregroundStyle(isSelected ? theme.colors.brand : theme.colors.inkSoft)
                    }
                    Spacer(minLength: 0)
                    mark(isSelected)
                }
                optionText(option, fills: true)
            }
            .padding(LumenSpacing.md)
            .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: .topLeading)
            .background {
                if let frame {
                    let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
                    shape.fill(frame.fill)
                        .overlay { shape.strokeBorder(frame.border, lineWidth: theme.controlBorderWidth) }
                }
            }
        }
    }

    private func choice<ChoiceLabel: View>(_ option: LumenSelectionOption<Value>,
                                           @ViewBuilder label: () -> ChoiceLabel) -> some View {
        let isSelected = selection == option.id
        return Button { selection = option.id } label: {
            label().contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(option.isDisabled)
        .opacity(option.isDisabled || !isEnabled ? 0.52 : 1)
        .accessibilityLabel(Text(option.title))
        .accessibilityValue(option.spokenValue(selected: isSelected))
        .accessibilityAddTraits(isSelected ? .isSelected : [])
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

    /// Option geometry per appearance. Compact options are 4 points shorter and take the difference
    /// back as hit outset, so the target doesn't shrink; icon options are square.
    struct Option: Equatable {
        let minHeight: CGFloat
        let minWidth: CGFloat?
        let verticalPadding: CGFloat
        let horizontalPadding: CGFloat
        let hitOutset: CGFloat
        let labelSize: CGFloat

        static func resolve(_ appearance: LumenSegmentedControlAppearance?) -> Self {
            typealias M = LumenSegmentedMetrics
            switch appearance {
            case .compact:
                return Self(minHeight: 28, minWidth: nil, verticalPadding: 4, horizontalPadding: 10,
                            hitOutset: M.hitOutset + 2, labelSize: 13)
            case .icons:
                return Self(minHeight: M.optionMinHeight, minWidth: M.optionMinHeight,
                            verticalPadding: M.optionVerticalPadding, horizontalPadding: M.optionVerticalPadding,
                            hitOutset: M.hitOutset, labelSize: M.labelSize)
            case nil, .fill:
                return Self(minHeight: M.optionMinHeight, minWidth: nil, verticalPadding: M.optionVerticalPadding,
                            horizontalPadding: M.optionHorizontalPadding, hitOutset: M.hitOutset,
                            labelSize: M.labelSize)
            }
        }
    }

    /// The selected option's lift: `0 1px 2px` ink at 12%, absent in flat and outline themes.
    static func selectedShadow(theme: LumenTheme) -> LumenResolvedShadow? {
        guard theme.depthShadow(.sm) != nil else { return nil }
        return LumenResolvedShadow(color: theme.colors.ink, opacity: 0.12, radius: 1, x: 0, y: 1)
    }
}

/// Keep the adaptive columns, but let a single trailing option use the whole row.
struct LumenRadioTileLayout: Layout {
    let minimum: CGFloat
    private let gap = LumenSpacing.sm

    private func columnCount(count: Int, available: CGFloat) -> Int {
        max(1, Int(min(CGFloat(count), (available + gap) / (minimum + gap))))
    }

    func widths(count: Int, available: CGFloat) -> [CGFloat] {
        let columns = columnCount(count: count, available: available)
        let width = (available - CGFloat(columns - 1) * gap) / CGFloat(columns)
        return (0..<count).map { index in
            index == count - 1 && index % columns == 0 ? available : width
        }
    }

    private func frames(width: CGFloat, subviews: Subviews) -> [CGRect] {
        let columns = columnCount(count: subviews.count, available: width)
        let sizes = widths(count: subviews.count, available: width)
        var x: CGFloat = 0
        var y: CGFloat = 0
        var bottom: CGFloat = 0
        return subviews.indices.map { index in
            let cell = sizes[index]
            if index > 0 && index % columns == 0 {
                x = 0
                y = bottom + gap
            }
            let height = subviews[index].sizeThatFits(ProposedViewSize(width: cell, height: nil)).height
            let frame = CGRect(x: x, y: y, width: cell, height: height)
            bottom = max(bottom, frame.maxY)
            x = frame.maxX + gap
            return frame
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let proposed = proposal.width ?? minimum
        let width = proposed.isFinite ? proposed : minimum
        return CGSize(width: width, height: frames(width: width, subviews: subviews).map(\.maxY).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (view, frame) in zip(subviews, frames(width: bounds.width, subviews: subviews)) {
            view.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY),
                       anchor: .topLeading, proposal: ProposedViewSize(frame.size))
        }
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
    private let appearance: LumenSegmentedControlAppearance?

    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        showsLabel: Bool = true
    ) {
        self.init(label, selection: selection, options: options, showsLabel: showsLabel, appearance: nil)
    }

    /// `appearance` nil keeps options at their natural widths. For `icons`, build each option with
    /// the label initializer and a title: the title stays the option's accessible name.
    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        showsLabel: Bool = true,
        appearance: LumenSegmentedControlAppearance?
    ) {
        self.label = label
        _selection = selection
        self.options = options
        self.showsLabel = showsLabel
        self.appearance = appearance
    }

    public var body: some View {
        let border = theme.controlBorderWidth
        let inset = LumenSegmentedMetrics.trackPadding + border
        let geometry = LumenSegmentedMetrics.Option.resolve(appearance)
        let outset = geometry.hitOutset
        let trackShape = RoundedRectangle(cornerRadius: LumenSegmentedMetrics.trackRadius, style: .continuous)

        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if showsLabel {
                Text(label).lumenFieldLabel()
            }
            ViewThatFits(in: .horizontal) {
                if !dynamicTypeSize.isAccessibilitySize {
                    if appearance == .fill {
                        // Equal shares of the offered width.
                        HStack(spacing: LumenSegmentedMetrics.gap) {
                            ForEach(options) { option in
                                segment(option, inset: inset, outset: outset, stacked: false)
                            }
                        }
                        .frame(maxWidth: .infinity)
                    } else {
                        LumenSegmentedLayout(spacing: LumenSegmentedMetrics.gap) {
                            ForEach(options) { option in
                                segment(option, inset: inset, outset: outset, stacked: false)
                            }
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
        let geometry = LumenSegmentedMetrics.Option.resolve(appearance)
        return Button { selection = option.id } label: {
            option.label
                .lumenFont(size: geometry.labelSize, weight: .medium, relativeTo: .subheadline)
                .lineLimit(stacked ? nil : 1)
                .minimumScaleFactor(LumenSegmentedMetrics.minimumLabelScale)
                .padding(.vertical, geometry.verticalPadding)
                .padding(.horizontal, geometry.horizontalPadding)
                .frame(minWidth: geometry.minWidth, maxWidth: .infinity, minHeight: geometry.minHeight)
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
    private let appearance: LumenTabsAppearance?
    private var labelStyle = LumenTabsLabelStyle.title
    private var sharesWidth = false

    /// Sets what each tab shows. Give options an icon with `LumenSelectionOption.icon(_:)`; tabs
    /// without one keep their title. `title` is the default.
    public func tabLabels(_ style: LumenTabsLabelStyle) -> Self {
        var copy = self
        copy.labelStyle = style
        return copy
    }

    /// Makes the tabs share the full offered width equally. When they don't fit, the list still
    /// scrolls. Off by default, so the list hugs its tabs.
    public func fillsWidth(_ fills: Bool = true) -> Self {
        var copy = self
        copy.sharesWidth = fills
        return copy
    }

    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        @ViewBuilder content: @escaping (Value) -> Content
    ) {
        self.init(label, selection: selection, options: options, appearance: nil, content: content)
    }

    /// `appearance` nil keeps the default track.
    public init(
        _ label: String,
        selection: Binding<Value>,
        options: [LumenSelectionOption<Value>],
        appearance: LumenTabsAppearance?,
        @ViewBuilder content: @escaping (Value) -> Content
    ) {
        self.label = label
        _selection = selection
        self.options = options
        self.appearance = appearance
        self.content = content
    }

    private var resolvedAppearance: LumenTabsAppearance { appearance ?? .track }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenTabsMetrics.panelSpacing) {
            // The track hugs its tabs and scrolls only when they overflow the available width. A
            // scrolling list fades the edge that has more tabs past it, so the overflow is visible.
            ViewThatFits(in: .horizontal) {
                tabList
                ScrollViewReader { proxy in
                    LumenOverflowScroll { tabList }
                    .onAppear { proxy.scrollTo(selection, anchor: .center) }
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
        .frame(maxWidth: sharesWidth ? .infinity : nil)
        .padding(.horizontal, resolvedAppearance == .track ? LumenTabsMetrics.trackInset : 0)
        .background {
            switch resolvedAppearance {
            case .track:
                track.fill(theme.colors.surfaceMuted)
                    // The web track keeps a transparent edge; increased contrast makes it visible.
                    .overlay {
                        track.strokeBorder(contrast == .increased ? theme.colors.line : .clear,
                                           lineWidth: theme.appearance.borderWidth)
                    }
            case .underline:
                // A hairline under the whole list; the selected tab draws its brand line over it.
                VStack(spacing: 0) {
                    Spacer(minLength: 0)
                    Rectangle().fill(theme.colors.line).frame(height: theme.appearance.borderWidth)
                }
                .padding(.bottom, LumenTabsMetrics.trackInset)
            case .pill:
                EmptyView()
            }
        }
        .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
    }

    private func tab(_ option: LumenSelectionOption<Value>) -> some View {
        let isSelected = selection == option.id
        let iconOnly = labelStyle == .icon && option.iconView != nil
        let button = Button { selection = option.id } label: {
            // Selection changes the fill, not the weight, so labels never shift.
            HStack(spacing: LumenSpacing.xs) {
                if labelStyle != .title, let icon = option.iconView { icon }
                if !iconOnly { option.label }
                if let badge = option.badgeText {
                    LumenTabBadge(text: badge, selected: isSelected)
                }
            }
            .font(theme.font(.callout, weight: .semibold))
            .lineLimit(1)
            .fixedSize(horizontal: true, vertical: false)
            .padding(.vertical, LumenTabsMetrics.tabVerticalPadding)
            .padding(.horizontal, iconOnly ? LumenTabsMetrics.tabVerticalPadding : LumenTabsMetrics.tabHorizontalPadding)
            // Icon-only tabs stay at least as wide as the 44-point target is tall.
            .frame(minWidth: iconOnly ? LumenQuietControlMetrics.hitTarget : nil,
                   maxWidth: sharesWidth ? .infinity : nil,
                   minHeight: LumenTabsMetrics.tabMinHeight)
        }
        .buttonStyle(LumenSelectionButtonStyle(
            isSelected: isSelected,
            cornerRadius: theme.surfaceRadius(.sm),
            verticalHitPadding: LumenTabsMetrics.trackInset,
            trackFill: resolvedAppearance == .track ? theme.colors.surfaceMuted : theme.colors.surface,
            selectedShadow: resolvedAppearance == .track ? theme.depthShadow(.sm) : nil,
            tabsAppearance: appearance
        ))
        .disabled(option.isDisabled)
        .opacity(option.isDisabled || !isEnabled ? 0.52 : 1)
        .id(option.id)
        .accessibilityLabel(Text(option.title))
        .accessibilityValue(option.spokenValue(selected: isSelected))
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
    /// Nil and `track` keep the raised segment; `underline` and `pill` draw tab-specific selection.
    var tabsAppearance: LumenTabsAppearance? = nil

    func makeBody(configuration: Configuration) -> some View {
        LumenSelectionButtonBody(configuration: configuration, style: self)
    }
}

/// Selection colors for tabs drawn without a track. An underline tab keeps a clear fill and marks
/// selection with a brand line; a pill tab fills brand-soft with brand text. Hover keeps the
/// neutral tint of the track palette.
enum LumenTabSelectionPalette {
    static let underlineHeight: CGFloat = 2

    static func resolve(theme: LumenTheme, appearance: LumenTabsAppearance, base: LumenSelectionInteractionPalette,
                        selected: Bool) -> LumenSelectionInteractionPalette {
        guard selected else { return base }
        switch appearance {
        case .track:
            return base
        case .underline:
            return LumenSelectionInteractionPalette(fill: .clear, border: .clear, foreground: theme.colors.ink)
        case .pill:
            // A soft capsule: the brand tint with a faint brand edge, so it reads on tinted surfaces
            // without the weight of a solid fill.
            return LumenSelectionInteractionPalette(fill: theme.colors.brandSoft, border: pillEdge(theme),
                                                    foreground: theme.colors.brand)
        }
    }

    /// The selected pill's edge, as the active toggle-group pill draws it.
    static func pillEdge(_ theme: LumenTheme) -> Color {
        theme.colors.brand.opacity(0.28)
    }
}

/// The count or status after a tab title: a small capsule, brand-solid on the selected tab and
/// strong surface elsewhere. The tab reads it with its value, so the capsule is hidden.
struct LumenTabBadge: View {
    @Environment(\.lumenTheme) private var theme
    let text: String
    let selected: Bool

    var body: some View {
        let colors = LumenTabBadgePalette.resolve(theme: theme, selected: selected)
        Text(verbatim: text)
            .font(theme.font(.caption, weight: .semibold))
            .monospacedDigit()
            .foregroundStyle(colors.foreground)
            .padding(.horizontal, 6)
            .frame(minWidth: 20, minHeight: 18)
            .background { Capsule().fill(colors.fill) }
            .accessibilityHidden(true)
    }
}

enum LumenTabBadgePalette {
    static func resolve(theme: LumenTheme, selected: Bool) -> (fill: Color, foreground: Color) {
        selected ? (theme.colors.brandSolid, theme.colors.onBrand) : (theme.colors.surfaceStrong, theme.colors.ink)
    }
}

/// Which edges of a horizontal scroll view have content past them, in physical left and right
/// terms. A half-point tolerance keeps rounding from showing a cue at rest.
struct LumenOverflowEdges: Equatable {
    let left: Bool
    let right: Bool

    static func resolve(contentMinX: CGFloat, contentWidth: CGFloat, viewportWidth: CGFloat) -> Self {
        guard contentWidth.isFinite, viewportWidth.isFinite, contentMinX.isFinite,
              contentWidth > viewportWidth + 0.5 else { return Self(left: false, right: false) }
        return Self(left: contentMinX < -0.5, right: contentMinX + contentWidth > viewportWidth + 0.5)
    }
}

private struct LumenOverflowContentFrameKey: PreferenceKey {
    static let defaultValue = CGRect.zero
    static func reduce(value: inout CGRect, nextValue: () -> CGRect) { value = nextValue() }
}

/// A horizontal scroll view without indicators that fades each edge with more content past it,
/// so a clipped tab list shows it scrolls. The fade is a mask, so it works on any surface.
struct LumenOverflowScroll<ScrollContent: View>: View {
    static var fadeWidth: CGFloat { 24 }
    private let space = "lumen-overflow-scroll"
    @State private var contentFrame = CGRect.zero
    @State private var viewportWidth: CGFloat = 0
    private let content: ScrollContent

    init(@ViewBuilder content: () -> ScrollContent) {
        self.content = content()
    }

    var body: some View {
        let edges = LumenOverflowEdges.resolve(contentMinX: contentFrame.minX, contentWidth: contentFrame.width,
                                               viewportWidth: viewportWidth)
        ScrollView(.horizontal, showsIndicators: false) {
            content.background {
                GeometryReader { proxy in
                    Color.clear.preference(key: LumenOverflowContentFrameKey.self,
                                           value: proxy.frame(in: .named(space)))
                }
            }
        }
        .coordinateSpace(name: space)
        .background {
            GeometryReader { proxy in
                Color.clear
                    .onAppear { viewportWidth = proxy.size.width }
                    .lumenOnValueChange(of: proxy.size.width) { viewportWidth = $0 }
            }
        }
        .onPreferenceChange(LumenOverflowContentFrameKey.self) { contentFrame = $0 }
        .mask {
            HStack(spacing: 0) {
                LinearGradient(colors: [.black.opacity(edges.left ? 0 : 1), .black], startPoint: .leading,
                               endPoint: .trailing)
                    .frame(width: Self.fadeWidth)
                Rectangle()
                LinearGradient(colors: [.black, .black.opacity(edges.right ? 0 : 1)], startPoint: .leading,
                               endPoint: .trailing)
                    .frame(width: Self.fadeWidth)
            }
            .environment(\.layoutDirection, .leftToRight)
        }
    }
}

private struct LumenSelectionButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let style: LumenSelectionButtonStyle

    var body: some View {
        // SwiftUI clamps an oversized radius to half the height, which draws a pill tab as a capsule.
        let shape = style.tabsAppearance == .pill
            ? RoundedRectangle(cornerRadius: 999, style: .circular)
            : RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous)
        let base = LumenSelectionInteractionPalette.resolve(
            theme: theme, trackFill: style.trackFill, selected: style.isSelected,
            enabled: isEnabled, hovered: hovering, pressed: configuration.isPressed
        )
        let palette = style.tabsAppearance.map {
            LumenTabSelectionPalette.resolve(theme: theme, appearance: $0, base: base, selected: style.isSelected)
        } ?? base
        configuration.label
            .foregroundStyle(palette.foreground)
            .background {
                shape.fill(palette.fill)
                    .lumenShadow(style.isSelected ? style.selectedShadow : nil)
            }
            .overlay { shape.strokeBorder(palette.border, lineWidth: theme.controlBorderWidth) }
            .overlay(alignment: .bottom) {
                if style.tabsAppearance == .underline && style.isSelected {
                    Rectangle().fill(theme.colors.brand).frame(height: LumenTabSelectionPalette.underlineHeight)
                }
            }
            // The surrounding track inset stays part of the target, outside the visible chrome.
            .padding(.vertical, style.verticalHitPadding)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }
}
#endif
