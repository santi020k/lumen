import { DatePicker as AntDatePicker } from 'antd'

/**
 * antd's default DatePicker is built on dayjs, which is not a direct dependency
 * of this project (so it cannot be imported to create values). antd officially
 * supports plugging in any date library through `DatePicker.generatePicker`, so
 * this module supplies a small adapter for native `Date`.
 */

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]
const MONTHS_SHORT = MONTHS_LONG.map((m) => m.slice(0, 3))
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const WEEKDAYS_SHORT = WEEKDAYS_LONG.map((d) => d.slice(0, 3))
const WEEKDAYS_MIN = WEEKDAYS_LONG.map((d) => d.slice(0, 2))

const pad = (value: number, length = 2): string => String(value).padStart(length, '0')

const clone = (date: Date): Date => new Date(date.getTime())

const daysInMonth = (year: number, month: number): number => new Date(year, month + 1, 0).getDate()

const ordinal = (n: number): string => {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

/** Moves to a year/month while clamping the day (e.g. Jan 31 + 1 month = Feb 28). */
const withYearMonth = (date: Date, year: number, month: number): Date => {
  const next = clone(date)
  const day = date.getDate()
  next.setDate(1)
  next.setFullYear(year, month, 1)
  next.setDate(Math.min(day, daysInMonth(next.getFullYear(), next.getMonth())))
  return next
}

const weekFirstDate = (date: Date): Date => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - start.getDay())
  return start
}

const weekOfYear = (date: Date): number => {
  // US convention: weeks start on Sunday and week 1 contains January 1st.
  const firstWeekStart = weekFirstDate(new Date(date.getFullYear(), 0, 1))
  const current = weekFirstDate(date)
  const diffDays = Math.round((current.getTime() - firstWeekStart.getTime()) / 86_400_000)
  return Math.floor(diffDays / 7) + 1
}

const TOKEN_PATTERN =
  /\[([^\]]*)]|YYYY|gggg|YY|MMMM|MMM|MM|M|Do|DD|D|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|SSS|A|a|Q|wo|ww|w/g

const formatDate = (date: Date, format: string): string =>
  format.replace(TOKEN_PATTERN, (token: string, literal: string | undefined) => {
    if (literal !== undefined) return literal
    const hours = date.getHours()
    switch (token) {
      case 'YYYY':
      case 'gggg':
        return pad(date.getFullYear(), 4)
      case 'YY':
        return pad(date.getFullYear() % 100)
      case 'MMMM':
        return MONTHS_LONG[date.getMonth()] ?? ''
      case 'MMM':
        return MONTHS_SHORT[date.getMonth()] ?? ''
      case 'MM':
        return pad(date.getMonth() + 1)
      case 'M':
        return String(date.getMonth() + 1)
      case 'Do':
        return ordinal(date.getDate())
      case 'DD':
        return pad(date.getDate())
      case 'D':
        return String(date.getDate())
      case 'dddd':
        return WEEKDAYS_LONG[date.getDay()] ?? ''
      case 'ddd':
        return WEEKDAYS_SHORT[date.getDay()] ?? ''
      case 'dd':
        return WEEKDAYS_MIN[date.getDay()] ?? ''
      case 'd':
        return String(date.getDay())
      case 'HH':
        return pad(hours)
      case 'H':
        return String(hours)
      case 'hh':
        return pad(hours % 12 || 12)
      case 'h':
        return String(hours % 12 || 12)
      case 'mm':
        return pad(date.getMinutes())
      case 'm':
        return String(date.getMinutes())
      case 'ss':
        return pad(date.getSeconds())
      case 's':
        return String(date.getSeconds())
      case 'SSS':
        return pad(date.getMilliseconds(), 3)
      case 'A':
        return hours < 12 ? 'AM' : 'PM'
      case 'a':
        return hours < 12 ? 'am' : 'pm'
      case 'Q':
        return String(Math.floor(date.getMonth() / 3) + 1)
      case 'wo':
        return ordinal(weekOfYear(date))
      case 'ww':
        return pad(weekOfYear(date))
      case 'w':
        return String(weekOfYear(date))
      default:
        return token
    }
  })

type Field = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

const PARSE_TOKENS: Record<string, { pattern: string; field: Field; monthNames?: string[] }> = {
  YYYY: { pattern: '(\\d{4})', field: 'year' },
  MMMM: { pattern: `(${MONTHS_LONG.join('|')})`, field: 'month', monthNames: MONTHS_LONG },
  MMM: { pattern: `(${MONTHS_SHORT.join('|')})`, field: 'month', monthNames: MONTHS_SHORT },
  MM: { pattern: '(\\d{2})', field: 'month' },
  M: { pattern: '(\\d{1,2})', field: 'month' },
  DD: { pattern: '(\\d{2})', field: 'day' },
  D: { pattern: '(\\d{1,2})', field: 'day' },
  HH: { pattern: '(\\d{2})', field: 'hour' },
  H: { pattern: '(\\d{1,2})', field: 'hour' },
  mm: { pattern: '(\\d{2})', field: 'minute' },
  ss: { pattern: '(\\d{2})', field: 'second' }
}

