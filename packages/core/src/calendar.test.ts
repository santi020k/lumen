import { afterEach, expect, test, vi } from 'vitest'

import {
  addLumenCalendarDays,
  addLumenCalendarMonths,
  clampLumenCalendarDate,
  compareLumenCalendarDates,
  createLumenCalendarDate,
  formatLumenCalendarDate,
  formatLumenCalendarMonth,
  getLumenCalendarFocusDate,
  getLumenCalendarGridStart,
  getLumenCalendarToday,
  isLumenCalendarDateDisabled,
  type LumenCalendarAvailability,
  parseLumenCalendarMonth,
  startOfLumenCalendarMonth
} from './calendar.js'
import { parseLumenDate } from './dates.js'

const day = (value: string): Date => {
  const date = parseLumenDate(value)

  if (!date) throw new Error(`Invalid test date ${value}`)

  return date
}

const open: LumenCalendarAvailability = { disabled: false, max: null, min: null }

afterEach(() => {
  vi.useRealTimers()
})

test('steps by day and month without overflowing short months', () => {
  expect(formatLumenCalendarDate(addLumenCalendarDays(day('2026-12-31'), 1))).toBe('2027-01-01')
  expect(formatLumenCalendarDate(addLumenCalendarMonths(day('2026-01-31'), 1))).toBe('2026-02-28')
  expect(formatLumenCalendarDate(addLumenCalendarMonths(day('2028-01-31'), 1))).toBe('2028-02-29')
  expect(formatLumenCalendarDate(addLumenCalendarMonths(day('2026-01-15'), -1))).toBe('2025-12-15')
})

test('keeps years below 100 instead of reading them as 19xx', () => {
  expect(formatLumenCalendarDate(createLumenCalendarDate(50, 0, 1))).toBe('0050-01-01')
})

test.each(['2026-1', '2026-13', '2026-01-01', '0000-01', ' 2026-01', '', null, undefined])(
  'rejects %j as a month',
  value => {
    expect(parseLumenCalendarMonth(value)).toBeNull()
  }
)

test('reads a month as its first day and starts its grid on Monday', () => {
  const month = parseLumenCalendarMonth('2026-12')

  expect(month && formatLumenCalendarDate(month)).toBe('2026-12-01')
  expect(formatLumenCalendarDate(startOfLumenCalendarMonth(day('2026-12-25')))).toBe('2026-12-01')
  expect(formatLumenCalendarMonth(day('2026-12-25'))).toBe('2026-12')
  expect(formatLumenCalendarDate(getLumenCalendarGridStart(day('2026-12-01')))).toBe('2026-11-30')
  expect(formatLumenCalendarDate(getLumenCalendarGridStart(day('2026-06-01')))).toBe('2026-06-01')
})

test('treats bounds as inclusive and a missing bound as open', () => {
  const bounds = { disabled: false, max: day('2026-12-20'), min: day('2026-12-10') }

  expect(compareLumenCalendarDates(day('2026-12-10'), null)).toBe(0)
  expect(isLumenCalendarDateDisabled(day('2026-12-10'), bounds)).toBe(false)
  expect(isLumenCalendarDateDisabled(day('2026-12-20'), bounds)).toBe(false)
  expect(isLumenCalendarDateDisabled(day('2026-12-09'), bounds)).toBe(true)
  expect(isLumenCalendarDateDisabled(day('2026-12-21'), bounds)).toBe(true)
  expect(isLumenCalendarDateDisabled(day('2026-12-15'), { ...bounds, disabled: true })).toBe(true)
  expect(clampLumenCalendarDate(day('2026-12-01'), bounds.min, bounds.max)).toBe(bounds.min)
  expect(clampLumenCalendarDate(day('2026-12-31'), bounds.min, bounds.max)).toBe(bounds.max)
})

test("uses the visitor's local day for today", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 23, 59) })

  expect(formatLumenCalendarDate(getLumenCalendarToday())).toBe('2026-12-25')
})

test('gives the tab stop to the first preferred date that is available in the visible month', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 12) })

  const month = day('2026-12-01')
  const focus = (availability: LumenCalendarAvailability, ...dates: (Date | null | undefined)[]): string =>
    formatLumenCalendarDate(getLumenCalendarFocusDate(month, availability, dates))

  expect(focus(open, day('2026-12-04'), day('2026-12-09'))).toBe('2026-12-04')
  expect(focus(open, null, day('2026-12-09'))).toBe('2026-12-09')
  expect(focus(open, day('2027-01-04'), undefined)).toBe('2026-12-25')
  expect(formatLumenCalendarDate(getLumenCalendarFocusDate(day('2026-11-01'), open, []))).toBe('2026-11-01')
})

test('falls back to the first available day, then to the month itself', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 12) })

  const month = day('2026-11-01')
  const late = { disabled: false, max: null, min: day('2026-11-18') }

  expect(formatLumenCalendarDate(getLumenCalendarFocusDate(month, late, []))).toBe('2026-11-18')
  expect(getLumenCalendarFocusDate(month, { ...open, disabled: true }, [])).toBe(month)
})
