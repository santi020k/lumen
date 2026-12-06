import {
  type LumenCalendarDay,
  lumenAddCalendarDays,
  lumenAddCalendarMonths,
  lumenCalendarDayValid,
  lumenCalendarOrdinal,
  lumenDateBoundsValid,
  lumenDateInBounds,
  lumenDaysInMonth
} from './DateTime'

export interface LumenCalendarEvent {
  id: string
  label: string
  startDay: LumenCalendarDay
  endDay?: LumenCalendarDay
  detail?: string
  disabled?: boolean
}

export interface LumenCalendarCell {
  index: number
  date: LumenCalendarDay | undefined
}

export interface LumenAgendaEvent {
  event: LumenCalendarEvent
  startMinute?: number
  endMinute?: number
}

export interface LumenAgendaSegment {
  event: LumenAgendaEvent
  startMinute: number | undefined
  endMinute: number | undefined
}

export interface LumenAgendaGroup {
  day: LumenCalendarDay
  segments: LumenAgendaSegment[]
}

export interface LumenSchedulePlacement {
  segment: LumenAgendaSegment
  top: number
  height: number
  lane: number
  laneCount: number
}

export interface LumenScheduleDay {
  day: LumenCalendarDay
  allDay: LumenAgendaSegment[]
  placements: LumenSchedulePlacement[]
}

export const lumenCalendarGrid = (month: LumenCalendarDay, firstWeekday: number): LumenCalendarCell[] => {
  if (!lumenCalendarDayValid(month) || !Number.isInteger(firstWeekday) || firstWeekday < 0 || firstWeekday > 6)
    return []
  const first: LumenCalendarDay = { year: month.year, month: month.month, day: 1 }
  const offset = (((lumenCalendarOrdinal(first) + 1) % 7) - firstWeekday + 7) % 7
  const cells: LumenCalendarCell[] = []
  for (let index = 0; index < 42; index += 1) cells.push({ index, date: lumenAddCalendarDays(first, index - offset) })
  return cells
}

export enum LumenCalendarMove {
  PreviousDay,
  NextDay,
  PreviousWeek,
  NextWeek,
  WeekStart,
  WeekEnd,
  PreviousMonth,
  NextMonth
}

export const lumenCalendarKeyboardDestination = (
  day: LumenCalendarDay,
  move: LumenCalendarMove,
  firstWeekday: number,
  min?: LumenCalendarDay,
  max?: LumenCalendarDay
): LumenCalendarDay | undefined => {
  if (!lumenCalendarDayValid(day) || !Number.isInteger(firstWeekday) || firstWeekday < 0 || firstWeekday > 6)
    return undefined
  const offset = (((lumenCalendarOrdinal(day) + 1) % 7) - firstWeekday + 7) % 7
  let target: LumenCalendarDay | undefined
  switch (move) {
    case LumenCalendarMove.PreviousDay:
      target = lumenAddCalendarDays(day, -1)
      break
    case LumenCalendarMove.NextDay:
      target = lumenAddCalendarDays(day, 1)
      break
    case LumenCalendarMove.PreviousWeek:
      target = lumenAddCalendarDays(day, -7)
      break
    case LumenCalendarMove.NextWeek:
      target = lumenAddCalendarDays(day, 7)
      break
    case LumenCalendarMove.WeekStart:
      target = lumenAddCalendarDays(day, -offset)
      break
    case LumenCalendarMove.WeekEnd:
      target = lumenAddCalendarDays(day, 6 - offset)
      break
    case LumenCalendarMove.PreviousMonth:
      target = lumenAddCalendarMonths(day, -1)
      break
    case LumenCalendarMove.NextMonth:
      target = lumenAddCalendarMonths(day, 1)
      break
  }
  return target !== undefined && lumenDateInBounds(target, min, max) ? target : undefined
}