const PARSE_PATTERN = /\[([^\]]*)]|YYYY|MMMM|MMM|MM|M|DD|D|HH|H|mm|ss/g

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const parseWithFormat = (text: string, format: string): Date | null => {
  const fields: { field: Field; monthNames?: string[] }[] = []
  let source = ''
  let lastIndex = 0
  for (const match of format.matchAll(PARSE_PATTERN)) {
    source += escapeRegExp(format.slice(lastIndex, match.index))
    const [token, literal] = match
    const spec = PARSE_TOKENS[token]
    if (literal !== undefined) {
      source += escapeRegExp(literal)
    } else if (spec) {
      source += spec.pattern
      fields.push({ field: spec.field, monthNames: spec.monthNames })
    }
    lastIndex = match.index + token.length
  }
  source += escapeRegExp(format.slice(lastIndex))

  const result = new RegExp(`^${source}$`, 'i').exec(text.trim())
  if (!result) return null

  const values: Record<Field, number> = { year: new Date().getFullYear(), month: 0, day: 1, hour: 0, minute: 0, second: 0 }
  for (const [index, { field, monthNames }] of fields.entries()) {
    const raw = result[index + 1]
    if (raw === undefined) return null
    if (monthNames) {
      const monthIndex = monthNames.findIndex((name) => name.toLowerCase() === raw.toLowerCase())
      if (monthIndex < 0) return null
      values.month = monthIndex
    } else {
      const numeric = Number(raw)
      values[field] = field === 'month' ? numeric - 1 : numeric
    }
  }

  const date = new Date(values.year, values.month, values.day, values.hour, values.minute, values.second)
  const valid =
    date.getFullYear() === values.year &&
    date.getMonth() === values.month &&
    date.getDate() === values.day &&
    date.getHours() === values.hour &&
    date.getMinutes() === values.minute
  return valid ? date : null
}

/** Parses a `YYYY-MM-DD` string as a local calendar date. */
export const parseISODate = (value: string): Date => {
  const parsed = parseWithFormat(value.slice(0, 10), 'YYYY-MM-DD')
  return parsed ?? new Date(value)
}

/** Serialises a Date to a local `YYYY-MM-DD` string. */
export const toISODate = (date: Date): string => formatDate(date, 'YYYY-MM-DD')

export const DatePicker = AntDatePicker.generatePicker<Date>({
  getNow: () => new Date(),
  getFixedDate: (fixed) => parseISODate(fixed),
  getEndDate: (date) => {
    const end = clone(date)
    end.setDate(daysInMonth(date.getFullYear(), date.getMonth()))
    return end
  },
  getWeekDay: (date) => date.getDay(),
  getYear: (date) => date.getFullYear(),
  getMonth: (date) => date.getMonth(),
  getDate: (date) => date.getDate(),
  getHour: (date) => date.getHours(),
  getMinute: (date) => date.getMinutes(),
  getSecond: (date) => date.getSeconds(),
  getMillisecond: (date) => date.getMilliseconds(),
  addYear: (date, diff) => withYearMonth(date, date.getFullYear() + diff, date.getMonth()),
  addMonth: (date, diff) => withYearMonth(date, date.getFullYear(), date.getMonth() + diff),
  addDate: (date, diff) => {
    const next = clone(date)
    next.setDate(next.getDate() + diff)
    return next
  },
  setYear: (date, year) => withYearMonth(date, year, date.getMonth()),
  setMonth: (date, month) => withYearMonth(date, date.getFullYear(), month),
  setDate: (date, day) => {
    const next = clone(date)
    next.setDate(day)
    return next
  },
  setHour: (date, hour) => {
    const next = clone(date)
    next.setHours(hour)
    return next
  },
  setMinute: (date, minute) => {
    const next = clone(date)
    next.setMinutes(minute)
    return next
  },
  setSecond: (date, second) => {
    const next = clone(date)
    next.setSeconds(second)
    return next
  },
  setMillisecond: (date, millisecond) => {
    const next = clone(date)
    next.setMilliseconds(millisecond)
    return next
  },
  isAfter: (date1, date2) => date1.getTime() > date2.getTime(),
  isValidate: (date) => !Number.isNaN(date.getTime()),
  locale: {
    getWeekFirstDay: () => 0,
    getWeekFirstDate: (_locale, date) => weekFirstDate(date),
    getWeek: (_locale, date) => weekOfYear(date),
    getShortWeekDays: () => WEEKDAYS_MIN,
    getShortMonths: () => MONTHS_SHORT,
    format: (_locale, date, format) => formatDate(date, format),
    parse: (_locale, text, formats) => {
      for (const format of formats) {
        const parsed = parseWithFormat(text, format)
        if (parsed) return parsed
      }
      return null
    }
  }
})
