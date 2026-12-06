import { describe, expect, test as it } from 'vitest'

import {
  type LumenAgendaEvent,
  type LumenCalendarEvent,
  LumenCalendarMove,
  lumenAgendaDestination,
  lumenAgendaEventsValid,
  lumenAgendaGroups,
  lumenAgendaMinute,
  lumenCalendarDestination,
  lumenCalendarEventsForDay,
  lumenCalendarEventsValid,
  lumenCalendarGrid,
  lumenCalendarKeyboardDestination,
  lumenScheduleColumnWidth,
  lumenScheduleHours,
  lumenScheduleLayout,
  lumenScheduleMoveTarget
} from '../src/main/ets/components/Calendar'

const day = { year: 2026, month: 12, day: 3 }
const next = { year: 2026, month: 12, day: 4 }
const timed = (id: string, startMinute: number, endMinute: number): LumenAgendaEvent => ({
  event: { id, label: id, startDay: day },
  startMinute,
  endMinute
})

describe('calendar selection and navigation', () => {
  it('builds six complete weeks aligned to the configured first weekday', () => {
    const sunday = lumenCalendarGrid(day, 0)
    const monday = lumenCalendarGrid(day, 1)
    expect(sunday).toHaveLength(42)
    expect(sunday[0]?.date).toEqual({ year: 2026, month: 11, day: 29 })
    expect(monday[0]?.date).toEqual({ year: 2026, month: 11, day: 30 })
    expect(lumenCalendarGrid({ year: 1, month: 1, day: 1 }, 0)[0]?.date).toBeUndefined()
    expect(lumenCalendarGrid(day, 7)).toEqual([])
  })

  it('moves keyboard selection by rows, week boundaries, and months without escaping bounds', () => {
    expect(lumenCalendarKeyboardDestination(day, LumenCalendarMove.PreviousWeek, 1)).toEqual({
      year: 2026,
      month: 11,
      day: 26
    })
    expect(lumenCalendarKeyboardDestination(day, LumenCalendarMove.WeekStart, 1)).toEqual({
      year: 2026,
      month: 11,
      day: 30
    })
    expect(lumenCalendarKeyboardDestination(day, LumenCalendarMove.WeekEnd, 1)).toEqual({
      year: 2026,
      month: 12,
      day: 6
    })
    expect(lumenCalendarKeyboardDestination(day, LumenCalendarMove.NextMonth, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 3
    })
    expect(lumenCalendarKeyboardDestination(day, LumenCalendarMove.PreviousDay, 1, day)).toBeUndefined()
  })

  it('permits partially bounded months but stops outside the range', () => {
    expect(lumenCalendarDestination(day, -1, { year: 2026, month: 11, day: 30 })).toEqual({
      year: 2026,
      month: 11,
      day: 1
    })
    expect(lumenCalendarDestination(day, -2, { year: 2026, month: 11, day: 30 })).toBeUndefined()
    expect(lumenCalendarDestination(day, 1, undefined, { year: 2026, month: 12, day: 31 })).toBeUndefined()
    expect(lumenAgendaDestination({ year: 9999, month: 12, day: 25 }, 1, 7)).toBeUndefined()
  })

  it('requires unique event identities and includes both all-day range endpoints', () => {
    const event: LumenCalendarEvent = { id: 'trip', label: 'Trip', startDay: day, endDay: next }
    expect(lumenCalendarEventsValid([event])).toBe(true)
    expect(lumenCalendarEventsForDay([event], day)).toEqual([event])
    expect(lumenCalendarEventsForDay([event], next)).toEqual([event])
    expect(lumenCalendarEventsValid([event, event])).toBe(false)
    expect(lumenCalendarEventsValid([{ id: 'backward', label: '', startDay: next, endDay: day }])).toBe(false)
  })
})

