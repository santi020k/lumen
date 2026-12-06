import type { TextStyle, ViewStyle } from 'react-native'

import { type LumenAgendaEvent, type LumenAgendaSegment, lumenAgendaGroups } from './agenda-recipes.js'
import type { LumenCalendarDay } from './calendar-recipes.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor } from './recipes.js'
import type { LumenTheme } from './theme.js'

export interface LumenSchedulePlacement {
  segment: LumenAgendaSegment
  top: number
  height: number
  lane: number
  laneCount: number
}
export interface LumenScheduleDay {
  day: LumenCalendarDay
  allDay: readonly LumenAgendaSegment[]
  placements: readonly LumenSchedulePlacement[]
}

const assignLanes = (placements: LumenSchedulePlacement[]): LumenSchedulePlacement[] => {
  let group: LumenSchedulePlacement[] = []
  let laneEnds: number[] = []
  let groupEnd = -1

  const finish = (): void => {
    for (const item of group) item.laneCount = laneEnds.length
  }

  for (const item of placements) {
    if (item.top >= groupEnd) {
      finish()

      group = []

      laneEnds = []
    }

    let lane = laneEnds.findIndex(value => value <= item.top)

    if (lane < 0) lane = laneEnds.length

    laneEnds[lane] = item.top + item.height

    item.lane = lane

    groupEnd = Math.max(groupEnd, item.top + item.height)

    group.push(item)
  }

  finish()

  return placements
}

const placeSegments = (
  segments: readonly LumenAgendaSegment[],
  start: number,
  end: number
): LumenSchedulePlacement[] => {
  const placements: LumenSchedulePlacement[] = []

  for (const segment of segments) {
    if (segment.startMinute === null || segment.endMinute === null) continue

    if (segment.startMinute >= end || segment.endMinute <= start) continue

    const top = Math.min(Math.max(segment.startMinute, start), end - 48) - start
    const height = Math.max(48, Math.min(segment.endMinute, end) - start - top)

    placements.push({ segment, top, height, lane: 0, laneCount: 1 })
  }

  placements.sort((a, b) => a.top - b.top)

  return assignLanes(placements)
}

const validHours = (start: number, end: number): boolean => {
  const integers = Number.isInteger(start) && Number.isInteger(end)

  return integers && start >= 0 && end <= 24 && start < end
}

export const lumenScheduleLayout = (
  events: readonly LumenAgendaEvent[],
  selectedDay: LumenCalendarDay,
  dayCount = 7,
  startHour = 8,
  endHour = 18
): readonly LumenScheduleDay[] => {
  if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 7) return []

  if (!validHours(startHour, endHour)) return []

  return lumenAgendaGroups(events, selectedDay, dayCount).map(group => ({
    day: group.day,
    allDay: group.segments.filter(segment => segment.startMinute === null),
    placements: placeSegments(group.segments, startHour * 60, endHour * 60)
  }))
}

const fontWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

export interface LumenScheduleEventChrome {
  container: ViewStyle
  time: TextStyle
  title: TextStyle
}

/**
 * Web `.ui-schedule [data-ui-schedule-event]`: a flat brand-soft block with a 3pt brand bar on its
 * leading edge, half the small radius and 6×8 padding, a 13pt medium ink title and a 12pt ink-soft time.
 */
export const resolveLumenScheduleEventChrome = (theme: LumenTheme): LumenScheduleEventChrome => ({
  container: {
    backgroundColor: theme.colors.brandSoft,
    borderRadius: theme.radii.sm / 2,
    borderStartColor: theme.colors.brand,
    borderStartWidth: 3,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6
  },
  time: { color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs, fontVariant: ['tabular-nums'], lineHeight: 16 },
  title: {
    color: theme.colors.ink,
    fontSize: 13,
    fontWeight: fontWeight(theme.fontWeights.medium),
    lineHeight: 18
  }
})

export interface LumenScheduleGridStyle {
  /** The rule between day columns, on each column's leading edge. */
  column: ViewStyle
  dayHeading: TextStyle
  /** The rule along each hour. */
  hourRule: ViewStyle
  hourLabel: TextStyle
}

/**
 * Web `.ui-schedule` slots divide with surface-line column rules; day headings are 13pt semibold
 * ink-soft and the hour labels in the leading time column are 12pt muted tabular figures.
 */
export const resolveLumenScheduleGridStyle = (theme: LumenTheme): LumenScheduleGridStyle => {
  const rule = { color: resolveLumenCardBorderColor(theme), width: resolveLumenBorderWidth(theme) }

  return {
    column: { borderColor: rule.color, borderStartWidth: rule.width },
    dayHeading: {
      color: theme.colors.inkSoft,
      fontSize: 13,
      fontWeight: fontWeight(theme.fontWeights.semibold),
      lineHeight: 18
    },
    hourRule: { borderColor: rule.color, borderTopWidth: rule.width },
    hourLabel: {
      color: theme.colors.inkMuted,
      fontSize: theme.fontSizes.xs,
      fontVariant: ['tabular-nums'],
      lineHeight: 16
    }
  }
}
