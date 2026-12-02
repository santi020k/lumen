// cspell:words janv févr
import { describe, expect, test as it, test } from 'vitest'

import {
  createLumenBoxPlotGeometry,
  createLumenCalendarHeatmapGeometry,
  createLumenFunnelGeometry,
  isLumenBoxPlotDatum,
  isLumenCalendarHeatmapDatum,
  isLumenFunnelDatum,
  type LumenBoxPlotDatum,
  type LumenCalendarHeatmapDatum,
  type LumenFunnelDatum,
  parseLumenCalendarDate,
  resolveLumenCalendarHeatmapMonthLabels
} from './extended-charts.js'

const sparseRows = <T>(row: T, populatedIndex: number | null): T[] => {
  const rows = Array<T>(2)

  if (populatedIndex !== null) rows[populatedIndex] = row

  return rows
}

test.each([null, {}, 'rows', 1, { length: 0 }, new Set()])(
  'extended charts reject non-array decoded collections: %j',
  data => {
    const calendar: unknown = Reflect.apply(createLumenCalendarHeatmapGeometry, undefined, [
      data,
      { startDate: '2024-01-01', endDate: '2024-01-02' }
    ])
    const funnel: unknown = Reflect.apply(createLumenFunnelGeometry, undefined, [data])
    const boxPlot: unknown = Reflect.apply(createLumenBoxPlotGeometry, undefined, [data])

    expect(calendar).toMatchObject({ valid: false, cells: [], weekCount: 0 })
    expect(funnel).toMatchObject({ valid: false, max: 0, rows: [] })
    expect(boxPlot).toMatchObject({ valid: false, rows: [] })
  }
)

describe('calendar heatmap', () => {
  it.each([null, 0, 1])('rejects sparse observations with populated index %s', populatedIndex => {
    const data = sparseRows<LumenCalendarHeatmapDatum>({ date: '2024-01-01', value: 0 }, populatedIndex)
    expect(
      createLumenCalendarHeatmapGeometry(data, {
        startDate: '2024-01-01',
        endDate: '2024-01-02'
      })
    ).toMatchObject({ valid: false, cells: [], weekCount: 0 })
    expect(data).toHaveLength(2)
  })
  it('aligns leap days with the selected week start and preserves missing versus zero', () => {
    const data = [
      { date: '2024-02-29', value: 0 },
      { date: '2024-03-02', value: 3 }
    ]
    const model = createLumenCalendarHeatmapGeometry(data, {
      startDate: '2024-02-28',
      endDate: '2024-03-04',
      weekStartsOn: 1
    })
    expect(model.valid).toBe(true)
    expect(model.cells.map(cell => [cell.date, cell.day, cell.week, cell.value])).toEqual([
      ['2024-02-28', 2, 0, null],
      ['2024-02-29', 3, 0, 0],
      ['2024-03-01', 4, 0, null],
      ['2024-03-02', 5, 0, 3],
      ['2024-03-03', 6, 0, null],
      ['2024-03-04', 0, 1, null]
    ])
    expect(model.cells[1]?.ratio).toBe(0)
    expect(model.weekCount).toBe(2)
    expect(data).toEqual([
      { date: '2024-02-29', value: 0 },
      { date: '2024-03-02', value: 3 }
    ])
  })
  it('rejects impossible dates, timestamp strings, duplicates, and out-of-range observations', () => {
    for (const date of [
      '2023-02-29',
      '1900-02-29',
      '0000-01-01',
      '2024-04-31',
      '2024-13-01',
      '2024-01-01T00:00:00Z',
      '1'.repeat(100_000)
    ]) {
      expect(parseLumenCalendarDate(date)).toBeNull()
    }
    expect(parseLumenCalendarDate('0001-01-01')).not.toBeNull()
    expect(parseLumenCalendarDate('2000-02-29')).not.toBeNull()
    const options = { startDate: '2024-01-01', endDate: '2024-01-07' }
    for (const data of [
      [{ date: '2024-01-08', value: 1 }],
      [{ date: '2024-01-01', value: Number.POSITIVE_INFINITY }],
      [
        { date: '2024-01-01', value: 1 },
        { date: '2024-01-01', value: 2 }
      ]
    ]) {
      expect(createLumenCalendarHeatmapGeometry(data, options)).toMatchObject({ valid: false, cells: [] })
    }
    expect(isLumenCalendarHeatmapDatum(null)).toBe(false)
  })
  it('bounds work and handles empty ranges without inventing observations', () => {
    expect(createLumenCalendarHeatmapGeometry([], { startDate: '0001-01-01', endDate: '9999-12-31' }).valid).toBe(false)
    expect(createLumenCalendarHeatmapGeometry([], { startDate: '2024-01-02', endDate: '2024-01-01' }).valid).toBe(false)
    const empty = createLumenCalendarHeatmapGeometry([], { startDate: '2024-01-01', endDate: '2024-01-02' })
    expect(empty).toMatchObject({ valid: true, domain: { min: 0, max: 1 } })
    expect(empty.cells.every(cell => cell.value === null && cell.ratio === null)).toBe(true)
    expect(
      createLumenCalendarHeatmapGeometry([{ date: '2024-01-01', value: 2 }], {
        startDate: '2024-01-01',
        endDate: '2024-01-02',
        domain: { min: 0, max: 1 }
      }).valid
    ).toBe(false)
  })
})

