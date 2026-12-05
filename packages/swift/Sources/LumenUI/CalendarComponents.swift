#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenCalendar: View {
    @Binding private var visibleMonth: LumenCalendarDay
    @Binding private var selectedDay: LumenCalendarDay?
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    @Environment(\.locale) private var locale
    @ScaledMetric(relativeTo: .callout) private var cellSize: CGFloat = LumenCalendarMetrics.cellSize
    private let label: String
    private let events: [LumenCalendarEvent]
    private let min: LumenCalendarDay?
    private let max: LumenCalendarDay?
    private let today: LumenCalendarDay?
    private let firstWeekday: Int
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let empty: Bool
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let previousMonthLabel: String
    private let nextMonthLabel: String
    private let todayLabel: String
    private let weekdayLabels: [String]
    private let formatDay: (LumenCalendarDay) -> String
    private let formatMonth: ((LumenCalendarDay) -> String)?
    public init(_ label: String, visibleMonth: Binding<LumenCalendarDay>, selectedDay: Binding<LumenCalendarDay?>,
                events: [LumenCalendarEvent] = [], min: LumenCalendarDay? = nil, max: LumenCalendarDay? = nil,
                today: LumenCalendarDay? = nil, firstWeekday: Int = 1, readOnly: Bool = false,
                loading: Bool = false, error: String? = nil, empty: Bool = false,
                loadingLabel: String = "Loading", emptyLabel: String = "No dates", invalidLabel: String = "Invalid calendar",
                previousMonthLabel: String = "Previous month", nextMonthLabel: String = "Next month", todayLabel: String = "Today",
                weekdayLabels: [String] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
                formatDay: @escaping (LumenCalendarDay) -> String = { $0.key },
                formatMonth: ((LumenCalendarDay) -> String)? = nil) {
        self.label = label; _visibleMonth = visibleMonth; _selectedDay = selectedDay; self.events = events
        self.min = min; self.max = max; self.today = today; self.firstWeekday = firstWeekday; self.readOnly = readOnly
        self.loading = loading; self.error = error; self.empty = empty; self.loadingLabel = loadingLabel
        self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel; self.previousMonthLabel = previousMonthLabel
        self.nextMonthLabel = nextMonthLabel; self.todayLabel = todayLabel; self.weekdayLabels = weekdayLabels
        self.formatDay = formatDay; self.formatMonth = formatMonth
    }
    private var status: String? {
        if let error { return error }
        if loading { return loadingLabel }
        if empty { return emptyLabel }
        if !(0...6).contains(firstWeekday) || weekdayLabels.count != 7 || (min != nil && max != nil && (min ?? visibleMonth) > (max ?? visibleMonth)) { return invalidLabel }
        return nil
    }
    private func destination(_ amount: Int) -> LumenCalendarDay? {
        guard let next = visibleMonth.monthStart.addingMonths(amount) else { return nil }
        if let max, next > max { return nil }
        if let min, let last = next.addingMonths(1)?.addingDays(-1), last < min { return nil }
        return next
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.xs) {
            LumenText(.verbatim(label)).lumenFieldLabel()
            if let status { LumenText(.verbatim(status)) }
            else {
                VStack(spacing: LumenSpacing.sm) {
                    header
                    ScrollView(.horizontal) { grid }
                }
                .padding(LumenSpacing.lg)
                .modifier(LumenPanelChrome(radius: .lg, depth: .sm))
            }
        }.accessibilityElement(children: .contain).accessibilityLabel(label)
    }

    private var header: some View {
        HStack(spacing: LumenSpacing.sm) {
            LumenGhostIconButton(icon: .chevronLeft, label: previousMonthLabel, mirrorsInRightToLeft: true) {
                if enabled && !readOnly, let next = destination(-1) { visibleMonth = next }
            }
            .disabled(readOnly || destination(-1) == nil)
            Text(formatMonth?(visibleMonth) ?? lumenCalendarMonthLabel(visibleMonth, locale: locale))
                .font(theme.font(.callout, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity)
            LumenGhostIconButton(icon: .chevronRight, label: nextMonthLabel, mirrorsInRightToLeft: true) {
                if enabled && !readOnly, let next = destination(1) { visibleMonth = next }
            }
            .disabled(readOnly || destination(1) == nil)
        }
    }

    private var grid: some View {
        let hitSize = Swift.max(LumenQuietControlMetrics.hitTarget, cellSize)
        return LazyVGrid(columns: Array(repeating: GridItem(.flexible(minimum: 0), spacing: 0), count: 7), spacing: 0) {
            ForEach(0..<7, id: \.self) { index in
                Text(weekdayLabels[(firstWeekday + index) % 7])
                    .font(theme.font(.caption, weight: .medium))
                    .foregroundStyle(theme.colors.inkMuted)
                    .frame(maxWidth: .infinity, minHeight: LumenCalendarMetrics.weekdayHeight)
            }
            ForEach(Array(visibleMonth.grid(firstWeekday: firstWeekday).enumerated()), id: \.offset) { _, day in
                if let day {
                    let selected = day == selectedDay
                    let selectable = day.isSelectable(min: min, max: max)
                    let indicators = events.filter { $0.contains(day) }
                    Button { if enabled && !readOnly && selectable { selectedDay = day } } label: {
                        Text(String(day.day))
                    }
                    .buttonStyle(LumenCalendarDayButtonStyle(
                        selected: selected, today: day == today, outside: day.month != visibleMonth.month,
                        selectable: selectable, hasEvents: !indicators.isEmpty, cellSize: cellSize, hitSize: hitSize))
                    .disabled(readOnly || !selectable)
                    .accessibilityLabel(([formatDay(day)] + (day == today ? [todayLabel] : []) + indicators.map(\.label)).joined(separator: ", "))
                    .accessibilityAddTraits(selected ? .isSelected : [])
                } else { Color.clear.frame(minHeight: hitSize).accessibilityHidden(true) }
            }
        }
        .frame(minWidth: hitSize * 7)
    }
}

