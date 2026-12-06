import type { TextStyle, ViewStyle } from 'react-native'

import {
  addLumenCalendarDays,
  isLumenCalendarDay,
  type LumenCalendarDay,
  type LumenCalendarEvent,
  lumenCalendarOrdinal
} from './calendar-recipes.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenShadowStyle } from './recipes.js'
import type { LumenTheme } from './theme.js'

export interface LumenAgendaEvent {
  event: LumenCalendarEvent
  startMinute?: number
  endMinute?: number
}
export interface LumenAgendaSegment {
  event: LumenAgendaEvent
  startMinute: number | null
  endMinute: number | null
}
export interface LumenAgendaGroup {
  day: LumenCalendarDay
  segments: readonly LumenAgendaSegment[]
}

const validMinutes = (start: number, end: number): boolean => {
  const integers = Number.isInteger(start) && Number.isInteger(end)
  const bounds = start >= 0 && start < 1440 && end >= 0 && end <= 1440

  return integers && bounds
}

const validTiming = (start: number | undefined, end: number | undefined, span: number): boolean => {
  if (start === undefined && end === undefined) return true

  if (start === undefined || end === undefined) return false

  if (!validMinutes(start, end)) return false

  return span > 0 || end > start
}

const hasEventFields = (value: unknown): value is Record<'id' | 'label' | 'startDay', unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  'id' in value &&
  'label' in value &&
  'startDay' in value

const optionalCalendarFieldsValid = (value: Record<'id' | 'label' | 'startDay', unknown>): boolean => {
  if ('endDay' in value && value.endDay !== undefined && !isLumenCalendarDay(value.endDay)) return false

  if ('detail' in value && value.detail !== undefined && typeof value.detail !== 'string') return false

  return !('disabled' in value) || value.disabled === undefined || typeof value.disabled === 'boolean'
}

const validCalendarEvent = (value: unknown): value is LumenCalendarEvent => {
  if (
    !hasEventFields(value) ||
    typeof value.id !== 'string' ||
    value.id.trim().length === 0 ||
    typeof value.label !== 'string' ||
    !isLumenCalendarDay(value.startDay)
  )
    return false

  return optionalCalendarFieldsValid(value)
}

const hasAgendaFields = (value: unknown): value is Record<'event', unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && 'event' in value

const isOptionalMinute = (value: unknown): value is number | undefined =>
  value === undefined || typeof value === 'number'

const validEvent = (value: unknown): value is LumenAgendaEvent => {
  if (!hasAgendaFields(value) || !validCalendarEvent(value.event)) return false

  const startMinute = 'startMinute' in value ? value.startMinute : undefined
  const endMinute = 'endMinute' in value ? value.endMinute : undefined

  if (!isOptionalMinute(startMinute) || !isOptionalMinute(endMinute)) return false

  const end = value.event.endDay ?? value.event.startDay
  const span = lumenCalendarOrdinal(end) - lumenCalendarOrdinal(value.event.startDay)

  return span >= 0 && validTiming(startMinute, endMinute, span)
}

export const isLumenAgendaEventsValid = (events: readonly LumenAgendaEvent[]): boolean => {
  if (!Array.isArray(events)) return false

  const ids = new Set<string>()

  for (const input of events) {
    if (!validEvent(input) || ids.has(input.event.id)) return false

    ids.add(input.event.id)
  }

  return true
}

const clipMinute = (minute: number | undefined, boundary: boolean, fallback: number): number | null => {
  if (minute === undefined) return null

  return boundary ? minute : fallback
}

const segmentForDay = (input: LumenAgendaEvent, day: LumenCalendarDay): LumenAgendaSegment | null => {
  const ordinal = lumenCalendarOrdinal(day)
  const start = lumenCalendarOrdinal(input.event.startDay)
  const end = lumenCalendarOrdinal(input.event.endDay ?? input.event.startDay)

  if (ordinal < start || ordinal > end) return null

  const startMinute = clipMinute(input.startMinute, ordinal === start, 0)
  const endMinute = clipMinute(input.endMinute, ordinal === end, 1440)

  if (startMinute !== null && endMinute !== null && endMinute <= startMinute) return null

  return { event: input, startMinute, endMinute }
}