describe('calendar heatmap month labels', () => {
  const monthLabels = (
    startDate: string,
    endDate: string,
    options: { weekStartsOn?: 0 | 1; locale?: string | readonly string[] } = {}
  ) =>
    resolveLumenCalendarHeatmapMonthLabels(
      createLumenCalendarHeatmapGeometry([], { startDate, endDate, weekStartsOn: options.weekStartsOn }),
      { locale: options.locale }
    )
  const placements = (labels: readonly { date: string; week: number; label: string }[]) =>
    labels.map(label => [label.label, label.date, label.week])

  it('names every month once, at the column of its first day, instead of every fourth week', () => {
    expect(placements(monthLabels('2024-01-01', '2024-12-31'))).toEqual([
      ['Jan', '2024-01-01', 0],
      ['Feb', '2024-02-01', 4],
      ['Mar', '2024-03-01', 8],
      ['Apr', '2024-04-01', 13],
      ['May', '2024-05-01', 17],
      ['Jun', '2024-06-01', 21],
      ['Jul', '2024-07-01', 26],
      ['Aug', '2024-08-01', 30],
      ['Sep', '2024-09-01', 35],
      ['Oct', '2024-10-01', 39],
      ['Nov', '2024-11-01', 43],
      ['Dec', '2024-12-01', 48]
    ])
    expect(placements(monthLabels('2023-01-01', '2023-12-31', { weekStartsOn: 1 })).slice(0, 3)).toEqual([
      ['Jan', '2023-01-01', 0],
      ['Feb', '2023-02-01', 5],
      ['Mar', '2023-03-01', 9]
    ])
  })

  it('reads month boundaries from date identities, so the first of a month starts that month', () => {
    expect(placements(monthLabels('2024-03-01', '2024-04-30'))).toEqual([
      ['Mar', '2024-03-01', 0],
      ['Apr', '2024-04-01', 5]
    ])
    expect(placements(monthLabels('2024-02-29', '2024-02-29'))).toEqual([['Feb', '2024-02-29', 0]])
  })

  it('continues across year boundaries', () => {
    expect(placements(monthLabels('2024-12-01', '2025-02-28'))).toEqual([
      ['Dec', '2024-12-01', 0],
      ['Jan', '2025-01-01', 4],
      ['Feb', '2025-02-01', 8]
    ])
  })

  it('counts the leap day in February before placing later months', () => {
    expect(placements(monthLabels('2024-02-01', '2024-04-30'))).toEqual([
      ['Feb', '2024-02-01', 0],
      ['Mar', '2024-03-01', 4],
      ['Apr', '2024-04-01', 9]
    ])
    expect(placements(monthLabels('2023-02-01', '2023-04-30'))).toEqual([
      ['Feb', '2023-02-01', 0],
      ['Mar', '2023-03-01', 4],
      ['Apr', '2023-04-01', 8]
    ])
  })

  it('drops a partial first or last month whose name would collide or run past the plot', () => {
    // January's three days share a column with February's first days.
    expect(placements(monthLabels('2024-01-29', '2024-03-05'))).toEqual([
      ['Feb', '2024-02-01', 0],
      ['Mar', '2024-03-01', 4]
    ])
    // December starts in the last column, which leaves no room for its name.
    const year = monthLabels('2024-01-01', '2024-12-03')
    expect(year.at(-1)).toEqual({ date: '2024-11-01', week: 43, label: 'Nov' })
    expect(year).toHaveLength(11)
  })

  it('keeps every name at least two columns from the next one and from the end of the plot', () => {
    for (const weekStartsOn of [0, 1] as const) {
      for (let offset = 0; offset < 366; offset += 3) {
        const start = new Date(Date.UTC(2023, 0, 1 + offset)).toISOString().slice(0, 10)
        const end = new Date(Date.UTC(2023, 0, 1 + offset + 100)).toISOString().slice(0, 10)
        const model = createLumenCalendarHeatmapGeometry([], { startDate: start, endDate: end, weekStartsOn })
        const labels = resolveLumenCalendarHeatmapMonthLabels(model)

        expect(labels.length).toBeGreaterThanOrEqual(3)

        for (const [index, label] of labels.entries()) {
          const next = labels[index + 1]?.week ?? model.weekCount

          expect(next - label.week).toBeGreaterThanOrEqual(2)
          expect(model.cells.find(cell => cell.week === label.week && cell.date === label.date)).toBeDefined()
        }
      }
    }
  })

  it('names the first month of a plot too narrow for any name', () => {
    expect(placements(monthLabels('2024-03-15', '2024-03-15'))).toEqual([['Mar', '2024-03-15', 0]])
    expect(placements(monthLabels('2024-01-31', '2024-02-01'))).toEqual([['Jan', '2024-01-31', 0]])
  })

  it('localizes Gregorian short month names and falls back to English for unusable locales', () => {
    const names = (locale?: string | readonly string[]) =>
      monthLabels('2024-01-01', '2024-03-31', locale === undefined ? {} : { locale }).map(label => label.label)

    expect(names()).toEqual(['Jan', 'Feb', 'Mar'])
    expect(names('es')).toEqual(['ene', 'feb', 'mar'])
    expect(names(['fr-FR', 'en'])).toEqual(['janv.', 'févr.', 'mars'])
    // A locale whose own calendar is not Gregorian still names the Gregorian month.
    expect(names('en-u-ca-islamic')).toEqual(['Jan', 'Feb', 'Mar'])
    // One malformed tag in a preference list is skipped instead of discarding the whole list.
    expect(names(['en_US', 'es'])).toEqual(['ene', 'feb', 'mar'])
    for (const locale of ['', 'not_a_locale', 'xx-YY', [], ['not_a_locale']]) {
      expect(names(locale)).toEqual(['Jan', 'Feb', 'Mar'])
    }
  })

  it('returns no names for invalid geometry and skips malformed cells', () => {
    const invalid = createLumenCalendarHeatmapGeometry([], { startDate: 'bad', endDate: '2024-01-01' })
    expect(resolveLumenCalendarHeatmapMonthLabels(invalid)).toEqual([])
    const malformed: unknown = Reflect.apply(resolveLumenCalendarHeatmapMonthLabels, undefined, [
      { cells: 'cells', weekCount: 4 }
    ])
    expect(malformed).toEqual([])
    // Without a usable week count, the last cell's column bounds the plot.
    const skipped: unknown = Reflect.apply(resolveLumenCalendarHeatmapMonthLabels, undefined, [
      {
        cells: [
          null,
          { date: '1'.repeat(100_000), week: 0 },
          { date: '2024-02-30', week: 0 },
          { date: '2024-03-01', week: -1 },
          { date: '2024-03-01', week: 0.5 },
          { date: '2024-03-01', week: 2 },
          { date: '2024-04-01', week: 6 },
          { date: '2024-04-02', week: 7 }
        ],
        weekCount: Number.NaN
      }
    ])
    expect(skipped).toEqual([
      { date: '2024-03-01', week: 2, label: 'Mar' },
      { date: '2024-04-01', week: 6, label: 'Apr' }
    ])
  })
})

