#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// The editor's text treatment: the theme's callout type, the state foreground and the accessible name.
private struct LumenAdvancedInputText: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    let label: String
    let error: String?
    let foreground: Color

    func body(content: Content) -> some View {
        content
            .textFieldStyle(.plain)
            .font(theme.font(.callout, weight: .regular))
            .foregroundStyle(foreground)
            .accessibilityLabel(Text(verbatim: label))
            .lumenAccessibilityHint(error.map(LumenTextContent.verbatim))
    }
}

/// Shared chrome for advanced fields. Read-only editors are also disabled, so the field passes
/// `readOnly` explicitly; this modifier reads the enabled state from outside that editor.
private struct LumenAdvancedInputStyle: ViewModifier {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    let label: String
    let error: String?
    var focused = false
    var readOnly = false
    /// A decorative catalog icon before the editor, such as the autocomplete search glyph.
    var leadingIcon: LumenIconSource? = nil

    func body(content: Content) -> some View {
        let state = LumenFieldState(focused: focused, invalid: error != nil, readOnly: readOnly, disabled: !isEnabled)
        HStack(spacing: LumenSpacing.sm) {
            if let leadingIcon {
                LumenGlyph(leadingIcon, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                           color: theme.colors.inkMuted)
                    .modifier(LumenFieldValueInset())
            }
            content
                .modifier(LumenAdvancedInputText(label: label, error: error, foreground: state.foreground(theme)))
                .modifier(LumenFieldValueInset(resting: LumenSpacing.sm))
        }
        .modifier(LumenFieldFrame(state, minHeight: 44))
    }
}

private struct LumenPasswordContentType: ViewModifier {
    let newPassword: Bool
    func body(content: Content) -> some View {
        if #available(macOS 14, *) {
            content.textContentType(newPassword ? .newPassword : .password)
        } else {
            content.textContentType(.password)
        }
    }
}

/// Native secure entry. Copy is application-localized; passwords never become an accessibility value.
public struct LumenPasswordField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool
    @State private var revealed = false
    private let label: String
    private let description: String?
    private let errorMessage: String?
    private let showLabel: String
    private let hideLabel: String
    private let newPassword: Bool
    private let readOnly: Bool

    public init(_ label: String, text: Binding<String>, description: String? = nil, errorMessage: String? = nil,
                showLabel: String = "Show password", hideLabel: String = "Hide password",
                newPassword: Bool = false, readOnly: Bool = false) {
        self.label = label
        _text = text
        self.description = description
        self.errorMessage = errorMessage
        self.showLabel = showLabel
        self.hideLabel = hideLabel
        self.newPassword = newPassword
        self.readOnly = readOnly
    }

    private var editable: Bool { isEnabled && !readOnly }
    private var secureBinding: Binding<String> {
        Binding(get: { text }, set: { if editable { text = $0 } })
    }

    public var body: some View {
        let state = LumenFieldState(focused: focused, invalid: errorMessage != nil, readOnly: readOnly,
                                    disabled: !isEnabled)
        let shown = revealed && editable

        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: errorMessage.map(LumenTextContent.verbatim)) {
            // The visibility toggle sits inside the field, after the editor, as a labelled icon button.
            HStack(spacing: 0) {
                Group {
                    if shown {
                        TextField(text: secureBinding) { Text(verbatim: label) }
                    } else {
                        SecureField(text: secureBinding) { Text(verbatim: label) }
                    }
                }
                .modifier(LumenPasswordContentType(newPassword: newPassword))
                .autocorrectionDisabled()
                .focused($focused)
                .disabled(!editable)
                .modifier(LumenAdvancedInputText(label: label, error: errorMessage, foreground: state.foreground(theme)))
                .modifier(LumenFieldEdgeInset(.leading))
                .modifier(LumenFieldValueInset(resting: LumenSpacing.sm))
                .frame(maxWidth: .infinity, alignment: .leading)

                Button {
                    revealed.toggle()
                    focused = true
                } label: {
                    LumenIcon(shown ? .eyeOff : .eye, size: .sm)
                }
                .buttonStyle(LumenIconButtonStyle(intent: .quiet, size: .sm))
                .disabled(!editable)
                .accessibilityLabel(Text(verbatim: shown ? hideLabel : showLabel))
            }
            .modifier(LumenFieldFrame(state, minHeight: 44, horizontalPadding: 0))
        }
        .task(id: editable) { if !editable { revealed = false } }
        .task(id: focused) { if !focused { revealed = false } }
    }
}

