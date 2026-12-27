import { describe, expect, test as it, test } from 'vitest'

import {
  addLumenCalendarDays,
  addLumenCalendarMonths,
  formatLumenCalendarDayLabel,
  formatLumenCalendarMonth,
  isLumenCalendarDay,
  isLumenCalendarSelectable,
  lumenCalendarDayKey,
  lumenCalendarEventsForDay,
  lumenCalendarGrid,
  lumenCalendarWeekdayLabels,
  parseLumenCalendarDay,
  resolveLumenCalendarDayAppearance
} from './calendar-recipes.js'
import { createLumenTheme } from './theme.js'
import { auraTheme } from './themes/aura.js'

const march = { year: 2026, month: 3, day: 8 }
test('ignores malformed decoded event rows and collections', () => {
  const valid = { id: 'work', label: 'Work', startDay: march }
  const malformed: unknown[] = [
    null,
    undefined,
    42,
    'event',
    [],
    {},
    { ...valid, id: null },
    { ...valid, label: null },
    { ...valid, startDay: null },
    { ...valid, endDay: null },
    { ...valid, detail: 42 },
    { ...valid, disabled: 'false' }
  ]

  expect(Reflect.apply(lumenCalendarEventsForDay, undefined, [[...malformed, valid], march])).toEqual([valid])

  for (const events of [null, undefined, {}, 'events']) {
    expect(Reflect.apply(lumenCalendarEventsForDay, undefined, [events, march])).toEqual([])
  }
})
describe('civil calendar', () => {
  it('rejects invalid and adversarial day keys', () => {
    for (const key of ['2026-02-29', '1900-02-29', '0000-01-01', '2026-13-01', '2026-01-00', '9'.repeat(100000)])
      expect(parseLumenCalendarDay(key)).toBeNull()
    expect(parseLumenCalendarDay('2000-02-29')).toEqual({ year: 2000, month: 2, day: 29 })
  })
  it('crosses DST and leap transitions without instants', () => {
    expect(addLumenCalendarDays(march, 1)).toEqual({ year: 2026, month: 3, day: 9 })
    expect(addLumenCalendarDays({ year: 2024, month: 2, day: 28 }, 2)).toEqual({ year: 2024, month: 3, day: 1 })
    expect(addLumenCalendarMonths({ year: 2024, month: 1, day: 31 }, 1)).toEqual({ year: 2024, month: 2, day: 29 })
    expect(addLumenCalendarDays({ year: 1, month: 1, day: 1 }, -1)).toBeNull()
    expect(addLumenCalendarDays({ year: 9999, month: 12, day: 31 }, 1)).toBeNull()
  })
  it('aligns configurable weekdays and preserves selection input', () => {
    expect(lumenCalendarDayKey(lumenCalendarGrid(march, 0)[0] ?? march)).toBe('2026-03-01')
    expect(lumenCalendarDayKey(lumenCalendarGrid(march, 1)[0] ?? march)).toBe('2026-02-23')
    expect(lumenCalendarGrid(march, -1)).toEqual([])
    expect(isLumenCalendarSelectable(march, { ...march, day: 9 }, { ...march, day: 7 })).toBe(false)
    expect(isLumenCalendarSelectable(march, march, march)).toBe(true)
    expect(march.day).toBe(8)
  })
  it('shows inclusive event indicators and rejects inverted ranges', () => {
    const events = [
      { id: 'work', label: 'Work', startDay: march, endDay: { ...march, day: 10 } },
      { id: 'bad', label: 'Bad', startDay: { ...march, day: 10 }, endDay: march }
    ]
    expect(lumenCalendarEventsForDay(events, { ...march, day: 10 }).map(event => event.id)).toEqual(['work'])
    expect(lumenCalendarEventsForDay(events, { ...march, day: 11 })).toEqual([])
  })
})

test.each([
  null,
  undefined,
  42,
  '2026-03-08',
  [],
  {},
  { year: '2026', month: 3, day: 8 },
  { year: 2026, month: null, day: 8 },
  { year: 2026, month: 3, day: undefined }
])('rejects malformed decoded calendar days: %s', value => {
  expect(isLumenCalendarDay(value)).toBe(false)
  expect(Reflect.apply(lumenCalendarGrid, undefined, [value])).toEqual([])
})

