import { describe, expect, test as it } from 'vitest'

import {
  allocateLumenLargestRemainder,
  createLumenSlopeModel,
  createLumenWaffleModel,
  formatLumenSummaryPercent,
  getLumenSummaryToneColor,
  lumenWaffleCellCount
} from './summary-charts.js'

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0)

describe('allocateLumenLargestRemainder', () => {
  it('gives leftover units to the largest remainders', () => {
    // Exact shares 33.3, 33.3 and 33.3: one leftover unit goes to the first tie.
    expect(allocateLumenLargestRemainder([1, 1, 1], 100)).toEqual([34, 33, 33])
    // Exact shares 12.5, 37.5 and 50: the tie between .5 remainders goes to the earlier weight.
    expect(allocateLumenLargestRemainder([1, 3, 4], 100)).toEqual([13, 37, 50])
    expect(allocateLumenLargestRemainder([2.4, 2.6, 5], 10)).toEqual([2, 3, 5])
  })

  it('never assigns a unit to a zero weight', () => {
    expect(allocateLumenLargestRemainder([0, 1, 0, 2], 100)).toEqual([0, 33, 0, 67])
  })

  it('returns zeros when nothing can be shared', () => {
    expect(allocateLumenLargestRemainder([0, 0], 100)).toEqual([0, 0])
    expect(allocateLumenLargestRemainder([1, 2], 0)).toEqual([0, 0])
    expect(allocateLumenLargestRemainder([], 100)).toEqual([])
  })

  it('always fills exactly the requested units', () => {
    const weights = Array.from({ length: 37 }, (_, index) => ((index * 7919) % 101) + 0.13)
    expect(sum(allocateLumenLargestRemainder(weights, 100))).toBe(100)
  })
})

describe('createLumenWaffleModel', () => {
  it('assigns 100 cells to the parts of the whole', () => {
    const model = createLumenWaffleModel([
      { label: 'Direct', value: 1 },
      { label: 'Search', value: 1 },
      { label: 'Social', value: 1 }
    ])
    expect(model.valid).toBe(true)
    expect(model.empty).toBe(false)
    expect(model.rows.map(row => row.cells)).toEqual([34, 33, 33])
    expect(model.unfilled).toBe(0)
    expect(model.rows.map(row => row.tone)).toEqual(['series-1', 'series-2', 'series-3'])
  })

  it('keeps explicit tones and exact shares', () => {
    const model = createLumenWaffleModel([
      { label: 'Done', value: 3, tone: 'success' },
      { label: 'Blocked', value: 1, tone: 'danger' }
    ])
    expect(model.rows.map(row => [row.tone, row.share, row.cells])).toEqual([
      ['success', 0.75, 75],
      ['danger', 0.25, 25]
    ])
  })

  it('leaves unfilled cells when the total exceeds the values', () => {
    const model = createLumenWaffleModel([{ label: 'Raised', value: 4250 }], { total: 10000 })
    expect(model.rows[0]?.cells).toBe(43)
    expect(model.unfilled).toBe(57)
    expect(model.total).toBe(10000)
  })

  it('accepts a total that rounding puts just below the sum', () => {
    // 0.1 + 0.2 is 0.30000000000000004, one rounding step above the stated whole.
    const model = createLumenWaffleModel(
      [
        { label: 'A', value: 0.1 },
        { label: 'B', value: 0.2 }
      ],
      { total: 0.3 }
    )
    expect(model.valid).toBe(true)
    expect(model.rows.map(row => row.cells)).toEqual([33, 67])
    expect(model.unfilled).toBe(0)
    expect(model.total - sum(model.rows.map(row => row.value))).toBe(0)
  })

  it('leaves no phantom remainder when the sum rounds just below the total', () => {
    const values = [0.7, 0.1, 0.1, 0.1]
    expect(sum(values)).toBeLessThan(1)
    const model = createLumenWaffleModel(
      values.map((value, index) => ({ label: `Part ${index}`, value })),
      { total: 1 }
    )
    expect(model.valid).toBe(true)
    expect(model.rows.map(row => row.cells)).toEqual([70, 10, 10, 10])
    expect(model.unfilled).toBe(0)
    expect(model.total - sum(model.rows.map(row => row.value))).toBe(0)
  })

  it('keeps a real remainder and rejects a real shortfall near the sum', () => {
    expect(createLumenWaffleModel([{ label: 'A', value: 1 }], { total: 1.001 }).total).toBe(1.001)
    expect(createLumenWaffleModel([{ label: 'A', value: 1 }], { total: 0.999 })).toMatchObject({ valid: false })
    const large = createLumenWaffleModel([{ label: 'A', value: 1e12 }], { total: 1e12 + 1 })
    expect(large.total).toBe(1e12 + 1)
  })

  it('reports empty data as valid but empty', () => {
    for (const data of [[], undefined, null]) {
      const model = createLumenWaffleModel(data)
      expect(model).toMatchObject({ valid: true, empty: true, rows: [], unfilled: lumenWaffleCellCount })
    }
    expect(createLumenWaffleModel([{ label: 'None', value: 0 }])).toMatchObject({ valid: true, empty: true })
  })

  it('rejects invalid values, labels and totals', () => {
    const invalid = [
      createLumenWaffleModel([{ label: 'A', value: -1 }]),
      createLumenWaffleModel([{ label: 'A', value: Number.NaN }]),
      createLumenWaffleModel([{ label: 'A', value: Number.POSITIVE_INFINITY }]),
      createLumenWaffleModel([{ label: ' ', value: 1 }]),
      createLumenWaffleModel([{ label: 'A', value: 5 }], { total: 4 }),
      createLumenWaffleModel([{ label: 'A', value: 0 }], { total: 0 }),
      createLumenWaffleModel([{ label: 'A', value: 1 }], { total: Number.NaN }),
      createLumenWaffleModel([
        { label: 'A', value: Number.MAX_VALUE },
        { label: 'B', value: Number.MAX_VALUE }
      ])
    ]
    for (const model of invalid) expect(model).toMatchObject({ valid: false, empty: false, rows: [] })
  })

  it('handles many parts and still fills every cell', () => {
    const data = Array.from({ length: 50_000 }, (_, index) => ({ label: `Part ${index}`, value: (index % 9) + 1 }))
    const model = createLumenWaffleModel(data)
    expect(sum(model.rows.map(row => row.cells))).toBe(lumenWaffleCellCount)
  })
})

