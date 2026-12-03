// cspell:words subheadline
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenToggle<Label: View>: View {
    @Binding private var isOn: Bool
    @Environment(\.lumenTheme) private var theme

    private let label: Label

    public init(
        isOn: Binding<Bool>,
        @ViewBuilder label: () -> Label
    ) {
        _isOn = isOn
        self.label = label()
    }

    public var body: some View {
        Toggle(isOn: $isOn) {
            label
        }
        .toggleStyle(.switch)
        .tint(theme.colors.brandSolid)
    }
}

public extension LumenToggle where Label == Text {
    init(_ title: LocalizedStringKey, isOn: Binding<Bool>) {
        self.init(isOn: isOn) {
            Text(title)
        }
    }
}

private struct LumenSettingsGroupKey: EnvironmentKey {
    static let defaultValue = false
}
private extension EnvironmentValues {
    var lumenSettingsGrouped: Bool {
        get { self[LumenSettingsGroupKey.self] }
        set { self[LumenSettingsGroupKey.self] = newValue }
    }
}

/// A framed group of settings rows with hairline separators and token radii.
public struct LumenSettingsGroup<Content: View>: View {
    private let content: Content

    public init(@ViewBuilder content: () -> Content) { self.content = content() }

    public var body: some View {
        VStack(spacing: 0) { content }
            .environment(\.lumenSettingsGrouped, true)
            .modifier(LumenPanelChrome(radius: .lg, usesCardBorder: true))
            .accessibilityElement(children: .contain)
    }
}

public struct LumenSettingsRow<Control: View>: View {
    @Environment(\.lumenTheme) private var theme
    @Environment(\.lumenSettingsGrouped) private var grouped
    @Environment(\.colorSchemeContrast) private var contrast

    private let control: Control
    private let description: LocalizedStringKey?
    private let icon: LumenIconSource?
    private let title: LocalizedStringKey

    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        systemName: String? = nil,
        @ViewBuilder control: () -> Control
    ) {
        self.init(title, description: description, source: systemName.map(LumenIconSource.system), control: control)
    }

    /// A settings row led by a decorative icon from the shared Lumen catalog.
    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        icon: LumenIconName,
        @ViewBuilder control: () -> Control
    ) {
        self.init(title, description: description, source: .catalog(icon), control: control)
    }

    private init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey?,
        source: LumenIconSource?,
        control: () -> Control
    ) {
        self.title = title
        self.description = description
        self.icon = source
        self.control = control()
    }

    // `.ui-settings-row`: a 15-point semibold ink label over a 13-point muted description, with
    // 0.75rem block padding inside a 3.5rem minimum height.
    public var body: some View {
        HStack(alignment: .center, spacing: LumenSpacing.lg) {
            if let icon {
                LumenIcon(icon, size: .sm, color: theme.colors.inkSoft)
            }

            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                Text(title)
                    .lumenFont(size: 15, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)

                if let description {
                    Text(description)
                        .lumenFont(size: 13, relativeTo: .footnote)
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            control
                .fixedSize(horizontal: true, vertical: false)
        }
        .padding(.vertical, LumenSpacing.md)
        .frame(minHeight: 56)
        .padding(.horizontal, grouped ? LumenSpacing.lg : 0)
        .overlay(alignment: .bottom) {
            if grouped { LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased)) }
        }
        .accessibilityElement(children: .contain)
    }
}

public enum LumenPickerStyle: Sendable {
    case automatic
    case menu
    case segmented
}

public struct LumenPicker<SelectionValue: Hashable, Content: View>: View {
    @Binding private var selection: SelectionValue
    @Environment(\.lumenTheme) private var theme

    private let content: Content
    private let currentValueLabel: AnyView?
    private let richLabel: AnyView?
    private let showsLabel: Bool
    private let style: LumenPickerStyle
    private let title: LocalizedStringKey

