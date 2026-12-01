import { describe, expect, test as it } from 'vitest'

import {
  LumenBadgeTone,
  LumenSkeletonShape,
  lumenBadgePalette,
  lumenSkeletonAccessibilityLevel,
  lumenSkeletonMetrics
} from '../src/main/ets/components/Foundations'
import { lumenColorWithAlpha } from '../src/main/ets/components/Styles'
import { LumenColors, LumenRadius } from '../src/main/ets/tokens/Tokens.generated'

describe('badge palettes', () => {
  it.each([LumenColors.light, LumenColors.dark])('uses the active semantic palette', colors => {
    expect(lumenBadgePalette(colors, LumenBadgeTone.Neutral)).toEqual({
      background: colors.surfaceMuted,
      foreground: colors.inkSoft
    })

    const cases = [
      { color: colors.accent, tone: LumenBadgeTone.Accent },
      { color: colors.danger, tone: LumenBadgeTone.Danger },
      { color: colors.success, tone: LumenBadgeTone.Success },
      { color: colors.warning, tone: LumenBadgeTone.Warning }
    ]

    for (const entry of cases) {
      expect(lumenBadgePalette(colors, entry.tone)).toEqual({
        background: lumenColorWithAlpha(entry.color, 0.12),
        foreground: colors.ink
      })
    }
  })

  it('uses consumer colors without substituting a built-in palette', () => {
    const colors = { ...LumenColors.light, accent: '#123456', ink: '#112233' }

    expect(lumenBadgePalette(colors, LumenBadgeTone.Accent)).toEqual({
      background: '#1F123456',
      foreground: '#112233'
    })
  })
})

describe('skeleton dimensions', () => {
  it('uses semantic radii for text and rectangular placeholders', () => {
    expect(lumenSkeletonMetrics(120, 24, LumenSkeletonShape.Text)).toEqual({
      height: 24,
      radius: LumenRadius.sm,
      width: 120
    })
    expect(lumenSkeletonMetrics(0, 80, LumenSkeletonShape.Rectangle)).toEqual({
      height: 80,
      radius: LumenRadius.md,
      width: '100%'
    })
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'normalizes invalid dimensions %s',
    value => {
      expect(lumenSkeletonMetrics(value, value, LumenSkeletonShape.Text)).toEqual({
        height: 16,
        radius: LumenRadius.sm,
        width: '100%'
      })
    }
  )

  it('keeps circles square even with explicit or invalid widths', () => {
    for (const width of [0, 160, Number.NaN]) {
      expect(lumenSkeletonMetrics(width, 40, LumenSkeletonShape.Circle)).toEqual({
        height: 40,
        radius: 20,
        width: 40
      })
    }

    expect(lumenSkeletonMetrics(100, -1, LumenSkeletonShape.Circle)).toEqual({
      height: 16,
      radius: 8,
      width: 16
    })
  })

  it('accepts positive fractional dimensions', () => {
    expect(lumenSkeletonMetrics(12.5, 8.5, LumenSkeletonShape.Rectangle)).toEqual({
      height: 8.5,
      radius: LumenRadius.md,
      width: 12.5
    })
  })
})

describe('skeleton accessibility', () => {
  it.each(['', ' ', '\n\t'])('hides blank labels %j', label => {
    expect(lumenSkeletonAccessibilityLevel(label)).toBe('no')
  })

  it.each(['Account details', ' Profile '])('exposes labeled placeholders %s', label => {
    expect(lumenSkeletonAccessibilityLevel(label)).toBe('yes')
  })
})