/// One native editor retains paste, selection and OS one-time-code suggestions. Segment cells are
/// drawn over that transparent editor; they are decorative, so assistive technologies read the
/// editor's label, length and value.
public struct LumenInputOTP: View {
    @Binding private var text: String
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenFieldVariant) private var variant
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool
    @ScaledMetric(relativeTo: .title3) private var digitSize: CGFloat = LumenOTPMetrics.digitSize
    @ScaledMetric(relativeTo: .title3) private var cellWidth: CGFloat = LumenOTPMetrics.maxCellWidth
    @ScaledMetric(relativeTo: .title3) private var cellHeight: CGFloat = LumenOTPMetrics.minCellHeight
    private let label: String
    private let description: String?
    private let errorMessage: String?
    private let length: Int
    private let masked: Bool
    private let readOnly: Bool
    private let onComplete: (String) -> Void

    public init(_ label: String, text: Binding<String>, length: Int = 6, description: String? = nil,
                errorMessage: String? = nil, masked: Bool = false, readOnly: Bool = false,
                onComplete: @escaping (String) -> Void = { _ in }) {
        precondition(normalizeLumenNumericOTP(text.wrappedValue, length: length) == text.wrappedValue,
                     "OTP value must contain at most length ASCII digits")
        self.label = label
        _text = text
        self.length = length
        self.description = description
        self.errorMessage = errorMessage
        self.masked = masked
        self.readOnly = readOnly
        self.onComplete = onComplete
    }

    private var editable: Bool { isEnabled && !readOnly }

    private var codeBinding: Binding<String> {
        Binding(get: { text }, set: { proposal in
            guard isEnabled && !readOnly, let normalized = normalizeLumenNumericOTP(proposal, length: length), normalized != text else { return }
            text = normalized
            if normalized.count == length { onComplete(normalized) }
        })
    }

    public var body: some View {
        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: errorMessage.map(LumenTextContent.verbatim)) {
            // Taps fall through the cells to the editor underneath, which spans the whole row.
            segments
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .background { editor }
                .frame(maxWidth: .infinity, alignment: .leading)
                // The cells draw their own edges, so a field set cell only adds its ring.
                .preference(key: LumenFieldReportKey.self,
                            value: LumenFieldReport(focused: focused && editable, invalid: errorMessage != nil))
        }
        // Separate cells have no single frame for a label to sit in or beside.
        .lumenLabelPlacement(.top)
    }

    /// The single real editor. Its text, caret and prompt are transparent or empty; the cells show
    /// the code. An empty prompt keeps the label from drawing as a placeholder between the cells.
    private var editor: some View {
        Group {
            if masked { SecureField(text: codeBinding, prompt: Text(verbatim: "")) { Text(verbatim: label) } }
            else { TextField(text: codeBinding, prompt: Text(verbatim: "")) { Text(verbatim: label) } }
        }
        #if os(iOS) || os(visionOS)
        .keyboardType(.numberPad)
        .textContentType(.oneTimeCode)
        #endif
        .autocorrectionDisabled()
        .textFieldStyle(.plain)
        .foregroundStyle(.clear)
        .tint(.clear)
        .focused($focused)
        .disabled(!editable)
        .modifier(LumenOTPEditorFocusEffect())
        .accessibilityLabel(Text(verbatim: label) + Text(verbatim: ", ") + Text("\(length) digits"))
        .lumenAccessibilityHint(errorMessage.map(LumenTextContent.verbatim))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { if editable { focused = true } }
    }

    private var segments: some View {
        let cells = LumenOTPCell.cells(text: text, length: length, focused: focused && editable, masked: masked)
        return HStack(spacing: LumenOTPMetrics.gap) {
            ForEach(Array(LumenOTPLayout.groups(length: length).enumerated()), id: \.offset) { group, range in
                if group > 0 {
                    RoundedRectangle(cornerRadius: LumenOTPMetrics.dashHeight / 2, style: .continuous)
                        .fill(theme.colors.inkMuted.opacity(LumenOTPMetrics.dashOpacity))
                        .frame(width: LumenOTPMetrics.dashWidth, height: LumenOTPMetrics.dashHeight)
                }
                ForEach(range, id: \.self) { index in segment(cells[index]) }
            }
        }
    }

    private func segment(_ cell: LumenOTPCell) -> some View {
        let style = LumenOTPCellStyle.resolve(theme: theme, active: cell.active, invalid: errorMessage != nil,
                                              disabled: !isEnabled, variant: variant,
                                              increasedContrast: contrast == .increased)
        let radius = style.cornerRadius(theme: theme)
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        let halo = LumenControlMetrics.focusHaloWidth
        return Text(verbatim: cell.character ?? " ")
            .font(theme.font(size: digitSize, weight: .medium).monospacedDigit())
            .foregroundStyle(style.foreground)
            .lineLimit(1)
            .frame(maxWidth: cellWidth, minHeight: cellHeight)
            .background {
                if let well = style.innerShadow {
                    shape.fill(style.fill.shadow(.inner(color: well.color.opacity(well.opacity), radius: well.radius,
                                                        x: well.x, y: well.y)))
                } else {
                    shape.fill(style.fill).lumenShadow(style.shadow)
                }
            }
            .overlay { shape.strokeBorder(style.border, lineWidth: style.borderWidth) }
            .overlay(alignment: .bottom) {
                if let line = style.bottomLine { Rectangle().fill(line.color).frame(height: line.width) }
            }
            .overlay {
                RoundedRectangle(cornerRadius: radius + halo, style: .continuous)
                    .strokeBorder((style.haloColor ?? .clear).opacity(LumenControlMetrics.focusHaloOpacity), lineWidth: halo)
                    .padding(-halo)
            }
            .opacity(style.opacity)
            .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: style)
    }
}

