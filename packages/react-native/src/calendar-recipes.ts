import type { LumenBrandGradient, LumenTheme } from './theme.js'

export interface LumenCalendarDay {
  year: number
  month: number
  day: number
}
export interface LumenCalendarEvent {
  id: string
  label: string
  startDay: LumenCalendarDay
  endDay?: LumenCalendarDay
  detail?: string
  disabled?: boolean
}
export const lumenCalendarDaysInMonth = (year: number, month: number): number => {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28

  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

const isCalendarRecord = (value: unknown): value is Record<'year' | 'month' | 'day', unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  'year' in value &&
  'month' in value &&
  'day' in value

const isCalendarInteger = (value: unknown, minimum: number, maximum: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum

export const isLumenCalendarDay = (value: unknown): value is LumenCalendarDay => {
  if (!isCalendarRecord(value)) return false

  return (
    isCalendarInteger(value.year, 1, 9999) &&
    isCalendarInteger(value.month, 1, 12) &&
    isCalendarInteger(value.day, 1, lumenCalendarDaysInMonth(value.year, value.month))
  )
}
export const lumenCalendarDayKey = (day: LumenCalendarDay): string =>
  `${String(day.year).padStart(4, '0')}-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`

const calendarDateFormat = (locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  try {
    return new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' })
  } catch {
    // An invalid locale tag falls back to the runtime locale instead of breaking the header.
    return new Intl.DateTimeFormat(undefined, { ...options, calendar: 'gregory', timeZone: 'UTC' })
  }
}

/**
 * The calendar heading: the localized month and year, such as "July 2026" or "julio de 2026", like the
 * web calendar caption. The day is formatted at noon UTC in UTC, so no timezone can shift the month.
 * Falls back to the ISO `YYYY-MM` key when the runtime has no `Intl`.
 */
export const formatLumenCalendarMonth = (month: LumenCalendarDay, locale?: string): string => {
  if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') {
    return lumenCalendarDayKey(month).slice(0, 7)
  }

  const date = new Date(Date.UTC(2000, month.month - 1, 1, 12))

  // `Date.UTC` maps years 0–99 to 1900–1999, so the year is set separately.
  date.setUTCFullYear(month.year)

  return calendarDateFormat(locale, { month: 'long', year: 'numeric' }).format(date)
}

/**
 * A localized civil-day label, like the web agenda and schedule headings: `long` reads "Tuesday,
 * July 14" and `short` reads "Tue, Jul 14". The day is formatted at noon UTC in UTC, so no timezone can
 * shift it. Falls back to the ISO `YYYY-MM-DD` key when the runtime has no `Intl`.
 */
export const formatLumenCalendarDayLabel = (
  day: LumenCalendarDay,
  length: 'long' | 'short',
  locale?: string
): string => {
  if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return lumenCalendarDayKey(day)

  const date = new Date(Date.UTC(2000, 0, 1, 12))

  // `Date.UTC` maps years 0–99 to 1900–1999, so the full date is set separately.
  date.setUTCFullYear(day.year, day.month - 1, day.day)

  return calendarDateFormat(locale, { day: 'numeric', month: length, weekday: length }).format(date)
}

/**
 * Localized short weekday labels, Sunday first, matching the `weekdayLabels` contract. 2023-01-01 was a
 * Sunday, so its week supplies every weekday name.
 */
export const lumenCalendarWeekdayLabels = (locale?: string): readonly string[] => {
  if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  }

  const format = calendarDateFormat(locale, { weekday: 'short' })

  return Array.from({ length: 7 }, (_, index) => format.format(new Date(Date.UTC(2023, 0, 1 + index, 12))))
}
export const parseLumenCalendarDay = (key: string): LumenCalendarDay | null => {
  if (key.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/u.test(key)) return null

  const day = { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)), day: Number(key.slice(8, 10)) }

  return isLumenCalendarDay(day) ? day : null
}
// Integer Gregorian ordinals; never an instant or midnight in a timezone.
export const lumenCalendarOrdinal = (day: LumenCalendarDay): number => {
  const year = day.year - 1
  let ordinal = 365 * year + Math.floor(year / 4) - Math.floor(year / 100) + Math.floor(year / 400) + day.day - 1

  for (let month = 1; month < day.month; month++) ordinal += lumenCalendarDaysInMonth(day.year, month)

  return ordinal
}
export const addLumenCalendarDays = (day: LumenCalendarDay, amount: number): LumenCalendarDay | null => {
  if (!isLumenCalendarDay(day) || !Number.isInteger(amount)) return null

  let ordinal = lumenCalendarOrdinal(day) + amount

  if (ordinal < 0 || ordinal > 3652058) return null

  let year = Math.min(9999, Math.floor(ordinal / 365.2425) + 1)

  while (lumenCalendarOrdinal({ year, month: 1, day: 1 }) > ordinal) year--

  while (year < 9999 && lumenCalendarOrdinal({ year: year + 1, month: 1, day: 1 }) <= ordinal) year++

  ordinal -= lumenCalendarOrdinal({ year, month: 1, day: 1 })

  let month = 1

  while (ordinal >= lumenCalendarDaysInMonth(year, month)) {
    ordinal -= lumenCalendarDaysInMonth(year, month)

    month++
  }

  return { year, month, day: ordinal + 1 }
}
export const addLumenCalendarMonths = (day: LumenCalendarDay, amount: number): LumenCalendarDay | null => {
  if (!isLumenCalendarDay(day) || !Number.isInteger(amount)) return null

  const index = (day.year - 1) * 12 + day.month - 1 + amount

  if (index < 0 || index >= 9999 * 12) return null

  const year = Math.floor(index / 12) + 1
  const month = (index % 12) + 1

  return { year, month, day: Math.min(day.day, lumenCalendarDaysInMonth(year, month)) }
}
export const lumenCalendarGrid = (month: LumenCalendarDay, firstWeekday = 1): readonly (LumenCalendarDay | null)[] => {
  if (!isLumenCalendarDay(month) || !Number.isInteger(firstWeekday) || firstWeekday < 0 || firstWeekday > 6) return []

  const first = { ...month, day: 1 }
  const offset = (((lumenCalendarOrdinal(first) + 1) % 7) - firstWeekday + 7) % 7

  return Array.from({ length: 42 }, (_, index) => addLumenCalendarDays(first, index - offset))
}

