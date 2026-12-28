#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// How a selection card draws its frame and mark. Cards in a `LumenChoiceList` draw rows instead.
public enum LumenSelectionCardVariant: Sendable {
    case outline
    case soft
    /// A large icon above the text, with the check or radio mark in the top trailing corner.
    case tile
    /// A pill for a short choice: the label and an optional icon, filled when selected. Its
    /// description is still the accessibility hint, but neither it nor an addon is drawn.
    case chip
}

/// Shared data for a toggle group or selection card, with application-localized copy.
public struct LumenSelectionCardOption: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let description: String?
    /// The decorative icon: an SF Symbol here, or a catalog icon through `LumenIcons`.
    package let icon: LumenIconSource?
    public let isDisabled: Bool

    public init(id: String, label: String, description: String? = nil, systemName: String? = nil,
                isDisabled: Bool = false) {
        self.init(id: id, label: label, description: description, source: systemName.map(LumenIconSource.system),
                  isDisabled: isDisabled)
    }

    package init(id: String, label: String, description: String?, source: LumenIconSource?, isDisabled: Bool) {
        self.id = id; self.label = label; self.description = description
        icon = source; self.isDisabled = isDisabled
    }
}

func lumenEverydayValidIDs(_ ids: [String]) -> Bool {
    var seen = Set<String>()
    return ids.allSatisfy { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && seen.insert($0).inserted }
}

func lumenEverydaySelection(_ selection: Set<String>, id: String, selected: Bool, enabled: Bool) -> Set<String> {
    guard enabled else { return selection }
    var next = selection
    if selected { next.insert(id) } else { next.remove(id) }
    return next
}

public struct LumenToggleButton: View {
    @Binding private var isPressed: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenToolbarScope) private var toolbar
    private let label: String
    private let icon: LumenIconSource?
    private let iconOnly: Bool
    private let disabled: Bool

    public init(_ label: String, isPressed: Binding<Bool>, systemName: String? = nil,
                iconOnly: Bool = false, disabled: Bool = false) {
        self.init(label, isPressed: isPressed, source: systemName.map(LumenIconSource.system), iconOnly: iconOnly,
                  disabled: disabled)
    }

    package init(_ label: String, isPressed: Binding<Bool>, source: LumenIconSource?,
                 iconOnly: Bool = false, disabled: Bool = false) {
        self.label = label; _isPressed = isPressed; icon = source
        self.iconOnly = iconOnly; self.disabled = disabled
    }

    public var body: some View {
        Button { if isEnabled && !disabled { isPressed.toggle() } } label: {
            HStack(spacing: toolbar == nil ? LumenSpacing.xs : LumenToolbarMetrics.contentGap) {
                if let icon { LumenIcon(icon, size: .sm) }
                if !iconOnly || icon == nil { Text(verbatim: label) }
            }
        }
        .buttonStyle(LumenEverydayToggleStyle(selected: isPressed))
        .disabled(disabled)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(isPressed ? "On" : "Off"))
        .accessibilityAddTraits(isPressed ? .isSelected : [])
    }
}

private struct LumenEverydayToggleStyle: ButtonStyle {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenToolbarScope) private var toolbar
    let selected: Bool

    @ViewBuilder
    func makeBody(configuration: Configuration) -> some View {
        if let toolbar {
            LumenToolbarToggleBody(configuration: configuration, selected: selected, scope: toolbar)
        } else {
            standardBody(configuration: configuration)
        }
    }

    @Environment(\.lumenToggleGroupItemAppearance) private var itemAppearance

    @ViewBuilder
    private func standardBody(configuration: Configuration) -> some View {
        let active = selected || configuration.isPressed
        // SwiftUI clamps an oversized radius to half the height, which draws a pill item as a capsule.
        let shape = itemAppearance == .pill
            ? RoundedRectangle(cornerRadius: 999, style: .circular)
            : RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
        let border = LumenToggleGroupItemPalette.border(theme: theme, appearance: itemAppearance, active: active)
        configuration.label
            .font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(active ? theme.colors.ink : theme.colors.inkSoft)
            .environment(\.lumenControlContentColor, active ? theme.colors.ink : theme.colors.inkSoft)
            .padding(.horizontal, LumenSpacing.md)
            .padding(.vertical, 7)
            .frame(minWidth: 36, minHeight: 36)
            .background(shape.fill(active ? theme.colors.brandSoft : .clear))
            .overlay(shape.strokeBorder(border, lineWidth: 1))
            .padding(.vertical, 4)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(Rectangle())
            .opacity(isEnabled ? 1 : 0.6)
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: active)
    }
}