/// The cells draw the focus state, so the transparent editor shows no platform focus effect.
private struct LumenOTPEditorFocusEffect: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 17, macOS 14, *) {
            content.focusEffectDisabled()
        } else {
            content
        }
    }
}

/// Exact, localized ungrouped decimal drafts; configuration uses ASCII decimal strings.
public struct LumenNumberField: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale
    private let label: String
    private let description: String?
    private let errorMessage: String?
    private let configuration: LumenNumberConfiguration
    private let invalidNumberLabel: String
    private let outOfRangeLabel: String
    private let incrementLabel: String
    private let decrementLabel: String
    private let showStepper: Bool
    private let readOnly: Bool
    private let focused: FocusState<Bool>.Binding?
    @FocusState private var ownFocus: Bool

    public init(_ label: String, text: Binding<String>, min: String? = nil, max: String? = nil, step: String = "1",
                description: String? = nil, errorMessage: String? = nil, invalidNumberLabel: String = "Enter a valid number",
                outOfRangeLabel: String = "Enter a number within the allowed range", incrementLabel: String = "Increase value",
                decrementLabel: String = "Decrease value", showStepper: Bool = true, readOnly: Bool = false, focused: FocusState<Bool>.Binding? = nil) {
        self.label = label
        _text = text
        configuration = LumenNumberConfiguration(min: min, max: max, step: step)
        self.description = description
        self.errorMessage = errorMessage
        self.invalidNumberLabel = invalidNumberLabel
        self.outOfRangeLabel = outOfRangeLabel
        self.incrementLabel = incrementLabel
        self.decrementLabel = decrementLabel
        self.showStepper = showStepper
        self.readOnly = readOnly
        self.focused = focused
    }

    private var draft: LumenDecimalDraft { parseLumenDecimalDraft(text, locale: locale) }
    private var message: String? {
        if let errorMessage { return errorMessage }
        switch draft {
        case .empty: return nil
        case .incomplete, .invalid: return invalidNumberLabel
        case let .valid(value): return configuration.contains(value) ? nil : outOfRangeLabel
        }
    }
    private func stepped(_ direction: Int) -> String? { configuration.stepped(draft, direction: direction, locale: locale) }
    private func canStep(_ direction: Int) -> Bool {
        guard isEnabled && !readOnly, let proposal = stepped(direction) else { return false }
        guard case let .valid(current) = draft, case let .valid(next) = parseLumenDecimalDraft(proposal, locale: locale) else { return true }
        return current.compared(to: next) != 0
    }
    private var draftBinding: Binding<String> { Binding(get: { text }, set: { if isEnabled && !readOnly { text = $0 } }) }

    public var body: some View {
        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: message.map(LumenTextContent.verbatim)) {
            // The stepper sits in the field row: bordered minus and plus icon buttons after the
            // editor, named by the step labels, as on Compose.
            LumenNumberFieldRow {
                TextField(text: draftBinding) { Text(verbatim: label) }
                    #if os(iOS) || os(visionOS)
                    .keyboardType(.decimalPad)
                    #endif
                    .focused(focused ?? $ownFocus)
                    .disabled(!isEnabled || readOnly)
                    .modifier(LumenAdvancedInputStyle(label: label, error: message,
                                                      focused: focused?.wrappedValue ?? ownFocus, readOnly: readOnly))
                    .frame(maxWidth: .infinity)
                if showStepper {
                    LumenIconButton(.minus, label: .localized(LocalizedStringKey(decrementLabel)), intent: .outline,
                                    disabled: !canStep(-1)) {
                        if canStep(-1), let value = stepped(-1) { text = value }
                    }
                    LumenIconButton(.plus, label: .localized(LocalizedStringKey(incrementLabel)), intent: .outline,
                                    disabled: !canStep(1)) {
                        if canStep(1), let value = stepped(1) { text = value }
                    }
                }
            }
        }
    }
}