describe('createLumenSlopeModel', () => {
  it('places before and after values on one shared domain', () => {
    const model = createLumenSlopeModel([
      { label: 'North', before: 10, after: 30 },
      { label: 'South', before: 20, after: 15 }
    ])
    expect(model.valid).toBe(true)
    expect(model.domain).toEqual({ min: 10, max: 30 })
    expect(model.rows.map(row => [row.beforePosition, row.afterPosition, row.change])).toEqual([
      [1, 0, 20],
      [0.5, 0.75, -5]
    ])
  })

  it('honors a fixed domain that contains every value', () => {
    const model = createLumenSlopeModel([{ label: 'Score', before: 25, after: 75 }], { domain: { min: 0, max: 100 } })
    expect(model.domain).toEqual({ min: 0, max: 100 })
    expect(model.rows[0]).toMatchObject({ beforePosition: 0.75, afterPosition: 0.25 })
  })

  it('extends a one-sided domain to the data', () => {
    expect(createLumenSlopeModel([{ label: 'A', before: 4, after: 8 }], { domain: { min: 0 } }).domain).toEqual({
      min: 0,
      max: 8
    })
  })

  it('pads a flat domain so equal values stay drawable', () => {
    const model = createLumenSlopeModel([{ label: 'Flat', before: 5, after: 5 }])
    expect(model.domain).toEqual({ min: 5, max: 10 })
    expect(model.rows[0]).toMatchObject({ beforePosition: 1, afterPosition: 1, change: 0 })
  })

  it('pads a flat domain below an explicit max', () => {
    const model = createLumenSlopeModel([{ label: 'Full', before: 100, after: 100 }], { domain: { max: 100 } })
    expect(model.domain).toEqual({ min: 0, max: 100 })
    expect(model.rows[0]).toMatchObject({ beforePosition: 0, afterPosition: 0 })
    expect(createLumenSlopeModel([{ label: 'Low', before: 5, after: 5 }], { domain: { min: 5 } }).domain).toEqual({
      min: 5,
      max: 10
    })
  })

  it('keeps rows with a missing value without a change', () => {
    const model = createLumenSlopeModel([
      { label: 'New', before: null, after: 12 },
      { label: 'Old', before: 8, after: 4 }
    ])
    expect(model.rows[0]).toMatchObject({ before: null, beforePosition: null, change: null })
    expect(model.rows[0]?.afterPosition).toBe(0)
  })

  it('reports empty data and all-missing values as empty', () => {
    for (const data of [[], undefined, null])
      expect(createLumenSlopeModel(data)).toMatchObject({ valid: true, empty: true })
    expect(createLumenSlopeModel([{ label: 'A', before: null, after: null }])).toMatchObject({
      valid: true,
      empty: true
    })
  })

  it('rejects non-finite values, missing labels and clipping domains', () => {
    const invalid = [
      createLumenSlopeModel([{ label: 'A', before: Number.NaN, after: 1 }]),
      createLumenSlopeModel([{ label: 'A', before: 1, after: Number.NEGATIVE_INFINITY }]),
      createLumenSlopeModel([{ label: '', before: 1, after: 2 }]),
      createLumenSlopeModel([{ label: 'A', before: 1, after: 2 }], { domain: { min: 5, max: 5 } }),
      createLumenSlopeModel([{ label: 'A', before: 1, after: 20 }], { domain: { min: 0, max: 10 } }),
      createLumenSlopeModel([{ label: 'A', before: 1, after: 2 }], { domain: { min: Number.NaN } })
    ]
    for (const model of invalid) expect(model).toMatchObject({ valid: false, empty: false, rows: [] })
  })
})

describe('summary chart helpers', () => {
  it('maps tones to the shared chart and status tokens', () => {
    expect(getLumenSummaryToneColor(undefined, 0)).toBe('hsl(var(--chart-series-1))')
    expect(getLumenSummaryToneColor(undefined, 9)).toBe('hsl(var(--chart-series-2))')
    expect(getLumenSummaryToneColor('warning')).toBe('hsl(var(--warning))')
    expect(getLumenSummaryToneColor('neutral')).toBe('hsl(var(--ink-soft))')
  })

  it('ignores unknown tones so they cannot reach inline styles', () => {
    const datum = { label: 'A', value: 1, before: 1, after: 2 }
    Reflect.set(datum, 'tone', 'red; background: url(x)')
    expect(createLumenWaffleModel([datum]).rows[0]?.tone).toBe('series-1')
    expect(createLumenSlopeModel([datum]).rows[0]?.tone).toBe('series-1')
  })

  it('formats shares as whole or one-decimal percentages', () => {
    expect(formatLumenSummaryPercent(0.25)).toBe('25%')
    expect(formatLumenSummaryPercent(1 / 3)).toBe('33.3%')
    expect(formatLumenSummaryPercent(Number.NaN)).toBe('')
  })
})
