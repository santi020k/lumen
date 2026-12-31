// cspell:words subheadline
#if os(iOS) || os(macOS) || os(visionOS) || os(watchOS)
import SwiftUI
#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

public struct LumenToggle<Label: View>: View {
    @Binding private var isOn: Bool

    private let label: Label
    private let appearance: LumenToggleAppearance?

    public init(
        isOn: Binding<Bool>,
        @ViewBuilder label: () -> Label
    ) {
        self.init(isOn: isOn, appearance: nil, label: label)
    }

    /// `appearance` nil keeps the standard switch.
    public init(
        isOn: Binding<Bool>,
        appearance: LumenToggleAppearance?,
        @ViewBuilder label: () -> Label
    ) {
        _isOn = isOn
        self.appearance = appearance
        self.label = label()
    }

    public var body: some View {
        Toggle(isOn: $isOn) {
            label
        }
        .toggleStyle(LumenSwitchToggleStyle(appearance: appearance))
    }
}

public extension LumenToggle where Label == Text {
    init(_ title: LocalizedStringKey, isOn: Binding<Bool>) {
        self.init(title, isOn: isOn, appearance: nil)
    }

    init(_ title: LocalizedStringKey, isOn: Binding<Bool>, appearance: LumenToggleAppearance?) {
        self.init(isOn: isOn, appearance: appearance) {
            Text(title)
        }
    }

    init(_ title: LumenTextContent, isOn: Binding<Bool>) {
        self.init(title, isOn: isOn, appearance: nil)
    }

    init(_ title: LumenTextContent, isOn: Binding<Bool>, appearance: LumenToggleAppearance?) {
        self.init(isOn: isOn, appearance: appearance) { title.text }
    }
}

/// Switch geometry: the web `.ui-switch` proportions (a 1rem knob in a 2.5rem × 1.4rem track) at the
/// 44-point touch width. The knob always sits inside the track.
enum LumenSwitchMetrics {
    static let trackWidth: CGFloat = 44
    static let trackHeight: CGFloat = 26
    static let knobSize: CGFloat = 20
    /// The knob's inset from the track's outer edge.
    static let knobInset: CGFloat = (trackHeight - knobSize) / 2
    /// How far the knob slides between off and on.
    static let travel: CGFloat = trackWidth - knobSize - 2 * knobInset
    static let labelSpacing: CGFloat = LumenSpacing.md

    /// Track and knob sizes per appearance. Compact follows the web's 2rem × 1.125rem small switch.
    struct Size: Equatable {
        let trackWidth: CGFloat
        let trackHeight: CGFloat
        let knobSize: CGFloat
        var knobInset: CGFloat { (trackHeight - knobSize) / 2 }

        static func resolve(_ appearance: LumenToggleAppearance?) -> Self {
            appearance == .compact
                ? Self(trackWidth: 34, trackHeight: 20, knobSize: 14)
                : Self(trackWidth: LumenSwitchMetrics.trackWidth, trackHeight: LumenSwitchMetrics.trackHeight,
                       knobSize: LumenSwitchMetrics.knobSize)
        }
    }
}

/// Switch colors from the web `.ui-switch`. A checked switch fills its track with brand-solid and
/// carries an on-brand knob, so the knob stays visible in dark mode where brand-solid is near white.
/// An unchecked switch rests on surface-strong with its edge and knob in muted ink, so both stand out
/// at 3:1 or more in every theme (WCAG 1.4.11); named themes also raise the knob. A theme's brand
/// gradient fills the checked track edge to edge.
struct LumenSwitchPalette: Equatable {
    let track: Color
    let border: Color
    let knob: Color
    let knobShadow: LumenResolvedShadow?
    var gradient: LumenResolvedBrandGradient? = nil

    static func resolve(theme: LumenTheme, isOn: Bool) -> Self {
        let colors = theme.colors
        if isOn {
            let gradient = theme.brandGradient
            return Self(track: colors.brandSolid, border: gradient == nil ? colors.brandSolid : .clear,
                        knob: colors.onBrand, knobShadow: nil, gradient: gradient)
        }
        return Self(track: colors.surfaceStrong, border: colors.inkMuted, knob: colors.inkMuted,
                    knobShadow: theme.usesDefaultActionTreatment ? nil : theme.depthShadow(.sm))
    }
}

/// The Lumen switch: a token-colored track drawn by Lumen, so the knob color follows the theme
/// instead of the system's white knob. The whole row toggles, and assistive technologies get the
/// native switch through the accessibility representation.
struct LumenSwitchToggleStyle: ToggleStyle {
    var appearance: LumenToggleAppearance? = nil

    func makeBody(configuration: Configuration) -> some View {
        LumenSwitchToggleBody(configuration: configuration, appearance: appearance)
    }
}

/// Whether a switch draws its label beside the track. `labelsHidden()` hides it, and a settings row
/// hides it by default because the row title is the visible label; an explicit
/// `labelsVisibility(.visible)` keeps it. A hidden label still names the switch for assistive
/// technologies.
enum LumenSwitchLabelVisibility {
    static func showsLabel(_ visibility: Visibility, inSettingsRow: Bool) -> Bool {
        switch visibility {
        case .hidden: false
        case .visible: true
        default: !inSettingsRow
        }
    }
}

private struct LumenSwitchToggleBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenSettingsRowControl) private var inSettingsRow
    let configuration: ToggleStyleConfiguration
    var appearance: LumenToggleAppearance? = nil

    var body: some View {
        // `labelsHidden()` sets `labelsVisibility`; earlier systems cannot read it, so only the
        // settings-row default applies there.
        if #available(iOS 18, macOS 15, visionOS 2, watchOS 11, *) {
            LumenLabelsVisibilityReader { visibility in
                switchButton(showsLabel: LumenSwitchLabelVisibility.showsLabel(visibility, inSettingsRow: inSettingsRow))
            }
        } else {
            switchButton(showsLabel: LumenSwitchLabelVisibility.showsLabel(.automatic, inSettingsRow: inSettingsRow))
        }
    }

    private func switchButton(showsLabel: Bool) -> some View {
        Button { configuration.isOn.toggle() } label: {
            LumenSwitchRowLayout(spacing: LumenSwitchMetrics.labelSpacing) {
                if showsLabel { configuration.label }
                LumenSwitchTrack(isOn: configuration.isOn, appearance: appearance)
            }
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
        }
        .buttonStyle(LumenSwitchButtonStyle())
        .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
        .accessibilityRepresentation {
            Toggle(isOn: configuration.$isOn) { configuration.label }
                .toggleStyle(.switch)
        }
    }
}

