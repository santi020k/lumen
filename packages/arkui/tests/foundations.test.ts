import { describe, expect, test as it } from 'vitest'

import {
  LumenBadgeTone,
  LumenSkeletonPattern,
  LumenSkeletonShape,
  lumenBadgePalette,
  lumenSkeletonAccessibilityLevel,
  lumenSkeletonGrid,
  lumenSkeletonMetrics,
  lumenSkeletonUsesDots
} from '../src/main/ets/components/Foundations'
import {
  LumenCardVariant,
  LumenSurfacePadding,
  lumenCardDotOpacity,
  lumenCardHalftone,
  lumenColorWithAlpha
} from '../src/main/ets/components/Styles'
import { LumenColors, LumenRadius } from '../src/main/ets/tokens/Tokens.generated'

describe('Dots appearance', () => {
  it('respects explicit skeleton fills in either theme', () => {
    for (const dots of [false, true]) {
      expect(lumenSkeletonUsesDots(LumenSkeletonPattern.Theme, dots)).toBe(dots)
      expect(lumenSkeletonUsesDots(LumenSkeletonPattern.Dots, dots)).toBe(true)
      expect(lumenSkeletonUsesDots(LumenSkeletonPattern.Solid, dots)).toBe(false)
    }
  })

  it('limits the fading edge to the standard card inset', () => {
    expect(lumenCardHalftone(LumenCardVariant.Default, true, LumenSurfacePadding.Xl)).toBe(16)
    expect(lumenCardHalftone(LumenCardVariant.Default, true, LumenSurfacePadding.None)).toBe(0)
    expect(lumenCardHalftone(LumenCardVariant.Muted, true, LumenSurfacePadding.Xl)).toBe(0)
    expect(lumenCardHalftone(LumenCardVariant.Default, false, LumenSurfacePadding.Xl)).toBe(0)
    for (const dark of [false, true]) {
      expect(lumenCardDotOpacity(dark, 3, 16)).toBeGreaterThan(lumenCardDotOpacity(dark, 9, 16))
      expect(lumenCardDotOpacity(dark, 16, 16)).toBe(0)
    }
  })
})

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
  it('centers the dotted fill and bounds work for extreme dimensions', () => {
    expect(lumenSkeletonGrid(20, 3)).toEqual({ columns: 4, left: 2.5, pitch: 5, rows: 1, top: 1.5 })
    expect(lumenSkeletonGrid(16, 16)).toEqual({ columns: 3, left: 3, pitch: 5, rows: 3, top: 3 })
    expect(lumenSkeletonGrid(Number.MAX_VALUE, 40).columns).toBeLessThanOrEqual(512)
    expect(lumenSkeletonGrid(Number.NaN, 40).columns).toBe(0)
    expect(lumenSkeletonGrid(12, 0).rows).toBe(0)
  })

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
