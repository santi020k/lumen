// cspell:words subheadline
import SwiftUI

// MARK: - Character count

/// `.ui-character-count` type: 13-point tabular digits.
enum LumenCharacterCountMetrics {
    static let fontSize: CGFloat = 13
}

/// A standalone counter for the text of a field, placed under it. It never truncates or rejects
/// input: the host passes the same text and decides what an over-limit value means.
///
/// The counter is soft ink within the limit, warning at or below the highest `announceAt` threshold
/// below `max`, and semibold danger over it. It announces politely only when typing crosses a
/// threshold, or goes over or comes back within the limit; the first value, deletions and a changed
/// `max` stay silent. SwiftUI does not expose IME composition, so committed text is what counts.
/// `max` must be between 1 and 1,000,000,000; any other value draws nothing.
public struct LumenCharacterCount: View {
    @Environment(\.locale) private var locale
    @Environment(\.lumenTheme) private var theme
    @State private var announced: LumenCharacterCountStatus?

    private let text: String
    private let max: Int
    private let announceAt: [Int]
    private let remainingLabel: ((Int) -> String)?
    private let overLabel: ((Int) -> String)?

    /// - Parameters:
    ///   - text: The field's current text, counted in grapheme clusters.
    ///   - announceAt: Remaining counts that trigger an announcement. Values below 0 or above the
    ///     maximum limit and duplicates are dropped; at most 12 are kept.
    ///   - remainingLabel: Formats the remaining count. Defaults to "{count} characters left" with
    ///     English plural forms and the environment locale's digits.
    ///   - overLabel: Formats how far over the limit the text is. Defaults to "{count} characters over
    ///     the limit".
    public init(
        text: String,
        max: Int,
        announceAt: [Int] = [20, 10, 0],
        remainingLabel: ((Int) -> String)? = nil,
        overLabel: ((Int) -> String)? = nil
    ) {
        self.text = text
        self.max = max
        self.announceAt = announceAt
        self.remainingLabel = remainingLabel
        self.overLabel = overLabel
    }

    public var body: some View {
        let configuration = LumenCharacterCountConfiguration(max: max, announceAt: announceAt)
        let status = status(configuration)
        if status.max != nil {
            Text(verbatim: status.text)
                .lumenFont(size: LumenCharacterCountMetrics.fontSize, weight: status.state == .over ? .semibold : .regular,
                           relativeTo: .footnote, monospacedDigits: true)
                .foregroundStyle(color(status.state))
                .fixedSize(horizontal: false, vertical: true)
                .onAppear { announced = status }
                .lumenOnValueChange(of: status) { next in
                    if let message = LumenCharacterCountStatus.announcement(configuration, previous: announced, next: next) {
                        lumenAnnouncePolitely(message)
                    }
                    announced = next
                }
        }
    }

    private func status(_ configuration: LumenCharacterCountConfiguration) -> LumenCharacterCountStatus {
        let locale = locale
        return LumenCharacterCountStatus(
            text,
            configuration: configuration,
            remainingLabel: remainingLabel ?? { LumenCountTemplate.charactersLeft.format($0, locale: locale) },
            overLabel: overLabel ?? { LumenCountTemplate.charactersOver.format($0, locale: locale) }
        )
    }

    private func color(_ state: LumenCharacterCountState) -> Color {
        switch state {
        case .within: theme.colors.inkSoft
        case .near: theme.statusText(theme.colors.warning)
        case .over: theme.statusText(theme.colors.danger)
        }
    }
}

// MARK: - Error summary

/// `.ui-error-summary` geometry and type.
enum LumenErrorSummaryMetrics {
    static let horizontalPadding: CGFloat = 18
    static let verticalPadding: CGFloat = LumenSpacing.lg
    static let columnGap: CGFloat = LumenSpacing.md
    static let rowGap: CGFloat = 6
    static let iconSize: CGFloat = 18
    static let iconTopInset: CGFloat = 1
    static let headingSize: CGFloat = 15
    static let entrySize: CGFloat = 14
    /// The list's 4-point gap, and the extra leading that brings 14-point entries to the web's
    /// 1.5 line height; half of it pads each entry, as half-leading does on the web.
    static let entryGap: CGFloat = LumenSpacing.xs
    static let entryLineSpacing: CGFloat = LumenSpacing.xs
    /// Entries are full-width rows at least 28 points tall, above the WCAG 2.2 target minimum. A
    /// 44-point row would double the web list's rhythm, and overlapping 44-point regions would let
    /// one entry take another's tap.
    static let entryMinHeight: CGFloat = 28
    /// Share of danger in the frame border, mixed into the line.
    static let borderDanger = 0.3
    /// Share of danger in the fill, mixed into the surface.
    static let fillDanger = 0.06
    /// Share of danger in actionable entries, mixed into ink.
    static let linkDanger = 0.78
    /// Opacity of the danger underline under actionable entries.
    static let underlineOpacity = 0.4
}