public struct LumenToggleGroup: View {
    @Binding private var selection: Set<String>
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenToolbarScope) private var toolbar
    private let label: String
    private let items: [LumenSelectionCardOption]
    private let appearance: LumenToggleGroupAppearance?

    public init(_ label: String, selection: Binding<Set<String>>, items: [LumenSelectionCardOption]) {
        self.init(label, selection: selection, items: items, appearance: nil)
    }

    /// `appearance` nil and `connected` keep the framed bar. Inside a toolbar the toolbar's look wins.
    public init(_ label: String, selection: Binding<Set<String>>, items: [LumenSelectionCardOption],
                appearance: LumenToggleGroupAppearance?) {
        self.label = label; _selection = selection; self.items = items; self.appearance = appearance
    }

    public var body: some View {
        Group {
            if let toolbar {
                // Inside a toolbar the group is spacing, not a box.
                if toolbar.vertical {
                    VStack(alignment: .leading, spacing: LumenToolbarMetrics.gap) { toggles }
                } else {
                    HStack(spacing: LumenToolbarMetrics.gap) { toggles }
                }
            } else if appearance == .separated || appearance == .pill {
                // Each item draws its own frame.
                LumenFlowLayout(spacing: LumenSpacing.sm) { toggles }
                    .environment(\.lumenToggleGroupItemAppearance, appearance)
            } else {
                LumenFlowLayout(spacing: LumenSpacing.xs) { toggles }
                    .padding(LumenSpacing.xs)
                    .background(theme.colors.surface)
                    .clipShape(RoundedRectangle(cornerRadius: theme.surfaceRadius(.md)))
                    .overlay(RoundedRectangle(cornerRadius: theme.surfaceRadius(.md))
                        .strokeBorder(theme.colors.line, lineWidth: 1))
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
    }

    private var toggles: some View {
        ForEach(lumenEverydayValidIDs(items.map(\.id)) ? items : []) { item in
            LumenToggleButton(item.label, isPressed: Binding(
                get: { selection.contains(item.id) },
                set: { selection = lumenEverydaySelection(selection, id: item.id, selected: $0,
                                                          enabled: isEnabled && !item.isDisabled) }
            ), source: item.icon, disabled: item.isDisabled)
        }
    }
}

/// Item edges for separated and pill toggle groups: the line at rest and a soft brand edge when
/// pressed. Items of a connected group, and lone toggle buttons, keep a clear edge at rest.
enum LumenToggleGroupItemPalette {
    static func border(theme: LumenTheme, appearance: LumenToggleGroupAppearance?, active: Bool) -> Color {
        if active { return theme.colors.brand.opacity(0.28) }
        return appearance == .separated || appearance == .pill ? theme.colors.line : .clear
    }
}

private struct LumenToggleGroupItemAppearanceKey: EnvironmentKey {
    static let defaultValue: LumenToggleGroupAppearance? = nil
}

extension EnvironmentValues {
    /// The appearance of the toggle group around a toggle button, when it frames each item.
    var lumenToggleGroupItemAppearance: LumenToggleGroupAppearance? {
        get { self[LumenToggleGroupItemAppearanceKey.self] }
        set { self[LumenToggleGroupItemAppearanceKey.self] = newValue }
    }
}

public struct LumenCheckboxGroup: View {
    @Binding private var selection: Set<String>
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    private let label: String
    private let options: [LumenSelectionOption<String>]
    private let description: String?
    private let errorMessage: String?
    private let orientation: Axis
    private let disabled: Bool
    private let required: Bool
    private let requiredLabel: String

    public init(_ label: String, selection: Binding<Set<String>>, options: [LumenSelectionOption<String>],
                description: String? = nil, errorMessage: String? = nil,
                orientation: Axis = .vertical, disabled: Bool = false,
                required: Bool = false, requiredLabel: String = "Required") {
        self.label = label; _selection = selection; self.options = options; self.description = description
        self.errorMessage = errorMessage; self.orientation = orientation; self.disabled = disabled
        self.required = required; self.requiredLabel = requiredLabel
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
                Text(verbatim: label).font(theme.font(.callout, weight: .semibold))
                    .foregroundStyle(errorMessage == nil ? theme.colors.ink : theme.statusText(theme.colors.danger))
                if required {
                    Text(verbatim: requiredLabel).font(theme.font(.caption, weight: .regular))
                        .foregroundStyle(theme.colors.inkMuted).accessibilityHidden(true)
                }
            }
            if let description { Text(verbatim: description).font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.colors.inkSoft) }
            LumenEverydayOptionLayout(orientation: orientation) {
                ForEach(lumenEverydayValidIDs(options.map(\.id)) ? options : []) { option in
                    LumenCheckbox(option, isChecked: Binding(
                        get: { selection.contains(option.id) },
                        set: { selection = lumenEverydaySelection(selection, id: option.id, selected: $0,
                                                                  enabled: isEnabled && !disabled && !option.isDisabled) }
                    )).disabled(option.isDisabled || disabled)
                }
            }
            if let errorMessage {
                Text(verbatim: errorMessage).font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.statusText(theme.colors.danger))
            }
        }
        .disabled(disabled)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityHint(Text(verbatim: [required ? requiredLabel : nil, errorMessage].compactMap { $0 }.joined(separator: ". ")))
    }
}

