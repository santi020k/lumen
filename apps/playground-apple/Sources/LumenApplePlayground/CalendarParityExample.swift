import SwiftUI
import LumenUI
struct CalendarParityExample: View {
    @Environment(\.locale) private var locale
    @Environment(\.timeZone) private var timeZone

    private var selectedDateLabel: String {
        guard let day else { return String(localized: "None", locale: locale) }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        guard let date = calendar.date(from: DateComponents(year: day.year, month: day.month, day: day.day, hour: 12)) else {
            return day.key
        }
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = locale
        formatter.timeZone = timeZone
        formatter.dateStyle = .long
        return formatter.string(from: date)
    }

    @State private var month = LumenCalendarDay(year: 2026, month: 3, day: 1)
    @State private var day = LumenCalendarDay(year: 2026, month: 3, day: 8)
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    var body: some View {
        VStack(alignment: .leading) {
            LumenCheckbox("Read only", isChecked: $readOnly)
            LumenCheckbox("Loading", isChecked: $loading)
            LumenCheckbox("Error", isChecked: $error)
            if let month {
                LumenCalendar("Project calendar", visibleMonth: Binding(get: { self.month ?? month }, set: { self.month = $0 }), selectedDay: $day,
                    events: [.init(id: "review", label: "Design review", startDay: LumenCalendarDay(year: 2026, month: 3, day: 10) ?? month)],
                    min: LumenCalendarDay(year: 2026, month: 3, day: 5), max: LumenCalendarDay(year: 2026, month: 4, day: 20),
                    readOnly: readOnly, loading: loading, error: error ? "Calendar unavailable" : nil)
            }
            LumenText(.verbatim("Selected: \(selectedDateLabel)"), variant: .caption, tone: .muted)
        }
    }
}