/// Calendar geometry from `.ui-calendar`, in points.
enum LumenCalendarMetrics {
    static let cellSize: CGFloat = 36
    static let weekdayHeight: CGFloat = 32
    static let markerSize: CGFloat = 4
    static let markerBottom: CGFloat = 3
    static let markerSpacing: CGFloat = 2
    static let disabledOpacity = 0.42
}

/// The look of one day cell, from `.ui-calendar td` states.
struct LumenCalendarDayStyle: Equatable {
    let fill: Color
    let foreground: Color
    let weight: Font.Weight
    /// The brand dot under today's numeral, on-brand when today is selected.
    let todayMarker: Color?
    /// The dot for days with events, beside today's dot when both apply.
    let eventMarker: Color?
    let opacity: Double
    /// The brand gradient over a selected day's fill, in themes that have one.
    var gradient: LumenResolvedBrandGradient? = nil

    static func resolve(theme: LumenTheme, selected: Bool, today: Bool, outside: Bool, selectable: Bool,
                        hasEvents: Bool, highlighted: Bool) -> Self {
        let colors = theme.colors
        let foreground: Color = if selected {
            colors.onBrand
        } else {
            outside && !today ? colors.inkMuted : colors.ink
        }
        let fill: Color = if selected {
            colors.brandSolid
        } else {
            highlighted && selectable ? colors.surfaceMuted : .clear
        }
        return Self(fill: fill, foreground: foreground, weight: selected || today ? .semibold : .regular,
                    todayMarker: today ? (selected ? colors.onBrand : colors.brand) : nil,
                    eventMarker: hasEvents ? (selected ? colors.onBrand : colors.inkMuted) : nil,
                    opacity: selectable ? 1 : LumenCalendarMetrics.disabledOpacity,
                    gradient: selected ? theme.brandGradient : nil)
    }
}

private struct LumenCalendarDayButtonStyle: ButtonStyle {
    let selected: Bool
    let today: Bool
    let outside: Bool
    let selectable: Bool
    let hasEvents: Bool
    let cellSize: CGFloat
    let hitSize: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        LumenCalendarDayBody(configuration: configuration, selected: selected, today: today, outside: outside,
                             selectable: selectable, hasEvents: hasEvents, cellSize: cellSize, hitSize: hitSize)
    }
}

private struct LumenCalendarDayBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration
    let selected: Bool
    let today: Bool
    let outside: Bool
    let selectable: Bool
    let hasEvents: Bool
    let cellSize: CGFloat
    let hitSize: CGFloat

    var body: some View {
        let style = LumenCalendarDayStyle.resolve(
            theme: theme, selected: selected, today: today, outside: outside, selectable: selectable,
            hasEvents: hasEvents, highlighted: isEnabled && (configuration.isPressed || hovering))
        configuration.label
            .font(theme.font(.callout, weight: style.weight).monospacedDigit())
            .foregroundStyle(style.foreground)
            .frame(width: cellSize, height: cellSize)
            .background {
                LumenBrandFill(shape: RoundedRectangle(cornerRadius: theme.controlRadius, style: .continuous),
                               solid: style.fill, gradient: style.gradient)
            }
            .overlay(alignment: .bottom) {
                HStack(spacing: LumenCalendarMetrics.markerSpacing) {
                    if let marker = style.todayMarker { dot(marker) }
                    if let marker = style.eventMarker { dot(marker) }
                }
                .padding(.bottom, LumenCalendarMetrics.markerBottom)
                .accessibilityHidden(true)
            }
            .opacity(style.opacity)
            .frame(maxWidth: .infinity, minHeight: hitSize)
            .contentShape(Rectangle())
            .lumenHover($hovering)
    }

    private func dot(_ color: Color) -> some View {
        Circle().fill(color).frame(width: LumenCalendarMetrics.markerSize, height: LumenCalendarMetrics.markerSize)
    }
}
#endif