@available(iOS 18, macOS 15, visionOS 2, watchOS 11, *)
private struct LumenLabelsVisibilityReader<Content: View>: View {
    @Environment(\.labelsVisibility) private var visibility
    @ViewBuilder let content: (Visibility) -> Content

    var body: some View { content(visibility) }
}

/// The row press keeps the switch's own look; the track animates the change instead.
private struct LumenSwitchButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
    }
}

/// The decorative track and knob. The knob slides to the trailing edge when checked, so it
/// mirrors in right-to-left layouts.
struct LumenSwitchTrack: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenTheme) private var theme
    let isOn: Bool
    var appearance: LumenToggleAppearance? = nil

    var body: some View {
        let palette = LumenSwitchPalette.resolve(theme: theme, isOn: isOn)
        let size = LumenSwitchMetrics.Size.resolve(appearance)
        ZStack(alignment: isOn ? .trailing : .leading) {
            LumenBrandFill(shape: Capsule(), solid: palette.track, gradient: palette.gradient)
            Capsule().strokeBorder(palette.border, lineWidth: theme.controlBorderWidth)
            Circle()
                .fill(palette.knob)
                .frame(width: size.knobSize, height: size.knobSize)
                .overlay {
                    if appearance == .icon {
                        // The knob mark draws in the track color, so it reads on either knob.
                        LumenGlyph(isOn ? .check : .x, size: 12, relativeTo: .callout, color: palette.track)
                    }
                }
                .lumenShadow(palette.knobShadow)
                .padding(.horizontal, size.knobInset)
        }
        .frame(width: size.trackWidth, height: size.trackHeight)
        .animation(reduceMotion ? nil : LumenMotion.bouncySpring.animation, value: isOn)
        .accessibilityHidden(true)
    }
}

/// A label at the leading edge and the switch track at the trailing edge, filling the offered width.
/// A hidden or empty label leaves the track alone.
struct LumenSwitchRowLayout: Layout {
    let spacing: CGFloat

    /// A finite offered width is filled; otherwise the row hugs its label and track.
    static func rowWidth(proposed: CGFloat?, label: CGFloat, track: CGFloat, spacing: CGFloat) -> CGFloat {
        guard label > 0 else { return track }
        if let proposed, proposed.isFinite { return max(proposed, track) }
        return label + spacing + track
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let track = subviews.last else { return .zero }
        let trackSize = track.sizeThatFits(.unspecified)
        guard subviews.count > 1, let label = subviews.first else { return trackSize }
        let ideal = label.sizeThatFits(.unspecified)
        let width = Self.rowWidth(proposed: proposal.width, label: ideal.width, track: trackSize.width, spacing: spacing)
        guard ideal.width > 0 else { return trackSize }
        let labelSize = label.sizeThatFits(ProposedViewSize(width: max(0, width - spacing - trackSize.width), height: nil))
        return CGSize(width: width, height: max(labelSize.height, trackSize.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let track = subviews.last else { return }
        let trackSize = track.sizeThatFits(.unspecified)
        track.place(at: CGPoint(x: bounds.maxX, y: bounds.midY), anchor: .trailing, proposal: ProposedViewSize(trackSize))
        guard subviews.count > 1, let label = subviews.first else { return }
        label.place(at: CGPoint(x: bounds.minX, y: bounds.midY), anchor: .leading,
                    proposal: ProposedViewSize(width: max(0, bounds.width - spacing - trackSize.width), height: nil))
    }
}

private struct LumenSettingsGroupKey: EnvironmentKey {
    static let defaultValue = false
}
private struct LumenSettingsRowControlKey: EnvironmentKey {
    static let defaultValue = false
}
private extension EnvironmentValues {
    var lumenSettingsGrouped: Bool {
        get { self[LumenSettingsGroupKey.self] }
        set { self[LumenSettingsGroupKey.self] = newValue }
    }

    /// True inside a settings row's control slot, where the row title labels the control.
    var lumenSettingsRowControl: Bool {
        get { self[LumenSettingsRowControlKey.self] }
        set { self[LumenSettingsRowControlKey.self] = newValue }
    }
}

/// A scrollable screen with a readable content width. The app supplies its navigation container.
public struct LumenScreen<Content: View>: View {
    private let content: Content
    private let maxWidth: CGFloat

    public init(maxWidth: CGFloat = 720, @ViewBuilder content: () -> Content) {
        self.maxWidth = maxWidth.isFinite && maxWidth > 0 ? maxWidth : 720
        self.content = content()
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: LumenSpacing.xl) { content }
                .frame(maxWidth: maxWidth, alignment: .leading)
                #if os(watchOS)
                .padding(LumenSpacing.xs)
                #else
                .padding(LumenSpacing.lg)
                #endif
                .frame(maxWidth: .infinity)
        }
    }
}

/// An open section header above one Lumen settings group, with an optional muted note below.
public struct LumenSettingsSection<Rows: View>: View {
    private let description: LocalizedStringKey?
    private let footer: LocalizedStringKey?
    private let rows: Rows
    private let title: LocalizedStringKey

    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        footer: LocalizedStringKey? = nil,
        @ViewBuilder rows: () -> Rows
    ) {
        self.title = title
        self.description = description
        self.footer = footer
        self.rows = rows()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenSectionHeader(title, subtitle: description)
            LumenSettingsGroup { rows }
            if let footer {
                LumenText(footer, variant: .caption, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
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

    private let action: (() -> Void)?
    private let control: Control
    private let description: LocalizedStringKey?
    private let icon: LumenIconSource?
    private let title: LocalizedStringKey

    /// A settings row with a trailing control. With `action`, the whole row becomes one navigation
    /// button with a trailing chevron, and `control` shows a passive value such as the current choice.
    public init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        systemName: String? = nil,
        action: (() -> Void)? = nil,
        @ViewBuilder control: () -> Control
    ) {
        self.init(title, description: description, source: systemName.map(LumenIconSource.system), action: action,
                  control: control)
    }

    package init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey?,
        source: LumenIconSource?,
        action: (() -> Void)?,
        control: () -> Control
    ) {
        self.title = title
        self.description = description
        self.icon = source
        self.action = action
        self.control = control()
    }

    public var body: some View {
        if let action {
            Button(action: action) { row(navigates: true) }
                .buttonStyle(LumenSettingsRowButtonStyle())
        } else {
            row(navigates: false)
                .accessibilityElement(children: .contain)
        }
    }

    // `.ui-settings-row`: a 15-point semibold ink label over a 13-point muted description, with
    // 0.75rem block padding inside a 3.5rem minimum height.
    fileprivate func row(navigates: Bool) -> some View {
        #if os(watchOS)
        let layout = navigates
            ? AnyLayout(HStackLayout(spacing: LumenSpacing.sm))
            : AnyLayout(VStackLayout(alignment: .leading, spacing: LumenSpacing.xs))
        let inset = LumenSpacing.sm
        #else
        let layout = AnyLayout(HStackLayout(spacing: LumenSpacing.lg))
        let inset = LumenSpacing.lg
        #endif
        return layout {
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
                #if !os(watchOS)
                .fixedSize(horizontal: true, vertical: false)
                #endif
                .environment(\.lumenSettingsRowControl, true)

            if navigates {
                LumenGlyph(LumenSettingsRowMetrics.navigationIcon, size: LumenSettingsRowMetrics.navigationIconSize,
                           relativeTo: .subheadline, color: theme.colors.inkMuted, mirrorsInRightToLeft: true)
            }
        }
        .padding(.vertical, LumenSpacing.md)
        .frame(minHeight: LumenSettingsRowMetrics.minHeight)
        .padding(.horizontal, grouped ? inset : 0)
        .contentShape(Rectangle())
        .overlay(alignment: .bottom) {
            if grouped { LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased)) }
        }
    }
}