/// A form-level summary of errors under a heading. Form messages are listed first, then field
/// errors; a field error whose `focusable` is true becomes an action that calls `onSelectError` so
/// the host can move focus to its field (for example with `@FocusState`). Nothing is drawn while
/// there are no errors. With `focusOnAppear`, accessibility focus moves to the heading when errors
/// appear, including each time they return after being cleared, so assistive technologies read it
/// at once.
public struct LumenErrorSummary: View {
    @Environment(\.lumenTheme) private var theme
    @AccessibilityFocusState private var headingFocused: Bool

    private let heading: LumenTextContent
    private let errors: LumenFormErrors
    private let focusOnAppear: Bool
    private let onSelectError: ((LumenFieldError) -> Void)?

    public init(
        _ heading: String = "There is a problem",
        errors: LumenFormErrors,
        focusOnAppear: Bool = true,
        onSelectError: ((LumenFieldError) -> Void)? = nil
    ) {
        self.init(.verbatim(heading), errors: errors, focusOnAppear: focusOnAppear, onSelectError: onSelectError)
    }

    public init(
        _ heading: LumenTextContent,
        errors: LumenFormErrors,
        focusOnAppear: Bool = true,
        onSelectError: ((LumenFieldError) -> Void)? = nil
    ) {
        self.heading = heading
        self.errors = errors
        self.focusOnAppear = focusOnAppear
        self.onSelectError = onSelectError
    }

    public var body: some View {
        if !errors.isEmpty {
            summary
        }
    }

    private var summary: some View {
        let shape = RoundedRectangle(cornerRadius: theme.surfaceRadius(.md), style: .continuous)
        return HStack(alignment: .top, spacing: LumenErrorSummaryMetrics.columnGap) {
            LumenGlyph(.circleExclamationPoint, size: LumenErrorSummaryMetrics.iconSize, relativeTo: .subheadline,
                       color: theme.colors.danger)
                .padding(.top, LumenErrorSummaryMetrics.iconTopInset)
            VStack(alignment: .leading, spacing: LumenErrorSummaryMetrics.rowGap) {
                heading.text
                    .lumenFont(size: LumenErrorSummaryMetrics.headingSize, weight: .semibold, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityFocused($headingFocused)
                VStack(alignment: .leading, spacing: LumenErrorSummaryMetrics.entryGap) {
                    ForEach(Array(errors.entries.enumerated()), id: \.offset) { _, entry in
                        row(entry)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, LumenErrorSummaryMetrics.verticalPadding)
        .padding(.horizontal, LumenErrorSummaryMetrics.horizontalPadding)
        .background {
            shape.fill(lumenColorMix(theme.colors.danger, LumenErrorSummaryMetrics.fillDanger, theme.colors.surface))
        }
        .overlay {
            shape.strokeBorder(lumenColorMix(theme.colors.danger, LumenErrorSummaryMetrics.borderDanger, theme.colors.line),
                               lineWidth: theme.appearance.borderWidth)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(heading.text)
        // The summary leaves while there are no errors and comes back with the next ones, which run
        // this task again. Clearing the flag as it leaves makes that return a fresh focus change.
        .task {
            if focusOnAppear { headingFocused = true }
        }
        .onDisappear { headingFocused = false }
    }

    @ViewBuilder
    private func row(_ entry: LumenErrorSummaryEntry) -> some View {
        if let onSelectError, let field = entry.field, entry.isActionable(hasHandler: true) {
            Button {
                onSelectError(field)
            } label: {
                entryText(entry.message, weight: .medium)
            }
            .buttonStyle(LumenErrorSummaryLinkStyle())
        } else {
            entryText(entry.message, weight: .regular)
                .foregroundStyle(theme.colors.ink)
        }
    }

    private func entryText(_ message: String, weight: Font.Weight) -> some View {
        Text(verbatim: message)
            .lumenFont(size: LumenErrorSummaryMetrics.entrySize, weight: weight, relativeTo: .subheadline)
            .lineSpacing(LumenErrorSummaryMetrics.entryLineSpacing)
            .padding(.vertical, LumenErrorSummaryMetrics.entryLineSpacing / 2)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, minHeight: LumenErrorSummaryMetrics.entryMinHeight, alignment: .leading)
            .contentShape(Rectangle())
    }
}

/// Actionable error entries read as links: danger mixed into ink, medium weight and a soft danger
/// underline that turns solid while pressed or hovered.
private struct LumenErrorSummaryLinkStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenErrorSummaryLinkBody(configuration: configuration)
    }
}

private struct LumenErrorSummaryLinkBody: View {
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        let color = theme.toneText(theme.colors.danger, weight: LumenErrorSummaryMetrics.linkDanger)
        let active = configuration.isPressed || hovering
        configuration.label
            .foregroundStyle(color)
            .underline(true, color: active ? color : theme.colors.danger.opacity(LumenErrorSummaryMetrics.underlineOpacity))
            .lumenHover($hovering)
    }
}

#if os(iOS) || os(macOS) || os(visionOS)

// MARK: - Input group

/// `.ui-input-group` geometry: text addons pad 12 points, a leading icon sits 12 points from the
/// edge, a trailing button 4 points, and slots keep an 8-point gap from the field.
enum LumenInputGroupMetrics {
    static let addonPadding: CGFloat = LumenSpacing.md
    static let fieldPadding: CGFloat = LumenSpacing.md
    static let leadingSlotInset: CGFloat = LumenSpacing.md
    static let trailingSlotInset: CGFloat = LumenSpacing.xs
    static let slotGap: CGFloat = LumenSpacing.sm
}

/// A text field joined with addons in one frame: muted text addons with a divider on their inner
/// side, or leading and trailing slots for an icon or a button. The frame takes the shared field
/// focus ring, a danger border while `invalid`, and the muted fill while read-only or disabled.
///
/// `label` names the field for assistive technologies and is not drawn; pair the group with a
/// visible label. Addon text joins the field's accessibility hint, and buttons in a slot keep their
/// own names. Keyboard modifiers such as `.keyboardType(_:)` or `.textContentType(_:)` applied to the
/// group reach the field.
public struct LumenInputGroup<Leading: View, Trailing: View>: View {
    @Binding private var text: String
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenControlDensity) private var density
    @Environment(\.lumenFieldSetScope) private var scope
    @Environment(\.lumenFieldVariant) private var variant
    @Environment(\.lumenInsideFieldLabel) private var insideLabel
    @Environment(\.lumenTheme) private var theme
    @FocusState private var focused: Bool

