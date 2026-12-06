/** Civil Gregorian dates are calendar values, never UTC instants. Months are one-based. */
export interface LumenCalendarDay {
  year: number
  month: number
  day: number
}

export interface LumenDateRangeValue {
  start: LumenCalendarDay | undefined
  end: LumenCalendarDay | undefined
}

export interface LumenTimeSelection {
  hour: number
  minute: number
}

export const lumenDaysInMonth = (year: number, month: number): number => {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28

  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31
}

export const lumenCalendarDayValid = (date: LumenCalendarDay): boolean =>
  Number.isInteger(date.year) &&
  date.year >= 1 &&
  date.year <= 9999 &&
  Number.isInteger(date.month) &&
  date.month >= 1 &&
  date.month <= 12 &&
  Number.isInteger(date.day) &&
  date.day >= 1 &&
  date.day <= lumenDaysInMonth(date.year, date.month)

export const lumenCalendarDayKey = (date: LumenCalendarDay): string =>
  `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`

export const lumenCalendarOrdinal = (date: LumenCalendarDay): number => {
  const year = date.year - 1
  let ordinal = 365 * year + Math.floor(year / 4) - Math.floor(year / 100) + Math.floor(year / 400) + date.day - 1
  for (let month = 1; month < date.month; month += 1) ordinal += lumenDaysInMonth(date.year, month)
  return ordinal
}

export const lumenAddCalendarDays = (date: LumenCalendarDay, amount: number): LumenCalendarDay | undefined => {
  if (!lumenCalendarDayValid(date) || !Number.isInteger(amount)) return undefined
  let ordinal = lumenCalendarOrdinal(date) + amount
  if (ordinal < 0 || ordinal > 3652058) return undefined
  let year = Math.min(9999, Math.floor(ordinal / 365.2425) + 1)
  while (lumenCalendarOrdinal({ year, month: 1, day: 1 }) > ordinal) year -= 1
  while (year < 9999 && lumenCalendarOrdinal({ year: year + 1, month: 1, day: 1 }) <= ordinal) year += 1
  ordinal -= lumenCalendarOrdinal({ year, month: 1, day: 1 })
  let month = 1
  while (ordinal >= lumenDaysInMonth(year, month)) {
    ordinal -= lumenDaysInMonth(year, month)
    month += 1
  }
  return { year, month, day: ordinal + 1 }
}

export const lumenAddCalendarMonths = (date: LumenCalendarDay, amount: number): LumenCalendarDay | undefined => {
  if (!lumenCalendarDayValid(date) || !Number.isInteger(amount)) return undefined
  const index = (date.year - 1) * 12 + date.month - 1 + amount
  if (index < 0 || index >= 9999 * 12) return undefined
  const year = Math.floor(index / 12) + 1
  const month = (index % 12) + 1
  return { year, month, day: Math.min(date.day, lumenDaysInMonth(year, month)) }
}

export const lumenDateBoundsValid = (min?: LumenCalendarDay, max?: LumenCalendarDay): boolean =>
  (min === undefined || lumenCalendarDayValid(min)) &&
  (max === undefined || lumenCalendarDayValid(max)) &&
  (min === undefined || max === undefined || lumenCalendarOrdinal(min) <= lumenCalendarOrdinal(max))

export const lumenDateInBounds = (date: LumenCalendarDay, min?: LumenCalendarDay, max?: LumenCalendarDay): boolean =>
  lumenCalendarDayValid(date) &&
  lumenDateBoundsValid(min, max) &&
  (min === undefined || lumenCalendarOrdinal(date) >= lumenCalendarOrdinal(min)) &&
  (max === undefined || lumenCalendarOrdinal(date) <= lumenCalendarOrdinal(max))

export const lumenClampDate = (
  date: LumenCalendarDay,
  min?: LumenCalendarDay,
  max?: LumenCalendarDay
): LumenCalendarDay => {
  if (!lumenCalendarDayValid(date) || !lumenDateBoundsValid(min, max))
    throw new RangeError('Date values and bounds must be valid ordered civil dates.')
  if (min !== undefined && lumenCalendarOrdinal(date) < lumenCalendarOrdinal(min)) return min
  if (max !== undefined && lumenCalendarOrdinal(date) > lumenCalendarOrdinal(max)) return max
  return date
}

/** Only the native-picker boundary uses Date, at local noon; years 1..99 avoid Date's 1900 offset. */
export const lumenDateForPicker = (date: LumenCalendarDay): Date => {
  if (!lumenCalendarDayValid(date)) throw new RangeError('Invalid civil date.')
  const native = new Date(2000, 0, 1, 12, 0, 0, 0)
  native.setFullYear(date.year, date.month - 1, date.day)
  return native
}

export const lumenDateFromPicker = (date: Date): LumenCalendarDay => {
  const result: LumenCalendarDay = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() }
  if (!lumenCalendarDayValid(result)) throw new RangeError('Native picker returned an invalid date.')
  return result
}

export const lumenToday = (): LumenCalendarDay => lumenDateFromPicker(new Date())

export const lumenDateRangeStart = (
  start: LumenCalendarDay,
  end: LumenCalendarDay | undefined
): LumenDateRangeValue => ({
  start,
  end: end !== undefined && lumenCalendarOrdinal(end) < lumenCalendarOrdinal(start) ? start : end
})

export const lumenTimeValid = (time: LumenTimeSelection): boolean =>
  Number.isInteger(time.hour) &&
  time.hour >= 0 &&
  time.hour < 24 &&
  Number.isInteger(time.minute) &&
  time.minute >= 0 &&
  time.minute < 60

export const lumenTimeMinutes = (time: LumenTimeSelection): number => time.hour * 60 + time.minute

export const lumenTimeInBounds = (
  time: LumenTimeSelection,
  min?: LumenTimeSelection,
  max?: LumenTimeSelection
): boolean => {
  if (
    (min !== undefined && !lumenTimeValid(min)) ||
    (max !== undefined && !lumenTimeValid(max)) ||
    (min !== undefined && max !== undefined && lumenTimeMinutes(min) > lumenTimeMinutes(max))
  ) {
    throw new RangeError('Time bounds must be valid and ordered within one day.')
  }
  return (
    lumenTimeValid(time) &&
    (min === undefined || lumenTimeMinutes(time) >= lumenTimeMinutes(min)) &&
    (max === undefined || lumenTimeMinutes(time) <= lumenTimeMinutes(max))
  )
}

export const lumenTimeKey = (time: LumenTimeSelection): string =>
  `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`