public extension LumenSettingsRow where Control == EmptyView {
    /// A navigation row: the whole row is one button with a trailing chevron.
    init(
        _ title: LocalizedStringKey,
        description: LocalizedStringKey? = nil,
        systemName: String? = nil,
        action: @escaping () -> Void
    ) {
        self.init(title, description: description, systemName: systemName, action: action) { EmptyView() }
    }
}

/// An external settings destination with one native link and one accessible name.
public struct LumenSettingsLink: View {
    private let title: LocalizedStringKey
    private let description: LocalizedStringKey?
    private let destination: URL

    public init(_ title: LocalizedStringKey, description: LocalizedStringKey? = nil, destination: URL) {
        self.title = title
        self.description = description
        self.destination = destination
    }

    public var body: some View {
        Link(destination: destination) {
            LumenSettingsRow(title, description: description) {
                Image(systemName: "arrow.up.right").accessibilityHidden(true)
            }.row(navigates: false)
        }
        .buttonStyle(LumenSettingsRowButtonStyle())
    }
}

/// Push a settings destination inside the app's NavigationStack.
public struct LumenSettingsNavigationLink<Destination: View>: View {
    private let title: LocalizedStringKey
    private let description: LocalizedStringKey?
    private let destination: () -> Destination

    public init(_ title: LocalizedStringKey, description: LocalizedStringKey? = nil,
                @ViewBuilder destination: @escaping () -> Destination) {
        self.title = title
        self.description = description
        self.destination = destination
    }

    public var body: some View {
        NavigationLink(destination: destination) {
            LumenSettingsRow(title, description: description) { EmptyView() }.row(navigates: true)
        }
        .buttonStyle(LumenSettingsRowButtonStyle())
    }
}

/// Settings row geometry and the navigation indicator shared with Compose and React Native.
enum LumenSettingsRowMetrics {
    /// `3.5rem`.
    static let minHeight: CGFloat = 56
    /// The trailing indicator of a row that navigates; it mirrors in right-to-left layouts.
    static let navigationIcon = LumenIconSource.chevronRight
    static let navigationIconSize: CGFloat = 16
}

/// A navigation row press: a muted fill across the row while pressed or hovered, as quiet list rows use.
private struct LumenSettingsRowButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenSettingsRowButtonBody(configuration: configuration)
    }
}

private struct LumenSettingsRowButtonBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let highlighted = isEnabled && (configuration.isPressed || hovering)
        configuration.label
            .background(LumenRowFill.resolve(theme: theme, selected: false, highlighted: highlighted))
            .opacity(isEnabled ? 1 : LumenControlMetrics.disabledOpacity)
            .lumenHover($hovering)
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
        #if os(watchOS)
        // SwiftUI has no menu or segmented picker on watchOS. The system picker
        // retains the tagged choices, label and Digital Crown interaction.
        picker
        #else
        switch style {
        case .automatic:
            #if os(macOS)
            picker
            #else
            menuField
            #endif
        case .menu:
            #if os(macOS)
            picker.pickerStyle(.menu)
            #else
            menuField
            #endif
        case .segmented:
            picker.pickerStyle(.segmented)
        }
        #endif
    }

    #if !os(watchOS) && !os(macOS)
    private var menuField: some View {
        LumenPickerField {
            // The title-only field shows the selected option. A custom label can
            // carry an icon or swatch the host expects to remain visible.
            if richLabel != nil { picker.pickerStyle(.menu) }
            else { picker.pickerStyle(.menu).labelsHidden() }
        }
    }
    #endif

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
        let state = LumenFieldState(disabled: !isEnabled)
        content
            .tint(state.foreground(theme))
            .font(theme.font(.callout, weight: .regular))
            .frame(maxWidth: .infinity, alignment: .leading)
            .modifier(LumenFieldValueInset())
            // The system menu button pads its own label.
            .modifier(LumenFieldFrame(state, minHeight: LumenFieldMetrics.minHeight(.md, density: density),
                                      horizontalPadding: LumenSpacing.xs))
            .modifier(LumenFieldCell())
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

/// Keep the user's numeric type and SwiftUI transaction at the binding boundary.
func lumenSliderBinding<Value: BinaryFloatingPoint & Sendable>(_ source: Binding<Value>) -> Binding<Double> {
    Binding(get: { Double(source.wrappedValue) }, set: { next, transaction in
        let converted = Value(next)
        guard converted.isFinite, converted != source.wrappedValue else { return }
        source.transaction(transaction).wrappedValue = converted
    })
}

/// Widening a Float step such as 0.1 can turn ten reachable intervals into 9.99999985.
/// Snap only whole intervals within the precision of the original binding.
func lumenSliderStep<Value: BinaryFloatingPoint>(_ step: Value, in bounds: ClosedRange<Value>) -> Double {
    let span = Double(bounds.upperBound) - Double(bounds.lowerBound)
    let step = Double(step)
    guard step.isFinite, step > 0, span.isFinite, span > 0 else { return step }
    let intervals = span / step
    let nearest = intervals.rounded()
    guard intervals.isFinite, nearest >= 1,
          abs(intervals - nearest) <= Double(Value.ulpOfOne) * nearest else { return step }
    return span / nearest
}

