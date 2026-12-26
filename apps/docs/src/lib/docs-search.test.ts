import { describe, expect, test as it } from 'vitest'

import { docsSearchIndex } from '../data/search'
import { type DocsSearchItem, getMatchedSearchItems, normalizeSearchText } from './docs-search'

const item = (title: string, type: DocsSearchItem['type'], keywords = title): DocsSearchItem => ({
  category: 'Forms',
  description: `${title} documentation`,
  href: `/docs/${title.toLowerCase()}`,
  keywords: keywords.toLowerCase(),
  title,
  type
})

// Mirrors DocsSearch.astro, which trims and normalizes what the reader typed before ranking.
const searchDocs = (query: string): DocsSearchItem[] =>
  getMatchedSearchItems(docsSearchIndex, normalizeSearchText(query.trim()))

describe('docs search ranking', () => {
  it('finds the interaction playground alongside the existing motion guide', () => {
    expect(searchDocs('interaction playground')[0]?.href).toBe('/playground')
    expect(searchDocs('form playground')[0]?.href).toBe('/playground#forms')
    expect(searchDocs('motion playground')[0]?.href).toBe('/docs/motion-playground')
  })

  it('matches short queries at word starts without matching inside unrelated words', () => {
    const results = getMatchedSearchItems(
      [
        item('Card', 'Component', 'available react native container'),
        item('Build with AI', 'Recipe', 'ai react guide')
      ],
      'ai react'
    )

    expect(results.map(result => result.title)).toEqual(['Build with AI'])

    expect(getMatchedSearchItems([item('Button', 'Component')], 'bu').map(result => result.title)).toEqual(['Button'])
  })

  it('reflects searchable text changed on an item that was already searched', () => {
    const entry = item('Card', 'Component', 'container surface')

    expect(getMatchedSearchItems([entry], 'surface')).toEqual([entry])
    entry.keywords = 'container panel'
    expect(getMatchedSearchItems([entry], 'surface')).toEqual([])
    expect(getMatchedSearchItems([entry], 'panel')).toEqual([entry])
    entry.title = 'Tile'
    expect(getMatchedSearchItems([entry], 'card')).toEqual([])
    expect(getMatchedSearchItems([entry], 'tile')).toEqual([entry])
    entry.category = 'Layout'
    expect(getMatchedSearchItems([entry], 'layout')).toEqual([entry])
  })

  it('preserves punctuation in exact guide titles', () => {
    const guide = item('Data & formatting', 'Recipe')

    expect(getMatchedSearchItems([guide], 'data & formatting')).toEqual([guide])
  })

  it.each([
    ['tailwind utilities', '/docs/web/tailwind'],
    ['watch wearables', '/docs/wearables'],
    ['wear os setup', '/docs/wearables'],
    ['apple watch simulator', '/docs/wearables'],
    ['LumenWearTheme', '/docs/wearables'],
    ['ai react', '/guides/build-ui-with-ai'],
    ['ai token usage', '/guides/measure-ai-ui-token-usage']
  ])('finds the practical guide for %s', (query, href) => {
    expect(searchDocs(query).some(result => result.href === href)).toBe(true)
  })

  it.each([
    ['migration v1 v2', '/docs/migrations/v1-to-v2'],
    ['migration v2 v3', '/docs/migrations/v2-to-v3'],
    ['migration v3 v4', '/docs/migrations/v3-to-v4'],
    ['migration v4 v5', '/docs/migrations/v4-to-v5'],
    ['migration v5 v6', '/docs/migrations/v5-to-v6'],
    ['migration v6 v7', '/docs/migrations/v6-to-v7'],
    ['whats new v7', '/docs/whats-new/v7'],
    ['lumen classic', '/docs/classic'],
    ['whats new v6', '/docs/whats-new'],
    ['fonts typography', '/docs/fonts']
  ])('finds the upgrade guide for %s', (query, href) => {
    expect(searchDocs(query).some(result => result.href === href)).toBe(true)
  })

  it('puts components first for a broad task search in the docs index', () => {
    const [firstResult] = searchDocs('filter')

    expect(firstResult?.type).toBe('Component')
  })

  it('prioritizes components over supporting results with similar matches', () => {
    const results = getMatchedSearchItems(
      [
        item('Filtering records', 'Recipe', 'filter records'),
        item('DataTable', 'Component', 'data table filter records')
      ],
      'filter'
    )

    expect(results.map(result => result.title)).toEqual(['DataTable', 'Filtering records'])
  })

  it('ranks a title naming every word of a multi-word query above category-only component matches', () => {
    const component = (title: string): DocsSearchItem => ({
      ...item(title, 'Component', 'ai react native'),
      category: 'React Native: AI'
    })
    const results = getMatchedSearchItems(
      [
        ...['Message', 'Reasoning', 'Source citation'].map(component),
        item('Build accessible UI with AI in React', 'Recipe', 'guide tutorial')
      ],
      'ai react',
      2
    )

    expect(results.map(result => result.title)).toEqual(['Build accessible UI with AI in React', 'Message'])
  })

  it('keeps an exact non-component match ahead of a related component', () => {
    const results = getMatchedSearchItems(
      [item('ThemeBuilder', 'Component', 'theme playground builder'), item('Theme playground', 'Recipe')],
      normalizeSearchText('Theme playground')
    )

    expect(results.map(result => result.title)).toEqual(['Theme playground', 'ThemeBuilder'])
  })

  it('allows a specific prop query to win when the component does not match every token', () => {
    const results = getMatchedSearchItems(
      [item('Button', 'Component', 'button action control'), item('Button: size', 'Prop', 'button size sm md lg')],
      'button size'
    )

    expect(results.map(result => result.title)).toEqual(['Button: size'])
  })
})