    private let label: String
    private let placeholder: String?
    private let leadingText: String?
    private let trailingText: String?
    private let invalid: Bool
    private let readOnly: Bool
    private let disabled: Bool
    private let leading: Leading
    private let trailing: Trailing

    /// A group with leading and trailing slots. A text addon, when also given, sits at the outer edge.
    public init(
        _ label: String,
        text: Binding<String>,
        placeholder: String? = nil,
        leadingText: String? = nil,
        trailingText: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        disabled: Bool = false,
        @ViewBuilder leading: () -> Leading,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.label = label
        _text = text
        self.placeholder = placeholder
        self.leadingText = leadingText.flatMap(Self.visible)
        self.trailingText = trailingText.flatMap(Self.visible)
        self.invalid = invalid
        self.readOnly = readOnly
        self.disabled = disabled
        self.leading = leading()
        self.trailing = trailing()
    }

    private static func visible(_ value: String) -> String? {
        value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : value
    }

    private var hasLeadingSlot: Bool { Leading.self != EmptyView.self }
    private var hasTrailingSlot: Bool { Trailing.self != EmptyView.self }

    public var body: some View {
        let enabled = isEnabled && !disabled
        let state = LumenFieldState(focused: focused, invalid: invalid, readOnly: readOnly, disabled: !enabled)
        HStack(spacing: 0) {
            if let leadingText { addon(leadingText, divider: .trailing) }
            if hasLeadingSlot {
                slot(leading)
                    .modifier(LumenFieldValueInset())
                    .modifier(LumenFieldEdgeInset(.leading, resting: LumenInputGroupMetrics.leadingSlotInset))
            }
            field(foreground: state.foreground(theme), enabled: enabled)
                .padding(.leading, hasLeadingSlot ? LumenInputGroupMetrics.slotGap : 0)
                .padding(.trailing, hasTrailingSlot ? LumenInputGroupMetrics.slotGap : 0)
            if hasTrailingSlot {
                slot(trailing).padding(.trailing, LumenInputGroupMetrics.trailingSlotInset)
            }
            if let trailingText { addon(trailingText, divider: .leading) }
        }
        .fixedSize(horizontal: false, vertical: true)
        .modifier(LumenFieldFrame(state, horizontalPadding: 0, clips: true))
        .modifier(LumenFieldCell())
        .disabled(!enabled)
    }