describe('calendar day appearance', () => {
  const theme = createLumenTheme('light')
  const { colors } = theme
  const rest = { disabled: false, hasEvents: false, outside: false, pressed: false, selected: false, today: false }

  it('draws ink numerals on a clear cell and mutes days outside the month', () => {
    expect(resolveLumenCalendarDayAppearance(theme, rest)).toEqual({
      backgroundColor: 'transparent',
      color: colors.ink,
      fontWeight: 400,
      markerColor: null,
      opacity: 1
    })
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, outside: true }).color).toBe(colors.inkMuted)
  })

  it('marks today with a semibold numeral and a brand dot, even outside the month', () => {
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, today: true, outside: true })).toMatchObject({
      color: colors.ink,
      fontWeight: 600,
      markerColor: colors.brand
    })
  })

  it('fills the selection with the solid brand and turns its numeral and dot on-brand', () => {
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, selected: true, today: true })).toEqual({
      backgroundColor: colors.brandSolid,
      color: colors.onBrand,
      fontWeight: 600,
      markerColor: colors.onBrand,
      opacity: 1
    })
  })

  it('shows the muted surface while pressed but never on unavailable or selected days', () => {
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, pressed: true }).backgroundColor).toBe(
      colors.surfaceMuted
    )
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, pressed: true, disabled: true })).toMatchObject({
      backgroundColor: 'transparent',
      opacity: 0.42
    })
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, pressed: true, selected: true }).backgroundColor).toBe(
      colors.brandSolid
    )
  })

  it('draws a gradient theme over selected days and fades it with an unavailable one', () => {
    const aura = createLumenTheme('dark', { definition: auraTheme })
    const gradient = { angle: 135, stops: auraTheme.brandGradient.dark }

    expect(resolveLumenCalendarDayAppearance(aura, { ...rest, selected: true })).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      brandGradient: gradient,
      color: aura.colors.onBrand
    })
    expect(resolveLumenCalendarDayAppearance(aura, { ...rest, selected: true, pressed: true }).brandGradient).toEqual(
      gradient
    )
    // Web `td[aria-disabled]` only lowers the opacity, so the selected fill keeps its gradient.
    expect(resolveLumenCalendarDayAppearance(aura, { ...rest, selected: true, disabled: true })).toMatchObject({
      backgroundColor: aura.colors.brandSolid,
      brandGradient: gradient,
      opacity: 0.42
    })
    expect(resolveLumenCalendarDayAppearance(aura, { ...rest, today: true })).not.toHaveProperty('brandGradient')
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, selected: true })).not.toHaveProperty('brandGradient')
  })

  it('dots event days in muted ink while today keeps its brand dot', () => {
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, hasEvents: true }).markerColor).toBe(colors.inkMuted)
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, hasEvents: true, today: true }).markerColor).toBe(
      colors.brand
    )
    expect(resolveLumenCalendarDayAppearance(theme, { ...rest, hasEvents: true, selected: true }).markerColor).toBe(
      colors.onBrand
    )
  })
})

describe('calendar headings', () => {
  it('formats the localized month and year instead of the ISO month key', () => {
    expect(formatLumenCalendarMonth({ year: 2026, month: 7, day: 1 }, 'en-US')).toBe('July 2026')
    expect(formatLumenCalendarMonth({ year: 2026, month: 7, day: 1 }, 'en-US-u-ca-persian')).toBe('July 2026')
    expect(formatLumenCalendarMonth({ year: 2026, month: 7, day: 31 }, 'es')).toBe('julio de 2026')
    // Month boundaries stay in their month in every runtime timezone.
    expect(formatLumenCalendarMonth({ year: 2026, month: 1, day: 1 }, 'en-US')).toBe('January 2026')
    expect(formatLumenCalendarMonth({ year: 2026, month: 12, day: 1 }, 'en-US')).toBe('December 2026')
    expect(formatLumenCalendarMonth({ year: 45, month: 3, day: 1 }, 'en-US')).toContain('45')
  })

  it('falls back to the runtime locale for an invalid locale tag', () => {
    expect(formatLumenCalendarMonth({ year: 2026, month: 7, day: 1 }, 'not a locale!')).toMatch(/2026/u)
  })

  it('localizes short weekday labels Sunday first', () => {
    expect(lumenCalendarWeekdayLabels('en-US')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    expect(lumenCalendarWeekdayLabels('es')).toHaveLength(7)
    expect(lumenCalendarWeekdayLabels('es')[1]).toMatch(/^lun/u)
  })
})

describe('calendar day labels', () => {
  it('formats agenda and schedule headings like the web examples, without timezone shifts', () => {
    const day = { year: 2026, month: 7, day: 14 }

    expect(formatLumenCalendarDayLabel(day, 'long', 'en-US')).toBe('Tuesday, July 14')
    expect(formatLumenCalendarDayLabel(day, 'short', 'en-US')).toBe('Tue, Jul 14')
    expect(formatLumenCalendarDayLabel(day, 'long', 'es-CO')).toBe('martes, 14 de julio')
    // Early years are not remapped to the 1900s, and an invalid locale falls back to the runtime one.
    expect(formatLumenCalendarDayLabel({ year: 44, month: 3, day: 15 }, 'long', 'en-US')).toBe('Tuesday, March 15')
    expect(formatLumenCalendarDayLabel(day, 'short', 'not a locale')).toMatch(/14/u)
  })
})
