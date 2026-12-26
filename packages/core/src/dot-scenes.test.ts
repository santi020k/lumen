import { expect, test } from 'vitest'

import { posterSeed, readingFraction } from './dot-scenes.js'

test('poster seeds are repeatable and use a bounded part of the article slug', () => {
  const prefix = 'x'.repeat(256)

  expect(posterSeed('one')).toBe(posterSeed('one'))
  expect(posterSeed('two')).not.toBe(posterSeed('one'))
  expect(posterSeed(prefix + 'x'.repeat(100_000))).toBe(posterSeed(prefix))
  expect(posterSeed('')).toBeGreaterThan(0)
})

test('reading stops at the end of the article, even when the page continues', () => {
  expect(readingFraction(40, 1600, 600)).toBe(0)
  expect(readingFraction(-500, 1600, 600)).toBe(0.5)
  expect(readingFraction(-1900, 1600, 600)).toBe(1)
  expect(readingFraction(0, 600, 600)).toBe(1)
})