    /// Text beside an addon or a slot keeps its gap in every look; text at the edge follows the look.
    private func field(foreground: Color, enabled: Bool) -> some View {
        let edge = LumenFieldLook.horizontalPadding(resting: LumenInputGroupMetrics.fieldPadding, variant: variant,
                                                    joined: scope != nil)
        let resting = LumenFieldMetrics.minHeight(.md, density: density)
        return TextField(text: lumenEditableTextBinding($text, readOnly: readOnly, enabled: enabled),
                  prompt: Text(verbatim: placeholder ?? "")) {
            Text(verbatim: label)
        }
        .textFieldStyle(.plain)
        .font(theme.font(.callout, weight: .regular))
        .foregroundStyle(foreground)
        .focused($focused)
        .disabled(readOnly || !enabled)
        .padding(.leading, leadingText != nil || hasLeadingSlot ? LumenInputGroupMetrics.fieldPadding : edge)
        .padding(.trailing, trailingText != nil || hasTrailingSlot ? LumenInputGroupMetrics.fieldPadding : edge)
        .modifier(LumenFieldValueInset())
        .frame(maxWidth: .infinity,
               minHeight: LumenFieldMetrics.frameMinHeight(resting, labelInside: insideLabel != nil))
        .accessibilityLabel(Text(verbatim: label))
        .accessibilityValue(Text(verbatim: text))
        .accessibilityHint(hint ?? Text(verbatim: ""))
    }

    /// Addon text, then the invalid state, so the field's description carries what the frame shows.
    private var hint: Text? {
        var parts: [Text] = [leadingText, trailingText].compactMap { $0.map { Text(verbatim: $0) } }
        if invalid { parts.append(Text("Invalid value")) }
        guard let first = parts.first else { return nil }
        return parts.dropFirst().reduce(first) { $0 + Text(verbatim: ", ") + $1 }
    }

    /// Only the default box fills its addons. A label inside the frame spans them, so it hides the
    /// divider too.
    private func addon(_ value: String, divider: HorizontalEdge) -> some View {
        let filled = variant == .outline && scope == nil && insideLabel == nil
        return Text(verbatim: value)
            .font(theme.font(.callout, weight: .regular))
            .foregroundStyle(theme.colors.inkMuted)
            .lineLimit(1)
            .fixedSize(horizontal: true, vertical: false)
            .padding(divider == .trailing ? .trailing : .leading, LumenInputGroupMetrics.addonPadding)
            .modifier(LumenFieldEdgeInset(divider == .trailing ? .leading : .trailing,
                                          resting: LumenInputGroupMetrics.addonPadding))
            .modifier(LumenFieldValueInset())
            .frame(maxHeight: .infinity)
            .background(filled ? theme.colors.surfaceMuted : .clear, in: Rectangle())
            .overlay(alignment: divider == .trailing ? .trailing : .leading) {
                Rectangle().fill(insideLabel == nil ? theme.colors.line : .clear).frame(width: theme.controlBorderWidth)
            }
            .accessibilityHidden(true)
    }

    private func slot<Slot: View>(_ content: Slot) -> some View {
        content
            .foregroundStyle(theme.colors.inkSoft)
            .environment(\.lumenControlContentColor, theme.colors.inkSoft)
    }
}

public extension LumenInputGroup where Leading == EmptyView, Trailing == EmptyView {
    /// A group with optional text addons, such as `https://` or `.com`.
    init(
        _ label: String,
        text: Binding<String>,
        placeholder: String? = nil,
        leadingText: String? = nil,
        trailingText: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        disabled: Bool = false
    ) {
        self.init(label, text: text, placeholder: placeholder, leadingText: leadingText, trailingText: trailingText,
                  invalid: invalid, readOnly: readOnly, disabled: disabled, leading: { EmptyView() },
                  trailing: { EmptyView() })
    }
}

public extension LumenInputGroup where Trailing == EmptyView {
    /// A group with a leading slot, such as a search icon. Pass the slot with its `leading:` label.
    init(
        _ label: String,
        text: Binding<String>,
        placeholder: String? = nil,
        leadingText: String? = nil,
        trailingText: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        disabled: Bool = false,
        @ViewBuilder leading: () -> Leading
    ) {
        self.init(label, text: text, placeholder: placeholder, leadingText: leadingText, trailingText: trailingText,
                  invalid: invalid, readOnly: readOnly, disabled: disabled, leading: leading,
                  trailing: { EmptyView() })
    }
}

