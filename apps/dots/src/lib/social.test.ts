import { expect, test } from 'vitest'
import { socialAlt, socialImageSize, socialPath } from './social.js'

test('each page maps to its generated card, with the home page named home', () => {
  expect(socialPath('/')).toBe('/og/pages/home.webp')
  expect(socialPath('')).toBe('/og/pages/home.webp')
  expect(socialPath('/docs')).toBe('/og/pages/docs.webp')
  expect(socialPath('/docs/api')).toBe('/og/pages/docs--api.webp')
  expect(socialPath('/docs/components/dot-field')).toBe('/og/pages/docs--components--dot-field.webp')
  expect(socialPath('/docs/api/')).toBe('/og/pages/docs--api.webp')
})

test('a card name never contains a slash, a percent sign or a parent segment', () => {
  for (const path of ['/a%2Fb', '/../secret', '/caf%C3%A9', '/%E0%A4%A', '/a b']) {
    const name = socialPath(path).slice('/og/pages/'.length)

    expect(name).not.toMatch(/[/%]|\.\./u)
    expect(name.endsWith('.webp')).toBe(true)
  }
})

test('the card name stays linear for very long paths', () => {
  const path = `/${'a/'.repeat(50_000)}`

  expect(socialPath(path)).toHaveLength('/og/pages/'.length + 50_000 + 2 * 49_999 + '.webp'.length)
})

test('alt text reuses the full rendered title', () => {
  expect(socialAlt('API reference · Lumen Dots')).toBe('API reference · Lumen Dots — Lumen Dots social preview')
  expect(socialImageSize).toEqual({ height: 630, width: 1200 })
})
