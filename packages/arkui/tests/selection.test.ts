import { describe, expect, test as it } from 'vitest'

import {
  createLumenRadioGroupFallback,
  LumenSelectionKind,
  lumenRadioGroupName,
  lumenRadioShouldSelect,
  lumenSelectionMetrics,
  lumenSelectionPalette,
  lumenSelectionShouldNotify,
  lumenToggleThumbColor
} from '../src/main/ets/components/Selection'
import { LumenControlSize } from '../src/main/ets/components/Styles'
import { LumenNamedTheme, LumenNamedThemes } from '../src/main/ets/theme/NamedThemes.generated'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'

import { contrastRatio } from './color-contrast'

describe('selection control layout', () => {
  it.each([LumenControlSize.Sm, LumenControlSize.Md, LumenControlSize.Lg])(
    'reserves the complete centered touch target at density %s',
    size => {
      for (const kind of [LumenSelectionKind.Checkbox, LumenSelectionKind.Radio, LumenSelectionKind.Toggle]) {
        const metrics = lumenSelectionMetrics(size, kind)

        expect(metrics.targetSize).toBeGreaterThanOrEqual(44)
        expect(metrics.targetSize).toBeGreaterThanOrEqual(metrics.width)
        expect(metrics.targetSize).toBeGreaterThanOrEqual(metrics.height)
        expect(metrics.targetX + metrics.targetSize / 2).toBe(metrics.width / 2)
        expect(metrics.targetY + metrics.targetSize / 2).toBe(metrics.height / 2)
      }
    }
  )

  it('keeps radio geometry square with 44/52-vp touch targets', () => {
    const compact = lumenSelectionMetrics(LumenControlSize.Sm, LumenSelectionKind.Radio)
    const medium = lumenSelectionMetrics(LumenControlSize.Md, LumenSelectionKind.Radio)
    const large = lumenSelectionMetrics(LumenControlSize.Lg, LumenSelectionKind.Radio)

    expect(compact.width).toBe(24)
    expect(compact.height).toBe(24)
    expect(compact.targetSize).toBe(44)
    expect(medium.targetSize).toBe(44)
    expect(large.targetSize).toBe(52)
  })

  it('keeps switch geometry wider than a checkbox without shrinking compact targets', () => {
    const checkbox = lumenSelectionMetrics(LumenControlSize.Sm, LumenSelectionKind.Checkbox)
    const toggle = lumenSelectionMetrics(LumenControlSize.Sm, LumenSelectionKind.Toggle)

    expect(checkbox.width).toBe(checkbox.height)
    expect(toggle.width).toBeGreaterThan(toggle.height)
    expect(toggle.targetSize).toBe(checkbox.targetSize)
    expect(lumenSelectionMetrics(LumenControlSize.Lg, LumenSelectionKind.Toggle).targetSize).toBeGreaterThan(
      toggle.targetSize
    )
  })
})

describe('selection change notification', () => {
  it('reports both selection directions only for enabled controls', () => {
    for (const current of [false, true]) {
      expect(lumenSelectionShouldNotify(current, !current, false)).toBe(true)
      expect(lumenSelectionShouldNotify(current, !current, true)).toBe(false)
    }
  })

  it('does not report unchanged native state synchronization', () => {
    for (const current of [false, true]) {
      for (const disabled of [false, true]) {
        expect(lumenSelectionShouldNotify(current, current, disabled)).toBe(false)
      }
    }
  })
})

describe('radio selection notification', () => {
  it('notifies only when an enabled option transitions to selected', () => {
    expect(lumenRadioShouldSelect('compact', 'comfortable', true, false, false)).toBe(true)
    expect(lumenRadioShouldSelect('compact', 'compact', true, false, false)).toBe(false)
    expect(lumenRadioShouldSelect('compact', 'comfortable', false, false, false)).toBe(false)
    expect(lumenRadioShouldSelect('compact', 'comfortable', true, true, false)).toBe(false)
    expect(lumenRadioShouldSelect('compact', 'comfortable', true, false, true)).toBe(false)
  })
})