public extension LumenInputGroup where Leading == EmptyView {
    /// A group with a trailing slot, such as a copy or reveal button. Pass the slot with its
    /// `trailing:` label.
    init(
        _ label: String,
        text: Binding<String>,
        placeholder: String? = nil,
        leadingText: String? = nil,
        trailingText: String? = nil,
        invalid: Bool = false,
        readOnly: Bool = false,
        disabled: Bool = false,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(label, text: text, placeholder: placeholder, leadingText: leadingText, trailingText: trailingText,
                  invalid: invalid, readOnly: readOnly, disabled: disabled, leading: { EmptyView() },
                  trailing: trailing)
    }
}

// MARK: - Filter bar

/// One applied filter shown as a removable pill, such as "Status: Active".
public struct LumenActiveFilter: Identifiable, Equatable, Sendable {
    public let id: String
    public let label: String
    public let value: String

    public init(id: String, label: String, value: String) {
        self.id = id
        self.label = label
        self.value = value
    }
}

/// `.ui-filter-bar` geometry and type.
enum LumenFilterBarMetrics {
    static let spacing: CGFloat = LumenSpacing.sm
    /// The visible summary is 2rem tall inside a 44-point hit target.
    static let summaryHeight: CGFloat = 32
    static let summaryGap: CGFloat = 6
    static let summaryLeadingPadding: CGFloat = LumenSpacing.sm
    static let summaryTrailingPadding: CGFloat = 6
    static let summaryGlyph: CGFloat = 16
    static let labelSize: CGFloat = 14
    static let resultSize: CGFloat = 13
    /// The result status takes at most half of the summary row.
    static let resultWidthFraction: CGFloat = 0.5
    /// Controls start at 12rem and share leftover width; the first control grows twice as fast.
    static let controlBasis: CGFloat = 192
    static let activeGap: CGFloat = 6
    static let pillHeight: CGFloat = 28
    static let pillPadding: CGFloat = 10
    static let pillTextSize: CGFloat = 12
    static let pillGlyph: CGFloat = 12
}

