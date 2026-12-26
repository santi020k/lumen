import { describe, expect, test as it } from 'vitest'

import {
  LumenButtonIntent,
  LumenButtonTone,
  LumenCardVariant,
  LumenControlSize,
  LumenSurfacePadding,
  LumenSurfaceRadius,
  LumenSurfaceTone,
  LumenTextTone,
  LumenTextVariant,
  lumenActionShouldNotify,
  lumenButtonPalette,
  lumenCardPalette,
  lumenColorWithAlpha,
  lumenControlMetrics,
  lumenFieldDescription,
  lumenMixColor,
  lumenSurfaceColor,
  lumenSurfacePadding,
  lumenSurfaceRadius,
  lumenTextColor,
  lumenTextStyle,
  resolveLumenFieldError
} from '../src/main/ets/components/Styles'
import { LumenColors, LumenRadius, LumenSpacing, LumenTypography } from '../src/main/ets/tokens/Tokens.generated'

import { contrastRatio } from './color-contrast'

const colors = LumenColors.light

describe('lumenColorWithAlpha', () => {
  it('prefixes the alpha channel in ArkUI order', () => {
    expect(lumenColorWithAlpha('#22624D', 0.06)).toBe('#0F22624D')
    expect(lumenColorWithAlpha('#22624d', 0.24)).toBe('#3D22624d')
    expect(lumenColorWithAlpha('#000000', 0)).toBe('#00000000')
    expect(lumenColorWithAlpha('#FFFFFF', 1)).toBe('#FFFFFFFF')
  })

  it('bounds alpha values outside the unit range', () => {
    expect(lumenColorWithAlpha('#112233', -1)).toBe('#00112233')
    expect(lumenColorWithAlpha('#112233', 4)).toBe('#FF112233')
    expect(lumenColorWithAlpha('#112233', Number.NaN)).toBe('#FF112233')
    expect(lumenColorWithAlpha('#112233', Number.POSITIVE_INFINITY)).toBe('#FF112233')
  })

  it('returns other notations unchanged', () => {
    for (const color of ['', '#123', '#11223344', 'rgb(1, 2, 3)', '112233F', '#11223G', '#1122 3']) {
      expect(lumenColorWithAlpha(color, 0.5)).toBe(color)
    }
  })

  it('handles adversarially long input in linear time', () => {
    const color = `#${'F'.repeat(1_000_000)}`

    expect(lumenColorWithAlpha(color, 0.5)).toBe(color)
  })
})

describe('lumenMixColor', () => {
  it('mixes opaque colors in sRGB', () => {
    expect(lumenMixColor('#000000', '#FFFFFF', 0.5)).toBe('#808080')
    expect(lumenMixColor('#102030', '#FFFFFF', 1)).toBe('#102030')
    expect(lumenMixColor('#102030', '#a0b0c0', 0)).toBe('#A0B0C0')
  })

  it('bounds the amount', () => {
    expect(lumenMixColor('#102030', '#FFFFFF', 4)).toBe('#102030')
    expect(lumenMixColor('#102030', '#FFFFFF', -1)).toBe('#FFFFFF')
    expect(lumenMixColor('#102030', '#FFFFFF', Number.NaN)).toBe('#102030')
  })

  it('returns the first color when either one uses another notation', () => {
    expect(lumenMixColor('rgb(1, 2, 3)', '#FFFFFF', 0.5)).toBe('rgb(1, 2, 3)')
    expect(lumenMixColor('#102030', '#80FFFFFF', 0.5)).toBe('#102030')

    const long = `#${'F'.repeat(1_000_000)}`

    expect(lumenMixColor(long, '#FFFFFF', 0.5)).toBe(long)
  })
})

describe('text', () => {
  it('maps each variant to canonical typography tokens', () => {
    expect(lumenTextStyle(LumenTextVariant.Body)).toEqual({
      fontSize: LumenTypography.mdSize,
      fontWeight: LumenTypography.regularWeight
    })

    expect(lumenTextStyle(LumenTextVariant.Caption)).toEqual({
      fontSize: LumenTypography.xsSize,
      fontWeight: LumenTypography.regularWeight
    })

    expect(lumenTextStyle(LumenTextVariant.Label)).toEqual({
      fontSize: LumenTypography.smSize,
      fontWeight: LumenTypography.semiboldWeight
    })

    expect(lumenTextStyle(LumenTextVariant.Title)).toEqual({
      fontSize: LumenTypography.size2xlSize,
      fontWeight: LumenTypography.boldWeight
    })
  })

  it('maps each tone to a semantic color', () => {
    expect(lumenTextColor(colors, LumenTextTone.Default)).toBe(colors.ink)
    expect(lumenTextColor(colors, LumenTextTone.Muted)).toBe(colors.inkMuted)
    expect(lumenTextColor(colors, LumenTextTone.Soft)).toBe(colors.inkSoft)
    expect(lumenTextColor(colors, LumenTextTone.Danger)).toBe(colors.danger)
    expect(lumenTextColor(colors, LumenTextTone.Success)).toBe(colors.success)
    expect(lumenTextColor(colors, LumenTextTone.Warning)).toBe(colors.ink)
  })
})

