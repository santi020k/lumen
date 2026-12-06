import { describe, expect, test as it, test } from 'vitest'

import {
  LumenChartLabels,
  LumenChartMark,
  LumenChartScale,
  type LumenChartSeries,
  lumenChartDomain,
  lumenChartRatio,
  lumenPieChart,
  lumenSeriesChart
} from '../src/main/ets/components/Charts'

const series = (values: (number | null)[], id = 'sales'): LumenChartSeries => ({
  id,
  label: id,
  data: values.map((y, index) => ({ id: String(index), x: String(index), y }))
})

describe('native chart domains', () => {
  it('keeps finite extreme bounds and exact requested domains without overflow', () => {
    const domain = { min: -Number.MAX_VALUE, max: Number.MAX_VALUE }
    expect(lumenChartRatio(0, domain)).toBe(0.5)
    expect(lumenChartRatio(domain.min, domain)).toBe(0)
    expect(lumenChartRatio(domain.max, domain)).toBe(1)
    expect(lumenChartDomain([], false, { min: 100, max: 200 })).toEqual({ min: 100, max: 200 })
    expect(lumenChartDomain([4, 8], true, { min: 4, max: 8 })).toBeUndefined()
    expect(lumenChartDomain([Number.POSITIVE_INFINITY])).toBeUndefined()
    expect(lumenChartDomain([5], false, { min: 5, max: 5 })).toBeUndefined()
  })
})

describe('native series charts', () => {
  it('preserves missing observations as gaps instead of joining across them', () => {
    const model = lumenSeriesChart([series([3, null, 7])])
    expect(model.valid).toBe(true)
    expect(model.rows[1]?.values).toBe('Not available')
    expect(model.paths.filter(path => !path.filled && path.id !== 'baseline')).toHaveLength(2)
    expect(
      model.paths.filter(path => !path.filled && path.id !== 'baseline').every(path => !path.commands.includes('L'))
    ).toBe(true)
  })

  it('aligns different series by category rather than by array position', () => {
    const first = series([2, 4])
    const second: LumenChartSeries = { id: 'other', label: 'Other', data: [{ id: 'b', x: '1', y: 8 }] }
    const model = lumenSeriesChart([first, second])
    const aligned = model.paths.filter(path => path.id.endsWith(':point:1') || path.id.endsWith(':point:b'))
    const starts = aligned.map(path => path.commands.split(' ')[0])
    expect(starts[0]).toBe(starts[1])
  })

  it('keeps grouped and diverging stacked bars within a zero-inclusive domain', () => {
    const model = lumenSeriesChart(
      [series([3, -2]), series([5, -4], 'returns')],
      LumenChartScale.Categorical,
      LumenChartMark.Bar,
      true
    )
    expect(model.valid).toBe(true)
    expect(model.domain).toEqual({ min: -6, max: 8 })
    expect(model.paths.filter(path => path.filled)).toHaveLength(4)
    expect(model.paths.every(path => !/NaN|Infinity/.test(path.commands))).toBe(true)
  })

  it('rejects duplicate identities, invalid measurements, and overflowing stacks', () => {
    const duplicate = series([1, 2])
    duplicate.data.push({ id: '0', x: 'third', y: 3 })
    expect(lumenSeriesChart([duplicate]).valid).toBe(false)
    expect(lumenSeriesChart([series([Number.NaN])]).valid).toBe(false)
    expect(
      lumenSeriesChart(
        [series([Number.MAX_VALUE]), series([Number.MAX_VALUE], 'other')],
        LumenChartScale.Categorical,
        LumenChartMark.Bar,
        true
      ).valid
    ).toBe(false)
  })

  it('uses continuous numeric spacing and rejects invalid temporal domains', () => {
    const input: LumenChartSeries = {
      id: 'samples',
      label: 'Samples',
      data: [
        { id: 'a', x: 0, y: 2 },
        { id: 'b', x: 1, y: 3 },
        { id: 'c', x: 10, y: 4 }
      ]
    }
    const model = lumenSeriesChart([input], LumenChartScale.Numeric)
    expect(model.xDomain).toEqual({ min: 0, max: 10 })
    expect(model.paths.filter(path => path.filled)[1]?.commands).toContain('M128 ')
    expect(
      lumenSeriesChart(
        [{ id: 'time', label: 'Time', data: [{ id: 'x', x: Number.MAX_VALUE, y: 1 }] }],
        LumenChartScale.Temporal
      ).valid
    ).toBe(false)
  })

  it('keeps all-missing data available as readable rows', () => {
    const labels = new LumenChartLabels()
    labels.missing = 'Sin datos'
    const model = lumenSeriesChart(
      [series([null])],
      LumenChartScale.Categorical,
      LumenChartMark.Line,
      false,
      false,
      undefined,
      undefined,
      labels
    )
    expect(model.empty).toBe(true)
    expect(model.valid).toBe(true)
    expect(model.rows[0]?.values).toBe('Sin datos')
  })
})

describe('native pie charts', () => {
  it('preserves positive proportions for extreme values without overflowing the total', () => {
    const model = lumenPieChart(
      [
        { id: 'a', label: 'A', value: Number.MAX_VALUE },
        { id: 'b', label: 'B', value: Number.MAX_VALUE }
      ],
      0.6
    )
    expect(model.valid).toBe(true)
    expect(model.paths).toHaveLength(2)
    expect(model.paths.every(path => !/NaN|Infinity/.test(path.commands))).toBe(true)
    expect(model.paths.every(path => path.commands.includes('A126 126'))).toBe(true)
  })

  it('does not turn missing or negative slices into a misleading part-to-whole chart', () => {
    expect(lumenPieChart([{ id: 'a', label: 'A', value: -1 }]).valid).toBe(false)
    const missing = lumenPieChart([
      { id: 'a', label: 'A', value: null },
      { id: 'b', label: 'B', value: 0 }
    ])
    expect(missing.valid).toBe(true)
    expect(missing.empty).toBe(true)
    expect(missing.paths).toHaveLength(0)
    expect(missing.rows).toHaveLength(2)
  })
})

test('continuous series connect their own observations and retain explicit missing gaps', () => {
  const model = lumenSeriesChart(
    [
      {
        id: 'a',
        label: 'A',
        data: [
          { id: 'one', x: 1, y: 10 },
          { id: 'three', x: 3, y: 30 }
        ]
      },
      {
        id: 'b',
        label: 'B',
        data: [
          { id: 'two', x: 2, y: 20 },
          { id: 'four', x: 4, y: 40 }
        ]
      }
    ],
    LumenChartScale.Numeric
  )
  const lines = model.paths.filter(path => !path.filled && path.id !== 'baseline')
  expect(lines).toHaveLength(2)
  expect(lines.every(path => path.commands.includes('L'))).toBe(true)
  expect(model.legend?.map(item => item.label)).toEqual(['A', 'B'])
})

test('composite identities cannot collide across series and observations', () => {
  const model = lumenSeriesChart(
    [
      { id: 'a:b', label: 'A', data: [{ id: 'c', x: 1, y: 10 }] },
      { id: 'a', label: 'B', data: [{ id: 'b:c', x: 2, y: 20 }] }
    ],
    LumenChartScale.Numeric,
    LumenChartMark.Bar
  )
  expect(new Set(model.rows.map(row => row.id)).size).toBe(2)
  expect(new Set(model.paths.map(path => path.id)).size).toBe(model.paths.length)
  expect(lumenChartDomain([0], true)).toEqual({ min: 0, max: 1 })
})