/// Collapsible filter controls with removable active filters, a reset action and a result status.
///
/// The summary toggles the controls and reports its expanded state. Pass `isExpanded` to own it;
/// otherwise it starts expanded. Each active filter is a pill; with `onRemoveFilter` it is a button
/// named by `removeLabel`. Reset appears with `onReset` while filters are active. `resultLabel` is
/// full localized text such as "24 results" and is announced politely when it changes. While
/// `pending`, removal and reset are disabled and the bar reports frequent updates. A repeated filter
/// id keeps only its first filter.
public struct LumenFilterBar<Controls: View, Actions: View>: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.lumenMotionIntensity) private var motionIntensity
    @Environment(\.lumenTheme) private var theme
    @State private var internalExpanded = true

    private let label: String
    let filters: [LumenActiveFilter]
    private let externalExpanded: Binding<Bool>?
    private let resultLabel: String?
    private let pending: Bool
    private let resetLabel: String
    private let removeLabel: (LumenActiveFilter) -> String
    private let onRemoveFilter: ((String) -> Void)?
    private let onReset: (() -> Void)?
    private let controls: Controls
    private let actions: Actions

    public init(
        _ label: String = "Filters",
        filters: [LumenActiveFilter] = [],
        isExpanded: Binding<Bool>? = nil,
        resultLabel: String? = nil,
        pending: Bool = false,
        resetLabel: String = "Reset filters",
        removeLabel: @escaping (LumenActiveFilter) -> String = { "Remove \($0.label): \($0.value)" },
        onRemoveFilter: ((String) -> Void)? = nil,
        onReset: (() -> Void)? = nil,
        @ViewBuilder controls: () -> Controls,
        @ViewBuilder actions: () -> Actions
    ) {
        self.label = label
        // Ids identify filters, so a repeated id keeps only its first filter.
        self.filters = lumenFirstOccurrences(filters) { $0.id }
        externalExpanded = isExpanded
        self.resultLabel = resultLabel.flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0 }
        self.pending = pending
        self.resetLabel = resetLabel
        self.removeLabel = removeLabel
        self.onRemoveFilter = onRemoveFilter
        self.onReset = onReset
        self.controls = controls()
        self.actions = actions()
    }

    private var hasActions: Bool { Actions.self != EmptyView.self }

    public var body: some View {
        let expansion = externalExpanded ?? $internalExpanded
        let expanded = expansion.wrappedValue
        // The 44-point summary row adds 6 points around the visible 32-point summary; the controls
        // keep the web's 8-point gap below it.
        let rowInset = (LumenQuietControlMetrics.hitTarget - LumenFilterBarMetrics.summaryHeight) / 2
        VStack(alignment: .leading, spacing: 0) {
            LumenFilterSummaryLayout(spacing: LumenFilterBarMetrics.spacing) {
                Button {
                    LumenDisclosureMotion.toggle(reduceMotion: reduceMotion, intensity: motionIntensity) {
                        expansion.wrappedValue.toggle()
                    }
                } label: {
                    summary(expanded: expanded)
                }
                .buttonStyle(LumenFilterSummaryStyle())
                .accessibilityLabel(Text(verbatim: label))
                .accessibilityValue(expanded ? Text("Expanded") : Text("Collapsed"))
                if let resultLabel {
                    Text(verbatim: resultLabel)
                        .lumenFont(size: LumenFilterBarMetrics.resultSize, relativeTo: .footnote, monospacedDigits: true)
                        .foregroundStyle(theme.colors.inkSoft)
                        .multilineTextAlignment(.trailing)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            if expanded {
                LumenFilterControlsLayout(basis: LumenFilterBarMetrics.controlBasis, spacing: LumenFilterBarMetrics.spacing) {
                    controls
                }
                .padding(.top, max(LumenFilterBarMetrics.spacing - rowInset, 0))
                .lumenDisclosureBody()
            }
            if !filters.isEmpty || hasActions {
                activeFilters
                    .padding(.top, expanded ? LumenFilterBarMetrics.spacing : max(LumenFilterBarMetrics.spacing - rowInset, 0))
            }
        }
        // The controls and the active filters' gap follow a tap or a controlled binding together.
        .lumenDisclosureMotion(expanded)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: label))
        .lumenBusy(pending)
        .lumenAnnouncesChanges(of: resultLabel ?? "")
    }

    private func summary(expanded: Bool) -> some View {
        HStack(spacing: LumenFilterBarMetrics.summaryGap) {
            LumenGlyph(.listFilter, size: LumenFilterBarMetrics.summaryGlyph, relativeTo: .subheadline,
                       color: theme.colors.inkMuted)
            Text(verbatim: label)
                .lumenFont(size: LumenFilterBarMetrics.labelSize, weight: .semibold, relativeTo: .subheadline)
                .foregroundStyle(theme.colors.ink)
                .lineLimit(1)
            LumenGlyph(.chevronDown, size: LumenFilterBarMetrics.summaryGlyph, relativeTo: .subheadline,
                       color: theme.colors.inkMuted, rotation: .degrees(expanded ? 180 : 0))
                .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.fastDuration), value: expanded)
        }
    }

    private var activeFilters: some View {
        LumenFlowLayout(spacing: LumenFilterBarMetrics.activeGap) {
            ForEach(filters) { filter in
                pill(filter)
            }
            if let onReset, !filters.isEmpty {
                Button(action: onReset) {
                    LumenFilterResetLabel(text: resetLabel)
                }
                .buttonStyle(LumenFilterPillStyle())
                .disabled(pending)
            }
            actions
        }
    }

    @ViewBuilder
    private func pill(_ filter: LumenActiveFilter) -> some View {
        if let onRemoveFilter {
            Button {
                onRemoveFilter(filter.id)
            } label: {
                LumenFilterPillLabel(text: "\(filter.label): \(filter.value)", removable: true)
            }
            .buttonStyle(LumenFilterPillStyle())
            .disabled(pending)
            .accessibilityLabel(Text(verbatim: removeLabel(filter)))
        } else {
            LumenFilterPillLabel(text: "\(filter.label): \(filter.value)", removable: false)
                .accessibilityElement(children: .combine)
        }
    }
}

public extension LumenFilterBar where Actions == EmptyView {
    init(
        _ label: String = "Filters",
        filters: [LumenActiveFilter] = [],
        isExpanded: Binding<Bool>? = nil,
        resultLabel: String? = nil,
        pending: Bool = false,
        resetLabel: String = "Reset filters",
        removeLabel: @escaping (LumenActiveFilter) -> String = { "Remove \($0.label): \($0.value)" },
        onRemoveFilter: ((String) -> Void)? = nil,
        onReset: (() -> Void)? = nil,
        @ViewBuilder controls: () -> Controls
    ) {
        self.init(label, filters: filters, isExpanded: isExpanded, resultLabel: resultLabel, pending: pending,
                  resetLabel: resetLabel, removeLabel: removeLabel, onRemoveFilter: onRemoveFilter, onReset: onReset,
                  controls: controls, actions: { EmptyView() })
    }
}