describe('agenda segmentation', () => {
  it('sorts all-day events before chronological timed entries', () => {
    const allDay: LumenAgendaEvent = { event: { id: 'all', label: 'Holiday', startDay: day } }
    const events = [timed('late', 900, 960), allDay, timed('early', 540, 600)]
    expect(lumenAgendaGroups(events, day, 1)[0]?.segments.map(item => item.event.event.id)).toEqual([
      'all',
      'early',
      'late'
    ])
    expect(events.map(item => item.event.id)).toEqual(['late', 'all', 'early'])
  })

  it('clips overnight events and excludes a zero-length final midnight segment', () => {
    const overnight: LumenAgendaEvent = {
      event: { id: 'night', label: 'Night', startDay: day, endDay: next },
      startMinute: 1380,
      endMinute: 60
    }
    const groups = lumenAgendaGroups([overnight], day, 2)
    expect(groups[0]?.segments[0]).toMatchObject({ startMinute: 1380, endMinute: 1440 })
    expect(groups[1]?.segments[0]).toMatchObject({ startMinute: 0, endMinute: 60 })
    overnight.endMinute = 0
    expect(lumenAgendaGroups([overnight], day, 2)[1]?.segments).toEqual([])
    expect(lumenAgendaMinute(1440)).toBe('24:00')
  })

  it('rejects incomplete time pairs, empty same-day durations, and excessive ranges', () => {
    expect(lumenAgendaEventsValid([{ event: { id: 'one', label: 'One', startDay: day }, startMinute: 30 }])).toBe(false)
    expect(lumenAgendaEventsValid([timed('zero', 30, 30)])).toBe(false)
    expect(lumenAgendaEventsValid([timed('nan', Number.NaN, 40)])).toBe(false)
    expect(lumenAgendaGroups([], day, 32)).toEqual([])
  })
})

describe('schedule collision layout', () => {
  it('allocates lanes using the rendered minimum touch targets', () => {
    const result = lumenScheduleLayout(
      [timed('one', 540, 545), timed('two', 550, 555), timed('later', 660, 720)],
      day,
      1,
      8,
      18
    )[0]
    expect(result?.placements[0]).toMatchObject({ top: 60, height: 48, lane: 0, laneCount: 2 })
    expect(result?.placements[1]).toMatchObject({ top: 70, height: 48, lane: 1, laneCount: 2 })
    expect(result?.placements[2]).toMatchObject({ top: 180, height: 60, lane: 0, laneCount: 1 })
    if (result === undefined) throw new Error('Expected a schedule day for the valid range.')
    expect(lumenScheduleColumnWidth(result)).toBeGreaterThanOrEqual(240)
  })

  it('moves an entire overnight range while preserving duration and year bounds', () => {
    const event: LumenAgendaEvent = {
      event: { id: 'night', label: 'Night', startDay: day, endDay: next },
      startMinute: 1380,
      endMinute: 60
    }
    expect(lumenScheduleMoveTarget(event, 1)).toEqual(next)
    expect(event.event.startDay).toEqual(day)
    expect(
      lumenScheduleMoveTarget(
        {
          event: {
            id: 'end',
            label: 'End',
            startDay: { year: 9999, month: 12, day: 30 },
            endDay: { year: 9999, month: 12, day: 31 }
          }
        },
        1
      )
    ).toBeUndefined()
    expect(
      lumenScheduleMoveTarget({ event: { id: 'locked', label: 'Locked', startDay: day, disabled: true } }, 1)
    ).toBeUndefined()
  })

  it('clips to visible hours and separates all-day events', () => {
    const events: LumenAgendaEvent[] = [
      timed('before', 0, 60),
      timed('clipped', 450, 510),
      timed('last', 1075, 1080),
      { event: { id: 'all', label: 'All day', startDay: day } }
    ]
    const result = lumenScheduleLayout(events, day, 1, 8, 18)[0]
    expect(result?.allDay).toHaveLength(1)
    expect(result?.placements).toHaveLength(2)
    expect(result?.placements[0]).toMatchObject({ top: 0, height: 48 })
    expect(result?.placements[1]).toMatchObject({ top: 552, height: 48 })
    expect(lumenScheduleHours(22, 24)).toEqual([22, 23, 24])
    expect(lumenScheduleLayout(events, day, 8, 8, 18)).toEqual([])
    expect(lumenScheduleLayout(events, day, 1, 18, 8)).toEqual([])
  })
})
