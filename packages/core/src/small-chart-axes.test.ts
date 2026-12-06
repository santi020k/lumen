import { describe, expect, test as it } from 'vitest'

import { createLumenBulletGeometry } from './bullet-chart.js'
import { createLumenComparisonGeometry } from './comparison-chart.js'
import { createLumenBoxPlotGeometry } from './extended-charts.js'

const comparison = [{ id: 'a', label: 'A', value: 83, reference: 67 }]
const boxRow = { id: 'a', label: 'A', min: 43, q1: 76, median: 112, q3: 155, max: 187 }
const box = [boxRow]

describe('small charts share the core axis engine', () => {
  it('rounds automatic comparison and bullet bounds outward without changing observations', () => {
    const paired = createLumenComparisonGeometry(comparison, { paired: true })
    const bullet = createLumenBulletGeometry(67, 83)
    expect(paired.domain).toEqual({ min: 0, max: 100 })
    expect(paired.ticks).toEqual([0, 25, 50, 75, 100])
    expect(paired.rows[0]).toMatchObject({ value: 83, reference: 67, valuePosition: 0.83 })
    expect(bullet.domain).toEqual(paired.domain)
    expect(bullet.ticks.map(tick => tick.value)).toEqual(paired.ticks)
    expect(bullet.targetRatio).toBe(0.83)
  })

  it('includes box whiskers and outliers on readable ticks', () => {
    const model = createLumenBoxPlotGeometry(box)
    expect(model.domain).toEqual({ min: 0, max: 200 })
    expect(model.ticks).toEqual([0, 50, 100, 150, 200])
    expect(model.rows[0]?.maxPosition).toBe(187 / 200)
    const outliers = createLumenBoxPlotGeometry([{ ...boxRow, outliers: [301] }])
    expect(outliers.domain.max).toBeGreaterThanOrEqual(301)
  })

  it('rounds signed comparisons outward and keeps missing observations distinct from zero', () => {
    const rows = [
      { id: 'a', label: 'A', value: 64, reference: 40 },
      { id: 'b', label: 'B', value: -12, reference: null },
      { id: 'c', label: 'C', value: null, reference: 80 }
    ]
    const single = createLumenComparisonGeometry(rows)
    const paired = createLumenComparisonGeometry(rows, { paired: true })
    expect(single.domain).toEqual({ min: -25, max: 75 })
    expect(single.ticks).toEqual([-25, 0, 25, 50, 75])
    expect(single.rows[0]?.width).toBeCloseTo(0.64)
    expect(paired.domain).toEqual({ min: -20, max: 80 })
    expect(paired.rows[1]?.referencePosition).toBeNull()
    expect(paired.rows[2]?.valuePosition).toBeNull()
    expect(rows[1]?.value).toBe(-12)
  })

  it('keeps exact caller bounds while positioning interior ticks on the same scale', () => {
    const domain = { min: -3, max: 87 }
    const paired = createLumenComparisonGeometry(comparison, { domain, paired: true })
    const bullet = createLumenBulletGeometry(67, 83, { domain })
    expect(paired.domain).toEqual(domain)
    expect(bullet.domain).toEqual(domain)
    for (const tick of bullet.ticks) {
      expect(tick.position).toBeCloseTo((tick.value + 3) / 90)
      expect(tick.value).toBeGreaterThanOrEqual(-3)
      expect(tick.value).toBeLessThanOrEqual(87)
    }
    const exactBox = createLumenBoxPlotGeometry(box, { domain: { min: 41, max: 189 } })
    expect(exactBox.domain).toEqual({ min: 41, max: 189 })
    expect(exactBox.rows[0]).toMatchObject({ minPosition: 2 / 148, maxPosition: 146 / 148 })
  })
})