/// The summary: a muted fill only while pressed or hovered, hung 8 points into the leading gutter so
/// the filter icon lines up with the content edge, in a 44-point hit target.
private struct LumenFilterSummaryStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenFilterSummaryBody(configuration: configuration)
    }
}

private struct LumenFilterSummaryBody: View {
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .padding(.leading, LumenFilterBarMetrics.summaryLeadingPadding)
            .padding(.trailing, LumenFilterBarMetrics.summaryTrailingPadding)
            .frame(minHeight: LumenFilterBarMetrics.summaryHeight)
            .background {
                RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
                    .fill(configuration.isPressed || hovering ? theme.colors.surfaceMuted : .clear)
            }
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .padding(.leading, -LumenFilterBarMetrics.summaryLeadingPadding)
            .lumenHover($hovering)
    }
}

private struct LumenFilterPillLabel: View {
    @Environment(\.lumenFilterPillHighlighted) private var highlighted
    @Environment(\.lumenTheme) private var theme
    let text: String
    let removable: Bool

    var body: some View {
        HStack(spacing: LumenSpacing.xs) {
            Text(verbatim: text)
                .lumenFont(size: LumenFilterBarMetrics.pillTextSize, weight: .medium, relativeTo: .caption)
                .lineLimit(1)
            if removable {
                LumenGlyph(.x, size: LumenFilterBarMetrics.pillGlyph, relativeTo: .caption,
                           color: highlighted ? theme.colors.ink : theme.colors.inkSoft)
            }
        }
        .foregroundStyle(highlighted ? theme.colors.ink : theme.colors.inkSoft)
        .padding(.horizontal, LumenFilterBarMetrics.pillPadding)
        .frame(minHeight: LumenFilterBarMetrics.pillHeight)
        .background(Capsule().fill(highlighted ? theme.colors.surfaceStrong : theme.colors.surfaceMuted))
        .overlay(Capsule().strokeBorder(theme.colors.line, lineWidth: theme.appearance.borderWidth))
    }
}

/// Reset reads as the web's ghost button in the active row: 12-point medium ink-soft text that
/// gains a muted fill and full ink while pressed or hovered.
private struct LumenFilterResetLabel: View {
    @Environment(\.lumenFilterPillHighlighted) private var highlighted
    @Environment(\.lumenTheme) private var theme
    let text: String

    var body: some View {
        Text(verbatim: text)
            .lumenFont(size: LumenFilterBarMetrics.pillTextSize, weight: .medium, relativeTo: .caption)
            .lineLimit(1)
            .foregroundStyle(highlighted ? theme.colors.ink : theme.colors.inkSoft)
            .padding(.horizontal, LumenFilterBarMetrics.pillPadding)
            .frame(minHeight: LumenFilterBarMetrics.pillHeight)
            .background(RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous)
                .fill(highlighted ? theme.colors.surfaceMuted : Color.clear))
    }
}

private struct LumenFilterPillHighlightedKey: EnvironmentKey {
    static let defaultValue = false
}

private extension EnvironmentValues {
    var lumenFilterPillHighlighted: Bool {
        get { self[LumenFilterPillHighlightedKey.self] }
        set { self[LumenFilterPillHighlightedKey.self] = newValue }
    }
}

/// A removable pill or the reset button keeps its 28-point look inside a 44-point hit target and
/// strengthens its fill while pressed or hovered.
private struct LumenFilterPillStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenFilterPillBody(configuration: configuration)
    }
}

private struct LumenFilterPillBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .environment(\.lumenFilterPillHighlighted, isEnabled && (configuration.isPressed || hovering))
            .frame(minHeight: LumenQuietControlMetrics.hitTarget)
            .contentShape(Rectangle())
            .opacity(isEnabled ? 1 : LumenQuietControlMetrics.disabledOpacity)
            .lumenHover($hovering)
    }
}

