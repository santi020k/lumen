#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public enum LumenDateFieldComponents: Sendable {
    case date
    case dateAndTime
    case time

    fileprivate var displayedComponents: DatePickerComponents {
        switch self {
        case .date:
            [.date]
        case .dateAndTime:
            [.date, .hourAndMinute]
        case .time:
            [.hourAndMinute]
        }
    }

    /// The field's trailing catalog icon: a calendar, or a clock for a time-only field.
    var icon: LumenIconName {
        self == .time ? .clock : .calendar
    }
}

public enum LumenDateFieldBounds: Equatable, Sendable {
    case closed(ClosedRange<Date>)
    case from(Date)
    case through(Date)
    case unbounded

    public func clamped(_ value: Date) -> Date {
        switch self {
        case let .closed(range):
            min(max(value, range.lowerBound), range.upperBound)
        case let .from(lowerBound):
            max(value, lowerBound)
        case let .through(upperBound):
            min(value, upperBound)
        case .unbounded:
            value
        }
    }
}

func resolveLumenDateRange(
    start: Date,
    end: Date,
    bounds: LumenDateFieldBounds
) -> (start: Date, end: Date) {
    let clampedStart = bounds.clamped(start)
    let clampedEnd = bounds.clamped(end)

    return (clampedStart, max(clampedEnd, clampedStart))
}

/// The text a date field shows for its value: an abbreviated date and a short time, in the
/// environment's locale, calendar and time zone.
enum LumenDateFieldText {
    static func format(
        _ date: Date,
        components: LumenDateFieldComponents,
        locale: Locale,
        calendar: Calendar,
        timeZone: TimeZone
    ) -> String {
        let style: Date.FormatStyle = switch components {
        case .date:
            Date.FormatStyle(date: .abbreviated, time: .omitted, locale: locale, calendar: calendar, timeZone: timeZone)
        case .dateAndTime:
            Date.FormatStyle(date: .abbreviated, time: .shortened, locale: locale, calendar: calendar, timeZone: timeZone)
        case .time:
            Date.FormatStyle(date: .omitted, time: .shortened, locale: locale, calendar: calendar, timeZone: timeZone)
        }
        return date.formatted(style)
    }
}

/// Field trigger geometry: values may shrink a little in a narrow field before they truncate.
enum LumenFieldTriggerMetrics {
    static let minimumTextScale: CGFloat = 0.85
}

/// The face of a field that opens a picker, drawn like `.ui-input`: the value, or a muted
/// placeholder, and a trailing catalog icon inside the field chrome.
struct LumenFieldTrigger: View {
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenTheme) private var theme
    let text: String
    let isPlaceholder: Bool
    let icon: LumenIconName
    let chrome: LumenFieldChrome

    var body: some View {
        HStack(spacing: LumenSpacing.sm) {
            Text(verbatim: text)
                .font(theme.font(.callout, weight: .regular))
                .foregroundStyle(isPlaceholder ? theme.colors.inkMuted : chrome.foreground)
                .lineLimit(1)
                .minimumScaleFactor(LumenFieldTriggerMetrics.minimumTextScale)
                .frame(maxWidth: .infinity, alignment: .leading)
            LumenGlyph(icon, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                       color: theme.colors.inkMuted)
        }
        .padding(.horizontal, LumenSpacing.md)
        .frame(minHeight: LumenFieldMetrics.minHeight(.md, density: density))
        .modifier(LumenFieldChromeModifier(chrome: chrome, cornerRadius: theme.controlRadius))
        .contentShape(Rectangle())
    }
}

/// A field trigger keeps its chrome while pressed; the presented picker is the feedback.
struct LumenFieldTriggerButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
    }
}

/// The system date picker for a field's bounds and components.
@ViewBuilder
private func lumenDatePicker(
    _ label: LumenTextContent,
    selection: Binding<Date>,
    bounds: LumenDateFieldBounds,
    components: LumenDateFieldComponents
) -> some View {
    switch bounds {
    case let .closed(range):
        DatePicker(selection: selection, in: range, displayedComponents: components.displayedComponents) { label.text }
    case let .from(lowerBound):
        DatePicker(selection: selection, in: lowerBound..., displayedComponents: components.displayedComponents) { label.text }
    case let .through(upperBound):
        DatePicker(selection: selection, in: ...upperBound, displayedComponents: components.displayedComponents) { label.text }
    case .unbounded:
        DatePicker(selection: selection, displayedComponents: components.displayedComponents) { label.text }
    }
}

