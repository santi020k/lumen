import { describe, expect, test as it } from 'vitest'

import {
  lumenDotShapeCountBounds,
  normalizeLumenDotCount,
  normalizeLumenDotDensity,
  normalizeLumenDotSurfaceStatus,
  normalizeLumenDotTone
} from './dot-options.js'

describe('dot options', () => {
  it('keeps known values and falls back for anything else', () => {
    expect(normalizeLumenDotTone('accent')).toBe('accent')
    expect(normalizeLumenDotDensity('high')).toBe('high')
    expect(normalizeLumenDotSurfaceStatus('ready')).toBe('ready')

    for (const value of [undefined, null, '', 'constructor', 3, {}]) {
      expect(normalizeLumenDotTone(value)).toBe('brand')
      expect(normalizeLumenDotDensity(value)).toBe('medium')
      expect(normalizeLumenDotSurfaceStatus(value)).toBe('pending')
    }
  })

  it('reads counts from numbers and attributes', () => {
    expect(normalizeLumenDotCount(320)).toBe(320)
    expect(normalizeLumenDotCount('320')).toBe(320)
    expect(normalizeLumenDotCount(99.6)).toBe(100)
  })

  it('clamps counts, so input can not request unbounded work', () => {
    expect(normalizeLumenDotCount(1)).toBe(lumenDotShapeCountBounds.min)
    expect(normalizeLumenDotCount(1e12)).toBe(lumenDotShapeCountBounds.max)
    expect(normalizeLumenDotCount('9'.repeat(200))).toBe(lumenDotShapeCountBounds.max)
  })

  it('leaves the count open when there is no usable number', () => {
    for (const value of [undefined, null, '', ' ', 'many', 0, -4, Number.NaN, Number.POSITIVE_INFINITY, [320]])
      expect(normalizeLumenDotCount(value)).toBeUndefined()
  })
})