describe('funnel chart', () => {
  it.each([null, 0, 1])('rejects sparse stages with populated index %s', populatedIndex => {
    const data = sparseRows<LumenFunnelDatum>({ id: 'a', label: 'A', value: 0 }, populatedIndex)
    expect(createLumenFunnelGeometry(data)).toEqual({ valid: false, rows: [], max: 0 })
    expect(data).toHaveLength(2)
  })
  it('retains stage order, missing values, zero and increases', () => {
    const model = createLumenFunnelGeometry([
      { id: 'a', label: 'Visit', value: 10 },
      { id: 'b', label: 'Signup', value: null },
      { id: 'c', label: 'Purchase', value: 20 },
      { id: 'd', label: 'Refund', value: 0 }
    ])
    expect(model.valid).toBe(true)
    expect(model.rows.map(row => [row.id, row.ratio])).toEqual([
      ['a', 0.5],
      ['b', null],
      ['c', 1],
      ['d', 0]
    ])
  })
  it('rejects invalid observations, identities and tones without plotting partial data', () => {
    for (const value of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(createLumenFunnelGeometry([{ id: 'a', label: 'A', value }])).toMatchObject({ valid: false, rows: [] })
    }
    const duplicates = [
      { id: 'a', label: 'A', value: 1 },
      { id: 'a', label: 'B', value: 2 }
    ]
    expect(createLumenFunnelGeometry(duplicates).valid).toBe(false)
    expect(isLumenFunnelDatum({ id: '', label: 'A', value: 0 })).toBe(false)
    expect(isLumenFunnelDatum({ id: 'a', label: 'A', value: 0, tone: 'invalid' })).toBe(false)
    expect(createLumenFunnelGeometry([{ id: 'a', label: 'A', value: 0 }]).rows[0]?.ratio).toBe(0)
    expect(createLumenFunnelGeometry([])).toMatchObject({ valid: true, rows: [], max: 0 })
  })
})

