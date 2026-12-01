import { describe, expect, test as it } from 'vitest'

import {
  isLumenStepsMarkerHidden,
  resolveLumenFeatureGridColumns,
  resolveLumenFeatureGridVariant,
  resolveLumenStepsCounterOffset,
  resolveLumenStepsLayout,
  resolveLumenStepsStart
} from './content-lists.js'

describe('resolveLumenStepsStart', () => {
  it('keeps integers, including zero and negatives', () => {
    expect(resolveLumenStepsStart(1)).toBe(1)
    expect(resolveLumenStepsStart(4)).toBe(4)
    expect(resolveLumenStepsStart(0)).toBe(0)
    expect(resolveLumenStepsStart(-2)).toBe(-2)
  })

  it('rounds fractions down and reads numeric strings from markup', () => {
    expect(resolveLumenStepsStart(3.9)).toBe(3)
    expect(resolveLumenStepsStart(' 5 ')).toBe(5)
  })

  it('falls back to 1 for values that are not usable numbers', () => {
    for (const value of [
      undefined,
      null,
      '',
      'three',
      Number.NaN,
      Number.POSITIVE_INFINITY,
      {},
      1_000_001,
      -1_000_001,
      '9'.repeat(10_000)
    ]) {
      expect(resolveLumenStepsStart(value)).toBe(1)
    }
  })
})

describe('resolveLumenStepsCounterOffset', () => {
  it('is undefined for the default start and start - 1 otherwise', () => {
    expect(resolveLumenStepsCounterOffset(undefined)).toBeUndefined()
    expect(resolveLumenStepsCounterOffset(1)).toBeUndefined()
    expect(resolveLumenStepsCounterOffset(3)).toBe(2)
    expect(resolveLumenStepsCounterOffset(0)).toBe(-1)
  })
})

describe('resolveLumenStepsLayout', () => {
  it('keeps known layouts and defaults to list', () => {
    expect(resolveLumenStepsLayout('rail')).toBe('rail')
    expect(resolveLumenStepsLayout('list')).toBe('list')
    expect(resolveLumenStepsLayout('timeline')).toBe('list')
    expect(resolveLumenStepsLayout(undefined)).toBe('list')
  })
})

describe('isLumenStepsMarkerHidden', () => {
  it('hides the automatic number, which repeats the list position', () => {
    expect(isLumenStepsMarkerHidden({ hasMarker: false })).toBe(true)
    expect(isLumenStepsMarkerHidden({ announceMarker: true, hasMarker: false })).toBe(true)
  })

  it('hides custom markers unless the author asks to announce them', () => {
    expect(isLumenStepsMarkerHidden({ hasMarker: true })).toBe(true)
    expect(isLumenStepsMarkerHidden({ announceMarker: false, hasMarker: true })).toBe(true)
    expect(isLumenStepsMarkerHidden({ announceMarker: true, hasMarker: true })).toBe(false)
  })
})

describe('resolveLumenFeatureGridColumns', () => {
  it('keeps 2, 3, and 4', () => {
    for (const columns of [2, 3, 4] as const) expect(resolveLumenFeatureGridColumns(columns)).toBe(columns)
  })

  it('clamps out-of-range numbers and reads numeric strings', () => {
    expect(resolveLumenFeatureGridColumns(1)).toBe(2)
    expect(resolveLumenFeatureGridColumns(12)).toBe(4)
    expect(resolveLumenFeatureGridColumns('4')).toBe(4)
    expect(resolveLumenFeatureGridColumns(2.7)).toBe(2)
  })

  it('defaults to 3 for values that are not numbers', () => {
    for (const value of [undefined, null, '', 'auto', Number.NaN, '4'.repeat(10_000)]) {
      expect(resolveLumenFeatureGridColumns(value)).toBe(3)
    }
  })
})

describe('resolveLumenFeatureGridVariant', () => {
  it('keeps known variants and defaults to plain', () => {
    expect(resolveLumenFeatureGridVariant('card')).toBe('card')
    expect(resolveLumenFeatureGridVariant('plain')).toBe('plain')
    expect(resolveLumenFeatureGridVariant('outline')).toBe('plain')
  })
})
