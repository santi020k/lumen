// cspell:words subheadline
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenSchedule: View {
    @Binding private var selectedDay: LumenCalendarDay
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    @State private var focusedID: String?
    @State private var focusedDay: LumenCalendarDay?
    private let label: String
    private let events: [LumenAgendaEvent]
    private let dayCount: Int
    private let startHour: Int
    private let endHour: Int
    private let onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Void)?
    private let onEventMove: ((LumenAgendaEvent, LumenCalendarDay) -> Void)?
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let previousLabel: String
    private let nextLabel: String
    private let previousDayLabel: String
    private let nextDayLabel: String
    private let allDayLabel: String
    private let formatDay: (LumenCalendarDay) -> String
    private let formatTime: (Int) -> String
    private let now: LumenScheduleNow?
    public init(_ label: String, selectedDay: Binding<LumenCalendarDay>, events: [LumenAgendaEvent], dayCount: Int = 7,
        startHour: Int = 8, endHour: Int = 18, onEventPress: ((LumenAgendaEvent, LumenCalendarDay) -> Void)? = nil,
        onEventMove: ((LumenAgendaEvent, LumenCalendarDay) -> Void)? = nil, readOnly: Bool = false,
        loading: Bool = false, error: String? = nil, loadingLabel: String = "Loading", emptyLabel: String = "No events in this time range",
        invalidLabel: String = "Invalid schedule", previousLabel: String = "Previous range", nextLabel: String = "Next range",
        previousDayLabel: String = "Move to previous day", nextDayLabel: String = "Move to next day", allDayLabel: String = "All day",
        formatDay: @escaping (LumenCalendarDay) -> String = { $0.key }, formatTime: @escaping (Int) -> String = formatLumenAgendaMinute, now: LumenScheduleNow? = nil) {
        self.now = now
        self.label = label; _selectedDay = selectedDay; self.events = events; self.dayCount = dayCount; self.startHour = startHour; self.endHour = endHour
        self.onEventPress = onEventPress; self.onEventMove = onEventMove; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.previousLabel = previousLabel; self.nextLabel = nextLabel; self.previousDayLabel = previousDayLabel; self.nextDayLabel = nextDayLabel
        self.allDayLabel = allDayLabel; self.formatDay = formatDay; self.formatTime = formatTime
    }
    private var days: [LumenScheduleDay] { lumenScheduleLayout(events: events, selectedDay: selectedDay, dayCount: dayCount, startHour: startHour, endHour: endHour) }
    private func destination(_ direction: Int) -> LumenCalendarDay? {
        guard (1...7).contains(dayCount), let day = selectedDay.addingDays(direction * dayCount), day.addingDays(dayCount - 1) != nil else { return nil }
        return day
    }
    private func width(_ day: LumenScheduleDay) -> CGFloat { CGFloat(max(200, (day.placements.map(\.laneCount).max() ?? 1) * 100)) }
    private func event(_ segment: LumenAgendaSegment, day: LumenCalendarDay) -> some View {
        let item = segment.event.event
        let time = segment.startMinute.map { formatTime($0) + " – " + formatTime(segment.endMinute ?? 1440) } ?? allDayLabel
        let name = [formatDay(day), time, item.label, item.detail ?? ""].filter { !$0.isEmpty }.joined(separator: ", ")
        let chrome = LumenScheduleEventChrome.resolve(theme: theme)
        return Button {
            if enabled && !readOnly && !item.disabled {
                focusedID = segment.id; focusedDay = day; onEventPress?(segment.event, day)
            }
        } label: {
            HStack(spacing: 0) {
                Rectangle().fill(chrome.bar).frame(width: LumenScheduleEventChrome.barWidth)
                // Short blocks drop the time line rather than clip the title.
                ViewThatFits(in: .vertical) {
                    eventText(item.label, time: time, chrome: chrome)
                    eventText(item.label, time: nil, chrome: chrome)
                }
                .padding(.vertical, LumenScheduleEventChrome.verticalPadding)
                .padding(.horizontal, LumenScheduleEventChrome.horizontalPadding)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            // The surface under the tint keeps the block opaque when a theme's brand-soft is translucent.
            .background { ZStack { theme.colors.surface; chrome.fill } }
            .clipShape(RoundedRectangle(cornerRadius: chrome.cornerRadius, style: .continuous))
            .contentShape(Rectangle())
        }.buttonStyle(.plain).disabled(readOnly || item.disabled || (onEventPress == nil && onEventMove == nil))
            .opacity(item.disabled ? LumenControlMetrics.disabledOpacity : 1).accessibilityLabel(name)
    }
    private func eventText(_ title: String, time: String?, chrome: LumenScheduleEventChrome) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(verbatim: title)
                .lumenFont(size: LumenScheduleEventChrome.titleSize, weight: .medium, relativeTo: .footnote)
                .foregroundStyle(chrome.title)
                .lineLimit(2)
            if let time {
                Text(verbatim: time)
                    .lumenFont(size: LumenScheduleEventChrome.timeSize, relativeTo: .caption, monospacedDigits: true)
                    .foregroundStyle(chrome.time)
                    .lineLimit(1)
            }
        }
    }
    private func mutedText(_ text: String, emphasized: Bool = false) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenScheduleMetrics.labelSize, relativeTo: .footnote)
            .foregroundStyle(emphasized ? theme.colors.ink : theme.colors.inkMuted)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
    public var body: some View {
        let days = self.days
        let status = error ?? (loading ? loadingLabel : days.isEmpty ? invalidLabel : nil)
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            HStack(spacing: 0) {
                Text(verbatim: label)
                    .lumenFont(size: LumenScheduleMetrics.titleSize, weight: .semibold, relativeTo: .subheadline,
                               tracking: LumenScheduleMetrics.titleTracking)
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
                if days.allSatisfy({ $0.allDay.isEmpty && $0.placements.isEmpty }) { mutedText(emptyLabel) }
                grid(days)
                if let onEventMove, let focusedDay, let group = days.first(where: { $0.day == focusedDay }),
                   let segment = (group.allDay + group.placements.map(\.segment)).first(where: { $0.id == focusedID }) {
                    let movable = !readOnly && !segment.event.event.disabled
                    HStack(spacing: 0) {
                        Text(verbatim: segment.event.event.label)
                            .lumenFont(size: LumenScheduleEventChrome.titleSize, weight: .medium, relativeTo: .footnote)
                            .foregroundStyle(theme.colors.ink)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        ForEach([-1, 1], id: \.self) { direction in
                            let moveLabel = direction < 0 ? previousDayLabel : nextDayLabel
                            LumenGhostIconButton(icon: direction < 0 ? .chevronLeft : .chevronRight, label: moveLabel,
                                                 mirrorsInRightToLeft: true) {
                                if enabled && movable, let target = focusedDay.addingDays(direction) { onEventMove(segment.event, target) }
                            }
                            .disabled(!movable || focusedDay.addingDays(direction) == nil)
                            .lumenPointerHelp(moveLabel)
                        }
                    }
                }
            }
        }
        .padding(LumenSpacing.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .lg, depth: .sm, usesCardBorder: true))
        .accessibilityElement(children: .contain).accessibilityLabel(label)
    }
    private func grid(_ days: [LumenScheduleDay]) -> some View {
        let allDayHeight = CGFloat(max(1, days.map { $0.allDay.count }.max() ?? 0) * 48)
        let height = CGFloat((endHour - startHour) * 60)
        let rule = theme.cardBorder(increasedContrast: contrast == .increased)
        return ScrollView(.horizontal) {
            ScrollView(.vertical) {
                HStack(alignment: .top, spacing: 0) {
                    // A narrow leading time column with muted hour labels.
                    VStack(spacing: 0) {
                        scheduleLabel(allDayLabel, color: theme.colors.inkMuted)
                            .padding(.top, 44 + LumenScheduleEventChrome.verticalPadding)
                            .frame(width: LumenScheduleMetrics.timeColumnWidth - LumenSpacing.sm, height: 44 + allDayHeight, alignment: .topTrailing)
                        ZStack(alignment: .topTrailing) {
                            ForEach(startHour...endHour, id: \.self) { hour in
                                scheduleLabel(formatTime(hour * 60), color: theme.colors.inkMuted, monospacedDigits: true)
                                    .offset(y: min(CGFloat((hour - startHour) * 60), height - 20))
                            }
                        }.frame(width: LumenScheduleMetrics.timeColumnWidth - LumenSpacing.sm, height: height, alignment: .topTrailing)
                    }.frame(width: LumenScheduleMetrics.timeColumnWidth, alignment: .leading)
                    ForEach(days) { day in
                        VStack(spacing: 0) {
                            Text(verbatim: formatDay(day.day))
                                .lumenFont(size: LumenScheduleMetrics.labelSize, weight: .semibold, relativeTo: .footnote)
                                .foregroundStyle(theme.colors.inkSoft)
                                .lineLimit(1)
                                .accessibilityAddTraits(.isHeader).frame(height: 44)
                            VStack(spacing: LumenSpacing.xs / 2) {
                                ForEach(day.allDay) { segment in event(segment, day: day.day).frame(height: 46).padding(.horizontal, 2) }
                                Spacer(minLength: 0)
                            }.frame(height: allDayHeight)
                            ZStack(alignment: .topLeading) {
                                ForEach(startHour..<endHour, id: \.self) { hour in Rectangle().fill(rule).frame(height: 1).offset(y: CGFloat((hour - startHour) * 60)).accessibilityHidden(true) }
                                // The now line runs beneath the opaque event blocks, so it never strikes
                                // through an event title; it shows in the free lanes around them.
                                if let now, let offset = now.offset(on: day.day, startHour: startHour, endHour: endHour) {
                                    HStack(spacing: 0) {
                                        Circle().fill(theme.colors.danger).frame(width: 6, height: 6)
                                        Rectangle().fill(theme.colors.danger).frame(height: 2)
                                    }
                                    .offset(y: CGFloat(offset) - 3)
                                    .accessibilityElement(children: .ignore)
                                    .accessibilityLabel(Text(verbatim: now.label))
                                    .allowsHitTesting(false)
                                }
                                ForEach(day.placements) { item in
                                    event(item.segment, day: day.day).frame(width: width(day) / CGFloat(item.laneCount) - 4, height: CGFloat(item.height)).clipped()
                                        .offset(x: CGFloat(item.lane) * width(day) / CGFloat(item.laneCount) + 2, y: CGFloat(item.top))
                                }
                            }.frame(width: width(day), height: height, alignment: .topLeading)
                        }.frame(width: width(day)).overlay(alignment: .leading) { Rectangle().fill(rule).frame(width: 1).accessibilityHidden(true) }
                    }
                }
            }.frame(height: 480)
        }
        .overlay(alignment: .top) { LumenHairline(color: rule) }
    }
    private func scheduleLabel(_ text: String, color: Color, monospacedDigits: Bool = false) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenScheduleEventChrome.timeSize, relativeTo: .caption, monospacedDigits: monospacedDigits)
            .foregroundStyle(color)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
    }
}