public struct LumenSlider: View {
    @Binding private var value: Double
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme

    private let configuration: LumenSliderConfiguration
    private let label: LocalizedStringKey
    private let onEditingChanged: (Bool) -> Void
    private let valueLabel: String?
    private let showsLabel: Bool
    private let tone: LumenMetricTone
    private var customActiveColor: Color?
    private var neutral: Double?
    private var resetEnabled = false
    private var resetTarget: Double?
    private var resetLabel: LocalizedStringKey = "Reset"
    private var hapticDetentValues: [Double]?
    private var editingCompleted: ((Double, Double) -> Void)?
    private let appearance: LumenSliderAppearance?
    @State private var session = LumenSliderEditSession()

    /// Accepts Float and CGFloat bindings without requiring a second piece of view state.
    public init<Value: BinaryFloatingPoint & Sendable>(
        _ label: LocalizedStringKey,
        value: Binding<Value>,
        in bounds: ClosedRange<Value>,
        step: Value? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone = .brand,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: value, in: bounds, step: step, valueLabel: valueLabel, showsLabel: showsLabel,
                  tone: tone, appearance: nil, onEditingChanged: onEditingChanged)
    }

    /// Accepts Float and CGFloat bindings without requiring a second piece of view state.
    /// `appearance` nil keeps the default track, which ticks steps as `stepped` does.
    public init<Value: BinaryFloatingPoint & Sendable>(
        _ label: LocalizedStringKey,
        value: Binding<Value>,
        in bounds: ClosedRange<Value>,
        step: Value? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone = .brand,
        appearance: LumenSliderAppearance?,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: lumenSliderBinding(value), in: Double(bounds.lowerBound)...Double(bounds.upperBound),
                  step: step.map { lumenSliderStep($0, in: bounds) }, valueLabel: valueLabel, showsLabel: showsLabel, tone: tone,
                  appearance: appearance, onEditingChanged: onEditingChanged)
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
        self.init(label, value: value, in: bounds, step: step, valueLabel: valueLabel,
                  showsLabel: showsLabel, tone: .brand, appearance: nil, onEditingChanged: onEditingChanged)
    }

    public init(
        _ label: LocalizedStringKey,
        value: Binding<Double>,
        in bounds: ClosedRange<Double>,
        step: Double? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        appearance: LumenSliderAppearance?,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: value, in: bounds, step: step, valueLabel: valueLabel,
                  showsLabel: showsLabel, tone: .brand, appearance: appearance, onEditingChanged: onEditingChanged)
    }

    /// Colors the active track and thumb. Include the meaning of the tone in valueLabel.
    public init(
        _ label: LocalizedStringKey,
        value: Binding<Double>,
        in bounds: ClosedRange<Double>,
        step: Double? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: value, in: bounds, step: step, valueLabel: valueLabel,
                  showsLabel: showsLabel, tone: tone, appearance: nil, onEditingChanged: onEditingChanged)
    }

    /// Colors the active track and thumb. Include the meaning of the tone in valueLabel.
    public init(
        _ label: LocalizedStringKey,
        value: Binding<Double>,
        in bounds: ClosedRange<Double>,
        step: Double? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone,
        appearance: LumenSliderAppearance?,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.label = label
        _value = value
        configuration = LumenSliderConfiguration.resolve(bounds: bounds, step: step)
        self.valueLabel = valueLabel
        self.showsLabel = showsLabel
        self.tone = tone
        self.appearance = appearance
        self.onEditingChanged = onEditingChanged
    }

    /// Override the enabled thumb and track. Keep the meaning in valueLabel.
    public init<Value: BinaryFloatingPoint & Sendable>(
        _ label: LocalizedStringKey,
        value: Binding<Value>,
        in bounds: ClosedRange<Value>,
        step: Value? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone = .brand,
        activeColor: Color?,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: value, in: bounds, step: step, valueLabel: valueLabel, showsLabel: showsLabel,
                  tone: tone, activeColor: activeColor, appearance: nil, onEditingChanged: onEditingChanged)
    }

    /// Override the enabled thumb and track. Keep the meaning in valueLabel.
    public init<Value: BinaryFloatingPoint & Sendable>(
        _ label: LocalizedStringKey,
        value: Binding<Value>,
        in bounds: ClosedRange<Value>,
        step: Value? = nil,
        valueLabel: String? = nil,
        showsLabel: Bool = true,
        tone: LumenMetricTone = .brand,
        activeColor: Color?,
        appearance: LumenSliderAppearance?,
        onEditingChanged: @escaping (Bool) -> Void = { _ in }
    ) {
        self.init(label, value: lumenSliderBinding(value), in: Double(bounds.lowerBound)...Double(bounds.upperBound),
                  step: step.map { lumenSliderStep($0, in: bounds) }, valueLabel: valueLabel, showsLabel: showsLabel, tone: tone,
                  appearance: appearance, onEditingChanged: onEditingChanged)
        customActiveColor = activeColor
    }

    /// Marks `value` on the drawn track and fills the active segment from it, for signed adjustments
    /// such as exposure. Pass nil or a value outside the bounds to keep the plain track.
    public func neutralValue(_ value: Double?) -> LumenSlider {
        var copy = self
        copy.neutral = value
        return copy
    }

    /// A double tap on the drawn track and an accessibility action named `label` return the value to
    /// `value`, else the neutral value, else the lower bound. While resettable, a single tap no longer
    /// jumps the thumb, so an accidental touch can't lose a precise value; drags still adjust it.
    public func resettable(to value: Double? = nil, label: LocalizedStringKey = "Reset") -> LumenSlider {
        var copy = self
        copy.resetEnabled = true
        copy.resetTarget = value
        copy.resetLabel = label
        return copy
    }

    /// Opt-in detents: a selection haptic plays when a drag reaches or crosses one, and continuous
    /// sliders settle on a detent within one percent of the range. An empty list uses the neutral value.
    public func hapticDetents(_ values: [Double] = []) -> LumenSlider {
        var copy = self
        copy.hapticDetentValues = values
        return copy
    }

    /// Called once per drag, tap, key press, reset or assistive adjustment that changed the value, with
    /// the value before it began and the final value. Register one undo entry here.
    public func onEditingCompleted(_ action: @escaping (_ initial: Double, _ final: Double) -> Void) -> LumenSlider {
        var copy = self
        copy.editingCompleted = action
        return copy
    }

    /// The value a slider with these bounds and step draws its thumb at. Format `valueLabel` from it
    /// so the label snaps with the thumb when the bound value sits between steps.
    public static func displayedValue(_ value: Double, in bounds: ClosedRange<Double>, step: Double? = nil) -> Double {
        let configuration = LumenSliderConfiguration.resolve(bounds: bounds, step: step)
        return LumenSliderMetrics.displayedValue(value, in: configuration.bounds, step: configuration.step)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            if showsLabel {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.md) {
                        Text(label).lumenFieldLabel()
                        Spacer(minLength: LumenSpacing.md)
                        formattedValue
                    }
                    VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                        Text(label).lumenFieldLabel()
                        formattedValue
                    }
                }
            }

            sliderControl
                .modifier(LumenSliderResetAction(label: resetLabel, action: accessibilityResetAction))

            if LumenSliderMetrics.showsBoundLabels(appearance) {
                // The slider already speaks its value, so the bound labels are decoration.
                HStack {
                    Text(configuration.bounds.lowerBound, format: .number)
                    Spacer(minLength: LumenSpacing.md)
                    Text(configuration.bounds.upperBound, format: .number)
                }
                .font(.caption.monospacedDigit())
                .foregroundStyle(theme.colors.inkMuted)
                .accessibilityHidden(true)
            }
        }
    }

    /// Every set that happens outside a bracketed edit, such as a VoiceOver increment, completes on its own.
    private var trackedValue: Binding<Double> {
        guard let editingCompleted else { return $value }
        let source = $value
        let session = session
        return Binding(get: { source.wrappedValue }, set: { next, transaction in
            let previous = source.wrappedValue
            source.transaction(transaction).wrappedValue = next
            let current = source.wrappedValue
            if !session.isEditing, previous != current { editingCompleted(previous, current) }
        })
    }

    private func editingChanged(_ editing: Bool) {
        if editing {
            session.begin(at: value)
        } else if let change = session.end(at: value) {
            editingCompleted?(change.initial, change.final)
        }
        onEditingChanged(editing)
    }

    private func reset() {
        let target = LumenSliderMetrics.resetValue(explicit: resetTarget, neutral: neutral, bounds: configuration.bounds)
        guard isEnabled, target != value else { return }
        editingChanged(true)
        value = target
        editingChanged(false)
    }

    /// The double-tap reset for the drawn track, or nil when the slider isn't resettable.
    private var resetAction: (() -> Void)? {
        guard resetEnabled else { return nil }
        let action: () -> Void = { self.reset() }
        return action
    }

    /// The named accessibility reset, offered only while the slider is resettable and enabled.
    private var accessibilityResetAction: (() -> Void)? {
        guard isEnabled else { return nil }
        return resetAction
    }

    private var detents: [Double] {
        guard let hapticDetentValues else { return [] }
        let values = hapticDetentValues.isEmpty ? [neutral].compactMap { $0 } : hapticDetentValues
        return LumenSliderMetrics.detents(values, in: configuration.bounds)
    }

    @ViewBuilder
    private var formattedValue: some View {
        if let valueLabel {
            Text(verbatim: valueLabel)
                .font(.caption.monospacedDigit())
                .foregroundStyle(theme.colors.inkMuted)
        }
    }

    private var activeColor: Color {
        LumenSliderMetrics.activeColor(theme: theme, tone: tone, enabled: isEnabled, overrideColor: customActiveColor)
    }

    @ViewBuilder
    private var sliderControl: some View {
        #if os(watchOS)
        accessibleSlider.labelsHidden().tint(activeColor)
        #elseif os(iOS)
        if #available(iOS 17, *) {
            drawnSlider
        } else {
            // Custom keyboard focus requires iOS 17. Retain the native interaction on iOS 16.
            accessibleSlider.labelsHidden().tint(activeColor)
                .frame(minHeight: LumenQuietControlMetrics.hitTarget)
        }
        #else
        drawnSlider
        #endif
    }

    #if !os(watchOS)
    private var drawnSlider: some View {
        // The representation supplies accessibility elements only; the drawn control owns keyboard input.
        LumenSliderTrack(value: trackedValue, configuration: configuration, active: activeColor, neutral: neutral,
                         detents: detents, onReset: resetAction,
                         showsTicks: LumenSliderMetrics.showsTicks(appearance), onEditingChanged: editingChanged)
            .accessibilityRepresentation { accessibleSlider }
    }
    #endif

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
                value: trackedValue,
                in: configuration.bounds,
                step: step,
                onEditingChanged: editingChanged,
                label: { Text(label) }
            )
        } else {
            Slider(
                value: trackedValue,
                in: configuration.bounds,
                onEditingChanged: editingChanged,
                label: { Text(label) }
            )
        }
    }
}