describe('warning text contrast', () => {
  it.each([
    { scheme: 'light', palette: LumenColors.light },
    { scheme: 'dark', palette: LumenColors.dark }
  ])('keeps warning copy readable on base surfaces in $scheme mode', ({ palette }) => {
    const foreground = lumenTextColor(palette, LumenTextTone.Warning)

    for (const background of [palette.canvas, palette.surface]) {
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('retains readable semantic warning colors and uses ink for low-contrast overrides', () => {
    expect(lumenTextColor(LumenColors.dark, LumenTextTone.Warning)).toBe(LumenColors.dark.warning)
    expect(lumenTextColor({ ...colors, warning: '#FFFFFF' }, LumenTextTone.Warning)).toBe(colors.ink)
    expect(lumenTextColor({ ...colors, warning: '#000000' }, LumenTextTone.Warning)).toBe('#000000')
  })

  it('preserves custom notations whose contrast cannot be measured', () => {
    expect(lumenTextColor({ ...colors, warning: 'orange' }, LumenTextTone.Warning)).toBe('orange')
    expect(lumenTextColor({ ...colors, canvas: 'white' }, LumenTextTone.Warning)).toBe(colors.warning)
  })
})

describe('action activation', () => {
  it('notifies only while enabled and idle, including the card default', () => {
    expect(lumenActionShouldNotify(false)).toBe(true)
    expect(lumenActionShouldNotify(true)).toBe(false)
    expect(lumenActionShouldNotify(false, false)).toBe(true)
    expect(lumenActionShouldNotify(false, true)).toBe(false)
    expect(lumenActionShouldNotify(true, false)).toBe(false)
    expect(lumenActionShouldNotify(true, true)).toBe(false)
  })
})

describe('surface', () => {
  it('maps tones, padding, and radius to tokens', () => {
    expect(lumenSurfaceColor(colors, LumenSurfaceTone.Surface)).toBe(colors.surface)
    expect(lumenSurfaceColor(colors, LumenSurfaceTone.Canvas)).toBe(colors.canvas)
    expect(lumenSurfaceColor(colors, LumenSurfaceTone.Muted)).toBe(colors.surfaceMuted)
    expect(lumenSurfaceColor(colors, LumenSurfaceTone.Strong)).toBe(colors.surfaceStrong)

    expect(
      [
        LumenSurfacePadding.None,
        LumenSurfacePadding.Sm,
        LumenSurfacePadding.Md,
        LumenSurfacePadding.Lg,
        LumenSurfacePadding.Xl
      ].map(lumenSurfacePadding)
    ).toEqual([0, LumenSpacing.sm, LumenSpacing.md, LumenSpacing.lg, LumenSpacing.xl])

    expect(
      [
        LumenSurfaceRadius.None,
        LumenSurfaceRadius.Sm,
        LumenSurfaceRadius.Md,
        LumenSurfaceRadius.Lg,
        LumenSurfaceRadius.Xl,
        LumenSurfaceRadius.Size2xl,
        LumenSurfaceRadius.Size3xl
      ].map(lumenSurfaceRadius)
    ).toEqual([
      0,
      LumenRadius.sm,
      LumenRadius.md,
      LumenRadius.lg,
      LumenRadius.xl,
      LumenRadius.size2xl,
      LumenRadius.size3xl
    ])
  })
})

describe('button', () => {
  it('resolves a palette for every intent', () => {
    expect(lumenButtonPalette(colors, LumenButtonIntent.Primary)).toEqual({
      background: colors.brandSolid,
      border: colors.brandSolid,
      foreground: colors.onBrand
    })

    expect(lumenButtonPalette(colors, LumenButtonIntent.Secondary)).toEqual({
      background: colors.surfaceMuted,
      border: colors.line,
      foreground: colors.ink
    })

    expect(lumenButtonPalette(colors, LumenButtonIntent.Danger)).toEqual({
      background: colors.danger,
      border: colors.danger,
      foreground: colors.onDanger
    })

    expect(lumenButtonPalette(colors, LumenButtonIntent.Success)).toEqual({
      background: colors.success,
      border: colors.success,
      foreground: '#FFFFFF'
    })

    expect(lumenButtonPalette(colors, LumenButtonIntent.Quiet)).toEqual({
      background: '#00000000',
      border: '#00000000',
      foreground: colors.inkSoft
    })
  })

  it.each([
    { scheme: 'light', palette: LumenColors.light, foreground: '#FFFFFF' },
    { scheme: 'dark', palette: LumenColors.dark, foreground: '#1A1A23' }
  ])('keeps success labels above normal-text AA in the $scheme palette', ({ palette, foreground }) => {
    const result = lumenButtonPalette(palette, LumenButtonIntent.Success)

    expect(result.background).toBe(palette.success)
    expect(result.border).toBe(palette.success)
    expect(result.foreground).toBe(foreground)
    expect(contrastRatio(result.foreground, result.background)).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['#004400', '#FFFFFF', '#FFFFFF'],
    ['#004400', '#000000', '#FFFFFF'],
    ['#FFFFFF', '#FFFFFF', '#000000'],
    ['#000000', '#000000', '#FFFFFF'],
    ['#757575', '#757575', '#FFFFFF'],
    ['#767676', '#767676', '#000000'],
    ['#ffffff', '#182325', '#182325'],
    ['#ffffff', 'invalid', '#000000']
  ])('resolves readable custom success %s with foreground %s', (success, onBrand, foreground) => {
    for (const palette of [LumenColors.light, LumenColors.dark]) {
      const result = lumenButtonPalette({ ...palette, success, onBrand }, LumenButtonIntent.Success)

      expect(contrastRatio(result.foreground, result.background)).toBeGreaterThanOrEqual(4.5)
      expect(result).toEqual({
        background: success,
        border: success,
        foreground
      })
    }
  })

  it('preserves custom foreground for success notation that cannot be measured', () => {
    for (const success of ['#123', '#00112233', 'green', '#11223G', `#${'F'.repeat(1_000_000)}`]) {
      expect(lumenButtonPalette({ ...colors, success }, LumenButtonIntent.Success).foreground).toBe(colors.onBrand)
    }
  })

  it('keeps every control size at or above a 36vp target', () => {
    expect(lumenControlMetrics(LumenControlSize.Sm)).toEqual({ horizontalPadding: LumenSpacing.md, minHeight: 36 })
    expect(lumenControlMetrics(LumenControlSize.Md)).toEqual({ horizontalPadding: LumenSpacing.lg, minHeight: 44 })
    expect(lumenControlMetrics(LumenControlSize.Lg)).toEqual({ horizontalPadding: LumenSpacing.xl, minHeight: 52 })
  })
})

describe('card', () => {
  it('uses opaque surfaces for neutral variants', () => {
    expect(lumenCardPalette(colors, LumenCardVariant.Default)).toEqual({
      background: colors.surface,
      border: colors.line
    })

    expect(lumenCardPalette(colors, LumenCardVariant.Muted)).toEqual({
      background: colors.surfaceMuted,
      border: colors.line
    })
  })

  it('tints semantic variants from their status color', () => {
    const variants: [LumenCardVariant, string][] = [
      [LumenCardVariant.Accent, colors.accent],
      [LumenCardVariant.Destructive, colors.danger],
      [LumenCardVariant.Success, colors.success],
      [LumenCardVariant.Warning, colors.warning]
    ]

    for (const [variant, accent] of variants) {
      expect(lumenCardPalette(colors, variant)).toEqual({
        background: `#0F${accent.slice(1)}`,
        border: `#3D${accent.slice(1)}`
      })
    }
  })
})

describe('resolveLumenFieldError', () => {
  it('treats a flag or a message as invalid', () => {
    expect(resolveLumenFieldError(false, '')).toBe(false)
    expect(resolveLumenFieldError(true, '')).toBe(true)
    expect(resolveLumenFieldError(false, 'Enter an email address')).toBe(true)
  })
})

describe('lumenFieldDescription', () => {
  it('joins the label and error message that are present', () => {
    expect(lumenFieldDescription('', '')).toBe('')
    expect(lumenFieldDescription('Email', '')).toBe('Email')
    expect(lumenFieldDescription('', 'Enter an email address')).toBe('Enter an email address')
    expect(lumenFieldDescription('Email', 'Enter an email address')).toBe('Email. Enter an email address')
  })
})

describe('independent button tone', () => {
  it('retains quiet and secondary hierarchy for danger and success', () => {
    for (const palette of [LumenColors.light, LumenColors.dark]) {
      for (const tone of [LumenButtonTone.Danger, LumenButtonTone.Success]) {
        const accent = tone === LumenButtonTone.Danger ? palette.danger : palette.success
        expect(lumenButtonPalette(palette, LumenButtonIntent.Quiet, tone)).toEqual({
          background: '#00000000',
          border: '#00000000',
          foreground: accent
        })
        expect(lumenButtonPalette(palette, LumenButtonIntent.Secondary, tone)).toEqual({
          background: palette.surfaceMuted,
          border: accent,
          foreground: accent
        })
        expect(lumenButtonPalette(palette, LumenButtonIntent.Primary, tone).background).toBe(accent)
        expect(lumenButtonPalette(palette, LumenButtonIntent.Danger, tone)).toEqual(
          lumenButtonPalette(palette, LumenButtonIntent.Primary, tone)
        )
      }
    }
  })
})
