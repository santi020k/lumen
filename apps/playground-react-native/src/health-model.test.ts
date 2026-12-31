import { describe, expect, test as it, test } from 'vitest'

import {
  compareHealthCategory,
  formatComponentCount,
  formatHealthDifference,
  formatHealthLeader,
  formatHealthNumber,
  getDefaultHealthCategory,
  getHealthCategoryMetrics,
  type HealthCategoryComparison
} from './health-model'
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

  it('states every count with its unit', () => {
    expect(formatComponentCount(0)).toBe('0 components')
    expect(formatComponentCount(1)).toBe('1 component')
    expect(formatComponentCount(2.5)).toBe('2.5 components')
    expect(formatHealthNumber(20)).toBe('20')
    expect(formatHealthNumber(4.7)).toBe('4.7')
  })

  it('compares with the average using units and the average itself', () => {
    const metrics = getHealthCategoryMetrics(fixture)
    const compare = (value: 'actions' | 'forms'): HealthCategoryComparison => {
      const comparison = compareHealthCategory(metrics, value)

      if (!comparison) throw new Error(`Missing ${value}`)

      return comparison
    }

    expect(formatHealthDifference(compare('actions'))).toBe('0.7 components below the average of 2.7')
    expect(formatHealthDifference(compare('forms'))).toBe('1.3 components above the average of 2.7')

    const even = getHealthCategoryMetrics([fixture[0], fixture[2]])
    const atAverage = compareHealthCategory(even, 'actions')

    expect(atAverage && formatHealthDifference(atAverage)).toBe('At the average of 2')
  })

  it('names the largest category in every leader comparison', () => {
    const metrics = getHealthCategoryMetrics(fixture)
    const leader = (value: 'actions' | 'ai' | 'forms', source = metrics): string | undefined => {
      const comparison = compareHealthCategory(source, value)

      return comparison ? formatHealthLeader(comparison) : undefined
    }

    expect(leader('forms')).toBe('Largest category')
    expect(leader('actions')).toBe('2 components behind Forms, the largest')

    // A tie names the category ranked first, which keeps catalog order.
    const tied = getHealthCategoryMetrics([fixture[0], fixture[2]])

    expect(leader('actions', tied)).toBe('Largest category')
    expect(leader('ai', tied)).toBe('Tied with Actions, the largest')
  })

  it('opens on the largest category', () => {
    expect(getDefaultHealthCategory(getHealthCategoryMetrics(fixture))).toBe('forms')
    expect(getDefaultHealthCategory([])).toBeUndefined()
  })
})

// cspell:words Formularios componente componentes debajo promedio detrás grande
test('localizes the selected category, numbers and comparison in Spanish', () => {
  const comparison = compareHealthCategory(getHealthCategoryMetrics(fixture, 'es'), 'actions')
  if (!comparison) throw new Error('Missing comparison')
  expect(comparison.largest.label).toBe('Formularios')
  expect(formatComponentCount(1, 'es')).toBe('1 componente')
  expect(formatHealthDifference(comparison, 'es')).toBe('0,7 componentes por debajo del promedio de 2,7')
  expect(formatHealthLeader(comparison, 'es')).toBe('2 componentes detrás de Formularios, la más grande')
})
