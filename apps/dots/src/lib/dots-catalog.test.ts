import { expect, test } from 'vitest'
import { lumenComponentNames } from '../../../../packages/core/src/components.js'
import registry from '../../../../registry/lumen.registry.json' with { type: 'json' }
import { toSlug } from '../../../docs/src/lib/routes.js'
import { dotsCatalog, dotsCatalogByCategory, dotsComponentsPath, dotsNeighbors, getDotsEntry } from './dots-catalog.js'

test('the site lists every public Dot component once, sorted by name', () => {
  const publicDots = lumenComponentNames.filter(name => /^Dot[A-Z]/u.test(name))

  expect(publicDots.length).toBeGreaterThan(0)
  expect(dotsCatalog.map(entry => entry.name)).toEqual(publicDots.sort((a, b) => a.localeCompare(b, 'en')))
  expect(new Set(dotsCatalog.map(entry => entry.slug)).size).toBe(dotsCatalog.length)
})

test('component pages use registry text and match the existing Lumen documentation routes', () => {
  expect(dotsComponentsPath).toBe('/docs/components')

  for (const entry of dotsCatalog) {
    const source = registry.components.find(item => item.name === entry.name)
    const slug = toSlug(entry.name)

    expect(entry).toEqual({
      category: source?.category,
      description: source?.description,
      dotsPath: `/docs/components/${slug}`,
      lumenDocsHref: `https://lumen.santi020k.com/docs/components/${slug}`,
      name: entry.name,
      slug
    })
  }
})

test('a page finds its own entry and fails the build for a name that is not a Dot component', () => {
  expect(getDotsEntry('DotField').slug).toBe('dot-field')
  expect(() => getDotsEntry('Button')).toThrow('"Button" is not a Dot component in the Lumen registry')
  expect(() => getDotsEntry('DotField'.toLowerCase())).toThrow()
})

test('the index groups every component once under its registry category', () => {
  const groups = dotsCatalogByCategory()
  const categories = groups.map(group => group.category)

  expect(categories).toEqual(
    [...new Set(dotsCatalog.map(entry => entry.category))].sort((a, b) => a.localeCompare(b, 'en'))
  )
  expect(groups.flatMap(group => group.entries).sort((a, b) => a.name.localeCompare(b.name, 'en'))).toEqual(dotsCatalog)

  for (const { category, entries } of groups) {
    expect(entries.length).toBeGreaterThan(0)
    expect(entries.every(entry => entry.category === category)).toBe(true)
    expect(entries.map(entry => entry.name)).toEqual(
      entries.map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'en'))
    )
  }
})

test('previous and next links walk the catalog in order without wrapping around', () => {
  const first = dotsCatalog[0]
  const second = dotsCatalog[1]
  const last = dotsCatalog.at(-1)

  if (!first || !second || !last) throw new Error('The catalog needs at least two components')

  expect(dotsNeighbors(first.name)).toEqual({ index: 0, next: second, previous: undefined, total: dotsCatalog.length })
  expect(dotsNeighbors(second.name).previous).toBe(first)
  expect(dotsNeighbors(last.name)).toMatchObject({ index: dotsCatalog.length - 1, next: undefined })
})