#if os(macOS)
/// macOS keeps its native date field, which already reads as a form field, under the visible label.
private struct LumenDatePickerTrigger: View {
    @Binding var selection: Date
    @Environment(\.lumenTheme) private var theme
    let label: LumenTextContent
    let bounds: LumenDateFieldBounds
    let components: LumenDateFieldComponents
    let invalid: Bool
    let hint: LumenTextContent?

    var body: some View {
        lumenDatePicker(label, selection: $selection, bounds: bounds, components: components)
            .labelsHidden()
            .tint(theme.colors.brandSolid)
            .accessibilityLabel(label.text)
            .lumenAccessibilityHint(hint)
    }
}
#else
/// A field-styled trigger that presents the system date picker anchored to the field: the
/// graphical calendar for dates and wheels for a time. Picks apply at once, as the compact system
/// picker's do, and the field keeps its focus ring while the picker is open.
private struct LumenDatePickerTrigger: View {
    @Binding var selection: Date
    @Environment(\.calendar) private var calendar
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    @Environment(\.timeZone) private var timeZone
    @State private var presented = false
    let label: LumenTextContent
    let bounds: LumenDateFieldBounds
    let components: LumenDateFieldComponents
    let invalid: Bool
    let hint: LumenTextContent?

    var body: some View {
        let text = LumenDateFieldText.format(selection, components: components, locale: locale, calendar: calendar,
                                             timeZone: timeZone)
        let chrome = LumenFieldChrome.resolve(theme: theme, focused: presented, invalid: invalid, readOnly: false,
                                              disabled: !isEnabled)
        Button { presented = true } label: {
            LumenFieldTrigger(text: text, isPlaceholder: false, icon: components.icon, chrome: chrome)
        }
        .buttonStyle(LumenFieldTriggerButtonStyle())
        .accessibilityLabel(label.text)
        .accessibilityValue(Text(verbatim: text))
        .lumenAccessibilityHint(hint)
        .popover(isPresented: $presented) {
            LumenDatePickerPanel(selection: $selection, label: label, bounds: bounds, components: components)
        }
        .lumenOnValueChange(of: isEnabled) { enabled in if !enabled { presented = false } }
    }
}

/// The presented system picker, on the Lumen surface, as a popover even on compact widths.
private struct LumenDatePickerPanel: View {
    @Binding var selection: Date
    @Environment(\.lumenScopedScheme) private var scopedScheme
    @Environment(\.lumenTheme) private var theme
    let label: LumenTextContent
    let bounds: LumenDateFieldBounds
    let components: LumenDateFieldComponents

    var body: some View {
        styledPicker
            .labelsHidden()
            .tint(theme.colors.brand)
            .padding(LumenSpacing.sm)
            .background {
                if let scopedScheme { Color.clear.preferredColorScheme(scopedScheme) }
            }
            .modifier(LumenPickerPopoverPresentation(surface: theme.colors.surface))
    }

    @ViewBuilder private var styledPicker: some View {
        if components == .time {
            lumenDatePicker(label, selection: $selection, bounds: bounds, components: components)
                .datePickerStyle(.wheel)
        } else {
            lumenDatePicker(label, selection: $selection, bounds: bounds, components: components)
                .datePickerStyle(.graphical)
        }
    }
}

/// Keeps a picker popover anchored to its field on iPhone and fills it with the Lumen surface.
private struct LumenPickerPopoverPresentation: ViewModifier {
    let surface: Color

    func body(content: Content) -> some View {
        if #available(iOS 16.4, *) {
            content
                .presentationCompactAdaptation(.popover)
                .presentationBackground(surface)
        } else {
            content
        }
    }
}
#endif

/// A field message under the input: the error in the danger tone, otherwise the description.
private struct LumenDateFieldMessage: View {
    @Environment(\.lumenTheme) private var theme
    let description: LumenTextContent?
    let errorMessage: LumenTextContent?

