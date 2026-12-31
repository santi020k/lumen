import { expect, test } from 'vitest'
import { legacyGuidePath, legacyShowcasePath } from './guide-links.js'

const guide = (path: string) => legacyGuidePath(new URL(path, 'https://dots.example'))

test('old guide bookmarks reach the new page and keep query parameters before the fragment', () => {
  expect(guide('/docs#studio')).toBe('/docs/studio')
  expect(guide('/docs/#photo')).toBe('/docs/studio#photo')
  expect(guide('/docs#lumen')).toBe('/docs/frameworks')
  expect(guide('/docs#web')).toBe('/docs/web')
  expect(guide('/docs#help')).toBe('/docs/web#help')
  expect(guide('/docs?via=a%2Bb#scroll')).toBe('/docs/web?via=a%2Bb#scroll')
})

test('the landing page, new anchors and other routes stay put', () => {
  for (const path of ['/docs', '/docs#quick-start', '/docs/web#scroll', '/studio#photo']) {
    expect(guide(path)).toBeUndefined()
  }
})

test('saved artwork links move to the showcase without intercepting story chapters', () => {
  const target = (path: string) => legacyShowcasePath(new URL(path, 'https://dots.example'))
  expect(target('/?ref=art#playground')).toBe('/showcase?ref=art#playground')
  expect(target('/#universe')).toBeUndefined()
  expect(target('/showcase#sound')).toBeUndefined()
})