export const lumenCalendarDestination = (
  month: LumenCalendarDay,
  amount: number,
  min?: LumenCalendarDay,
  max?: LumenCalendarDay
): LumenCalendarDay | undefined => {
  if (!lumenDateBoundsValid(min, max)) return undefined
  const moved = lumenAddCalendarMonths(month, amount)
  if (moved === undefined) return undefined
  const first: LumenCalendarDay = { year: moved.year, month: moved.month, day: 1 }
  const last: LumenCalendarDay = {
    year: moved.year,
    month: moved.month,
    day: lumenDaysInMonth(moved.year, moved.month)
  }
  if (min !== undefined && lumenCalendarOrdinal(last) < lumenCalendarOrdinal(min)) return undefined
  if (max !== undefined && lumenCalendarOrdinal(first) > lumenCalendarOrdinal(max)) return undefined
  return first
}

export const lumenCalendarEventsValid = (events: LumenCalendarEvent[]): boolean => {
  const ids = new Set<string>()
  for (const event of events) {
    if (
      event.id.trim().length === 0 ||
      ids.has(event.id) ||
      !lumenCalendarDayValid(event.startDay) ||
      (event.endDay !== undefined &&
        (!lumenCalendarDayValid(event.endDay) ||
          lumenCalendarOrdinal(event.endDay) < lumenCalendarOrdinal(event.startDay)))
    )
      return false
    ids.add(event.id)
  }
  return true
}

export const lumenCalendarEventsForDay = (events: LumenCalendarEvent[], date: LumenCalendarDay): LumenCalendarEvent[] =>
  events.filter(event => lumenDateInBounds(date, event.startDay, event.endDay ?? event.startDay))

export const lumenAgendaEventsValid = (events: LumenAgendaEvent[]): boolean => {
  if (!lumenCalendarEventsValid(events.map(item => item.event))) return false
  for (const item of events) {
    if (item.startMinute === undefined && item.endMinute === undefined) continue
    if (
      item.startMinute === undefined ||
      item.endMinute === undefined ||
      !Number.isInteger(item.startMinute) ||
      !Number.isInteger(item.endMinute) ||
      item.startMinute < 0 ||
      item.startMinute >= 1440 ||
      item.endMinute < 0 ||
      item.endMinute > 1440
    )
      return false
    const sameDay =
      lumenCalendarOrdinal(item.event.startDay) === lumenCalendarOrdinal(item.event.endDay ?? item.event.startDay)
    if (sameDay && item.endMinute <= item.startMinute) return false
  }
  return true
}

export const lumenAgendaDestination = (
  day: LumenCalendarDay,
  amount: number,
  dayCount: number
): LumenCalendarDay | undefined => {
  const result = lumenAddCalendarDays(day, amount)
  return result !== undefined && lumenAddCalendarDays(result, dayCount - 1) !== undefined ? result : undefined
}

export const lumenAgendaGroups = (
  events: LumenAgendaEvent[],
  start: LumenCalendarDay,
  dayCount: number
): LumenAgendaGroup[] => {
  if (
    !lumenCalendarDayValid(start) ||
    !Number.isInteger(dayCount) ||
    dayCount < 1 ||
    dayCount > 31 ||
    lumenAddCalendarDays(start, dayCount - 1) === undefined ||
    !lumenAgendaEventsValid(events)
  )
    return []
  const groups: LumenAgendaGroup[] = []
  for (let offset = 0; offset < dayCount; offset += 1) {
    const day = lumenAddCalendarDays(start, offset)
    if (day === undefined) continue
    const ordinal = lumenCalendarOrdinal(day)
    const segments: LumenAgendaSegment[] = []
    for (const item of events) {
      const first = lumenCalendarOrdinal(item.event.startDay)
      const last = lumenCalendarOrdinal(item.event.endDay ?? item.event.startDay)
      if (ordinal < first || ordinal > last) continue
      let startMinute = item.startMinute
      let endMinute = item.endMinute
      if (startMinute !== undefined && ordinal !== first) startMinute = 0
      if (endMinute !== undefined && ordinal !== last) endMinute = 1440
      if (startMinute !== undefined && endMinute !== undefined && endMinute <= startMinute) continue
      segments.push({ event: item, startMinute, endMinute })
    }
    segments.sort((left: LumenAgendaSegment, right: LumenAgendaSegment): number => {
      const difference = (left.startMinute ?? -1) - (right.startMinute ?? -1)
      if (difference !== 0) return difference
      if (left.event.event.id === right.event.event.id) return 0
      return left.event.event.id < right.event.event.id ? -1 : 1
    })
    groups.push({ day, segments })
  }
  return groups
}

