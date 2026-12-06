import { expect, test } from 'vitest'

import { createLumenLineChartModel } from './chart-models.js'
import { resolveLumenChartSize } from './chart-size.js'

test('bar and line sizing share a default coordinate frame', () => {
  const size = resolveLumenChartSize()
  expect(size).toEqual({ height: 240, width: 640 })
  expect(createLumenLineChartModel([])).toMatchObject(size)
})

test('explicit dimensions preserve fractional values and independent family defaults', () => {
  expect(resolveLumenChartSize({ width: 800.5, height: 360.5 })).toEqual({ width: 800.5, height: 360.5 })
  expect(resolveLumenChartSize({ width: 800 }, { height: 320 })).toEqual({ width: 800, height: 320 })
})

test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
  'non-finite dimensions use the family defaults: %s',
  value => {
    expect(resolveLumenChartSize({ width: value, height: value })).toEqual({ width: 640, height: 240 })
    expect(resolveLumenChartSize({ height: value }, { height: 320 })).toEqual({ width: 640, height: 320 })
    expect(createLumenLineChartModel([], { width: value, height: value })).toMatchObject({ width: 640, height: 240 })
  }
)

test.each([-10, 0, 120, 239.5])('finite small dimensions retain the line chart minimum: %s', value => {
  expect(resolveLumenChartSize({ width: value, height: value })).toEqual({ width: 240, height: 240 })
  expect(createLumenLineChartModel([], { width: value, height: value })).toMatchObject({ width: 240, height: 240 })
})