    var body: some View {
        if let errorMessage {
            errorMessage.text
                .font(theme.font(.caption, weight: .regular))
                .foregroundStyle(theme.statusText(theme.colors.danger))
                .fixedSize(horizontal: false, vertical: true)
        } else if let description {
            description.text
                .font(theme.font(.caption, weight: .regular))
                .foregroundStyle(theme.colors.inkMuted)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

/// A token-aware Apple date input: the shared field label above a bordered field with a trailing
/// calendar or clock icon that presents the native picker, plus Lumen validation messaging.
public struct LumenDateField: View {
    @Binding private var selection: Date
    @Environment(\.lumenTheme) private var theme

    private let bounds: LumenDateFieldBounds
    private let components: LumenDateFieldComponents
    private let description: LumenTextContent?
    private let errorMessage: LumenTextContent?
    private let label: AnyView
    private let title: LumenTextContent?

    public init(
        _ title: LocalizedStringKey,
        selection: Binding<Date>,
        components: LumenDateFieldComponents = .date,
        bounds: LumenDateFieldBounds = .unbounded,
        description: LocalizedStringKey? = nil,
        errorMessage: LocalizedStringKey? = nil
    ) {
        self.init(.localized(title), selection: selection, components: components, bounds: bounds,
                  description: description.map(LumenTextContent.localized),
                  errorMessage: errorMessage.map(LumenTextContent.localized))
    }

    public init(
        _ title: LumenTextContent,
        selection: Binding<Date>,
        components: LumenDateFieldComponents = .date,
        bounds: LumenDateFieldBounds = .unbounded,
        description: LumenTextContent? = nil,
        errorMessage: LumenTextContent? = nil
    ) {
        self.title = title
        self.label = AnyView(title.text)
        _selection = selection
        self.components = components
        self.bounds = bounds
        self.description = description
        self.errorMessage = errorMessage
    }

    /// A native date picker with caller-owned label content. Give icon-only labels an accessible name.
    public init<Label: View>(
        selection: Binding<Date>,
        components: LumenDateFieldComponents = .date,
        bounds: LumenDateFieldBounds = .unbounded,
        description: LumenTextContent? = nil,
        errorMessage: LumenTextContent? = nil,
        @ViewBuilder label: () -> Label
    ) {
        self.label = AnyView(label())
        self.title = nil
        _selection = selection
        self.components = components
        self.bounds = bounds
        self.description = description
        self.errorMessage = errorMessage
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            if let title {
                title.text
                    .lumenFieldLabel()

                LumenDatePickerTrigger(
                    selection: boundedSelection,
                    label: title,
                    bounds: bounds,
                    components: components,
                    invalid: errorMessage != nil,
                    hint: errorMessage ?? description
                )
            } else {
                // Caller-owned labels retain the native picker's label and accessibility contract.
                datePicker
                    .tint(theme.colors.brandSolid)
                    .lumenAccessibilityHint(errorMessage ?? description)
            }

            LumenDateFieldMessage(description: description, errorMessage: errorMessage)
        }
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder
    private var datePicker: some View {
        switch bounds {
        case let .closed(range):
            DatePicker(
                selection: boundedSelection,
                in: range,
                displayedComponents: components.displayedComponents
            ) { label }
        case let .from(lowerBound):
            DatePicker(
                selection: boundedSelection,
                in: lowerBound...,
                displayedComponents: components.displayedComponents
            ) { label }
        case let .through(upperBound):
            DatePicker(
                selection: boundedSelection,
                in: ...upperBound,
                displayedComponents: components.displayedComponents
            ) { label }
        case .unbounded:
            DatePicker(
                selection: boundedSelection,
                displayedComponents: components.displayedComponents
            ) { label }
        }
    }

    private var boundedSelection: Binding<Date> {
        Binding(
            get: { bounds.clamped(selection) },
            set: { selection = bounds.clamped($0) }
        )
    }
}

/// A coordinated pair of native Apple date inputs that preserves a valid inclusive range: two
/// bordered fields joined by an arrow, as the web date range picker, under the shared field label.
/// Large accessibility text sizes stack the fields.
public struct LumenDateRangeField: View {
    @Binding private var end: Date
    @Binding private var start: Date
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.lumenTheme) private var theme

    private let bounds: LumenDateFieldBounds
    private let components: LumenDateFieldComponents
    private let description: LocalizedStringKey?
    private let endLabel: LocalizedStringKey
    private let errorMessage: LocalizedStringKey?
    private let startLabel: LocalizedStringKey
    private let title: LocalizedStringKey

    public init(
        _ title: LocalizedStringKey,
        start: Binding<Date>,
        end: Binding<Date>,
        components: LumenDateFieldComponents = .date,
        bounds: LumenDateFieldBounds = .unbounded,
        startLabel: LocalizedStringKey = "Start date",
        endLabel: LocalizedStringKey = "End date",
        description: LocalizedStringKey? = nil,
        errorMessage: LocalizedStringKey? = nil
    ) {
        self.title = title
        _start = start
        _end = end
        self.components = components
        self.bounds = bounds
        self.startLabel = startLabel
        self.endLabel = endLabel
        self.description = description
        self.errorMessage = errorMessage
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(title)
                .lumenFieldLabel()

            if dynamicTypeSize.isAccessibilitySize {
                VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                    startField
                    endField
                }
            } else {
                HStack(spacing: LumenSpacing.sm) {
                    startField
                    LumenGlyph(.arrowRight, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout,
                               color: theme.colors.inkMuted, mirrorsInRightToLeft: true)
                    endField
                }
            }

            LumenDateFieldMessage(description: description.map(LumenTextContent.localized),
                                  errorMessage: errorMessage.map(LumenTextContent.localized))
        }
        .accessibilityElement(children: .contain)
    }

