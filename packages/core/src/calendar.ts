import { parseLumenDate } from './dates.js'

/** What a calendar lets people pick. Bounds are inclusive; `null` leaves that side open. */
export interface LumenCalendarAvailability {
  disabled: boolean
  max: Date | null
  min: Date | null
}

/** Calendar days are UTC midnights, so day and month steps never cross a daylight saving change. */
export const createLumenCalendarDate = (year: number, month: number, day: number): Date => {
  const date = new Date(0)

  date.setUTCFullYear(year, month, day)

  return date
}

/** Reads a `YYYY-MM` month as its first day. */
export const parseLumenCalendarMonth = (value: string | null | undefined): Date | null =>
  value ? parseLumenDate(`${value}-01`) : null

export const formatLumenCalendarDate = (date: Date): string => date.toISOString().split('T')[0] ?? ''

export const formatLumenCalendarMonth = (date: Date): string => formatLumenCalendarDate(date).slice(0, -3)

export const startOfLumenCalendarMonth = (date: Date): Date =>
  createLumenCalendarDate(date.getUTCFullYear(), date.getUTCMonth(), 1)

export const addLumenCalendarDays = (date: Date, days: number): Date =>
  createLumenCalendarDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)

const getDaysInMonth = (date: Date): number =>
  createLumenCalendarDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 0).getUTCDate()

/** Keeps the day of the month where it exists; January 31 plus one month is the last day of February. */
export const addLumenCalendarMonths = (date: Date, months: number): Date => {
  const target = createLumenCalendarDate(date.getUTCFullYear(), date.getUTCMonth() + months, 1)

  return createLumenCalendarDate(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    Math.min(date.getUTCDate(), getDaysInMonth(target))
  )
}

/** Returns -1, 0 or 1. A missing bound never restricts a date, so it compares as equal. */
export const compareLumenCalendarDates = (date: Date, other: Date | null): number =>
  other ? Math.sign(date.getTime() - other.getTime()) : 0

/** The visitor's local day, as a calendar date. */
export const getLumenCalendarToday = (): Date => {
  const today = new Date()

  return createLumenCalendarDate(today.getFullYear(), today.getMonth(), today.getDate())
}

/** The Monday that starts a month's grid. */
export const getLumenCalendarGridStart = (month: Date): Date =>
  addLumenCalendarDays(month, -((month.getUTCDay() + 6) % 7))

export const clampLumenCalendarDate = (date: Date, min: Date | null, max: Date | null): Date => {
  if (min && compareLumenCalendarDates(date, min) < 0) return min

  if (max && compareLumenCalendarDates(date, max) > 0) return max

  return date
}

export const isLumenCalendarDateDisabled = (date: Date, { disabled, max, min }: LumenCalendarAvailability): boolean =>
  disabled || compareLumenCalendarDates(date, min) < 0 || compareLumenCalendarDates(date, max) > 0

/**
 * The day that holds the grid's one tab stop: the first preferred date available in the visible month,
 * then today, then the month's first available day.
 */
export const getLumenCalendarFocusDate = (
  month: Date,
  availability: LumenCalendarAvailability,
  preferredDates: readonly (Date | null | undefined)[]
): Date => {
  const visibleMonth = formatLumenCalendarMonth(month)

  for (const candidate of [...preferredDates, getLumenCalendarToday()]) {
    if (
      candidate &&
      formatLumenCalendarMonth(candidate) === visibleMonth &&
      !isLumenCalendarDateDisabled(candidate, availability)
    )
      return candidate
  }

  for (let index = 0; index < getDaysInMonth(month); index += 1) {
    const date = addLumenCalendarDays(month, index)

    if (!isLumenCalendarDateDisabled(date, availability)) return date
  }

  return month
}
