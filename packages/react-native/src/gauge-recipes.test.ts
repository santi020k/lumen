import { expect, test } from 'vitest'

import { resolveLumenGaugeArcs } from './gauge-recipes.js'

test('segmented gauges retain partial fills and independent track gaps', () => {
  const arcs = resolveLumenGaugeArcs(0.5, 5)
  expect(arcs).toHaveLength(5)
  expect(arcs[0]?.filledEnd).toBe(arcs[0]?.end)
  expect(arcs[2]?.filledEnd).toBe(0.5)
  expect(arcs[3]?.filledEnd).toBe(arcs[3]?.start)
  expect(arcs[1]?.start).toBeGreaterThan(arcs[0]?.end ?? 1)
})

test('invalid counts fall back to continuous and unsafe values clamp', () => {
  for (const count of [undefined, -1, 0, 1, 25, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(resolveLumenGaugeArcs(0.5, count)).toEqual([{ start: 0, end: 1, filledEnd: 0.5 }])
  }
  expect(resolveLumenGaugeArcs(Number.NaN, 24).every(arc => arc.filledEnd === arc.start)).toBe(true)
  expect(resolveLumenGaugeArcs(-1, 2).every(arc => arc.filledEnd === arc.start)).toBe(true)
  expect(resolveLumenGaugeArcs(2, 24).every(arc => arc.filledEnd === arc.end)).toBe(true)
})
