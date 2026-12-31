// cspell:words Tarjeta seleccionable
import { describe, expect, test as it } from 'vitest'
import {
  appearances,
  appearanceTitles,
  galleryRanges,
  getAppearancePosition,
  getAppearanceTitle,
  getComparisonIndex,
  hasAppearance,
  initialGallerySample,
  isGallerySampleModified,
  selectAppearance
} from './gallery-appearances'

import {
  componentCategories,
  componentNames,
  galleryHighlights,
  getComponentCategory,
  getComponentName,
  getComponentSlug,
  getGalleryComponentNames,
  getPlaygroundShellLayout,
  getVisibleComponentNames,
  isAppDestination,
  isComponentCategory,
  isComponentsBrowseMode
} from './playground-model.js'

describe('React Native playground model', () => {
  it('draws every gallery highlight from its own live catalog category', () => {
    for (const category of componentCategories) {
      const names = galleryHighlights[category.value]

      expect(names.length).toBeGreaterThan(0)

      expect(names.every(name => getComponentCategory(name) === category.value)).toBe(true)
    }

    expect(getGalleryComponentNames('all')).toHaveLength(Object.values(galleryHighlights).flat().length)
  })

  it('exposes each control appearance through a live gallery card', () => {
    const names = getGalleryComponentNames('all')
    expect(names.filter(hasAppearance).sort()).toEqual(Object.keys(appearances).sort())
    expect(hasAppearance('constructor')).toBe(false)
    for (const choices of Object.values(appearances)) {
      expect(new Set<string>(choices).size).toBe(choices.length)
    }
  })

  it('names every control appearance in English and Spanish', () => {
    for (const [name, choices] of Object.entries(appearances)) {
      if (!hasAppearance(name)) throw new Error(`Unknown control ${name}`)

      const titles: Record<string, unknown> = appearanceTitles[name]

      expect(Object.keys(titles).sort()).toEqual([...choices].sort())

      for (const locale of ['en', 'es'] as const) {
        const named = choices.map((_, index) => getAppearanceTitle(name, index, locale))

        expect(named.every(title => title.length > 0)).toBe(true)
        expect(new Set(named).size).toBe(named.length)
      }
    }

    expect(getAppearanceTitle('Tabs', 4, 'en')).toBe('Icon and label')
    expect(getAppearanceTitle('Checkbox', 6, 'es')).toBe('Tarjeta seleccionable')
    expect(getAppearancePosition(1, 9, 'en')).toBe('2 of 9')
    expect(getAppearancePosition(1, 9, 'es')).toBe('2 de 9')
    expect(getAppearancePosition(20, 4, 'en')).toBe('4 of 4')
    expect(getAppearancePosition(-1, 4, 'en')).toBe('1 of 4')
  })

  it('never compares a look with itself', () => {
    expect(getComparisonIndex(0, 1, 3)).toBe(1)
    expect(getComparisonIndex(1, 1, 3)).toBe(2)
    expect(getComparisonIndex(2, 2, 3)).toBe(0)
    expect(getComparisonIndex(0, 7, 3)).toBe(1)
    expect(getComparisonIndex(0, 0, 1)).toBe(0)

    // Picking the compared look swaps the pair instead of duplicating it.
    expect(selectAppearance(1, { compared: 1, selected: 0 }, 3)).toEqual({ compared: 0, selected: 1 })
    expect(selectAppearance(2, { compared: 1, selected: 0 }, 3)).toEqual({ compared: 1, selected: 2 })

    for (const choices of Object.values(appearances)) {
      for (let selected = 0; selected < choices.length; selected += 1) {
        for (let compared = 0; compared < choices.length; compared += 1) {
          const next = selectAppearance(selected, { compared, selected: compared === 0 ? 1 : 0 }, choices.length)

          expect(next.compared).not.toBe(next.selected)
        }
      }
    }
  })

  it('starts each sample with one selected and one unchecked checkbox and resets cleanly', () => {
    expect(initialGallerySample.notifications).toBe(true)
    expect(initialGallerySample.digest).toBe(false)
    expect(isGallerySampleModified({ ...initialGallerySample, digest: true })).toBe(true)
    expect(initialGallerySample.contrastReviewed).toBe(true)
    expect(initialGallerySample.layoutReviewed).toBe(false)
    expect(galleryRanges).toEqual(['day', 'week', 'month'])
    expect(galleryRanges).toContain(initialGallerySample.range)
    expect(isGallerySampleModified(initialGallerySample)).toBe(false)
    expect(isGallerySampleModified({ ...initialGallerySample, formats: ['bold'] })).toBe(false)
    expect(isGallerySampleModified({ ...initialGallerySample, formats: ['italic', 'bold'] })).toBe(true)
    expect(isGallerySampleModified({ ...initialGallerySample, range: 'month' })).toBe(true)
    expect(isGallerySampleModified({ ...initialGallerySample, text: 'Atlas' })).toBe(true)
  })

  it('lists gallery highlights in catalog order and filters them by category', () => {
    expect(getGalleryComponentNames('actions')).toEqual(['Button', 'Chip', 'Toggle group'])
    expect(getGalleryComponentNames('forms')).toEqual([
      'Text field',
      'Toggle',
      'Checkbox',
      'Radio group',
      'Segmented control',
      'Tabs',
      'Slider',
      'Rating'
    ])

    const all = getGalleryComponentNames('all')

    expect([...all].sort((first, second) => componentNames.indexOf(first) - componentNames.indexOf(second))).toEqual(
      all
    )
  })

  it('recognizes browse modes and builds stable component slugs', () => {
    expect(isComponentsBrowseMode('gallery')).toBe(true)
    expect(isComponentsBrowseMode('list')).toBe(true)
    expect(isComponentsBrowseMode('grid')).toBe(false)

    expect(getComponentSlug('Toggle group')).toBe('toggle-group')
    expect(getComponentSlug(' Button ')).toBe('button')
  })

  it.each([
    { width: 390, layout: 'bar', railWidth: 0 },
    { width: 767, layout: 'bar', railWidth: 0 },
    { width: 768, layout: 'rail', railWidth: 208 },
    { width: 1024, layout: 'rail', railWidth: 208 },
    { width: 1440, layout: 'rail', railWidth: 224 }
  ])('reserves navigation space at $width points', ({ width, layout, railWidth }) => {
    expect(getPlaygroundShellLayout(width)).toEqual({ layout, railWidth })
  })

  it('assigns every component to exactly one discovery category', () => {
    const categorizedNames = componentCategories.flatMap(category => category.names)

    expect(new Set(categorizedNames).size).toBe(categorizedNames.length)

    expect(componentNames).toEqual(categorizedNames)

    expect(componentNames.every(name => getComponentCategory(name) !== undefined)).toBe(true)
  })

  it('combines category and partial-name discovery for the full catalog', () => {
    expect(getVisibleComponentNames('chart', 'data', false)).toEqual([
      'Line chart',
      'Bar chart',
      'Pie chart',
      'Scatter chart',
      'Waterfall chart',
      'Range chart',
      'Combo chart',
      'Bullet chart',
      'Lollipop chart',
      'Dumbbell chart',
      'Funnel chart',
      'Waffle chart',
      'Slope chart',
      'Radar chart',
      'Gauge chart'
    ])

    expect(getVisibleComponentNames('', 'actions', false)).toEqual([
      'Button',
      'Button group',
      'Chip',
      'Menu',
      'Share button',
      'Tooltip',
      'Command',
      'Toggle button',
      'Toggle group',
      'Popover',
      'Selection bar',
      'Speed dial',
      'Toolbar',
      'Theme toggle',
      'Language toggle',
      'Text link',
      'Swipe card'
    ])

    expect(getVisibleComponentNames('command', 'actions', false)).toEqual(['Command'])
    expect(getVisibleComponentNames('text-link', 'actions', true)).toEqual(['Text link'])
    expect(getVisibleComponentNames('tooltip', 'actions', false)).toEqual(['Tooltip'])
  })

  it('keeps deterministic embeds exact while ordinary search stays flexible', () => {
    expect(getVisibleComponentNames('Button', 'all', true)).toEqual(['Button'])

    expect(getVisibleComponentNames('Button', 'all', false)).toEqual([
      'Icon button',
      'Button',
      'Button group',
      'Share button',
      'Toggle button'
    ])
  })

  it('accepts component IDs, padded text, and collapsed labels', () => {
    expect(getVisibleComponentNames('  DATE-range_field  ', 'forms', false)).toEqual(['Date range field'])
    expect(getVisibleComponentNames('IconButton', 'all', false)).toEqual(['Icon button'])
    expect(getVisibleComponentNames('lollipop-chart', 'data', true)).toEqual(['Lollipop chart'])
    expect(getVisibleComponentNames('dumbbell-chart', 'data', true)).toEqual(['Dumbbell chart'])
    expect(getVisibleComponentNames('funnel-chart', 'data', true)).toEqual(['Funnel chart'])
    expect(getVisibleComponentNames('  \t ', 'actions', false)).toEqual(getVisibleComponentNames('', 'actions', false))
    expect(getVisibleComponentNames('button', 'forms', false)).toEqual([])
    expect(getVisibleComponentNames('does-not-exist', 'all', false)).toEqual([])
    expect(getVisibleComponentNames('button', 'all', true)).toEqual(['Button'])
  })

  it.each([
    'waffle-chart',
    'slope-chart',
    'data-legend',
    'radar-chart',
    'treemap',
    'color-scale',
    'gauge-chart',
    'progress-ring',
    'metric-comparison-card'
  ])('opens the %s summary preview directly from Data', id => {
    const name = getComponentName(id)
    expect(getVisibleComponentNames(id, 'data', true)).toEqual([name])
    expect(getComponentSlug(name ?? '')).toBe(id)
  })

  it('recognizes only supported destinations and categories', () => {
    expect(isAppDestination('examples')).toBe(true)

    expect(isAppDestination('about')).toBe(false)

    expect(isComponentCategory('foundations')).toBe(true)

    expect(isComponentCategory('all')).toBe(false)
  })

  it('opens explicit component links without treating a partial search as a detail selection', () => {
    expect(getComponentName('  icon-button ')).toBe('Icon button')
    expect(getComponentName('dot-veil')).toBe('Dot veil')
    expect(getComponentName('swipe-card')).toBe('Swipe card')
    expect(getComponentName('DateRangeField')).toBe('Date range field')
    expect(getComponentName('button')).toBe('Button')
    expect(getComponentName('chart')).toBeUndefined()
    expect(getComponentName('')).toBeUndefined()
    expect(getComponentName('unknown-component')).toBeUndefined()

    // Selecting Button opens only that detail; typing it still discovers all matching actions.
    expect(getVisibleComponentNames('button', 'all', false)).toContain('Button group')
  })
})
