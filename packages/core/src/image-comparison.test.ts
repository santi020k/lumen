import { expect, test } from 'vitest'

import {
  formatLumenImageComparisonValue,
  normalizeLumenImageComparisonMode,
  normalizeLumenImageComparisonRatio,
  normalizeLumenImageComparisonValue
} from './image-comparison.js'

test.each([
  [undefined, 50],
  [null, 50],
  ['', 50],
  ['invalid', 50],
  [Number.NaN, 50],
  [Number.POSITIVE_INFINITY, 50],
  [-20, 0],
  [120, 100],
  [0, 0],
  [100, 100],
  [42.6, 43],
  ['25', 25]
])('normalizes comparison value %s to %s', (value, expected) => {
  expect(normalizeLumenImageComparisonValue(value)).toBe(expected)
})

test('accepts positive finite ratios and rejects invalid frame geometry', () => {
  for (const ratio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, null, '', '4/3']) {
    expect(normalizeLumenImageComparisonRatio(ratio)).toBe(16 / 9)
  }
  expect(normalizeLumenImageComparisonRatio(4 / 3)).toBe(4 / 3)
  expect(normalizeLumenImageComparisonRatio('1.5')).toBe(1.5)
})

test('formats caller-provided labels and falls back for malformed locales', () => {
  expect(formatLumenImageComparisonValue(50, 'Edited', 'en')).toBe('50% Edited')
  expect(formatLumenImageComparisonValue(100, 'Edited', 'es')).toContain('Edited')
  expect(formatLumenImageComparisonValue(150, 'Edited', '_')).toBe('100% Edited')
})

test.each(['reveal', 'side-by-side', 'before', 'after'] as const)('retains the supported %s mode', mode => {
  expect(normalizeLumenImageComparisonMode(mode)).toBe(mode)
})

test.each([undefined, null, '', 'invalid', {}, 0])('falls back to reveal for an unknown mode', mode => {
  expect(normalizeLumenImageComparisonMode(mode)).toBe('reveal')
})