    public init(
        _ title: LocalizedStringKey,
        selection: Binding<SelectionValue>,
        style: LumenPickerStyle = .automatic,
        showsLabel: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        currentValueLabel = nil
        richLabel = nil
        _selection = selection
        self.style = style
        self.showsLabel = showsLabel
        self.content = content()
    }

    public init<Label: View, CurrentValueLabel: View>(
        selection: Binding<SelectionValue>,
        style: LumenPickerStyle = .automatic,
        @ViewBuilder label: () -> Label,
        @ViewBuilder currentValueLabel: () -> CurrentValueLabel,
        @ViewBuilder content: () -> Content
    ) {
        title = ""
        _selection = selection
        self.style = style
        showsLabel = true
        richLabel = AnyView(label())
        self.currentValueLabel = AnyView(currentValueLabel())
        self.content = content()
    }

    public var body: some View {
        styledPicker
            .tint(theme.colors.brandSolid)
    }

    @ViewBuilder
    private var styledPicker: some View {
        switch style {
        case .automatic:
            #if os(macOS)
            picker
            #else
            LumenPickerField { picker.pickerStyle(.menu).labelsHidden() }
            #endif
        case .menu:
            #if os(macOS)
            picker.pickerStyle(.menu)
            #else
            LumenPickerField { picker.pickerStyle(.menu).labelsHidden() }
            #endif
        case .segmented:
            picker.pickerStyle(.segmented)
        }
    }

    @ViewBuilder
    private var picker: some View {
        if #available(iOS 18, macOS 15, tvOS 18, watchOS 11, visionOS 2, *),
           let currentValueLabel {
            let picker = Picker(selection: $selection) {
                content
            } label: {
                if let richLabel { richLabel } else { Text(title) }
            } currentValueLabel: {
                currentValueLabel
            }

            if showsLabel { picker } else { picker.labelsHidden() }
        } else {
            let picker = Picker(selection: $selection) {
                content
            } label: {
                HStack(spacing: LumenSpacing.sm) {
                    if let richLabel { richLabel } else { Text(title) }
                    if let currentValueLabel { currentValueLabel }
                }
            }

            if showsLabel { picker } else { picker.labelsHidden() }
        }
    }
}

/// Field chrome around the native menu picker, so the trigger reads as a form field rather than a
/// tinted button. The system menu, its selected-value label and its accessibility stay native: the
/// picker's tagged content does not expose the selected option's label to draw a custom trigger.
/// macOS keeps its pop-up button, which is already a field-like native control.
private struct LumenPickerField<Content: View>: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    private let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: false, invalid: false,
                                              readOnly: false, disabled: !isEnabled)
        content
            .tint(chrome.foreground)
            .font(theme.font(.callout, weight: .regular))
            .padding(.horizontal, LumenSpacing.xs)
            .frame(maxWidth: .infinity, minHeight: LumenFieldMetrics.minHeight(.md, density: density), alignment: .leading)
            .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: theme.controlRadius))
    }
}

public struct LumenSliderConfiguration: Equatable, Sendable {
    public let bounds: ClosedRange<Double>
    public let step: Double?

    public static func resolve(
        bounds: ClosedRange<Double>,
        step: Double?
    ) -> LumenSliderConfiguration {
        let safeStep = step.flatMap { value in
            value.isFinite && value > 0 ? value : nil
        }

        return LumenSliderConfiguration(bounds: bounds, step: safeStep)
    }
}

public struct LumenSlider: View {
    @Binding private var value: Double
    @Environment(\.lumenTheme) private var theme

    private let configuration: LumenSliderConfiguration
    private let label: LocalizedStringKey
    private let onEditingChanged: (Bool) -> Void
    private let valueLabel: String?
    private let showsLabel: Bool

    public init(
        _ label: LocalizedStringKey,
        value: Binding<Double>,
        in bounds: ClosedRange<Double>,
        step: Double? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true
    ) {
        self.init(
            label,
            value: value,
            in: bounds,
            step: step,
            valueLabel: valueLabel,
            showsLabel: showsLabel,
            onEditingChanged: { _ in }
        )
    }