export const lumenAgendaMinute = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

/** Assign lanes using rendered minimum targets, so short adjacent events cannot overlap visually. */
const placeSegments = (segments: LumenAgendaSegment[], start: number, end: number): LumenSchedulePlacement[] => {
  const placements: LumenSchedulePlacement[] = []
  for (const segment of segments) {
    if (
      segment.startMinute === undefined ||
      segment.endMinute === undefined ||
      segment.startMinute >= end ||
      segment.endMinute <= start
    )
      continue
    const top = Math.min(Math.max(segment.startMinute, start), end - 48) - start
    const height = Math.max(48, Math.min(segment.endMinute, end) - start - top)
    placements.push({ segment, top, height, lane: 0, laneCount: 1 })
  }
  placements.sort((left: LumenSchedulePlacement, right: LumenSchedulePlacement): number => left.top - right.top)
  let group: LumenSchedulePlacement[] = []
  let ends: number[] = []
  let groupEnd = -1
  for (const placement of placements) {
    if (placement.top >= groupEnd) {
      for (const item of group) item.laneCount = ends.length
      group = []
      ends = []
      groupEnd = -1
    }
    let lane = ends.findIndex(value => value <= placement.top)
    if (lane < 0) lane = ends.length
    ends[lane] = placement.top + placement.height
    placement.lane = lane
    groupEnd = Math.max(groupEnd, placement.top + placement.height)
    group.push(placement)
  }
  for (const item of group) item.laneCount = ends.length
  return placements
}

export const lumenScheduleLayout = (
  events: LumenAgendaEvent[],
  day: LumenCalendarDay,
  dayCount: number,
  startHour: number,
  endHour: number
): LumenScheduleDay[] => {
  if (
    !Number.isInteger(dayCount) ||
    dayCount < 1 ||
    dayCount > 7 ||
    !Number.isInteger(startHour) ||
    !Number.isInteger(endHour) ||
    startHour < 0 ||
    endHour > 24 ||
    startHour >= endHour
  )
    return []
  return lumenAgendaGroups(events, day, dayCount).map(
    (group: LumenAgendaGroup): LumenScheduleDay => ({
      day: group.day,
      allDay: group.segments.filter(segment => segment.startMinute === undefined),
      placements: placeSegments(group.segments, startHour * 60, endHour * 60)
    })
  )
}

export const lumenScheduleHours = (startHour: number, endHour: number): number[] => {
  if (
    !Number.isInteger(startHour) ||
    !Number.isInteger(endHour) ||
    startHour < 0 ||
    endHour > 24 ||
    startHour >= endHour
  )
    return []
  const hours: number[] = []
  for (let hour = startHour; hour <= endHour; hour += 1) hours.push(hour)
  return hours
}

export const lumenScheduleColumnWidth = (day: LumenScheduleDay): number =>
  day.placements.reduce((width, item) => Math.max(width, item.laneCount * 100), 240)

/** A move shifts the event's start date, even when the user selected an overnight continuation. */
export const lumenScheduleMoveTarget = (event: LumenAgendaEvent, amount: number): LumenCalendarDay | undefined => {
  if (!lumenAgendaEventsValid([event]) || (event.event.disabled ?? false)) return undefined
  const target = lumenAddCalendarDays(event.event.startDay, amount)
  if (target === undefined) return undefined
  const span =
    lumenCalendarOrdinal(event.event.endDay ?? event.event.startDay) - lumenCalendarOrdinal(event.event.startDay)
  return lumenAddCalendarDays(target, span) === undefined ? undefined : target
}
