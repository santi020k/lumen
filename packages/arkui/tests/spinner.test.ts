import { describe, expect, test as it } from 'vitest'

import { lumenSpinnerColor, lumenSpinnerLabel, lumenSpinnerSize } from '../src/main/ets/components/Foundations'
import { LumenColors, LumenSpacing } from '../src/main/ets/tokens/Tokens.generated'

describe('spinner tint', () => {
  it.each([LumenColors.light, LumenColors.dark])('follows the active theme for absent or blank tints', colors => {
    for (const tint of ['', ' ', '\n\t']) {
      expect(lumenSpinnerColor(colors, tint)).toBe(colors.brand)
    }
  })

  it('retains explicit semantic and custom tints', () => {
    const colors = LumenColors.dark

    for (const tint of [colors.success, colors.onBrand, '#123456', 'rgba(1, 2, 3, 0.5)']) {
      expect(lumenSpinnerColor(colors, tint)).toBe(tint)
    }

    expect(lumenSpinnerColor({ ...colors, brand: '#ABCDEF' }, '')).toBe('#ABCDEF')
  })
})

describe('spinner size', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'uses canonical size for invalid diameter %s',
    size => {
      expect(lumenSpinnerSize(size)).toBe(LumenSpacing.xl)
    }
  )

  it.each([LumenSpacing.lg, 12.5, 48])('retains valid diameter %s', size => {
    expect(lumenSpinnerSize(size)).toBe(size)
  })
})

describe('spinner label', () => {
  it.each(['', ' ', '\n\t'])('retains a loading name for blank labels %j', label => {
    expect(lumenSpinnerLabel(label)).toBe('Loading')
  })

  it('retains consumer-provided loading copy', () => {
    expect(lumenSpinnerLabel('Loading account details')).toBe('Loading account details')
  })
})