struct LumenEverydayOptionLayout<Content: View>: View {
    let orientation: Axis
    @ViewBuilder let content: () -> Content

    var body: some View {
        if orientation == .horizontal {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 180), spacing: LumenSpacing.md)], alignment: .leading,
                      spacing: LumenSpacing.md, content: content)
        } else {
            VStack(alignment: .leading, spacing: LumenSpacing.md, content: content)
        }
    }
}

public struct LumenCheckboxCard<Addon: View>: View {
    @Binding private var isOn: Bool
    @Environment(\.isEnabled) private var isEnabled
    private let label: String
    private let description: String?
    private let icon: LumenIconSource?
    private let variant: LumenSelectionCardVariant
    private let invalid: Bool
    private let disabled: Bool
    private let addon: Addon

    public init(_ label: String, isOn: Binding<Bool>, description: String? = nil, systemName: String? = nil,
                variant: LumenSelectionCardVariant = .outline, invalid: Bool = false, disabled: Bool = false,
                @ViewBuilder addon: () -> Addon) {
        self.init(label, isOn: isOn, description: description, source: systemName.map(LumenIconSource.system),
                  variant: variant, invalid: invalid, disabled: disabled, addon: addon)
    }

    package init(_ label: String, isOn: Binding<Bool>, description: String?, source: LumenIconSource?,
                 variant: LumenSelectionCardVariant, invalid: Bool, disabled: Bool, addon: () -> Addon) {
        self.label = label; _isOn = isOn; self.description = description; icon = source
        self.variant = variant; self.invalid = invalid; self.disabled = disabled; self.addon = addon()
    }

    public var body: some View {
        Button { if isEnabled && !disabled { isOn.toggle() } } label: {
            LumenEverydaySelectionCard(label: label, description: description, icon: icon, selected: isOn,
                                       radio: false, variant: variant, invalid: invalid, disabled: disabled) { addon }
        }
        .buttonStyle(.plain).disabled(disabled)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(isOn ? "Checked" : "Not checked"))
        .accessibilityHint(Text(verbatim: description ?? ""))
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

public extension LumenCheckboxCard where Addon == EmptyView {
    init(_ label: String, isOn: Binding<Bool>, description: String? = nil, systemName: String? = nil,
         variant: LumenSelectionCardVariant = .outline, invalid: Bool = false, disabled: Bool = false) {
        self.init(label, isOn: isOn, description: description, systemName: systemName, variant: variant,
                  invalid: invalid, disabled: disabled) { EmptyView() }
    }
}

public struct LumenRadioCardGroup: View {
    @Binding private var selection: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenChoiceListScope) private var choiceList
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let options: [LumenSelectionCardOption]
    private let variant: LumenSelectionCardVariant
    private let orientation: Axis
    private let errorMessage: String?
    private let disabled: Bool

    public init(_ label: String, selection: Binding<String>, options: [LumenSelectionCardOption],
                variant: LumenSelectionCardVariant = .outline, orientation: Axis = .vertical,
                errorMessage: String? = nil, disabled: Bool = false) {
        self.label = label; _selection = selection; self.options = options; self.variant = variant
        self.orientation = orientation; self.errorMessage = errorMessage; self.disabled = disabled
    }

