import { LumenCalendar, type LumenCalendarDay } from '@santi020k/lumen-react-native'
import { type ReactElement, useState } from 'react'
import { View } from 'react-native'

import { DemoCheckbox, DemoControls, DemoReadout } from './DemoControls'

const locale = 'en-US'

const selectedDateFormatter = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
  year: 'numeric'
})

// Civil dates format in UTC so the label never shifts with the device time zone.
const formatSelectedDay = (day: LumenCalendarDay): string =>
  selectedDateFormatter.format(new Date(Date.UTC(day.year, day.month - 1, day.day)))

export const CalendarParityExample = (): ReactElement => {
  const [month, setMonth] = useState<LumenCalendarDay>({ year: 2026, month: 3, day: 1 })
  const [day, setDay] = useState<LumenCalendarDay | null>({ year: 2026, month: 3, day: 8 })
  const [readOnly, setReadOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  return (
    <View style={{ gap: 16 }}>
      <LumenCalendar
        label="Project calendar"
        locale={locale}
        visibleMonth={month}
        onVisibleMonthChange={setMonth}
        selectedDay={day}
        onSelectedDayChange={setDay}
        readOnly={readOnly}
        loading={loading}
        error={error ? 'Calendar unavailable' : null}
        min={{ year: 2026, month: 3, day: 5 }}
        max={{ year: 2026, month: 4, day: 20 }}
        events={[{ id: 'review', label: 'Design review', startDay: { year: 2026, month: 3, day: 10 } }]}
      />
      <DemoReadout text={day ? `Selected: ${formatSelectedDay(day)}` : 'No selected day'} />
      <DemoControls>
        <DemoCheckbox label="Read only" checked={readOnly} onCheckedChange={setReadOnly} />
        <DemoCheckbox label="Loading" checked={loading} onCheckedChange={setLoading} />
        <DemoCheckbox label="Error" checked={error} onCheckedChange={setError} />
      </DemoControls>
    </View>
  )
}