describe('radio group naming', () => {
  it('allocates distinct, stable fallback group names across instances and honors explicit overrides', () => {
    const firstFallback = createLumenRadioGroupFallback()
    const secondFallback = createLumenRadioGroupFallback()

    expect(firstFallback).not.toBe(secondFallback)
    expect(lumenRadioGroupName('', firstFallback)).toBe(firstFallback)
    expect(lumenRadioGroupName('   ', secondFallback)).toBe(secondFallback)
    expect(lumenRadioGroupName('', firstFallback)).toBe(firstFallback)
    expect(lumenRadioGroupName('', secondFallback)).toBe(secondFallback)
    expect(lumenRadioGroupName('density', firstFallback)).toBe('density')
    expect(lumenRadioGroupName('  density  ', secondFallback)).toBe('density')
    expect(lumenRadioGroupName('', '')).toBe('lumen-radio-group')
    expect(lumenRadioGroupName(' ', '\t')).toBe('lumen-radio-group')
  })
})

// Every named theme joins through the generated class, so a new theme is measured without editing this list.
const themePalettes = [
  { theme: 'Lumen', light: LumenColors.light, dark: LumenColors.dark },
  ...Object.entries(LumenNamedThemes)
    .filter((entry): entry is [string, LumenNamedTheme] => entry[1] instanceof LumenNamedTheme)
    .map(([theme, { light, dark }]) => ({ theme, light, dark }))
].flatMap(({ theme, light, dark }) => [
  { theme, scheme: 'light', colors: light },
  { theme, scheme: 'dark', colors: dark }
])

describe('switch contrast', () => {
  it('measures the default palette and every named theme', () => {
    expect(new Set(themePalettes.map(({ theme }) => theme)).size).toBeGreaterThanOrEqual(10)
  })

  // WCAG 1.4.11 asks for 3:1 between a control's parts and what they sit on.
  it.each(themePalettes)('keeps the inactive $theme $scheme switch at 3:1', ({ colors }) => {
    const track = lumenSelectionPalette(colors).unselectedBackground

    expect(contrastRatio(lumenToggleThumbColor(colors, false), track)).toBeGreaterThanOrEqual(3)

    for (const background of [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong]) {
      expect(contrastRatio(track, background)).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(themePalettes)('keeps the active $theme $scheme thumb readable on its track', ({ colors }) => {
    const track = lumenSelectionPalette(colors).selectedBackground

    expect(contrastRatio(lumenToggleThumbColor(colors, true), track)).toBeGreaterThanOrEqual(3)
  })
})

describe('selection control contrast', () => {
  it.each([
    { scheme: 'light', colors: LumenColors.light },
    { scheme: 'dark', colors: LumenColors.dark }
  ])('keeps control boundaries and state marks visible in $scheme mode', ({ colors }) => {
    const palette = lumenSelectionPalette(colors)

    for (const background of [colors.canvas, colors.surface, colors.surfaceMuted, colors.surfaceStrong]) {
      expect(contrastRatio(palette.unselectedBorder, background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(palette.unselectedBackground, background)).toBeGreaterThanOrEqual(3)
      expect(contrastRatio(palette.selectedBackground, background)).toBeGreaterThanOrEqual(3)
    }

    expect(contrastRatio(palette.selectedForeground, palette.selectedBackground)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(palette.selectedForeground, palette.unselectedBackground)).toBeGreaterThanOrEqual(3)
  })

  it('respects replacement palette tokens', () => {
    const custom = { ...LumenColors.light, inkMuted: '#555555', brandSolid: '#000000', onBrand: '#EEEEEE' }

    expect(lumenSelectionPalette(custom)).toEqual({
      selectedBackground: custom.brandSolid,
      selectedForeground: custom.onBrand,
      unselectedBackground: custom.inkMuted,
      unselectedBorder: custom.inkMuted
    })
  })
})