const sortSegments = (a: LumenAgendaSegment, b: LumenAgendaSegment): number => {
  const time = (a.startMinute ?? -1) - (b.startMinute ?? -1)

  if (time !== 0) return time

  const aID = a.event.event.id
  const bID = b.event.event.id

  if (aID === bID) return 0

  return aID < bID ? -1 : 1
}

export const lumenAgendaGroups = (
  events: readonly LumenAgendaEvent[],
  selectedDay: LumenCalendarDay,
  dayCount = 7
): readonly LumenAgendaGroup[] => {
  if (!isLumenCalendarDay(selectedDay) || !Number.isInteger(dayCount) || dayCount < 1 || dayCount > 31) return []

  if (!addLumenCalendarDays(selectedDay, dayCount - 1) || !isLumenAgendaEventsValid(events)) return []

  return Array.from({ length: dayCount }, (_, offset) => {
    const day = addLumenCalendarDays(selectedDay, offset) ?? selectedDay
    const segments = events.map(input => segmentForDay(input, day)).filter(segment => segment !== null)

    segments.sort(sortSegments)

    return { day, segments }
  })
}
export const formatLumenAgendaMinute = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

const fontWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

/**
 * Web `.ui-agenda` and `.ui-schedule` share one framed panel: the surface with the card border, the
 * large radius and the small token shadow, 16pt padding and 8pt between regions.
 */
export const resolveLumenAgendaPanelStyle = (theme: LumenTheme): ViewStyle => ({
  backgroundColor: theme.colors.surface,
  borderColor: resolveLumenCardBorderColor(theme),
  borderRadius: theme.radii.lg,
  borderWidth: resolveLumenBorderWidth(theme),
  gap: theme.spacing.sm,
  padding: theme.spacing.lg,
  ...resolveLumenShadowStyle(theme, 'sm')
})

/** Web agenda and schedule headings: 15pt semibold ink at 1.4 with -0.005em tracking. */
export const resolveLumenAgendaHeadingStyle = (theme: LumenTheme): TextStyle => ({
  color: theme.colors.ink,
  flexShrink: 1,
  fontSize: 15,
  fontWeight: fontWeight(theme.fontWeights.semibold),
  letterSpacing: -0.075,
  lineHeight: 21
})

export interface LumenAgendaRowStyle {
  /** The hairline between neighboring rows. */
  divider: ViewStyle
  heading: TextStyle
  muted: TextStyle
  row: ViewStyle
  time: TextStyle
  title: TextStyle
}

/**
 * Web `.ui-agenda` rows: a 14pt medium ink title leading a 13pt muted tabular time, 10pt vertical
 * padding, and a surface-line hairline between rows; day headings are 13pt semibold and muted. A
 * pressed row fills with the muted surface, bleeding 8pt past the text so the fill never hugs it.
 */
export const resolveLumenAgendaRowStyle = (theme: LumenTheme, pressed: boolean): LumenAgendaRowStyle => ({
  divider: { backgroundColor: resolveLumenCardBorderColor(theme), height: resolveLumenBorderWidth(theme) },
  heading: {
    color: theme.colors.inkMuted,
    fontSize: 13,
    fontWeight: fontWeight(theme.fontWeights.semibold),
    lineHeight: 18
  },
  muted: { color: theme.colors.inkMuted, fontSize: 13, lineHeight: 18 },
  row: {
    alignItems: 'baseline',
    backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
    borderRadius: theme.radii.sm,
    flexDirection: 'row',
    gap: theme.spacing.lg,
    justifyContent: 'space-between',
    marginHorizontal: -theme.spacing.sm,
    minHeight: 44,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 10
  },
  time: {
    color: theme.colors.inkMuted,
    flexShrink: 0,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    lineHeight: 20
  },
  title: {
    color: theme.colors.ink,
    fontSize: theme.fontSizes.sm,
    fontWeight: fontWeight(theme.fontWeights.medium),
    lineHeight: 20
  }
})
