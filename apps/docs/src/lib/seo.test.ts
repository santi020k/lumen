import { describe, expect, test as it } from 'vitest'

import { composeDescription, composeTitle, isIndexablePath, siteTitleSuffix } from './seo'

describe('composeDescription', () => {
  it('appends the first addition that fits', () => {
    expect(composeDescription('Short base.', ['A'.repeat(200), 'Fits here.'], 40)).toBe('Short base. Fits here.')
  })

  it('returns the trimmed base when no addition fits', () => {
    expect(composeDescription('  Base only.  ', ['Too long for the limit.'], 15)).toBe('Base only.')
  })

  it('ends the base with a full stop before appending', () => {
    expect(composeDescription('No stop', ['Then this.'])).toBe('No stop. Then this.')
    expect(composeDescription('Question?', ['Answer.'])).toBe('Question? Answer.')
  })

  it('keeps a description exactly at the limit', () => {
    expect(composeDescription('1234.', ['789'], 9)).toBe('1234. 789')
    expect(composeDescription('1234.', ['7890'], 9)).toBe('1234.')
  })
})

describe('composeTitle', () => {
  it('uses the first qualifier that fits before the suffix', () => {
    expect(composeTitle('Tabs Component', ['for '.repeat(20), 'for Astro & React'])).toBe(
      `Tabs Component for Astro & React${siteTitleSuffix}`
    )
  })

  it('falls back to the subject and suffix', () => {
    expect(composeTitle('Tabs', ['for an extremely long qualifier'], 20)).toBe(`Tabs${siteTitleSuffix}`)
  })
})

describe('isIndexablePath', () => {
  it('excludes internal fixtures and React Native demo duplicates', () => {
    expect(isIndexablePath('/internal/skip-link')).toBe(false)
    expect(isIndexablePath('/docs/react-native/demos/button')).toBe(false)
  })

  it('excludes the standalone Dot Studio embed with or without a trailing slash', () => {
    expect(isIndexablePath('/dots/embed')).toBe(false)
    expect(isIndexablePath('/dots/embed/')).toBe(false)
    expect(isIndexablePath('/dots')).toBe(true)
    expect(isIndexablePath('/dots/')).toBe(true)
  })

  it('excludes the legacy /dots forwarder only once the Dots site is enabled', () => {
    expect(isIndexablePath('/dots', { dotsMoved: true })).toBe(false)
    expect(isIndexablePath('/dots/', { dotsMoved: true })).toBe(false)
    expect(isIndexablePath('/dots/embed', { dotsMoved: true })).toBe(false)
    expect(isIndexablePath('/docs/dots', { dotsMoved: true })).toBe(true)
    expect(isIndexablePath('/dots-gallery', { dotsMoved: true })).toBe(true)
    expect(isIndexablePath('/dots', { dotsMoved: false })).toBe(true)
  })

  it('keeps documentation routes indexable', () => {
    expect(isIndexablePath('/docs/react-native/components/button')).toBe(true)
    expect(isIndexablePath('/docs/react-native')).toBe(true)
    expect(isIndexablePath('/')).toBe(true)
  })
})