/// Groups one drag, tap, key press or reset into a single change, so hosts can register one undo entry.
final class LumenSliderEditSession {
    private(set) var initial: Double?

    var isEditing: Bool { initial != nil }

    /// Records the value before the first change; nested begins keep the earliest value.
    func begin(at value: Double) {
        if initial == nil { initial = value }
    }

    /// Closes the session and returns the change, or nil when the value ended where it began.
    func end(at value: Double) -> (initial: Double, final: Double)? {
        guard let start = initial else { return nil }
        initial = nil
        return start == value ? nil : (start, value)
    }
}

/// Exposes the reset as a named accessibility action, so VoiceOver and Switch Control reach it.
private struct LumenSliderResetAction: ViewModifier {
    let label: LocalizedStringKey
    let action: (() -> Void)?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let action {
            content.accessibilityAction(named: Text(label), action)
        } else {
            content
        }
    }
}

/// Slider geometry and the step-tick rule shared with Compose and React Native: a thin
/// surface-strong track with a colored segment up to a matching thumb in a surface ring. Steps draw small
/// ticks on the track itself, only when the slider has 10 or fewer of them.
enum LumenSliderMetrics {
    static let trackHeight: CGFloat = 4
    static let thumbSize: CGFloat = 20
    /// The surface ring around the disc of the thumb.
    static let thumbRing: CGFloat = 2
    static let tickSize: CGFloat = 2
    static let maxTickedIntervals = 10
    /// Ticks over the active segment use the surface at this opacity. The rest use muted ink.
    static let activeTickOpacity = 0.72
    /// Movement before a drag commits to an axis, so vertical swipes keep scrolling the page.
    static let dragSlop: CGFloat = 6
    /// The neutral marker: a short ink-soft bar across the track.
    static let neutralMarkerWidth: CGFloat = 2
    static let neutralMarkerHeight: CGFloat = 12
    /// Continuous drags settle on a detent within this fraction of the range.
    static let detentSnapFraction = 0.01

