// cspell:words subheadline
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenAgenda: View {
    @Binding private var selectedDay: LumenCalendarDay
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let events: [LumenAgendaEvent]
    private let dayCount: Int
    private let onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Void)?
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let previousLabel: String
    private let nextLabel: String
    private let allDayLabel: String
    private let formatDay: (LumenCalendarDay) -> String
    private let formatTime: (Int) -> String
    public init(_ label: String, selectedDay: Binding<LumenCalendarDay>, events: [LumenAgendaEvent], dayCount: Int = 7,
                onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Void)? = nil, readOnly: Bool = false,
                loading: Bool = false, error: String? = nil, loadingLabel: String = "Loading", emptyLabel: String = "No events",
                invalidLabel: String = "Invalid agenda", previousLabel: String = "Previous days", nextLabel: String = "Next days",
                allDayLabel: String = "All day", formatDay: @escaping (LumenCalendarDay) -> String = { $0.key },
                formatTime: @escaping (Int) -> String = formatLumenAgendaMinute) {
        self.label = label; _selectedDay = selectedDay; self.events = events; self.dayCount = dayCount; self.onEventPress = onEventPress
        self.readOnly = readOnly; self.loading = loading; self.error = error; self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel
        self.invalidLabel = invalidLabel; self.previousLabel = previousLabel; self.nextLabel = nextLabel; self.allDayLabel = allDayLabel
        self.formatDay = formatDay; self.formatTime = formatTime
    }
    private func destination(_ direction: Int) -> LumenCalendarDay? {
        guard (1...31).contains(dayCount), let day = selectedDay.addingDays(direction * dayCount), day.addingDays(dayCount - 1) != nil else { return nil }
        return day
    }
    public var body: some View {
        let groups = lumenAgendaGroups(events: events, selectedDay: selectedDay, dayCount: dayCount)
        let status = error ?? (loading ? loadingLabel : groups.isEmpty ? invalidLabel : nil)
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack(spacing: 0) {
                Text(verbatim: label)
                    .lumenFont(size: LumenAgendaMetrics.titleSize, weight: .semibold, relativeTo: .subheadline,
                               tracking: LumenAgendaMetrics.titleTracking)
                    .foregroundStyle(theme.colors.ink)
                    .accessibilityAddTraits(.isHeader)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if status == nil {
                    LumenGhostIconButton(icon: .chevronLeft, label: previousLabel, mirrorsInRightToLeft: true) {
                        if enabled && !readOnly, let day = destination(-1) { selectedDay = day }
                    }
                    .disabled(readOnly || destination(-1) == nil)
                    .lumenPointerHelp(previousLabel)
                    LumenGhostIconButton(icon: .chevronRight, label: nextLabel, mirrorsInRightToLeft: true) {
                        if enabled && !readOnly, let day = destination(1) { selectedDay = day }
                    }
                    .disabled(readOnly || destination(1) == nil)
                    .lumenPointerHelp(nextLabel)
                }
            }
            if let status { mutedText(status, emphasized: error != nil) }
            else {
                ForEach(groups) { group in
                    VStack(alignment: .leading, spacing: 0) {
                        Text(verbatim: formatDay(group.day))
                            .lumenFont(size: LumenAgendaMetrics.dayHeaderSize, weight: .semibold, relativeTo: .footnote)
                            .foregroundStyle(theme.colors.inkMuted)
                            .accessibilityAddTraits(.isHeader)
                            .padding(.top, LumenSpacing.xs)
                        if group.segments.isEmpty {
                            mutedText(emptyLabel).padding(.vertical, LumenAgendaMetrics.rowVerticalPadding)
                        }
                        ForEach(Array(group.segments.enumerated()), id: \.element.id) { index, segment in
                            if index > 0 { LumenHairline(color: theme.cardBorder(increasedContrast: contrast == .increased)) }
                            eventRow(segment, day: group.day)
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .padding(LumenSpacing.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .lg, depth: .sm, usesCardBorder: true))
        .accessibilityElement(children: .contain).accessibilityLabel(label)
    }
    @ViewBuilder
    private func eventRow(_ segment: LumenAgendaSegment, day: LumenCalendarDay) -> some View {
        let event = segment.event.event
        let time = segment.startMinute.map { formatTime($0) + " – " + formatTime(segment.endMinute ?? 1440) } ?? allDayLabel
        let name = [formatDay(day), time, event.label, event.detail ?? ""].filter { !$0.isEmpty }.joined(separator: ", ")
        let opacity = event.disabled ? LumenControlMetrics.disabledOpacity : 1
        if let onEventPress {
            // A pressable row: the pressed fill bleeds past the text so titles stay aligned with day headers.
            Button { if enabled && !readOnly && !event.disabled { onEventPress(segment.event, day) } } label: { row(segment, time: time) }
                .buttonStyle(LumenRowButtonStyle(metrics: .agenda))
                .padding(.horizontal, -LumenRowMetrics.agenda.horizontalPadding)
                .disabled(readOnly || event.disabled).opacity(opacity).accessibilityLabel(name)
        } else {
            row(segment, time: time).opacity(opacity).accessibilityElement(children: .ignore).accessibilityLabel(name)
        }
    }
    /// Status and empty text; a failure reads in ink so it is not mistaken for an empty range.
    private func mutedText(_ text: String, emphasized: Bool = false) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenAgendaMetrics.timeSize, relativeTo: .footnote)
            .foregroundStyle(emphasized ? theme.colors.ink : theme.colors.inkMuted)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
    /// `.ui-agenda` rows: the title leads and the time trails in tabular digits. Accessibility text
    /// sizes stack the time under the title instead of squeezing it.
    private func row(_ segment: LumenAgendaSegment, time: String) -> some View {
        let stacked = dynamicTypeSize.isAccessibilitySize
        let layout = stacked
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: LumenAgendaMetrics.lineSpacing))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: LumenSpacing.lg))
        return layout {
            VStack(alignment: .leading, spacing: LumenAgendaMetrics.lineSpacing) {
                Text(verbatim: segment.event.event.label)
                    .lumenFont(size: LumenAgendaMetrics.titleRowSize, weight: .medium, relativeTo: .subheadline)
                    .foregroundStyle(theme.colors.ink)
                if let detail = segment.event.event.detail {
                    Text(verbatim: detail)
                        .lumenFont(size: LumenAgendaMetrics.timeSize, relativeTo: .footnote)
                        .foregroundStyle(theme.colors.inkMuted)
                }
            }
            .frame(maxWidth: stacked ? nil : .infinity, alignment: .leading)
            Text(verbatim: time)
                .lumenFont(size: LumenAgendaMetrics.timeSize, relativeTo: .footnote, monospacedDigits: true)
                .foregroundStyle(theme.colors.inkMuted)
                .fixedSize(horizontal: !stacked, vertical: false)
        }
        .padding(.vertical, LumenAgendaMetrics.rowVerticalPadding)
        .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: .leading)
        .contentShape(Rectangle())
    }
}

/// Agenda type and row geometry from `.ui-agenda`.
enum LumenAgendaMetrics {
    /// The agenda title: `0.9375rem` semibold with `-0.005em` tracking.
    static let titleSize: CGFloat = 15
    static let titleTracking: CGFloat = -0.005
    /// Day headers, times, details and status text: `0.8125rem`.
    static let dayHeaderSize: CGFloat = 13
    static let timeSize: CGFloat = 13
    /// Event titles: `0.875rem` medium.
    static let titleRowSize: CGFloat = 14
    static let lineSpacing: CGFloat = 2
    /// `0.625rem` block padding per row.
    static let rowVerticalPadding: CGFloat = 10
}

extension LumenRowMetrics {
    /// Agenda rows carry their own block padding; the inline padding is the pressed fill's bleed.
    static let agenda = Self(minHeight: LumenQuietControlMetrics.hitTarget, verticalPadding: 0, horizontalPadding: 8)
}
#endif
