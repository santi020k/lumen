import { expect, test } from 'vitest'
import { dotsSiteLinks, dotsSiteOrigin } from './dots-site.js'

test('Lumen works on its own until the Dots site is deployed', () => {
  const links = dotsSiteLinks(' ')
  expect(links.dotsDocs).toBe('https://dots.santi020k.com/docs')
  expect(links.dotsOrigin).toBeUndefined()
  expect(links.studioHref()).toBe('/dots')
  expect(links.studioHref('#mode=text')).toBe('/dots?mode=text')
  expect(links.universeHref).toBe('/dots#universe')
})

test('a Dots origin switches navigation and public presets together', () => {
  const links = dotsSiteLinks('https://dots.example/')
  expect(links.dotsDocs).toBe('https://dots.example/docs')
  expect(links.studioHref()).toBe('https://dots.example/studio')
  expect(links.studioHref('#mode=text&word=Two+words')).toBe('https://dots.example/studio?mode=text&word=Two+words')
  expect(links.universeHref).toBe('https://dots.example/explore#universe')
  expect(() => dotsSiteLinks('file:///bad')).toThrow('PUBLIC_DOTS_URL')
})

test('PUBLIC_DOTS_URL accepts only a bare HTTP(S) origin', () => {
  expect(dotsSiteOrigin(undefined)).toBeUndefined()
  expect(dotsSiteOrigin(' https://dots.example ')).toBe('https://dots.example')
  for (const bad of [
    'dots.example',
    'javascript:alert(1)',
    'https://user:pass@dots.example',
    'https://dots.example/studio',
    'https://dots.example/?next=x',
    'https://dots.example/#x'
  ])
    expect(() => dotsSiteOrigin(bad)).toThrow('PUBLIC_DOTS_URL')
})