    /// The track fraction of a neutral value, or nil when it is missing, non-finite or out of bounds.
    static func neutralFraction(_ neutral: Double?, in bounds: ClosedRange<Double>) -> Double? {
        let span = bounds.upperBound - bounds.lowerBound
        guard let neutral, neutral.isFinite, span.isFinite, span > 0, bounds.contains(neutral) else { return nil }
        return fraction(of: neutral, in: bounds)
    }

    /// The filled part of the track: from the neutral fraction, else the start, to the value.
    static func activeSpan(fraction: Double, neutral: Double?) -> ClosedRange<Double> {
        let origin = neutral ?? 0
        return min(origin, fraction)...max(origin, fraction)
    }

    /// Finite, in-bounds, unique detents in ascending order.
    static func detents(_ values: [Double], in bounds: ClosedRange<Double>) -> [Double] {
        Array(Set(values.filter { $0.isFinite && bounds.contains($0) })).sorted()
    }

    /// The detent a move from `previous` to `next` reaches or crosses. Leaving a detent does not count.
    static func crossedDetent(from previous: Double, to next: Double, detents: [Double]) -> Double? {
        guard previous != next, previous.isFinite, next.isFinite else { return nil }
        let low = min(previous, next), high = max(previous, next)
        return detents.first { $0 != previous && $0 >= low && $0 <= high }
    }

    /// Continuous values within `detentSnapFraction` of the range settle on the nearest detent.
    /// Stepped sliders keep their steps.
    static func snapped(_ value: Double, to detents: [Double], in bounds: ClosedRange<Double>, step: Double?) -> Double {
        let span = bounds.upperBound - bounds.lowerBound
        guard step == nil, value.isFinite, span.isFinite, span > 0,
              let nearest = detents.min(by: { abs($0 - value) < abs($1 - value) }),
              abs(nearest - value) <= span * detentSnapFraction else { return value }
        return nearest
    }

    /// The reset target: the explicit value, else the neutral value, else the lower bound, clamped.
    static func resetValue(explicit: Double?, neutral: Double?, bounds: ClosedRange<Double>) -> Double {
        let candidate = [explicit, neutral].compactMap { $0 }.first { $0.isFinite } ?? bounds.lowerBound
        return min(bounds.upperBound, max(bounds.lowerBound, candidate))
    }

    static func activeColor(theme: LumenTheme, tone: LumenMetricTone, enabled: Bool, overrideColor: Color? = nil) -> Color {
        enabled ? (overrideColor ?? metricColor(tone, theme: theme)) : theme.colors.inkMuted
    }

    /// The whole steps that fit the span, ignoring floating-point noise such as `0.3 / 0.1`.
    static func wholeIntervals(span: Double, step: Double) -> Double {
        let intervals = span / step
        let nearest = intervals.rounded()
        return abs(intervals - nearest) <= 1e-9 * max(1, nearest) ? nearest : intervals.rounded(.down)
    }

    /// Whether the drawn track shows step ticks. `continuous` hides them even when the value snaps
    /// to steps; nil, `stepped` and `labeled` keep the step rule below.
    static func showsTicks(_ appearance: LumenSliderAppearance?) -> Bool {
        appearance != .continuous
    }

    /// Whether the bound values sit under the track.
    static func showsBoundLabels(_ appearance: LumenSliderAppearance?) -> Bool {
        appearance == .labeled
    }

    /// Track fractions of every reachable step, both ends included. Continuous sliders and
    /// sliders with more than `maxTickedIntervals` steps draw none.
    static func tickFractions(bounds: ClosedRange<Double>, step: Double?) -> [Double] {
        let span = bounds.upperBound - bounds.lowerBound
        guard let step, step.isFinite, step > 0, span.isFinite, span > 0 else { return [] }
        let intervals = wholeIntervals(span: span, step: step)
        guard intervals >= 1, intervals <= Double(maxTickedIntervals) else { return [] }
        return (0...Int(intervals)).map { min(1, Double($0) * step / span) }
    }

    /// The fraction of the track at `value`, clamped to 0...1; an empty span is 0.
    static func fraction(of value: Double, in bounds: ClosedRange<Double>) -> Double {
        let span = bounds.upperBound - bounds.lowerBound
        guard span.isFinite, span > 0, value.isFinite else { return 0 }
        return min(1, max(0, (value - bounds.lowerBound) / span))
    }

    /// The value at a track fraction, snapped to the nearest reachable step.
    static func value(at fraction: Double, in bounds: ClosedRange<Double>, step: Double?) -> Double {
        let span = bounds.upperBound - bounds.lowerBound
        guard span.isFinite, span > 0 else { return bounds.lowerBound }
        let clamped = fraction.isFinite ? min(1, max(0, fraction)) : 0
        let raw = bounds.lowerBound + clamped * span
        guard let step, step.isFinite, step > 0 else { return raw }
        let index = min(((raw - bounds.lowerBound) / step).rounded(), wholeIntervals(span: span, step: step))
        return min(bounds.upperBound, bounds.lowerBound + index * step)
    }

    /// The value the track draws: a stepped value snaps to its nearest reachable step, so the thumb
    /// sits on a tick and agrees with a label formatted from `LumenSlider.displayedValue(_:in:step:)`
    /// even when the host sets an off-step value. Continuous values are only clamped.
    static func displayedValue(_ value: Double, in bounds: ClosedRange<Double>, step: Double?) -> Double {
        Self.value(at: fraction(of: value, in: bounds), in: bounds, step: step)
    }

    enum KeyboardDirection { case left, right, up, down }

    /// Arrow events can carry keypad or system flags without a user shortcut modifier.
    static func allowsKeyboardAdjustment(modifiers: EventModifiers) -> Bool {
        modifiers.intersection([.command, .control, .option, .shift]).isEmpty
    }

