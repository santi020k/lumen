import { expect, test } from 'vitest'
import { lumenComponentNames } from '../../../../packages/core/src/components.js'
import registry from '../../../../registry/lumen.registry.json' with { type: 'json' }
import { toSlug } from '../../../docs/src/lib/routes.js'
import { dotsCatalog } from './dots-catalog.js'

test('the site lists every public Dot component once, sorted by name', () => {
  const publicDots = lumenComponentNames.filter(name => /^Dot[A-Z]/u.test(name))

  expect(publicDots.length).toBeGreaterThan(0)
  expect(dotsCatalog.map(entry => entry.name)).toEqual(publicDots.sort((a, b) => a.localeCompare(b, 'en')))
  expect(new Set(dotsCatalog.map(entry => entry.slug)).size).toBe(dotsCatalog.length)
})

test('component pages use registry text and match the existing Lumen documentation routes', () => {
  for (const entry of dotsCatalog) {
    const source = registry.components.find(item => item.name === entry.name)
    const slug = toSlug(entry.name)

    expect(entry).toEqual({
      category: source?.category,
      description: source?.description,
      dotsPath: `/components/${slug}`,
      lumenDocsHref: `https://lumen.santi020k.com/docs/components/${slug}`,
      name: entry.name,
      slug
    })
  }
})