    public init(
        _ label: LocalizedStringKey,
        value: Binding<Double>,
        in bounds: ClosedRange<Double>,
        step: Double? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.label = label
        _value = value
        configuration = LumenSliderConfiguration.resolve(bounds: bounds, step: step)
        self.valueLabel = valueLabel
        self.showsLabel = showsLabel
        self.onEditingChanged = onEditingChanged
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if showsLabel {
                HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.md) {
                    Text(label)
                        .font(.callout.weight(.semibold))
                        .foregroundStyle(theme.colors.ink)

                    Spacer(minLength: LumenSpacing.md)

                    if let valueLabel {
                        Text(valueLabel)
                            .font(.caption.monospacedDigit())
                            .foregroundStyle(theme.colors.inkMuted)
                    }
                }
            }

            accessibleSlider
                .labelsHidden()
                .tint(theme.colors.brandSolid)
        }
    }

    @ViewBuilder
    private var accessibleSlider: some View {
        if let valueLabel {
            slider.accessibilityValue(Text(verbatim: valueLabel))
        } else {
            slider
        }
    }

    @ViewBuilder
    private var slider: some View {
        if let step = configuration.step {
            Slider(
                value: $value,
                in: configuration.bounds,
                step: step,
                onEditingChanged: onEditingChanged,
                label: { Text(label) }
            )
        } else {
            Slider(
                value: $value,
                in: configuration.bounds,
                onEditingChanged: onEditingChanged,
                label: { Text(label) }
            )
        }
    }
}

public struct LumenSearchField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool

    private let prompt: String
    private let clearLabel: String

    public init(_ prompt: String = "Search", text: Binding<String>) {
        self.init(prompt, text: text, clearLabel: "Clear search")
    }

    public init(_ prompt: String = "Search", text: Binding<String>, clearLabel: String) {
        self.prompt = prompt
        self.clearLabel = clearLabel
        _text = text
    }

    public var body: some View {
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: focused, invalid: false,
                                              readOnly: false, disabled: !isEnabled)
        let metrics = LumenSearchFieldMetrics.resolve(fieldHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight)

        // The command palette's search glyph leads, and a ghost x clears the query, as on Compose.
        HStack(spacing: LumenSpacing.sm) {
            LumenGlyph(.search, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                       color: theme.colors.inkMuted)

            TextField(prompt, text: $text)
                .textFieldStyle(.plain)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(chrome.foreground)
                .focused($focused)

            if !text.isEmpty {
                LumenGhostIconButton(icon: .x, label: clearLabel, visualSize: metrics.clearVisualSize) {
                    text = ""
                }
                // The 44-point hit target overhangs a compact field instead of making it taller.
                .padding(.vertical, -metrics.clearOverhang)
            }
        }
        .frame(minHeight: metrics.fieldHeight)
        .padding(.leading, LumenSpacing.md)
        .padding(.trailing, text.isEmpty ? LumenSpacing.md : 0)
        .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: theme.controlRadius))
    }
}

/// Search field geometry: the clear button's pressed square keeps a `LumenSpacing.xs` inset inside
/// the field, and its hit target overhangs fields shorter than 44 points.
struct LumenSearchFieldMetrics: Equatable, Sendable {
    let fieldHeight: CGFloat
    let clearVisualSize: CGFloat
    let clearOverhang: CGFloat

    static func resolve(fieldHeight: CGFloat) -> Self {
        Self(fieldHeight: fieldHeight,
             clearVisualSize: min(LumenQuietControlMetrics.ghostIconSize, fieldHeight - 2 * LumenSpacing.xs),
             clearOverhang: max(0, LumenQuietControlMetrics.hitTarget - fieldHeight) / 2)
    }
}
#endif
