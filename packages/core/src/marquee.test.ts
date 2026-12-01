import { describe, expect, test as it } from 'vitest'

import {
  lumenMarqueeDurationBounds,
  normalizeLumenMarqueeDirection,
  normalizeLumenMarqueeGap,
  resolveLumenMarqueeDuration
} from './index.js'

describe('Marquee helpers', () => {
  it('keeps start as the default direction and accepts vertical loops', () => {
    expect(normalizeLumenMarqueeDirection(undefined)).toBe('start')
    expect(normalizeLumenMarqueeDirection('left')).toBe('start')
    expect(normalizeLumenMarqueeDirection('end')).toBe('end')
    expect(normalizeLumenMarqueeDirection('up')).toBe('up')
    expect(normalizeLumenMarqueeDirection('down')).toBe('down')
  })

  it('accepts only known gap presets so the responsive default stays in place', () => {
    expect(normalizeLumenMarqueeGap('sm')).toBe('sm')
    expect(normalizeLumenMarqueeGap('xl')).toBe('xl')
    expect(normalizeLumenMarqueeGap('huge')).toBeUndefined()
    expect(normalizeLumenMarqueeGap(undefined)).toBeUndefined()
  })

  it('clamps explicit durations and ignores values that cannot override speed', () => {
    expect(lumenMarqueeDurationBounds).toEqual({ max: 600, min: 2 })
    expect(resolveLumenMarqueeDuration(30)).toBe('30s')
    expect(resolveLumenMarqueeDuration('12.5')).toBe('12.5s')
    expect(resolveLumenMarqueeDuration(0.5)).toBe('2s')
    expect(resolveLumenMarqueeDuration(10_000)).toBe('600s')

    for (const value of [undefined, null, 0, -4, Number.NaN, Number.POSITIVE_INFINITY, '', ' ', 'fast', true]) {
      expect(resolveLumenMarqueeDuration(value)).toBeUndefined()
    }
  })
})
