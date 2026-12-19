#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenSelectionCardVariant: Sendable { case outline, soft }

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

    @ViewBuilder
    private func standardBody(configuration: Configuration) -> some View {
        let active = selected || configuration.isPressed
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.sm), style: .continuous)
        configuration.label
            .font(theme.font(.callout, weight: .semibold))
            .foregroundStyle(active ? theme.colors.ink : theme.colors.inkSoft)
            .environment(\.lumenControlContentColor, active ? theme.colors.ink : theme.colors.inkSoft)
            .padding(.horizontal, LumenSpacing.md)
            .padding(.vertical, 7)
            .frame(minWidth: 36, minHeight: 36)
            .background(shape.fill(active ? theme.colors.brandSoft : .clear))
            .overlay(shape.strokeBorder(active ? theme.colors.brand.opacity(0.28) : .clear, lineWidth: 1))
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

    public init(_ label: String, selection: Binding<Set<String>>, items: [LumenSelectionCardOption]) {
        self.label = label; _selection = selection; self.items = items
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
                    LumenCheckbox(option.title, isChecked: Binding(
                        get: { selection.contains(option.id) },
                        set: { selection = lumenEverydaySelection(selection, id: option.id, selected: $0,
                                                                  enabled: isEnabled && !disabled && !option.isDisabled) }
                    ), description: option.description).disabled(option.isDisabled || disabled)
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
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            Text(verbatim: label).font(theme.font(.callout, weight: .semibold))
                .foregroundStyle(errorMessage == nil ? theme.colors.ink : theme.statusText(theme.colors.danger))
            LumenEverydayOptionLayout(orientation: orientation) {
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
            if let errorMessage { Text(verbatim: errorMessage).font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.statusText(theme.colors.danger)) }
        }
        .disabled(disabled).accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityHint(Text(verbatim: errorMessage ?? ""))
    }
}

private struct LumenEverydaySelectionCard<Addon: View>: View {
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
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.lg), style: .continuous)
        HStack(alignment: .top, spacing: LumenSpacing.sm) {
            // Card marks use the brand, as the web selection card's accent color does.
            if radio {
                LumenRadioIndicator(selected: selected, tint: theme.colors.brand)
            } else {
                LumenCheckIndicator(checked: selected, tint: theme.colors.brand)
            }
            if let icon { LumenIcon(icon, size: .sm, color: theme.colors.inkSoft) }
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(verbatim: label).font(theme.font(.callout, weight: .semibold)).foregroundStyle(theme.colors.ink)
                if let description { Text(verbatim: description).font(theme.font(.callout, weight: .regular)).foregroundStyle(theme.colors.inkSoft) }
                addon().font(theme.font(.caption, weight: .regular)).foregroundStyle(theme.colors.inkMuted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(LumenSpacing.lg).frame(minHeight: 44, alignment: .leading)
        .background(shape.fill(inactive || variant == .soft && !selected ? theme.colors.surfaceMuted : selected ? theme.colors.brandSoft : theme.colors.surface))
        .overlay(shape.strokeBorder(invalid ? theme.colors.danger : selected ? theme.colors.brand : theme.colors.line,
                                   lineWidth: selected ? 2 : 1))
        .opacity(inactive ? 0.6 : 1).contentShape(shape)
    }
}
#endif