    public var body: some View {
        Group {
            if let choiceList {
                rows(drawsLabel: !choiceList.hasLegend)
            } else {
                VStack(alignment: .leading, spacing: LumenSpacing.md) {
                    visibleLabel
                    if variant == .chip {
                        LumenFlowLayout(spacing: LumenSpacing.sm) { choices }
                    } else {
                        LumenEverydayOptionLayout(orientation: orientation) { choices }
                    }
                    errorText
                }
            }
        }
        .disabled(disabled).accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityHint(Text(verbatim: errorMessage ?? ""))
    }

    /// The choices as rows of the surrounding list, with the same hairlines as its other rows.
    private func rows(drawsLabel: Bool) -> some View {
        LumenFieldSetLayout(gap: theme.controlBorderWidth, stacked: true) {
            if drawsLabel { visibleLabel.modifier(LumenChoiceListText()) }
            // Disabled rows are translucent, so the hairline color must not show through them.
            choices.background(theme.colors.surface, in: Rectangle())
            if errorMessage != nil { errorText.modifier(LumenChoiceListText()) }
        }
        .background(theme.colors.line, in: Rectangle())
    }

    private var visibleLabel: some View {
        Text(verbatim: label).font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(errorMessage == nil ? theme.colors.ink : theme.statusText(theme.colors.danger))
    }

    private var choices: some View {
        ForEach(lumenEverydayValidIDs(options.map(\.id)) ? options : []) { option in
            Button { if isEnabled && !disabled && !option.isDisabled { selection = option.id } } label: {
                LumenEverydaySelectionCard(label: option.label, description: option.description, icon: option.icon,
                    selected: selection == option.id, radio: true, variant: variant, invalid: errorMessage != nil,
                    disabled: disabled || option.isDisabled) { EmptyView() }
            }
            .buttonStyle(.plain).disabled(disabled || option.isDisabled)
            .accessibilityLabel(Text(verbatim: option.label))
            .accessibilityHint(Text(verbatim: option.description ?? ""))
            .accessibilityValue(Text(selection == option.id ? "Selected" : "Not selected"))
            .accessibilityAddTraits(selection == option.id ? .isSelected : [])
        }
    }

    @ViewBuilder private var errorText: some View {
        if let errorMessage {
            Text(verbatim: errorMessage).font(theme.font(.caption, weight: .regular))
                .foregroundStyle(theme.statusText(theme.colors.danger))
        }
    }
}

/// A label or message that takes a row of a choice list.
private struct LumenChoiceListText: ViewModifier {
    @Environment(\.lumenTheme) private var theme

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, LumenSpacing.lg)
            .padding(.vertical, LumenSpacing.md)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(theme.colors.surface, in: Rectangle())
    }
}

/// `.ui-selection-card` sizes for tiles and chips.
enum LumenSelectionCardMetrics {
    static let tileIcon: CGFloat = 28
    /// Keeps a tile's title clear of its mark when it has no icon above it.
    static let tileMarkInset: CGFloat = 28
    static let chipIcon: CGFloat = 18
    static let chipVerticalPadding: CGFloat = 6
    static let compactChipHeight: CGFloat = 40

    /// Chips keep the platform's touch target. Compact windows use the web's 40 points.
    static func chipMinHeight(_ density: LumenControlDensity) -> CGFloat {
        density == .compact ? compactChipHeight : LumenQuietControlMetrics.hitTarget
    }
}

/// The colors and edge of a selection card.
struct LumenSelectionCardChrome: Equatable {
    let fill: Color
    let border: Color
    let borderWidth: CGFloat
    let label: Color
    let icon: Color

    /// - Parameter row: Whether a choice list draws the frame, which leaves the row only its fill and
    ///   an error ring.
    static func resolve(theme: LumenTheme, variant: LumenSelectionCardVariant, selected: Bool, invalid: Bool,
                        inactive: Bool, row: Bool = false) -> Self {
        let colors = theme.colors
        let muted = inactive || variant == .soft && !selected
        let fill = muted ? colors.surfaceMuted : selected ? colors.brandSoft : colors.surface
        if row {
            return Self(fill: fill, border: invalid ? colors.danger : .clear,
                        borderWidth: invalid ? LumenFieldCellMetrics.invalidWidth : 0, label: colors.ink,
                        icon: colors.inkSoft)
        }
        if variant == .chip {
            // Without a mark the fill is the only sign of the state, so a disabled chip keeps it.
            return Self(fill: selected ? colors.brandSolid : fill,
                        border: invalid ? colors.danger : selected ? colors.brandSolid : LumenFieldLook.restingEdge(theme),
                        borderWidth: selected && invalid ? 2 : 1, label: selected ? colors.onBrand : colors.ink,
                        icon: selected ? colors.onBrand : colors.ink)
        }
        return Self(fill: fill, border: invalid ? colors.danger : selected ? colors.brand : colors.line,
                    borderWidth: selected ? 2 : 1, label: colors.ink,
                    icon: variant == .tile ? colors.brand : colors.inkSoft)
    }
}