/// A number editor and its steppers. The steppers center on a field that holds its label, and keep
/// clear of the edge in a field set cell.
private struct LumenNumberFieldRow<Content: View>: View {
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenInsideFieldLabel) private var insideLabel
    @ViewBuilder let content: () -> Content

    var body: some View {
        HStack(alignment: insideLabel == nil ? .top : .center, spacing: LumenSpacing.sm, content: content)
            .padding(.trailing, scope == nil ? 0 : LumenSpacing.sm)
    }
}

public struct LumenAutocompleteOption<Value: Hashable>: Identifiable {
    public let value: Value
    public let label: String
    public let description: String?
    public let disabled: Bool
    public var id: Value { value }

    public init(value: Value, label: String, description: String? = nil, disabled: Bool = false) {
        self.value = value
        self.label = label
        self.description = description
        self.disabled = disabled
    }
}

/// The application supplies filtered results and owns requests, cancellation and selection policy.
public struct LumenAutocomplete<Value: Hashable>: View {
    @Binding private var query: String
    @Binding private var selection: Value?
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool
    @State private var expanded = false
    private let label: String
    private let options: [LumenAutocompleteOption<Value>]
    private let description: String?
    private let errorMessage: String?
    private let loading: Bool
    private let resultsErrorMessage: String?
    private let onRetry: (() -> Void)?
    private let loadingLabel: String
    private let emptyLabel: String
    private let retryLabel: String
    private let dismissLabel: String
    private let readOnly: Bool

    public init(_ label: String, query: Binding<String>, selection: Binding<Value?>, options: [LumenAutocompleteOption<Value>],
                description: String? = nil, errorMessage: String? = nil, loading: Bool = false, resultsErrorMessage: String? = nil,
                onRetry: (() -> Void)? = nil, loadingLabel: String = "Loading results", emptyLabel: String = "No results",
                retryLabel: String = "Retry", dismissLabel: String = "Close results", readOnly: Bool = false) {
        precondition(Set(options.map(\.value)).count == options.count, "Autocomplete values must be unique")
        self.label = label
        _query = query
        _selection = selection
        self.options = options
        self.description = description
        self.errorMessage = errorMessage
        self.loading = loading
        self.resultsErrorMessage = resultsErrorMessage
        self.onRetry = onRetry
        self.loadingLabel = loadingLabel
        self.emptyLabel = emptyLabel
        self.retryLabel = retryLabel
        self.dismissLabel = dismissLabel
        self.readOnly = readOnly
    }
    private var editable: Bool { isEnabled && !readOnly }
    private var queryBinding: Binding<String> { Binding(get: { query }, set: { if editable { query = $0; expanded = true } }) }

    public var body: some View {
        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: errorMessage.map(LumenTextContent.verbatim)) {
            TextField(text: queryBinding) { Text(verbatim: label) }
                .focused($focused)
                .disabled(!editable)
                .modifier(LumenAdvancedInputStyle(label: label, error: errorMessage, focused: focused,
                                                  readOnly: readOnly, leadingIcon: .search))
                .onTapGesture { if editable { expanded = true } }
            if expanded && editable { results.modifier(LumenFieldCellInset()) }
        }
        .task(id: focused) { if focused && editable { expanded = true } }
        .task(id: editable) { if !editable { expanded = false } }
    }

    /// Results float in the shared option list surface; the dismiss control stays below it.
    @ViewBuilder private var results: some View {
        VStack(alignment: .leading, spacing: 0) {
            if loading {
                LumenOptionStatusRow(text: loadingLabel, loading: true)
            } else if let resultsErrorMessage {
                LumenOptionStatusRow(text: resultsErrorMessage)
                if let onRetry {
                    LumenButton(.verbatim(retryLabel), intent: .quiet, action: onRetry)
                        .padding(.horizontal, LumenSpacing.xs)
                        .padding(.bottom, LumenSpacing.xs)
                }
            } else if options.isEmpty {
                LumenOptionStatusRow(text: emptyLabel)
            } else {
                LumenOptionStack(count: options.count) {
                    ForEach(options) { option in
                        let selected = selection == option.value
                        Button {
                            guard editable && !loading && !option.disabled else { return }
                            query = option.label
                            selection = option.value
                            expanded = false
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(verbatim: option.label)
                                if let description = option.description {
                                    Text(verbatim: description)
                                        .font(theme.font(.caption, weight: .regular))
                                        .foregroundStyle(theme.colors.inkMuted)
                                }
                            }
                        }
                        .buttonStyle(LumenOptionButtonStyle(selected: selected))
                        .disabled(option.disabled)
                        .accessibilityAddTraits(selected ? .isSelected : [])
                    }
                }
            }
        }
        .modifier(LumenOptionListSurface())
        LumenButton(.verbatim(dismissLabel), intent: .quiet) { expanded = false }
    }
}

