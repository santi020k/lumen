import { describe, expect, test as it } from 'vitest'

import { type LumenChartModel, LumenChartScale, LumenChartTone } from '../src/main/ets/components/Charts'
import { lumenGaugeDiameter } from '../src/main/ets/components/Gauge'
import { lumenProgressValue } from '../src/main/ets/components/Progress'
import {
  LumenHeatmapColorScale,
  LumenHistogramFrequency,
  LumenSpecializedChartLabels,
  LumenWaterfallKind,
  lumenBoxPlot,
  lumenBulletChart,
  lumenCalendarHeatmap,
  lumenComparisonChart,
  lumenFunnelChart,
  lumenHeatmap,
  lumenHistogram,
  lumenRangeChart,
  lumenWaterfallChart,
  parseLumenCalendarDate
} from '../src/main/ets/components/SpecializedCharts'

const finiteGeometry = (model: LumenChartModel): void => {
  expect(model.valid).toBe(true)
  expect(new Set(model.paths.map(path => path.id)).size).toBe(model.paths.length)
  expect(model.paths.every(path => !/NaN|Infinity/.test(path.commands))).toBe(true)
  for (const tick of [...(model.xTicks ?? []), ...(model.yTicks ?? [])]) {
    expect(Number.isFinite(tick.position)).toBe(true)
    expect(tick.position).toBeGreaterThanOrEqual(0)
    expect(tick.position).toBeLessThanOrEqual(1)
  }
}