const boundsOrdered = (min?: LumenCalendarDay, max?: LumenCalendarDay): boolean =>
  !min || !max || lumenCalendarOrdinal(min) <= lumenCalendarOrdinal(max)

export const isLumenCalendarSelectable = (
  day: LumenCalendarDay,
  min?: LumenCalendarDay,
  max?: LumenCalendarDay
): boolean => {
  if (!isLumenCalendarDay(day)) return false

  if (min && (!isLumenCalendarDay(min) || lumenCalendarOrdinal(day) < lumenCalendarOrdinal(min))) return false

  if (max && (!isLumenCalendarDay(max) || lumenCalendarOrdinal(day) > lumenCalendarOrdinal(max))) return false

  if (!boundsOrdered(min, max)) return false

  return true
}

const hasCalendarEventFields = (event: unknown): event is Record<'id' | 'label' | 'startDay', unknown> =>
  typeof event === 'object' &&
  event !== null &&
  !Array.isArray(event) &&
  'id' in event &&
  'label' in event &&
  'startDay' in event

const optionalCalendarEventFieldsValid = (event: Record<'id' | 'label' | 'startDay', unknown>): boolean => {
  if ('detail' in event && event.detail !== undefined && typeof event.detail !== 'string') return false

  return !('disabled' in event) || event.disabled === undefined || typeof event.disabled === 'boolean'
}

const isCalendarEvent = (event: unknown): event is LumenCalendarEvent => {
  if (!hasCalendarEventFields(event)) return false

  if (typeof event.id !== 'string' || event.id.length === 0 || typeof event.label !== 'string') return false

  if (!isLumenCalendarDay(event.startDay) || !optionalCalendarEventFieldsValid(event)) return false

  return !('endDay' in event) || event.endDay === undefined || isLumenCalendarDay(event.endDay)
}

export const lumenCalendarEventsForDay = (
  events: readonly LumenCalendarEvent[],
  day: LumenCalendarDay
): readonly LumenCalendarEvent[] => {
  if (!Array.isArray(events) || !isLumenCalendarDay(day)) return []

  return events.filter((event: unknown): event is LumenCalendarEvent => {
    if (!isCalendarEvent(event)) return false

    return isLumenCalendarSelectable(day, event.startDay, event.endDay ?? event.startDay)
  })
}

export interface LumenCalendarDayState {
  disabled: boolean
  hasEvents: boolean
  outside: boolean
  pressed: boolean
  selected: boolean
  today: boolean
}

export interface LumenCalendarDayAppearance {
  backgroundColor: string
  /** The theme's brand gradient over a selected day's `brandSolid` fill. */
  brandGradient?: LumenBrandGradient
  color: string
  fontWeight: number
  /** The 4pt dot under the numeral: brand for today, muted for event days, `null` for none. */
  markerColor: string | null
  opacity: number
}

// Web `.ui-calendar td[aria-disabled="true"]` fades unavailable days to 42%.
const unavailableDayOpacity = 0.42

const calendarDayColor = (theme: LumenTheme, state: LumenCalendarDayState): string => {
  if (state.selected) return theme.colors.onBrand

  if (state.today) return theme.colors.ink

  return state.outside ? theme.colors.inkMuted : theme.colors.ink
}

const calendarDayMarker = (theme: LumenTheme, state: LumenCalendarDayState): string | null => {
  if (!state.today && !state.hasEvents) return null

  if (state.selected) return theme.colors.onBrand

  return state.today ? theme.colors.brand : theme.colors.inkMuted
}

/**
 * Day cell colors (styles.css `.ui-calendar td`): ink numerals, muted days outside the month, a
 * semibold today with a brand dot, a solid brand fill for the selection with on-brand text and dot,
 * the muted surface while pressed and a 42% fade for unavailable days. Event days reuse the dot in
 * muted ink; today's brand dot takes precedence, and events stay in the accessible name. A theme with
 * a brand gradient draws it over every selected day. Like the web, an unavailable selection keeps the
 * gradient and only fades with the cell.
 */
export const resolveLumenCalendarDayAppearance = (
  theme: LumenTheme,
  state: LumenCalendarDayState
): LumenCalendarDayAppearance => {
  let backgroundColor = 'transparent'

  if (state.selected) backgroundColor = theme.colors.brandSolid
  else if (state.pressed && !state.disabled) backgroundColor = theme.colors.surfaceMuted

  const brandGradient = state.selected ? theme.appearance?.brandGradient : undefined

  return {
    backgroundColor,
    ...(brandGradient && { brandGradient }),
    color: calendarDayColor(theme, state),
    fontWeight: state.selected || state.today ? theme.fontWeights.semibold : theme.fontWeights.regular,
    markerColor: calendarDayMarker(theme, state),
    opacity: state.disabled ? unavailableDayOpacity : 1
  }
}