describe('box plot', () => {
  const row = { id: 'a', label: 'A', min: 1, q1: 2, median: 3, q3: 4, max: 5, outliers: [-2, 8] }
  it.each([null, 0, 1])('rejects sparse summaries with populated index %s', populatedIndex => {
    const data = sparseRows<LumenBoxPlotDatum>(row, populatedIndex)
    expect(createLumenBoxPlotGeometry(data)).toMatchObject({ valid: false, rows: [] })
    expect(data).toHaveLength(2)
  })
  it.each([null, 0, 1])('rejects sparse outliers with populated index %s', populatedIndex => {
    const outliers = sparseRows(-2, populatedIndex)
    const data = { ...row, outliers }
    expect(isLumenBoxPlotDatum(data)).toBe(false)
    expect(createLumenBoxPlotGeometry([data])).toMatchObject({ valid: false, rows: [] })
    expect(outliers).toHaveLength(2)
  })
  it('uses one scale for quartiles, whiskers and outliers', () => {
    const model = createLumenBoxPlotGeometry([row])
    expect(model.valid).toBe(true)
    expect(model.domain).toEqual({ min: -2, max: 8 })
    expect(model.rows[0]).toMatchObject({
      minPosition: 0.3,
      q1Position: 0.4,
      medianPosition: 0.5,
      q3Position: 0.6,
      maxPosition: 0.7,
      outlierPositions: [0, 1]
    })
    expect(row.outliers).toEqual([-2, 8])
  })
  it('rejects reversed, partial, nonfinite, duplicate and truncated summaries', () => {
    for (const invalid of [
      { ...row, median: 6 },
      { ...row, q1: null },
      { ...row, min: Number.NaN },
      { ...row, outliers: [Number.POSITIVE_INFINITY] }
    ]) {
      expect(createLumenBoxPlotGeometry([invalid])).toMatchObject({ valid: false, rows: [] })
    }
    expect(createLumenBoxPlotGeometry([row, row]).valid).toBe(false)
    expect(createLumenBoxPlotGeometry([row], { domain: { min: 1, max: 5 } }).valid).toBe(false)
    expect(isLumenBoxPlotDatum({ ...row, tone: 'invalid' })).toBe(false)
    expect(isLumenBoxPlotDatum({})).toBe(false)
  })
  it('preserves missing rows and expands constant/extreme domains finitely', () => {
    const missing = { id: 'm', label: 'Missing', min: null, q1: null, median: null, q3: null, max: null }
    expect(createLumenBoxPlotGeometry([missing]).rows[0]).toMatchObject({ medianPosition: null, outlierPositions: [] })
    expect(createLumenBoxPlotGeometry([{ ...missing, outliers: [1] }]).valid).toBe(false)
    for (const value of [0, Number.MAX_VALUE, -Number.MAX_VALUE]) {
      const model = createLumenBoxPlotGeometry([
        { id: 'x', label: 'X', min: value, q1: value, median: value, q3: value, max: value }
      ])
      expect(model.valid).toBe(true)
      expect(Number.isFinite(model.rows[0]?.medianPosition)).toBe(true)
    }
    const extreme = createLumenBoxPlotGeometry([
      { ...row, min: -Number.MAX_VALUE, q1: -1, median: 0, q3: 1, max: Number.MAX_VALUE }
    ])
    expect(extreme.valid).toBe(true)
    expect(extreme.rows[0]?.medianPosition).toBe(0.5)
  })
})