describe('waterfall balances', () => {
  it('accumulates signed changes and resets only on explicit totals', () => {
    const model = lumenWaterfallChart([
      { id: 'start', label: 'Opening', value: 10 },
      { id: 'cost', label: 'Cost', value: -3 },
      { id: 'reset', label: 'Reconciled', value: 100, kind: LumenWaterfallKind.Total },
      { id: 'gain', label: 'Gain', value: 5 }
    ])
    finiteGeometry(model)
    expect(model.domain).toEqual({ min: 0, max: 105 })
    expect(model.rows[1]?.values).toContain('Start: 10; End: 7')
    expect(model.rows[2]?.values).toContain('Total: 100; Start: 0; End: 100')
    expect(model.rows[3]?.values).toContain('Start: 100; End: 105')
    expect(model.paths.filter(path => path.id.startsWith('balance:'))).toHaveLength(3)
  })

  it('fails closed for duplicate identities, nonfinite steps and cumulative overflow', () => {
    expect(
      lumenWaterfallChart([
        { id: 'x', label: 'X', value: 1 },
        { id: 'x', label: 'Y', value: 2 }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenWaterfallChart([{ id: 'x', label: 'X', value: Number.NaN }])).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
    expect(
      lumenWaterfallChart([
        { id: 'x', label: 'X', value: Number.MAX_VALUE },
        { id: 'y', label: 'Y', value: Number.MAX_VALUE }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
  })

  it('does not collide with internal path names and preserves observed zero changes', () => {
    const model = lumenWaterfallChart([
      { id: 'zero', label: 'No change', value: 0 },
      { id: 'zero:balance', label: 'Again', value: 0 }
    ])
    finiteGeometry(model)
    expect(model.empty).toBe(false)
    expect(model.rows[0]?.values).toContain('Change: 0')
  })
})

describe('bullet actual and target', () => {
  it('keeps a missing actual distinct from an observed zero', () => {
    const missing = lumenBulletChart(null, 40)
    const zero = lumenBulletChart(0, 40)
    expect(missing.rows[0]?.values).toBe('Not available')
    expect(missing.paths.some(path => path.id === 'actual')).toBe(false)
    expect(zero.rows[0]?.values).toBe('0')
    expect(zero.paths.some(path => path.id === 'actual')).toBe(true)
    finiteGeometry(missing)
    finiteGeometry(zero)
  })

  it('orders qualitative ranges, keeps the target, and includes zero for signed values', () => {
    const model = lumenBulletChart(-10, 50, [
      { label: 'High', end: 100 },
      { label: 'Low', end: 20 }
    ])
    finiteGeometry(model)
    expect(model.domain).toEqual({ min: -10, max: 100 })
    expect(model.rows[2]?.label).toBe('Low')
    expect(model.rows[2]?.values).toContain('Start: -10; End: 20')
    expect(model.rows[1]?.values).toBe('50')
  })

  it('rejects duplicate range ends, excluded zero, excluded targets and nonfinite values', () => {
    expect(
      lumenBulletChart(20, 40, [
        { label: 'A', end: 30 },
        { label: 'B', end: 30 }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenBulletChart(20, 40, [], { min: 1, max: 100 })).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenBulletChart(20, 140, [], { min: 0, max: 100 })).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenBulletChart(Number.POSITIVE_INFINITY, 40)).toMatchObject({ valid: false, paths: [], rows: [] })
  })
})

describe('lollipop and dumbbell comparisons', () => {
  it('uses zero-based stems for lollipops and draws independent paired observations', () => {
    const lollipop = lumenComparisonChart([{ id: 'x', label: 'X', value: -3 }])
    expect(lollipop.domain.min).toBe(-3)
    expect(lollipop.domain.max).toBe(0)
    expect(lollipop.paths.some(path => path.id === 'stem:x')).toBe(true)
    const paired = lumenComparisonChart(
      [
        { id: 'actual', label: 'Actual only', value: 5, reference: null },
        { id: 'reference', label: 'Reference only', value: null, reference: 4 },
        { id: 'both', label: 'Both', value: 0, reference: 2 }
      ],
      true
    )
    finiteGeometry(paired)
    expect(paired.paths.some(path => path.id === 'stem:actual')).toBe(false)
    expect(paired.paths.some(path => path.id === 'actual:actual')).toBe(true)
    expect(paired.paths.find(path => path.id === 'reference:reference')?.filled).toBe(false)
    expect(paired.paths.some(path => path.id === 'stem:both')).toBe(true)
  })

  it('retains all missing rows and rejects bad reference data even for single comparisons', () => {
    const model = lumenComparisonChart([{ id: 'x', label: 'X', value: null, reference: null }], true)
    expect(model.valid).toBe(true)
    expect(model.empty).toBe(true)
    expect(model.rows[0]?.values).toBe('Value: Not available; Reference: Not available')
    expect(lumenComparisonChart([{ id: 'x', label: 'X', value: 1, reference: Number.NaN }])).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
  })

  it('keeps finite geometry for opposite-sign maximum measurements', () => {
    const model = lumenComparisonChart(
      [{ id: 'x', label: 'X', value: Number.MAX_VALUE, reference: -Number.MAX_VALUE }],
      true
    )
    finiteGeometry(model)
    expect(model.domain).toEqual({ min: -Number.MAX_VALUE, max: Number.MAX_VALUE })
  })
})

describe('histogram intervals', () => {
  it('preserves sorted explicit boundaries and numeric gaps', () => {
    const model = lumenHistogram([
      { start: 3, end: 4, count: 2 },
      { start: 0, end: 1, count: 5 }
    ])
    finiteGeometry(model)
    expect(model.xDomain).toEqual({ min: 0, max: 4 })
    expect(model.rows[0]?.values).toBe('Start: 0; End: 1; Count: 5')
    expect(model.rows[1]?.values).toBe('Start: 3; End: 4; Count: 2')
  })

  it('allows unequal widths only with finite count-per-unit density', () => {
    const bins = [
      { start: 0, end: 1, count: 4 },
      { start: 1, end: 3, count: 8 }
    ]
    expect(lumenHistogram(bins)).toMatchObject({ valid: false, paths: [], rows: [] })
    const model = lumenHistogram(bins, LumenHistogramFrequency.Density)
    finiteGeometry(model)
    expect(model.domain.max).toBe(4)
    expect(model.rows[1]?.values).toContain('Count: 8; Count per unit: 4')
  })

  it('rejects overlapping, inverted, negative and overflowing bins', () => {
    expect(
      lumenHistogram([
        { start: 0, end: 2, count: 2 },
        { start: 1, end: 3, count: 2 }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenHistogram([{ start: 1, end: 1, count: 2 }])).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenHistogram([{ start: 0, end: 1, count: -1 }])).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(
      lumenHistogram([{ start: -Number.MAX_VALUE, end: Number.MAX_VALUE, count: 1 }], LumenHistogramFrequency.Density)
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(
      lumenHistogram([{ start: 0, end: Number.MIN_VALUE, count: Number.MAX_VALUE }], LumenHistogramFrequency.Density)
    ).toMatchObject({ valid: false, paths: [], rows: [] })
  })
})

describe('range bands', () => {
  it('breaks the band at incomplete observations while preserving supplied bounds in data', () => {
    const model = lumenRangeChart([
      { id: 'a', x: 'A', low: 1, high: 3 },
      { id: 'b', x: 'B', low: null, high: 4 },
      { id: 'c', x: 'C', low: 2, high: 5 }
    ])
    finiteGeometry(model)
    expect(model.paths.filter(path => path.id.startsWith('band-'))).toHaveLength(2)
    expect(model.paths.some(path => path.id === 'interval:b')).toBe(false)
    expect(model.rows[1]?.values).toBe('Low: Not available; High: 4')
  })

  it('orders continuous positions and rejects inverted bounds or duplicate positions', () => {
    const model = lumenRangeChart(
      [
        { id: 'b', x: 100, low: 1, high: 3 },
        { id: 'a', x: 1, low: 0, high: 2 }
      ],
      LumenChartScale.Numeric
    )
    expect(model.rows[0]?.id).toBe('a')
    expect(model.xDomain).toEqual({ min: 1, max: 100 })
    expect(lumenRangeChart([{ id: 'a', x: 'A', low: 4, high: 3 }])).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(
      lumenRangeChart([
        { id: 'a', x: 'A', low: 1, high: 3 },
        { id: 'b', x: 'A', low: 1, high: 3 }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(
      lumenRangeChart(
        [
          { id: 'a', x: '2026-01-01', low: 1, high: 3 },
          { id: 'b', x: '2026-01-01T00:00:00Z', low: 1, high: 3 }
        ],
        LumenChartScale.Temporal
      )
    ).toMatchObject({ valid: false, paths: [], rows: [] })
  })
})

describe('matrix heatmaps', () => {
  it('keeps zero colored, null outlined, and uses canonical sequential tones', () => {
    const model = lumenHeatmap([
      { id: 'zero', column: 'A', row: 'First', value: 0 },
      { id: 'missing', column: 'B', row: 'First', value: null },
      { id: 'high', column: 'A', row: 'Second', value: 10 }
    ])
    finiteGeometry(model)
    expect(model.paths.find(path => path.id === 'base:zero')?.tone).toBe(LumenChartTone.SequentialLow)
    expect(model.paths.find(path => path.id === 'value:zero')?.opacity).toBe(0)
    expect(model.paths.find(path => path.id === 'value:high')?.opacity).toBe(1)
    expect(model.paths.find(path => path.id === 'missing:missing')?.filled).toBe(false)
    expect(model.rows[0]?.values).toBe('0')
  })

  it('uses separate diverging halves around a validated midpoint', () => {
    const model = lumenHeatmap(
      [
        { id: 'negative', column: 'A', row: 'R', value: -10 },
        { id: 'mid', column: 'B', row: 'R', value: 0 },
        { id: 'positive', column: 'C', row: 'R', value: 20 }
      ],
      LumenHeatmapColorScale.Diverging
    )
    expect(model.domain).toEqual({ min: -20, max: 20 })
    expect(model.paths.find(path => path.id === 'value:negative')?.tone).toBe(LumenChartTone.DivergingNegative)
    expect(model.paths.find(path => path.id === 'value:mid')?.opacity).toBe(0)
    expect(lumenHeatmap([], LumenHeatmapColorScale.Diverging, { min: 0, max: 1 }, 0)).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
  })

  it('rejects duplicate coordinates and excluded measurements instead of dropping cells', () => {
    expect(
      lumenHeatmap([
        { id: 'a', column: 'C', row: 'R', value: 1 },
        { id: 'b', column: 'C', row: 'R', value: 2 }
      ])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(
      lumenHeatmap([{ id: 'a', column: 'C', row: 'R', value: 2 }], LumenHeatmapColorScale.Sequential, {
        min: 0,
        max: 1
      })
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenHeatmap([], LumenHeatmapColorScale.Sequential, { min: 100, max: 200 }).valid).toBe(true)
  })
})

describe('calendar heatmap civil dates', () => {
  it('validates Gregorian dates without rollover, time zones or the year-1900 shortcut', () => {
    expect(parseLumenCalendarDate('2024-02-29')).not.toBeNull()
    expect(parseLumenCalendarDate('2000-02-29')).not.toBeNull()
    expect(parseLumenCalendarDate('1900-02-29')).toBeNull()
    expect(parseLumenCalendarDate('2023-02-29')).toBeNull()
    expect(parseLumenCalendarDate('2026-04-31')).toBeNull()
    expect(parseLumenCalendarDate('0000-01-01')).toBeNull()
    expect(parseLumenCalendarDate('0099-01-01')).toBeLessThan(parseLumenCalendarDate('0100-01-01') ?? 0)
    expect(parseLumenCalendarDate('2026-01-01T00:00:00Z')).toBeNull()
    expect(parseLumenCalendarDate('x'.repeat(100_000))).toBeNull()
  })

  it('includes every day and retains missing observations separately from zero', () => {
    const model = lumenCalendarHeatmap([{ date: '2024-02-29', value: 0 }], '2024-02-28', '2024-03-01', 1)
    finiteGeometry(model)
    expect(model.rows.map(row => row.id)).toEqual(['2024-02-28', '2024-02-29', '2024-03-01'])
    expect(model.rows.map(row => row.values)).toEqual(['Not available', '0', 'Not available'])
    expect(model.paths.some(path => path.id === 'missing:2024-02-28')).toBe(true)
    expect(model.paths.some(path => path.id === 'base:2024-02-29')).toBe(true)
  })

  it('rejects duplicate/outside observations, invalid week starts and excessive ranges', () => {
    expect(
      lumenCalendarHeatmap(
        [
          { date: '2026-01-01', value: 1 },
          { date: '2026-01-01', value: 2 }
        ],
        '2026-01-01',
        '2026-01-02'
      )
    ).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenCalendarHeatmap([{ date: '2025-12-31', value: 1 }], '2026-01-01', '2026-01-02')).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
    expect(lumenCalendarHeatmap([], '2026-01-01', '2026-01-02', 2)).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenCalendarHeatmap([], '2000-01-01', '2020-01-01')).toMatchObject({ valid: false, paths: [], rows: [] })
  })

  it('uses caller date, weekday, missing and number formatting', () => {
    const labels = new LumenSpecializedChartLabels()
    labels.formatDate = date => `Day ${date}`
    labels.formatValue = value => `${value} visits`
    labels.missing = 'Missing observation'
    const model = lumenCalendarHeatmap(
      [{ date: '2026-01-01', value: 3 }],
      '2026-01-01',
      '2026-01-02',
      0,
      undefined,
      labels
    )
    expect(model.rows[0]?.label).toBe('Day 2026-01-01')
    expect(model.rows[0]?.values).toBe('3 visits')
    expect(model.rows[1]?.values).toBe('Missing observation')
  })
})

describe('funnel stages', () => {
  it('keeps input order, permits increasing stages, and never invents conversion rates', () => {
    const model = lumenFunnelChart([
      { id: 'a', label: 'First', value: 10 },
      { id: 'b', label: 'Second', value: 20 },
      { id: 'c', label: 'Unknown', value: null }
    ])
    finiteGeometry(model)
    expect(model.rows.map(row => row.label)).toEqual(['First', 'Second', 'Unknown'])
    expect(model.rows.map(row => row.values)).toEqual(['10', '20', 'Not available'])
    expect(model.paths).toHaveLength(2)
    expect(model.domain.max).toBe(20)
  })

  it('keeps all-zero stages observable and rejects negative data', () => {
    const zero = lumenFunnelChart([{ id: 'x', label: 'Zero', value: 0 }])
    expect(zero.empty).toBe(false)
    expect(zero.paths).toHaveLength(1)
    expect(lumenFunnelChart([{ id: 'x', label: 'Negative', value: -1 }])).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
  })
})

describe('box plot statistics', () => {
  it('renders precomputed quartiles and includes all outliers on the numeric scale', () => {
    const model = lumenBoxPlot([{ id: 'x', label: 'X', min: 1, q1: 2, median: 3, q3: 4, max: 5, outliers: [-10, 20] }])
    finiteGeometry(model)
    expect(model.domain).toEqual({ min: -10, max: 20 })
    expect(model.paths.filter(path => path.id.startsWith('outlier:'))).toHaveLength(2)
    expect(model.rows[0]?.values).toContain('Median: 3')
    expect(model.rows[0]?.values).toContain('Outliers: -10, 20')
  })

  it('allows wholly missing boxes but rejects partial, inverted or nonfinite statistics', () => {
    const missing = { id: 'x', label: 'X', min: null, q1: null, median: null, q3: null, max: null }
    expect(lumenBoxPlot([missing]).rows[0]?.values).toBe('Not available')
    expect(lumenBoxPlot([{ ...missing, median: 3 }])).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenBoxPlot([{ ...missing, outliers: [1] }])).toMatchObject({ valid: false, paths: [], rows: [] })
    expect(lumenBoxPlot([{ id: 'x', label: 'X', min: 1, q1: 3, median: 2, q3: 4, max: 5 }])).toMatchObject({
      valid: false,
      paths: [],
      rows: []
    })
    expect(
      lumenBoxPlot([{ id: 'x', label: 'X', min: 1, q1: 2, median: 3, q3: 4, max: 5, outliers: [Number.NaN] }])
    ).toMatchObject({ valid: false, paths: [], rows: [] })
  })

  it('reports no outliers as absent rather than fabricating an outlier at zero', () => {
    const model = lumenBoxPlot([{ id: 'x', label: 'X', min: 0, q1: 0, median: 0, q3: 0, max: 0 }])
    finiteGeometry(model)
    expect(model.rows[0]?.values).toContain('Outliers: None')
    expect(model.paths.some(path => path.id.startsWith('outlier:'))).toBe(false)
  })
})

describe('native gauge range', () => {
  it('uses normalized progress and a finite readable diameter', () => {
    expect(lumenProgressValue(150, 100)).toEqual({ value: 100, max: 100 })
    expect(lumenProgressValue(-1, 10)).toEqual({ value: 0, max: 10 })
    expect(lumenProgressValue(Number.NaN, 0)).toEqual({ value: 0, max: 100 })
    expect(lumenGaugeDiameter(120)).toBe(120)
    expect(lumenGaugeDiameter(Number.POSITIVE_INFINITY)).toBe(160)
    expect(lumenGaugeDiameter(20)).toBe(160)
  })
})