    private var startField: some View {
        LumenDatePickerTrigger(selection: startSelection, label: .localized(startLabel), bounds: bounds, components: components,
                               invalid: errorMessage != nil, hint: (errorMessage ?? description).map(LumenTextContent.localized))
            .frame(maxWidth: .infinity)
    }

    private var endField: some View {
        LumenDatePickerTrigger(selection: endSelection, label: .localized(endLabel), bounds: endBounds, components: components,
                               invalid: errorMessage != nil, hint: (errorMessage ?? description).map(LumenTextContent.localized))
            .frame(maxWidth: .infinity)
    }

    private var clampedStart: Date {
        bounds.clamped(start)
    }

    private var endBounds: LumenDateFieldBounds {
        switch bounds {
        case let .closed(range):
            .closed(max(range.lowerBound, clampedStart)...range.upperBound)
        case let .from(lowerBound):
            .from(max(lowerBound, clampedStart))
        case let .through(upperBound):
            .closed(clampedStart...upperBound)
        case .unbounded:
            .from(clampedStart)
        }
    }

    private var startSelection: Binding<Date> {
        Binding(
            get: { resolveLumenDateRange(start: start, end: end, bounds: bounds).start },
            set: { value in
                let range = resolveLumenDateRange(start: value, end: end, bounds: bounds)

                start = range.start
                end = range.end
            }
        )
    }

    private var endSelection: Binding<Date> {
        Binding(
            get: { resolveLumenDateRange(start: start, end: end, bounds: bounds).end },
            set: { value in
                let range = resolveLumenDateRange(start: start, end: value, bounds: bounds)

                start = range.start
                end = range.end
            }
        )
    }
}

/// Link text from `.ui-link`: semibold brand text with no underline at rest. The underline appears
/// while the link is pressed, where the web shows it on hover.
private struct LumenLinkButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .underline(configuration.isPressed)
    }
}

/// A token-aware URL action that preserves SwiftUI's native link-opening behavior.
public struct LumenLink<Label: View>: View {
    @Environment(\.lumenTheme) private var theme

    private let destination: URL
    private let label: Label
    private let showsExternalIndicator: Bool

    public init(
        destination: URL,
        showsExternalIndicator: Bool = false,
        @ViewBuilder label: () -> Label
    ) {
        self.destination = destination
        self.label = label()
        self.showsExternalIndicator = showsExternalIndicator
    }

    public var body: some View {
        Link(destination: destination) {
            HStack(spacing: LumenSpacing.xs) {
                label

                if showsExternalIndicator {
                    // Decorative: LumenGlyph hides itself from assistive technologies. The color is
                    // explicit because a Link does not pass its foreground style to template images.
                    LumenGlyph(.arrowUpRight, size: 16, color: theme.linkForeground)
                }
            }
        }
        .buttonStyle(LumenLinkButtonStyle())
        .foregroundStyle(theme.linkForeground)
        .fontWeight(.semibold)
    }
}

public extension LumenLink where Label == Text {
    init(
        _ title: LocalizedStringKey,
        destination: URL,
        showsExternalIndicator: Bool = false
    ) {
        self.init(destination: destination, showsExternalIndicator: showsExternalIndicator) {
            Text(title)
        }
    }
}
#endif
