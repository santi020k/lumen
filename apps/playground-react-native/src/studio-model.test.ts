import { describe, expect, test as it } from 'vitest'

import { componentNames } from './playground-model.js'
import { studioCopy } from './studio-copy.js'
import {
  createDataSeries,
  getRecentShortcuts,
  getSeriesGaugeValue,
  isPlaygroundLocale,
  isStudioPage,
  isStudioTextScale,
  newInReleaseComponents,
  recentComponentLimit,
  recordRecentComponent,
  scaleStudioFontSizes,
  stepComparison,
  studioPages,
  toggleFavoriteComponent
} from './studio-model.js'

const keyPaths = (value: unknown, prefix = ''): string[] =>
  typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, child]) => keyPaths(child, `${prefix}${key}.`))
    : [prefix]

describe('React Native playground studios', () => {
  it('recognizes the five named studio pages only', () => {
    expect(studioPages).toEqual(['dots', 'motion', 'photos', 'data', 'appearance'])

    expect(studioPages.every(isStudioPage)).toBe(true)

    expect(isStudioPage('home')).toBe(false)

    expect(isStudioPage('')).toBe(false)
  })

  it('accepts English and Spanish only', () => {
    expect(isPlaygroundLocale('en')).toBe(true)

    expect(isPlaygroundLocale('es')).toBe(true)

    expect(isPlaygroundLocale('fr')).toBe(false)
  })

  it('curates release highlights from the real catalog', () => {
    expect(newInReleaseComponents.every(name => componentNames.includes(name))).toBe(true)

    expect(new Set(newInReleaseComponents).size).toBe(newInReleaseComponents.length)
  })

  it('keeps English and Spanish copy complete and non-empty', () => {
    expect(new Set(keyPaths(studioCopy.es))).toEqual(new Set(keyPaths(studioCopy.en)))

    expect(keyPaths(studioCopy.es)).toHaveLength(keyPaths(studioCopy.en).length)

    for (const locale of ['en', 'es'] as const) {
      const copy = studioCopy[locale]

      expect(newInReleaseComponents.every(name => copy.newIn.items[name].length > 0)).toBe(true)

      expect(studioPages.every(page => copy.studios[page].title.length > 0)).toBe(true)
    }
  })

  it('toggles favorites and ignores unknown names', () => {
    const once = toggleFavoriteComponent([], 'Gauge')

    expect(once).toEqual(['Gauge'])

    expect(toggleFavoriteComponent(once, 'Gauge')).toEqual([])

    expect(toggleFavoriteComponent(once, 'Not a component')).toBe(once)
  })

  it('keeps the newest recent entries first without duplicates', () => {
    let recent: readonly string[] = []

    for (const name of ['Button', 'Gauge', 'Button', 'Tabs', 'Card', 'Sheet']) {
      recent = recordRecentComponent(recent, name)
    }

    expect(recent).toEqual(['Sheet', 'Card', 'Tabs', 'Button'])

    expect(recent).toHaveLength(recentComponentLimit)

    expect(recordRecentComponent(recent, 'unknown')).toBe(recent)

    expect(getRecentShortcuts(recent, ['Card'])).toEqual(['Sheet', 'Tabs', 'Button'])
  })

  it('steps the photo comparison in tenths within bounds', () => {
    expect(stepComparison(0.5, 1)).toBe(0.6)

    expect(stepComparison(0.95, 1)).toBe(1)

    expect(stepComparison(0.05, -1)).toBe(0)

    expect(stepComparison(Number.NaN, -1)).toBe(0.4)
  })

  it('scales every font size for the large-text preview', () => {
    const sizes = { '2xl': 24, lg: 18, md: 16, sm: 14, xl: 20, xs: 12 }

    expect(scaleStudioFontSizes(sizes, 'default')).toEqual(sizes)

    expect(scaleStudioFontSizes(sizes, 'largest')).toEqual({ '2xl': 38, lg: 29, md: 26, sm: 22, xl: 32, xs: 19 })

    expect(isStudioTextScale('large')).toBe(true)

    expect(isStudioTextScale('huge')).toBe(false)
  })

  it('replays a deterministic weekly series and gauge reading', () => {
    expect(createDataSeries(0)).toEqual(createDataSeries(7))

    expect(createDataSeries(-1)).toEqual(createDataSeries(6))

    expect(createDataSeries(1)).not.toEqual(createDataSeries(0))

    expect(createDataSeries(3).every(value => value >= 30 && value < 80)).toBe(true)

    expect(getSeriesGaugeValue([10, 140])).toBe(100)

    expect(getSeriesGaugeValue([])).toBe(0)
  })
})
