import { describe, expect, test } from 'vitest'

import { resolveLumenHeadingLevel, resolveLumenHeroLayout } from './headers.js'

describe('resolveLumenHeadingLevel', () => {
  test('keeps valid levels', () => {
    for (const level of [1, 2, 3, 4, 5, 6] as const) {
      expect(resolveLumenHeadingLevel(level, 2)).toBe(level)
    }
  })

  test('clamps out-of-range numbers into 1-6', () => {
    expect(resolveLumenHeadingLevel(0, 2)).toBe(1)
    expect(resolveLumenHeadingLevel(-4, 2)).toBe(1)
    expect(resolveLumenHeadingLevel(7, 2)).toBe(6)
    expect(resolveLumenHeadingLevel(99, 1)).toBe(6)
  })

  test('rounds fractional levels down', () => {
    expect(resolveLumenHeadingLevel(2.8, 1)).toBe(2)
  })

  test('accepts numeric strings from markup and MDX', () => {
    expect(resolveLumenHeadingLevel('3', 1)).toBe(3)
    expect(resolveLumenHeadingLevel(' 9 ', 1)).toBe(6)
  })

  test('falls back for values that are not levels', () => {
    expect(resolveLumenHeadingLevel(undefined, 2)).toBe(2)
    expect(resolveLumenHeadingLevel(Number.NaN, 1)).toBe(1)
    expect(resolveLumenHeadingLevel(Number.POSITIVE_INFINITY, 2)).toBe(2)
    expect(resolveLumenHeadingLevel('', 2)).toBe(2)
    expect(resolveLumenHeadingLevel('h3', 1)).toBe(1)
    expect(resolveLumenHeadingLevel('1'.repeat(10_000), 2)).toBe(2)
    expect(resolveLumenHeadingLevel(null, 1)).toBe(1)
  })
})

describe('resolveLumenHeroLayout', () => {
  test('keeps known layouts and defaults to split', () => {
    expect(resolveLumenHeroLayout('centered')).toBe('centered')
    expect(resolveLumenHeroLayout('split')).toBe('split')
    expect(resolveLumenHeroLayout('stacked')).toBe('split')
    expect(resolveLumenHeroLayout(undefined)).toBe('split')
  })
})
