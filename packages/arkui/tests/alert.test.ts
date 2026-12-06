import { describe, expect, test as it } from 'vitest'

import { LumenAlertVariant, lumenAlertPalette } from '../src/main/ets/components/Alert'
import { lumenColorWithAlpha } from '../src/main/ets/components/Styles'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'

import { compositeColor, contrastRatio } from './color-contrast'

describe('lumenAlertPalette', () => {
  it.each([
    { scheme: 'light', colors: LumenColors.light },
    { scheme: 'dark', colors: LumenColors.dark }
  ])('resolves all four alert variants in the $scheme palette', ({ colors }) => {
    expect(lumenAlertPalette(colors, LumenAlertVariant.Default)).toEqual({
      background: colors.surface,
      border: colors.line,
      description: colors.inkSoft,
      foreground: colors.ink
    })

    expect(lumenAlertPalette(colors, LumenAlertVariant.Destructive)).toEqual({
      background: lumenColorWithAlpha(colors.danger, 0.08),
      border: lumenColorWithAlpha(colors.danger, 0.36),
      description: colors.danger,
      foreground: colors.danger
    })

    expect(lumenAlertPalette(colors, LumenAlertVariant.Success)).toEqual({
      background: lumenColorWithAlpha(colors.success, 0.08),
      border: lumenColorWithAlpha(colors.success, 0.36),
      description: colors.success,
      foreground: colors.success
    })

    expect(lumenAlertPalette(colors, LumenAlertVariant.Warning)).toEqual({
      background: lumenColorWithAlpha(colors.warning, 0.1),
      border: lumenColorWithAlpha(colors.warning, 0.42),
      description: colors.inkSoft,
      foreground: colors.ink
    })
  })
})

describe('warning alert contrast', () => {
  it.each([
    { scheme: 'light', colors: LumenColors.light },
    { scheme: 'dark', colors: LumenColors.dark }
  ])('keeps both text roles readable over the warning tint in $scheme mode', ({ colors }) => {
    const palette = lumenAlertPalette(colors, LumenAlertVariant.Warning)

    for (const surface of [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong]) {
      const background = compositeColor(palette.background, surface)

      expect(contrastRatio(palette.foreground, background)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(palette.description, background)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
