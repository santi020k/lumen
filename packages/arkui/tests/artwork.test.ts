import { describe, expect, test as it } from 'vitest'

import {
  LumenArtworkSize,
  LumenArtworkTone,
  LumenBackdropIntensity,
  LumenBackdropVariant,
  LumenGraphicVariant,
  lumenArtworkColor,
  lumenBackdropOpacity,
  lumenBackdropPaths,
  lumenGraphicDimension,
  lumenGraphicPaths,
  lumenIllustrationDimension
} from '../src/main/ets/components/Artwork'
import { LumenIllustrationVariant, lumenIllustrationPaths } from '../src/main/ets/graphics/Illustrations.generated'
import { LumenColors, LumenGraphics } from '../src/main/ets/tokens/Tokens.generated'

describe('native artwork', () => {
  it('uses the canonical illustration scenes and dimensions', () => {
    expect(lumenIllustrationPaths(LumenIllustrationVariant.Empty)).toHaveLength(3)
    expect(lumenIllustrationPaths(LumenIllustrationVariant.Success)).toContain('M45 60 L55 70 L76 47')
    expect(lumenIllustrationPaths(LumenIllustrationVariant.Error)).toContain('M49 49 L71 71')
    expect(lumenIllustrationPaths(LumenIllustrationVariant.Offline)).toContain('M30 30 L90 90')
    expect(lumenIllustrationDimension(LumenArtworkSize.Md)).toBe(LumenGraphics.mdIllustrationSize)
    expect(lumenGraphicDimension(LumenArtworkSize.Lg)).toBe(LumenGraphics.lgFrameSize)
  })

  it('selects semantic artwork colors and honors an explicit override', () => {
    for (const colors of [LumenColors.light, LumenColors.dark]) {
      expect(lumenArtworkColor(colors, LumenArtworkTone.Auto, LumenIllustrationVariant.Error)).toBe(colors.danger)
      expect(lumenArtworkColor(colors, LumenArtworkTone.Auto, LumenIllustrationVariant.Success)).toBe(colors.success)
      expect(lumenArtworkColor(colors, LumenArtworkTone.Auto, LumenIllustrationVariant.Offline)).toBe(colors.inkMuted)
      expect(lumenArtworkColor(colors, LumenArtworkTone.Brand, LumenIllustrationVariant.Error)).toBe(colors.brand)
    }
  })

  it('keeps every preset finite, bounded, and static', () => {
    const presets = [
      ...[LumenGraphicVariant.Glow, LumenGraphicVariant.Grid, LumenGraphicVariant.Orbit].map(lumenGraphicPaths),
      ...[
        LumenBackdropVariant.Aurora,
        LumenBackdropVariant.Dots,
        LumenBackdropVariant.Grid,
        LumenBackdropVariant.Rays
      ].map(lumenBackdropPaths)
    ]
    for (const paths of presets) {
      expect(paths.length).toBeGreaterThan(0)
      expect(paths.length).toBeLessThanOrEqual(48)
      for (const path of paths) {
        expect(path.commands).not.toMatch(/NaN|Infinity/u)
        expect(path.opacity).toBeGreaterThan(0)
        expect(path.opacity).toBeLessThanOrEqual(1)
      }
    }
    expect(lumenBackdropOpacity(LumenBackdropIntensity.Subtle)).toBeLessThan(
      lumenBackdropOpacity(LumenBackdropIntensity.Medium)
    )
    expect(lumenBackdropOpacity(LumenBackdropIntensity.Strong)).toBe(1)
  })
})