/// Schedule type and column geometry from `.ui-schedule`.
enum LumenScheduleMetrics {
    /// The schedule title: `0.9375rem` semibold with `-0.005em` tracking.
    static let titleSize: CGFloat = 15
    static let titleTracking: CGFloat = -0.005
    /// Day headings and status text: `0.8125rem`.
    static let labelSize: CGFloat = 13
    /// The leading hour column.
    static let timeColumnWidth: CGFloat = 56
}

/// A schedule event (`.ui-schedule [data-ui-schedule-event]`): a flat brand-soft block with a
/// 3-point brand bar on its leading edge, a 13-point medium ink title and a 12-point softer time.
struct LumenScheduleEventChrome: Equatable {
    let fill: Color
    let bar: Color
    let title: Color
    let time: Color
    /// Half the small radius, as `calc(var(--ui-radius-sm) / 2)`.
    let cornerRadius: CGFloat

    static let barWidth: CGFloat = 3
    static let titleSize: CGFloat = 13
    static let timeSize: CGFloat = 12
    /// `0.375rem 0.5rem`.
    static let verticalPadding: CGFloat = 6
    static let horizontalPadding: CGFloat = 8

    static func resolve(theme: LumenTheme) -> Self {
        Self(fill: theme.colors.brandSoft, bar: theme.colors.brand, title: theme.colors.ink,
             time: theme.colors.inkSoft, cornerRadius: theme.controlRadius / 2)
    }
}
#endif
