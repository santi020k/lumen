import { describe, expect, test as it } from 'vitest'

import {
  lumenAddCalendarDays,
  lumenAddCalendarMonths,
  lumenCalendarDayKey,
  lumenCalendarDayValid,
  lumenCalendarOrdinal,
  lumenClampDate,
  lumenDateBoundsValid,
  lumenDateForPicker,
  lumenDateFromPicker,
  lumenDateInBounds,
  lumenDateRangeStart,
  lumenDaysInMonth,
  lumenTimeInBounds,
  lumenTimeKey,
  lumenTimeMinutes,
  lumenTimeValid
} from '../src/main/ets/components/DateTime'

const day = { year: 2026, month: 12, day: 3 }

describe('civil dates', () => {
  it('validates Gregorian leap days and the supported year boundary', () => {
    expect(lumenDaysInMonth(1900, 2)).toBe(28)
    expect(lumenDaysInMonth(2000, 2)).toBe(29)
    expect(lumenCalendarDayValid({ year: 2000, month: 2, day: 29 })).toBe(true)
    for (const value of [
      { year: 1900, month: 2, day: 29 },
      { year: 0, month: 1, day: 1 },
      { year: 10000, month: 1, day: 1 },
      { year: 2026, month: 13, day: 1 },
      { year: 2026, month: 1, day: Number.NaN }
    ])
      expect(lumenCalendarDayValid(value)).toBe(false)
    expect(lumenCalendarDayKey({ year: 7, month: 2, day: 9 })).toBe('0007-02-09')
  })

  it('adds days as civil arithmetic across DST and Gregorian transitions', () => {
    expect(lumenAddCalendarDays({ year: 2026, month: 3, day: 8 }, 1)).toEqual({ year: 2026, month: 3, day: 9 })
    expect(lumenAddCalendarDays({ year: 2000, month: 3, day: 1 }, -1)).toEqual({ year: 2000, month: 2, day: 29 })
    expect(lumenAddCalendarDays({ year: 1900, month: 3, day: 1 }, -1)).toEqual({ year: 1900, month: 2, day: 28 })
    expect(lumenAddCalendarDays({ year: 1, month: 1, day: 1 }, 3652058)).toEqual({ year: 9999, month: 12, day: 31 })
    expect(lumenAddCalendarDays({ year: 1, month: 1, day: 1 }, -1)).toBeUndefined()
    expect(lumenAddCalendarDays({ year: 9999, month: 12, day: 31 }, 1)).toBeUndefined()
    expect(lumenAddCalendarDays(day, 0.5)).toBeUndefined()
    expect(lumenCalendarOrdinal({ year: 1, month: 1, day: 1 })).toBe(0)
  })

  it('clamps month movement to the last valid day and bounds navigation', () => {
    expect(lumenAddCalendarMonths({ year: 2024, month: 1, day: 31 }, 1)).toEqual({ year: 2024, month: 2, day: 29 })
    expect(lumenAddCalendarMonths({ year: 2026, month: 1, day: 31 }, 1)).toEqual({ year: 2026, month: 2, day: 28 })
    expect(lumenAddCalendarMonths({ year: 1, month: 1, day: 1 }, -1)).toBeUndefined()
    expect(lumenAddCalendarMonths({ year: 9999, month: 12, day: 31 }, 1)).toBeUndefined()
  })

  it('round-trips local picker dates without UTC conversion or the 1900 year offset', () => {
    for (const value of [day, { year: 7, month: 2, day: 9 }, { year: 9999, month: 12, day: 31 }]) {
      const native = lumenDateForPicker(value)
      expect(native.getHours()).toBe(12)
      expect(lumenDateFromPicker(native)).toEqual(value)
    }
    expect(() => lumenDateFromPicker(new Date(Number.NaN))).toThrow(RangeError)
  })

  it('enforces inclusive bounds and ordered range updates', () => {
    const end = { year: 2026, month: 12, day: 8 }
    expect(lumenDateInBounds(day, day, end)).toBe(true)
    expect(lumenDateInBounds(end, day, end)).toBe(true)
    expect(lumenDateBoundsValid(end, day)).toBe(false)
    expect(lumenClampDate({ year: 2026, month: 1, day: 1 }, day, end)).toEqual(day)
    expect(() => lumenClampDate(day, end, day)).toThrow(RangeError)
    expect(lumenDateRangeStart(end, day)).toEqual({ start: end, end })
    expect(lumenDateRangeStart(day, undefined)).toEqual({ start: day, end: undefined })
  })
})

describe('civil time', () => {
  it('keeps minutes in the selected day with inclusive bounds', () => {
    expect(lumenTimeValid({ hour: 23, minute: 59 })).toBe(true)
    expect(lumenTimeValid({ hour: 24, minute: 0 })).toBe(false)
    expect(lumenTimeValid({ hour: 9, minute: 60 })).toBe(false)
    expect(lumenTimeMinutes({ hour: 9, minute: 30 })).toBe(570)
    expect(lumenTimeKey({ hour: 9, minute: 5 })).toBe('09:05')
    expect(lumenTimeInBounds({ hour: 9, minute: 30 }, { hour: 9, minute: 30 }, { hour: 17, minute: 0 })).toBe(true)
    expect(lumenTimeInBounds({ hour: 9, minute: 29 }, { hour: 9, minute: 30 })).toBe(false)
    expect(() => lumenTimeInBounds({ hour: 1, minute: 0 }, { hour: 23, minute: 0 }, { hour: 2, minute: 0 })).toThrow(
      RangeError
    )
  })
})
