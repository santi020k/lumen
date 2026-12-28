import { describe, expect, test as it } from 'vitest'

import { compareHealthCategory, getDefaultHealthCategory, getHealthCategoryMetrics } from './health-model'
import { componentCategories, componentNames } from './playground-model'

const fixture = [
  { description: 'One', label: 'Actions', names: ['a', 'b'], value: 'actions' },
  { description: 'Two', label: 'Forms', names: ['c', 'd', 'e', 'f'], value: 'forms' },
  { description: 'Three', label: 'AI', names: ['g', 'h'], value: 'ai' }
] as const

describe('health dashboard model', () => {
  it('reads every category and count from the live catalog', () => {
    const metrics = getHealthCategoryMetrics()

    expect(metrics.map(metric => metric.value)).toEqual(componentCategories.map(category => category.value))

    expect(metrics.reduce((sum, metric) => sum + metric.count, 0)).toBe(componentNames.length)
  })

  it('rounds each share of the catalog', () => {
    expect(getHealthCategoryMetrics(fixture).map(metric => metric.share)).toEqual([25, 50, 25])
    expect(getHealthCategoryMetrics([])).toEqual([])
  })

  it('compares the selected category with the mean and the largest category', () => {
    const metrics = getHealthCategoryMetrics(fixture)

    expect(compareHealthCategory(metrics, 'actions')).toMatchObject({
      average: 2.7,
      differenceFromAverage: -0.7,
      largest: { value: 'forms' },
      rank: 2,
      total: 8
    })

    expect(compareHealthCategory(metrics, 'forms')).toMatchObject({ differenceFromAverage: 1.3, rank: 1 })

    // Ties keep catalog order.
    expect(compareHealthCategory(metrics, 'ai')?.rank).toBe(3)

    expect(compareHealthCategory(metrics, 'data')).toBeUndefined()
  })

  it('opens on the largest category', () => {
    expect(getDefaultHealthCategory(getHealthCategoryMetrics(fixture))).toBe('forms')
    expect(getDefaultHealthCategory([])).toBeUndefined()
  })
})