    /// Horizontal arrows follow the displayed track; vertical arrows increase/decrease its value.
    /// Continuous controls move by one percent of their range, while stepped controls use one step.
    static func keyboardValue(_ current: Double, in bounds: ClosedRange<Double>, step: Double?,
                              direction: KeyboardDirection, rightToLeft: Bool) -> Double {
        let span = bounds.upperBound - bounds.lowerBound
        guard span.isFinite, span > 0 else { return bounds.lowerBound }
        let increases = switch direction {
        case .left: rightToLeft
        case .right: !rightToLeft
        case .up: true
        case .down: false
        }
        let delta = step.flatMap { $0.isFinite && $0 > 0 ? $0 / span : nil } ?? 0.01
        let fraction = fraction(of: current, in: bounds) + (increases ? delta : -delta)
        return value(at: min(1, max(0, fraction)), in: bounds, step: step)
    }

    @MainActor
    static func adjustKeyboardValue(_ value: Binding<Double>, configuration: LumenSliderConfiguration,
                                    direction: KeyboardDirection, rightToLeft: Bool, enabled: Bool,
                                    onEditingChanged: (Bool) -> Void) {
        guard enabled else { return }
        let next = keyboardValue(value.wrappedValue, in: configuration.bounds, step: configuration.step,
                                 direction: direction, rightToLeft: rightToLeft)
        guard next != value.wrappedValue else { return }
        onEditingChanged(true)
        value.wrappedValue = next
        onEditingChanged(false)
    }

    /// The thumb center for a fraction on a track `width` wide. The thumb travels between its own
    /// radius from each end, and right-to-left layouts start at the right.
    static func thumbCenter(fraction: Double, width: CGFloat, rightToLeft: Bool) -> CGFloat {
        let travel = max(0, width - thumbSize)
        let shown = rightToLeft ? 1 - fraction : fraction
        return thumbSize / 2 + travel * CGFloat(shown)
    }

    /// The fraction under a touch at `x`, the inverse of `thumbCenter`.
    static func fraction(atX x: CGFloat, width: CGFloat, rightToLeft: Bool) -> Double {
        let travel = width - thumbSize
        guard travel > 0, x.isFinite else { return 0 }
        let shown = min(1, max(0, Double((x - thumbSize / 2) / travel)))
        return rightToLeft ? 1 - shown : shown
    }

    enum DragAxis: Equatable { case horizontal, vertical }

    /// The axis a drag has committed to, or nil while it is still within the slop.
    static func dragAxis(translation: CGSize) -> DragAxis? {
        let dx = abs(translation.width), dy = abs(translation.height)
        guard max(dx, dy) >= dragSlop else { return nil }
        return dx >= dy ? .horizontal : .vertical
    }
}

#if !os(watchOS)
/// The drawn slider has a track, active segment, step ticks and thumb, with a drag that jumps to a tap
/// and follows horizontal drags. Drawing happens left to right with explicit mirroring.
private struct LumenSliderTrack: View {
    @Binding var value: Double
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.lumenTheme) private var theme
    @GestureState private var touching = false
    @FocusState private var focused: Bool
    @State private var editing = false
    let configuration: LumenSliderConfiguration
    let active: Color
    var neutral: Double?
    var detents: [Double] = []
    var onReset: (() -> Void)?
    var showsTicks = true
    let onEditingChanged: (Bool) -> Void

    var body: some View {
        let rightToLeft = layoutDirection == .rightToLeft
        let shown = LumenSliderMetrics.displayedValue(value, in: configuration.bounds, step: configuration.step)
        let fraction = LumenSliderMetrics.fraction(of: shown, in: configuration.bounds)
        let neutralFraction = LumenSliderMetrics.neutralFraction(neutral, in: configuration.bounds)
        let activeSpan = LumenSliderMetrics.activeSpan(fraction: fraction, neutral: neutralFraction)
        let ticks = showsTicks ? LumenSliderMetrics.tickFractions(bounds: configuration.bounds, step: configuration.step) : []
        let rest = theme.colors.surfaceStrong
        let tickRest = theme.colors.inkMuted
        let tickActive = theme.colors.surface.opacity(LumenSliderMetrics.activeTickOpacity)
        let markerColor = theme.colors.inkSoft
        GeometryReader { proxy in
            let width = proxy.size.width
            let midY = proxy.size.height / 2
            let thumbX = LumenSliderMetrics.thumbCenter(fraction: fraction, width: width, rightToLeft: rightToLeft)
            let neutralX = neutralFraction.map { LumenSliderMetrics.thumbCenter(fraction: $0, width: width, rightToLeft: rightToLeft) }
            ZStack(alignment: .topLeading) {
                Canvas { context, size in
                    let height = LumenSliderMetrics.trackHeight
                    let y = size.height / 2 - height / 2
                    let track = CGRect(x: 0, y: y, width: size.width, height: height)
                    context.fill(Capsule().path(in: track), with: .color(rest))
                    let filled = if let neutralX {
                        CGRect(x: min(neutralX, thumbX), y: y, width: abs(thumbX - neutralX), height: height)
                    } else if rightToLeft {
                        CGRect(x: thumbX, y: y, width: max(0, size.width - thumbX), height: height)
                    } else {
                        CGRect(x: 0, y: y, width: thumbX, height: height)
                    }
                    context.fill(Capsule().path(in: filled), with: .color(active))
                    for tick in ticks {
                        let x = LumenSliderMetrics.thumbCenter(fraction: tick, width: size.width, rightToLeft: rightToLeft)
                        let onActive = activeSpan.contains(tick)
                        let dot = CGRect(x: x - LumenSliderMetrics.tickSize / 2, y: size.height / 2 - LumenSliderMetrics.tickSize / 2,
                                         width: LumenSliderMetrics.tickSize, height: LumenSliderMetrics.tickSize)
                        context.fill(Circle().path(in: dot), with: .color(onActive ? tickActive : tickRest))
                    }
                    if let neutralX {
                        let marker = CGRect(x: neutralX - LumenSliderMetrics.neutralMarkerWidth / 2,
                                            y: size.height / 2 - LumenSliderMetrics.neutralMarkerHeight / 2,
                                            width: LumenSliderMetrics.neutralMarkerWidth, height: LumenSliderMetrics.neutralMarkerHeight)
                        context.fill(Capsule().path(in: marker), with: .color(markerColor))
                    }
                }
                Circle()
                    .fill(theme.colors.surface)
                    .overlay { Circle().fill(active).padding(LumenSliderMetrics.thumbRing) }
                    .frame(width: LumenSliderMetrics.thumbSize, height: LumenSliderMetrics.thumbSize)
                    .lumenShadow(theme.depthShadow(.sm))
                    .offset(x: thumbX - LumenSliderMetrics.thumbSize / 2, y: midY - LumenSliderMetrics.thumbSize / 2)
            }
            .contentShape(Rectangle())
            .simultaneousGesture(drag(width: width, rightToLeft: rightToLeft))
            .simultaneousGesture(TapGesture(count: 2).onEnded {
                guard isEnabled, let onReset else { return }
                focused = true
                onReset()
            }, including: onReset == nil ? .subviews : .all)
        }
        .environment(\.layoutDirection, .leftToRight)
        .frame(height: LumenQuietControlMetrics.hitTarget)
        .lumenOnValueChange(of: touching) { active in
            // A drag the page's scroll view takes over ends without `onEnded`.
            if !active && editing { editing = false; onEditingChanged(false) }
        }
        .modifier(LumenSliderKeyboardModifier(value: $value, focused: $focused, configuration: configuration,
                                              editing: editing, onEditingChanged: onEditingChanged))
    }

    private func drag(width: CGFloat, rightToLeft: Bool) -> some Gesture {
        DragGesture(minimumDistance: 0)
            .updating($touching) { _, state, _ in state = true }
            .onChanged { drag in
                guard isEnabled else { return }
                if !editing {
                    guard LumenSliderMetrics.dragAxis(translation: drag.translation) == .horizontal else { return }
                    focused = true
                    editing = true
                    onEditingChanged(true)
                }
                update(x: drag.location.x, width: width, rightToLeft: rightToLeft)
            }
            .onEnded { drag in
                guard isEnabled else { return }
                if editing {
                    update(x: drag.location.x, width: width, rightToLeft: rightToLeft)
                    editing = false
                    onEditingChanged(false)
                } else if onReset == nil, LumenSliderMetrics.dragAxis(translation: drag.translation) == nil {
                    // A tap moves the thumb to the touched step. Resettable sliders keep taps for the reset.
                    focused = true
                    onEditingChanged(true)
                    update(x: drag.location.x, width: width, rightToLeft: rightToLeft)
                    onEditingChanged(false)
                }
            }
    }

    private func update(x: CGFloat, width: CGFloat, rightToLeft: Bool) {
        let fraction = LumenSliderMetrics.fraction(atX: x, width: width, rightToLeft: rightToLeft)
        var next = LumenSliderMetrics.value(at: fraction, in: configuration.bounds, step: configuration.step)
        if !detents.isEmpty {
            next = LumenSliderMetrics.snapped(next, to: detents, in: configuration.bounds, step: configuration.step)
            if LumenSliderMetrics.crossedDetent(from: value, to: next, detents: detents) != nil { LumenSliderHaptics.detent() }
        }
        if next != value { value = next }
    }
}

