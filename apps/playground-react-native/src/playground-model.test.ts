import { describe, expect, test as it } from 'vitest'
import { appearances, hasAppearance } from './gallery-appearances'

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
