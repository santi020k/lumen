import { describe, expect, test as it } from 'vitest'

import { lumenProgressLabel, lumenProgressValue } from '../src/main/ets/components/Progress'

describe('determinate progress', () => {
  it.each([
    [-1, 4, 0],
    [0, 4, 0],
    [1.25, 2.5, 1.25],
    [4, 4, 4],
    [9, 4, 4]
  ])('clamps %s to the range ending at %s', (value, max, expected) => {
    expect(lumenProgressValue(value, max)).toEqual({ max, value: expected })
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'falls back to a maximum of 100 for %s',
    max => {
      expect(lumenProgressValue(120, max)).toEqual({ max: 100, value: 100 })
      expect(lumenProgressValue(42, max)).toEqual({ max: 100, value: 42 })
    }
  )

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'treats nonfinite value %s as zero',
    value => {
      expect(lumenProgressValue(value, 8)).toEqual({ max: 8, value: 0 })
    }
  )

  it('names the native range even when the label is blank', () => {
    expect(lumenProgressLabel('')).toBe('Progress')
    expect(lumenProgressLabel(' \t')).toBe('Progress')
    expect(lumenProgressLabel('Uploading photos')).toBe('Uploading photos')
  })
})