/// The summary row: the summary at the leading edge and the result status at the trailing edge,
/// capped at half the row so a long status wraps instead of crowding the summary.
struct LumenFilterSummaryLayout: Layout {
    var spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let proposed = proposal.width.flatMap { $0.isFinite ? $0 : nil }
        let frames = arrange(width: proposed, subviews: subviews)
        let width = proposed ?? frames.map(\.maxX).max() ?? 0
        return CGSize(width: width, height: frames.map(\.height).max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let frames = arrange(width: bounds.width, subviews: subviews)
        let height = frames.map(\.height).max() ?? 0
        for (index, frame) in frames.enumerated() where index < subviews.count {
            // The status sits at the trailing edge; both children center on the row.
            let x = index == 0 ? bounds.minX : bounds.maxX - frame.width
            subviews[index].place(at: CGPoint(x: x, y: bounds.minY + (height - frame.height) / 2),
                                  proposal: ProposedViewSize(width: frame.width, height: frame.height))
        }
    }

    private func arrange(width: CGFloat?, subviews: Subviews) -> [CGRect] {
        guard let summary = subviews.first else { return [] }
        let available = width.map { Swift.max($0, 0) }
        guard subviews.count > 1 else {
            let size = summary.sizeThatFits(ProposedViewSize(width: available, height: nil))
            return [CGRect(origin: .zero, size: size)]
        }
        let status = subviews[1]
        let statusLimit = available.map { $0 * LumenFilterBarMetrics.resultWidthFraction }
        let statusSize = status.sizeThatFits(ProposedViewSize(width: statusLimit, height: nil))
        let summaryLimit = available.map { Swift.max($0 - statusSize.width - spacing, 0) }
        let summarySize = summary.sizeThatFits(ProposedViewSize(width: summaryLimit, height: nil))
        return [CGRect(origin: .zero, size: summarySize),
                CGRect(x: summarySize.width + spacing, y: 0, width: statusSize.width, height: statusSize.height)]
    }
}

/// Wraps filter controls like `flex: 1 1 12rem`: each control starts at `basis` points, a row takes
/// as many as fit, and leftover width is shared, the first control growing twice as fast. Controls
/// in a row align to their bottom edge, as the web row does.
struct LumenFilterControlsLayout: Layout {
    var basis: CGFloat
    var spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let ideal = CGFloat(subviews.count) * basis + CGFloat(max(subviews.count - 1, 0)) * spacing
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal
        let rows = LumenGrowRows.arrange(count: subviews.count, width: width, basis: basis, spacing: spacing)
        let heights = rows.map { row in
            row.map { subviews[$0.index].sizeThatFits(ProposedViewSize(width: $0.width, height: nil)).height }.max() ?? 0
        }
        return CGSize(width: width, height: heights.reduce(0, +) + spacing * CGFloat(max(rows.count - 1, 0)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in LumenGrowRows.arrange(count: subviews.count, width: bounds.width, basis: basis, spacing: spacing) {
            let sizes = row.map { subviews[$0.index].sizeThatFits(ProposedViewSize(width: $0.width, height: nil)) }
            let height = sizes.map(\.height).max() ?? 0
            var x = bounds.minX
            for (item, size) in zip(row, sizes) {
                subviews[item.index].place(at: CGPoint(x: x, y: y + height - size.height),
                                           proposal: ProposedViewSize(width: item.width, height: size.height))
                x += item.width + spacing
            }
            y += height + spacing
        }
    }
}

#endif

/// Row packing for growing, wrapping items that all start at the same basis.
enum LumenGrowRows {
    struct Item: Equatable {
        let index: Int
        let width: CGFloat
    }

    /// Packs `count` items into rows of `width`, sharing each row's leftover width by grow factor:
    /// 2 for the first item and 1 for the rest. An item wider than the row shrinks to fit it.
    static func arrange(count: Int, width: CGFloat, basis: CGFloat, spacing: CGFloat) -> [[Item]] {
        guard count > 0 else { return [] }
        let width = width.isFinite ? Swift.max(width, 0) : CGFloat(count) * basis
        let basis = Swift.max(basis, 0)
        let perRow = Swift.max(1, Int(((width + spacing) / (basis + spacing)).rounded(.down)))
        return stride(from: 0, to: count, by: perRow).map { start in
            let indices = Array(start..<Swift.min(start + perRow, count))
            let used = CGFloat(indices.count) * basis + CGFloat(indices.count - 1) * spacing
            let free = width - used
            let growth = indices.map { $0 == 0 ? CGFloat(2) : 1 }
            let total = growth.reduce(0, +)
            return zip(indices, growth).map { index, grow in
                let share = free >= 0 ? free * grow / total : free / CGFloat(indices.count)
                return Item(index: index, width: Swift.max(basis + share, 0))
            }
        }
    }
}
