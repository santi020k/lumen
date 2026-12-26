import { expect, test } from 'vitest'
import { decodeScenes } from '../../../docs/src/lib/dot-studio-scenes.js'
import { dotsCatalog } from './dots-catalog.js'
import { legacyStudioPath } from './studio-links.js'
import { studioComponents, studioRemixHref } from './studio-remix.js'

test('only Dot components the site lists open in Studio', () => {
  const names = new Set(dotsCatalog.map(entry => entry.name))

  expect(studioComponents().length).toBeGreaterThan(0)
  expect(studioComponents().filter(name => !names.has(name))).toEqual([])
  expect(studioRemixHref('DotBurst')).toBeUndefined()
  expect(studioRemixHref('Button')).toBeUndefined()
})

test('each Studio link carries a public preset in the query and opens in the expected mode', () => {
  expect(studioRemixHref('DotField')).toBe('/studio?mode=field&pattern=knot')
  expect(studioRemixHref('DotText')).toBe('/studio?mode=text')

  for (const name of studioComponents()) {
    const href = studioRemixHref(name) ?? ''
    const { hash, pathname, search } = new URL(href, 'https://dots.example')

    expect(pathname).toBe('/studio')
    expect(hash).toBe('')
    expect(search.startsWith('?mode=')).toBe(true)
    expect(decodeScenes(search).length).toBeGreaterThan(0)
  }

  expect(
    decodeScenes(new URL(studioRemixHref('DotSequence') ?? '', 'https://dots.example').search).length
  ).toBeGreaterThan(1)
  expect(
    decodeScenes(new URL(studioRemixHref('DotGeometry') ?? '', 'https://dots.example').search)[0]?.design?.pattern
  ).toBe('torus')
})

test('a Lumen /dots link with the same scene lands on the same Studio link', () => {
  for (const name of studioComponents()) {
    const href = studioRemixHref(name) ?? ''
    const legacy = href.replace(/^\/studio/u, '/dots')

    expect(legacyStudioPath(new URL(legacy, 'https://lumen.santi020k.com'))).toBe(href)
  }
})
