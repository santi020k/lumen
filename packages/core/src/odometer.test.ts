import { describe, expect, test as it } from 'vitest'

import { lumenOdometerMaxReels, normalizeLumenAnimatedNumberVariant, splitLumenOdometer } from './odometer.js'

describe('odometer', () => {
  it('keeps count as the default variant', () => {
    expect(normalizeLumenAnimatedNumberVariant('odometer')).toBe('odometer')
    expect(normalizeLumenAnimatedNumberVariant('reel')).toBe('count')
    expect(normalizeLumenAnimatedNumberVariant(undefined)).toBe('count')
  })

  it('puts each ASCII digit on a reel and keeps affixes and separators as text', () => {
    expect(splitLumenOdometer('$1,204.5k')).toEqual([
      { kind: 'text', value: '$' },
      { digit: 1, index: 0, kind: 'digit' },
      { kind: 'text', value: ',' },
      { digit: 2, index: 1, kind: 'digit' },
      { digit: 0, index: 2, kind: 'digit' },
      { digit: 4, index: 3, kind: 'digit' },
      { kind: 'text', value: '.' },
      { digit: 5, index: 4, kind: 'digit' },
      { kind: 'text', value: 'k' }
    ])
  })

  it('leaves other scripts and empty values as plain text', () => {
    expect(splitLumenOdometer('٢٠٢٦')).toEqual([{ kind: 'text', value: '٢٠٢٦' }])
    expect(splitLumenOdometer('')).toEqual([])
  })

  it('caps the number of reels and keeps the remaining digits readable', () => {
    const parts = splitLumenOdometer('9'.repeat(lumenOdometerMaxReels + 6))

    expect(parts.filter(part => part.kind === 'digit')).toHaveLength(lumenOdometerMaxReels)
    expect(parts.at(-1)).toEqual({ kind: 'text', value: '999999' })
  })

  it('handles adversarial-length input in one pass', () => {
    const parts = splitLumenOdometer(`${'x'.repeat(100_000)}7`)

    expect(parts).toEqual([
      { kind: 'text', value: 'x'.repeat(100_000) },
      { digit: 7, index: 0, kind: 'digit' }
    ])
  })
})