private struct LumenEverydaySelectionCard<Addon: View>: View {
    @Environment(\.lumenChoiceListScope) private var choiceList
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    let label: String
    let description: String?
    let icon: LumenIconSource?
    let selected: Bool
    let radio: Bool
    let variant: LumenSelectionCardVariant
    let invalid: Bool
    let disabled: Bool
    @ViewBuilder let addon: () -> Addon

    var body: some View {
        let inactive = disabled || !isEnabled
        let row = choiceList != nil
        let chrome = LumenSelectionCardChrome.resolve(theme: theme, variant: variant, selected: selected,
                                                      invalid: invalid, inactive: inactive, row: row)
        let shape = RoundedRectangle(cornerRadius: cornerRadius(row: row), style: .continuous)
        content(chrome: chrome, row: row)
            .background(shape.fill(chrome.fill))
            .overlay(shape.strokeBorder(chrome.border, lineWidth: chrome.borderWidth))
            .opacity(inactive ? 0.6 : 1).contentShape(shape)
    }

    private func cornerRadius(row: Bool) -> CGFloat {
        if row { return 0 }
        return variant == .chip ? LumenRadius.full : theme.surfaceRadius(.lg)
    }

    @ViewBuilder
    private func content(chrome: LumenSelectionCardChrome, row: Bool) -> some View {
        if row {
            HStack(spacing: LumenSpacing.sm) {
                if let icon { LumenIcon(icon, size: .sm, color: chrome.icon) }
                text(chrome)
                mark
            }
            .padding(LumenSpacing.lg).frame(minHeight: 44, alignment: .leading)
        } else if variant == .chip {
            HStack(spacing: LumenSpacing.sm) {
                if let icon {
                    LumenGlyph(icon, size: LumenSelectionCardMetrics.chipIcon, relativeTo: .callout, color: chrome.icon)
                }
                title(chrome)
            }
            .padding(.horizontal, LumenSpacing.lg)
            .padding(.vertical, LumenSelectionCardMetrics.chipVerticalPadding)
            .frame(minHeight: LumenSelectionCardMetrics.chipMinHeight(density))
        } else if variant == .tile {
            VStack(alignment: .leading, spacing: LumenSpacing.md) {
                if let icon {
                    LumenGlyph(icon, size: LumenSelectionCardMetrics.tileIcon, relativeTo: .title, color: chrome.icon)
                }
                text(chrome).padding(.trailing, icon == nil ? LumenSelectionCardMetrics.tileMarkInset : 0)
            }
            .overlay(alignment: .topTrailing) { mark }
            .padding(LumenSpacing.lg).frame(minHeight: 44, alignment: .leading)
        } else {
            HStack(alignment: .top, spacing: LumenSpacing.sm) {
                mark
                if let icon { LumenIcon(icon, size: .sm, color: chrome.icon) }
                text(chrome)
            }
            .padding(LumenSpacing.lg).frame(minHeight: 44, alignment: .leading)
        }
    }

    /// Card marks use the brand, as the web selection card's accent color does.
    @ViewBuilder private var mark: some View {
        if radio {
            LumenRadioIndicator(selected: selected, tint: theme.colors.brand)
        } else {
            LumenCheckIndicator(checked: selected, tint: theme.colors.brand)
        }
    }

    private func title(_ chrome: LumenSelectionCardChrome) -> some View {
        Text(verbatim: label).font(theme.font(.callout, weight: .semibold)).foregroundStyle(chrome.label)
    }

    private func text(_ chrome: LumenSelectionCardChrome) -> some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            title(chrome)
            if let description { Text(verbatim: description).font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.inkSoft) }
            addon().font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.colors.inkMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
#endif
