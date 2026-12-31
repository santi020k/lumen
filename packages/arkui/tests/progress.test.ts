import { describe, expect, test as it } from 'vitest'

import {
  lumenProgressLabel,
  lumenProgressSegmentFill,
  lumenProgressSegmentGap,
  lumenProgressSegments,
  lumenProgressSmoothing,
  lumenProgressValue
} from '../src/main/ets/components/Progress'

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

describe('segmented progress', () => {
  it.each([
    [1, 1],
    [0, 1],
    [-3, 1],
    [4.9, 4],
    [24, 24],
    [1e9, 24],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
    [Number.NEGATIVE_INFINITY, 1]
  ])('bounds %s segments to %s whole cells', (segments, expected) => {
    expect(lumenProgressSegments(segments)).toBe(expected)
  })

  it('narrows gaps on small tracks and keeps the preferred gap before measuring', () => {
    expect(lumenProgressSegmentGap(200, 1)).toBe(0)
    expect(lumenProgressSegmentGap(200, 5)).toBe(3)
    expect(lumenProgressSegmentGap(47, 24)).toBe(1)
    for (const width of [0, -10, Number.NaN, Number.POSITIVE_INFINITY])
      expect(lumenProgressSegmentGap(width, 4)).toBe(3)
  })

  it('fills cells continuously and in order from the normalized value', () => {
    const fills = (value: number, max: number, segments: number): number[] =>
      Array.from({ length: lumenProgressSegments(segments) }, (_, index) =>
        lumenProgressSegmentFill(value, max, segments, index)
      )

    expect(lumenProgressSegmentFill(100, 100, 4, -1)).toBe(0)
    expect(fills(62.5, 100, 4)).toEqual([1, 1, 0.5, 0])
    expect(fills(1, 4, 4)).toEqual([1, 0, 0, 0])
    expect(fills(9, 4, 4)).toEqual([1, 1, 1, 1])
    expect(fills(Number.NaN, 0, 2)).toEqual([0, 0])
    expect(fills(40, 100, 1)).toEqual([0.4])
    expect(fills(50, 100, 1e9)).toHaveLength(24)
  })

  it('smooths the native bar only when the host allows motion', () => {
    expect(lumenProgressSmoothing(true)).toBe(false)
    expect(lumenProgressSmoothing(false)).toBe(true)
  })
})
