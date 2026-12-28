import { expect, test } from 'vitest'

import { sharedPalette, themeLink } from '../../../../examples/astro-starter/src/scripts/palette-model'

test('shares a nested page and regenerates its palette from seeds alone', () => {
  const page = new URL('https://example.org/base/blog/post?private=value#heading')
  const colors = { brand: '#874321', accent: '#456789', gradient: true, css: 'never export this' }
  const link = new URL(themeLink(page, 'paper', 'dark', colors))
  expect(link.pathname).toBe('/base/blog/post')
  expect(link.hash).toBe('')
  expect(link.searchParams.has('private')).toBe(false)
  expect(link.searchParams.get('theme')).toBe('paper')
  expect(link.searchParams.get('mode')).toBe('dark')
  expect(link.href).not.toContain('never')
  const palette = sharedPalette(link.searchParams)
  expect(palette).toMatchObject({ brand: colors.brand, accent: colors.accent, gradient: true })
  expect(palette?.css).toContain('linear-gradient')
  expect(sharedPalette(new URL(themeLink(link, 'harbor', 'light', null)).searchParams)).toBeNull()
})

test('rejects malformed colors and never loads CSS from a theme link', () => {
  for (const value of ['red', '#123', '#123456;', 'a'.repeat(100000)]) {
    expect(sharedPalette(new URLSearchParams({ brand: value }))).toBeNull()
    expect(sharedPalette(new URLSearchParams({ brand: '#012345', accent: value }))).toBeNull()
  }
  const palette = sharedPalette(new URLSearchParams({ brand: '#012345', css: 'body{display:none}', gradient: '1' }))
  expect(palette?.brand).toBe('#012345')
  expect(palette?.css).not.toContain('display:none')
  expect(palette?.css).not.toContain('linear-gradient')
})