public struct LumenTimeField: View {
    @Binding private var selection: LumenTimeSelection?
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale
    @State private var presented = false
    @State private var draftSource: LumenTimeSelection?
    @State private var draft = LumenTimeSelection(hour: 0, minute: 0)
    private let label: String
    private let minTime: LumenTimeSelection?
    private let maxTime: LumenTimeSelection?
    private let description: String?
    private let errorMessage: String?
    private let placeholder: String
    private let confirmLabel: String
    private let dismissLabel: String
    private let rangeErrorLabel: String
    private let readOnly: Bool

    public init(_ label: String, selection: Binding<LumenTimeSelection?>, minTime: LumenTimeSelection? = nil,
                maxTime: LumenTimeSelection? = nil, description: String? = nil, errorMessage: String? = nil,
                placeholder: String = "Choose a time", confirmLabel: String = "Confirm", dismissLabel: String = "Cancel",
                rangeErrorLabel: String = "Choose a time within the allowed range", readOnly: Bool = false) {
        if let minTime, let maxTime { precondition(minTime.minutes <= maxTime.minutes, "Time bounds must be ordered within one day") }
        self.label = label
        _selection = selection
        self.minTime = minTime
        self.maxTime = maxTime
        self.description = description
        self.errorMessage = errorMessage
        self.placeholder = placeholder
        self.confirmLabel = confirmLabel
        self.dismissLabel = dismissLabel
        self.rangeErrorLabel = rangeErrorLabel
        self.readOnly = readOnly
    }
    private var editable: Bool { isEnabled && !readOnly }
    private var valid: Bool { selection == draftSource && draft.isInBounds(min: minTime, max: maxTime) }
    private var display: String {
        guard let selection else { return placeholder }
        let formatter = DateFormatter()
        formatter.locale = locale
        formatter.dateStyle = .none
        formatter.timeStyle = .short
        return formatter.string(from: selection.date)
    }
    private var dateBinding: Binding<Date> { Binding(get: { draft.date }, set: { draft = LumenTimeSelection(date: $0) }) }

    public var body: some View {
        let state = LumenFieldState(focused: presented, invalid: errorMessage != nil, readOnly: readOnly,
                                    disabled: !isEnabled)
        LumenFieldGroup(.verbatim(label), description: description.map(LumenTextContent.verbatim), errorMessage: errorMessage.map(LumenTextContent.verbatim)) {
            // A field-styled trigger with a trailing clock opens the native time picker.
            Button {
                draftSource = selection
                draft = selection.flatMap { $0.isInBounds(min: minTime, max: maxTime) ? $0 : nil } ?? minTime ?? LumenTimeSelection(hour: 0, minute: 0)
                presented = true
            } label: {
                LumenFieldTrigger(text: display, isPlaceholder: selection == nil, icon: .clock, state: state)
            }
            .buttonStyle(LumenFieldTriggerButtonStyle())
            .disabled(!editable)
            .accessibilityLabel(Text(verbatim: label))
            .accessibilityValue(Text(verbatim: display))
        }
        .lumenSheet(isPresented: $presented, actions: {
            LumenButtonGroup {
                LumenButton(.verbatim(dismissLabel), intent: .quiet) { presented = false }
                LumenButton(.verbatim(confirmLabel), disabled: !editable || !valid) {
                    if editable && valid { selection = draft; presented = false }
                }
            }
        }) {
            DatePicker(selection: dateBinding, displayedComponents: .hourAndMinute) { Text(verbatim: label) }
                .disabled(!editable)
            if !valid { LumenText(.verbatim(rangeErrorLabel), tone: .danger) }
        }
        .task(id: selection) { presented = false }
        .task(id: editable) { if !editable { presented = false } }
    }
}
#endif