/// The light tick a precision slider plays at a detent.
@MainActor
enum LumenSliderHaptics {
    static func detent() {
        #if os(iOS)
        UISelectionFeedbackGenerator().selectionChanged()
        #elseif os(macOS)
        NSHapticFeedbackManager.defaultPerformer.perform(.alignment, performanceTime: .now)
        #endif
    }
}

private struct LumenSliderKeyboardModifier: ViewModifier {
    @Binding var value: Double
    var focused: FocusState<Bool>.Binding
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.lumenTheme) private var theme
    let configuration: LumenSliderConfiguration
    let editing: Bool
    let onEditingChanged: (Bool) -> Void

    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(iOS 17, macOS 14, *) {
            content.focusable(isEnabled, interactions: .edit)
                .focused(focused)
                .focusEffectDisabled()
                .overlay {
                    if focused.wrappedValue && isEnabled {
                        RoundedRectangle(cornerRadius: theme.controlRadius)
                            .strokeBorder(theme.colors.brand, lineWidth: 2)
                            .allowsHitTesting(false)
                    }
                }
                .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { press in
                    guard focused.wrappedValue, isEnabled,
                          LumenSliderMetrics.allowsKeyboardAdjustment(modifiers: press.modifiers) else { return .ignored }
                    switch press.key {
                    case .leftArrow: adjust(.left)
                    case .rightArrow: adjust(.right)
                    case .upArrow: adjust(.up)
                    case .downArrow: adjust(.down)
                    default: return .ignored
                    }
                    return .handled
                }
        } else {
            #if os(macOS)
            content.focusable(isEnabled).focused(focused)
                .onMoveCommand { direction in
                    guard focused.wrappedValue else { return }
                    switch direction {
                    case .left: adjust(.left)
                    case .right: adjust(.right)
                    case .up: adjust(.up)
                    case .down: adjust(.down)
                    @unknown default: break
                    }
                }
            #else
            content
            #endif
        }
    }

    private func adjust(_ direction: LumenSliderMetrics.KeyboardDirection) {
        LumenSliderMetrics.adjustKeyboardValue($value, configuration: configuration, direction: direction,
                                               rightToLeft: layoutDirection == .rightToLeft,
                                               enabled: isEnabled && !editing, onEditingChanged: onEditingChanged)
    }
}

#endif

public struct LumenSearchField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool

    private let prompt: String
    private let clearLabel: String

    public init(_ prompt: String = "Search", text: Binding<String>, clearLabel: String = "Clear search") {
        self.prompt = prompt
        self.clearLabel = clearLabel
        _text = text
    }

    public var body: some View {
        let state = LumenFieldState(focused: focused, disabled: !isEnabled)
        let metrics = LumenSearchFieldMetrics.resolve(fieldHeight: LumenButtonMetrics.resolve(.md, density: density).minHeight)

        // The command palette's search glyph leads, and a ghost x clears the query, as on Compose.
        HStack(spacing: LumenSpacing.sm) {
            LumenGlyph(.search, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                       color: theme.colors.inkMuted)
                .modifier(LumenFieldValueInset())

            TextField(prompt, text: $text)
                .textFieldStyle(.plain)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(state.foreground(theme))
                .focused($focused)
                .modifier(LumenFieldValueInset())

            if !text.isEmpty {
                LumenGhostIconButton(icon: .x, label: clearLabel, visualSize: metrics.clearVisualSize) {
                    text = ""
                }
                // The 44-point hit target overhangs a compact field instead of making it taller.
                .padding(.vertical, -metrics.clearOverhang)
            }
        }
        .modifier(LumenFieldEdgeInset(.leading))
        .modifier(LumenFieldEdgeInset(.trailing, resting: text.isEmpty ? LumenSpacing.md : 0))
        .modifier(LumenFieldFrame(state, minHeight: metrics.fieldHeight, horizontalPadding: 0))
        .modifier(LumenFieldCell())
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
