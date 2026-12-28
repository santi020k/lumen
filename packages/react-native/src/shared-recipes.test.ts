import { describe, expect, test as it, test } from 'vitest'

import {
  resolveLumenAlertColors,
  resolveLumenAvatarRadius,
  resolveLumenAvatarSize,
  resolveLumenCardColor,
  resolveLumenCardColors,
  resolveLumenProgressCellRange,
  resolveLumenProgressSegmentGap,
  resolveLumenProgressSegments,
  resolveLumenProgressValue,
  resolveLumenSurfacePadding,
  resolveLumenSurfaceRadius
} from './shared-recipes.js'
import { createLumenTheme, lumenDarkTheme, lumenLightTheme } from './theme.js'
import { luminousTheme } from './themes/luminous.js'

const opaqueHex = /^#[\dA-F]{6}$/u

describe('Lumen React Native shared component recipes', () => {
  it('keeps alert copy in ink on opaque tone surfaces', () => {
    const { colors } = lumenLightTheme

    expect(resolveLumenAlertColors(colors, 'default')).toEqual({
      backgroundColor: colors.surface,
      borderColor: colors.line,
      color: colors.ink
    })
    expect(resolveLumenAlertColors(colors, 'destructive')).toEqual({
      backgroundColor: '#FBF2F2',
      borderColor: '#CAA6AA',
      color: colors.ink
    })
    expect(resolveLumenAlertColors(colors, 'warning')).toEqual({
      backgroundColor: '#F8F3EB',
      borderColor: '#C3AE98',
      color: colors.ink
    })
    expect(resolveLumenAlertColors(lumenDarkTheme.colors, 'success')).toEqual({
      backgroundColor: '#1D2326',
      borderColor: '#4C6661',
      color: lumenDarkTheme.colors.ink
    })
  })

  it('maps card variants to opaque surfaces and lighter default edges', () => {
    expect(resolveLumenCardColors(lumenLightTheme, 'default')).toEqual({
      backgroundColor: lumenLightTheme.colors.surface,
      borderColor: '#E4E4E8'
    })
    const luminous = createLumenTheme('light', { definition: luminousTheme })

    expect(resolveLumenCardColors(luminous, 'default').borderColor).toBe(luminousTheme.light.line)
    expect(resolveLumenCardColors(lumenDarkTheme, 'muted')).toEqual({
      backgroundColor: lumenDarkTheme.colors.surfaceMuted,
      borderColor: 'transparent'
    })
    expect(resolveLumenCardColor(lumenDarkTheme, 'muted')).toBe(lumenDarkTheme.colors.surfaceMuted)
    expect(resolveLumenCardColors(lumenLightTheme, 'warning')).toEqual({
      backgroundColor: '#F8F3EB',
      borderColor: '#C3AE98'
    })

    for (const variant of ['accent', 'destructive', 'success', 'warning'] as const) {
      const colors = resolveLumenCardColors(lumenDarkTheme, variant)

      expect(colors.backgroundColor).toMatch(opaqueHex)
      expect(colors.borderColor).toMatch(opaqueHex)
    }
  })

  it('normalizes invalid and out-of-range progress values', () => {
    expect(resolveLumenProgressValue(120, 100)).toEqual({
      max: 100,
      percentage: 100,
      value: 100
    })
    expect(resolveLumenProgressValue(-10, 0)).toEqual({
      max: 100,
      percentage: 0,
      value: 0
    })
    expect(resolveLumenProgressValue(Number.NaN, Number.NaN)).toEqual({
      max: 100,
      percentage: 0,
      value: 0
    })
  })

  it('keeps avatar dimensions consistent', () => {
    expect(resolveLumenAvatarSize('sm')).toBe(32)
    expect(resolveLumenAvatarSize('md')).toBe(40)
    expect(resolveLumenAvatarSize('lg')).toBe(56)
  })

  it('rounds avatar squares with a bounded theme radius', () => {
    expect(resolveLumenAvatarRadius(40, false, 12)).toBe(20)
    expect(resolveLumenAvatarRadius(40, true, 12)).toBe(10)
    expect(resolveLumenAvatarRadius(32, true, 40)).toBe(8)
    expect(resolveLumenAvatarRadius(56, true, -4)).toBe(0)
    expect(resolveLumenAvatarRadius(56, true, Number.NaN)).toBe(14)
    expect(resolveLumenAvatarRadius(40, true, lumenLightTheme.radii.md)).toBeLessThan(20)
  })

  it('bounds progress segments to whole cells from 1 through 24', () => {
    expect(resolveLumenProgressSegments(1)).toBe(1)
    expect(resolveLumenProgressSegments(0)).toBe(1)
    expect(resolveLumenProgressSegments(-3)).toBe(1)
    expect(resolveLumenProgressSegments(4.9)).toBe(4)
    expect(resolveLumenProgressSegments(24)).toBe(24)
    expect(resolveLumenProgressSegments(1e9)).toBe(24)

    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(resolveLumenProgressSegments(value)).toBe(1)
    }
  })

  it('narrows segment gaps on small tracks and keeps the preferred gap before measuring', () => {
    expect(resolveLumenProgressSegmentGap(200, 1)).toBe(0)
    expect(resolveLumenProgressSegmentGap(200, 5)).toBe(3)
    expect(resolveLumenProgressSegmentGap(47, 24)).toBe(1)

    for (const width of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(resolveLumenProgressSegmentGap(width, 4)).toBe(3)
    }
  })

  it('fills segment cells continuously and in order', () => {
    expect([0, 1, 2, 3].map(index => resolveLumenProgressCellRange(index, 4))).toEqual([
      [0, 25],
      [25, 50],
      [50, 75],
      [75, 100]
    ])
    expect(resolveLumenProgressCellRange(0, 1)).toEqual([0, 100])
    expect(resolveLumenProgressCellRange(9, 4)).toEqual([75, 100])
    expect(resolveLumenProgressCellRange(Number.NaN, 4)).toEqual([0, 25])

    // 62.5% fills two cells and half of the third.
    const cover = (percentage: number, [start, end]: [number, number]): number =>
      Math.min(100, Math.max(0, ((percentage - start) / (end - start)) * 100))

    expect([0, 1, 2, 3].map(index => cover(62.5, resolveLumenProgressCellRange(index, 4)))).toEqual([100, 100, 50, 0])
  })

  it('maps card padding and radius options to canonical theme tokens', () => {
    expect(resolveLumenSurfacePadding(lumenLightTheme, 'none')).toBe(0)
    expect(resolveLumenSurfacePadding(lumenLightTheme, 'sm')).toBe(lumenLightTheme.spacing.sm)
    expect(resolveLumenSurfacePadding(lumenLightTheme, 'md')).toBe(lumenLightTheme.spacing.md)
    expect(resolveLumenSurfacePadding(lumenLightTheme, 'lg')).toBe(lumenLightTheme.spacing.lg)
    expect(resolveLumenSurfacePadding(lumenLightTheme, 'xl')).toBe(lumenLightTheme.spacing.xl)

    expect(resolveLumenSurfaceRadius(lumenLightTheme, 'none')).toBe(0)
    expect(resolveLumenSurfaceRadius(lumenLightTheme, 'sm')).toBe(lumenLightTheme.radii.sm)
    expect(resolveLumenSurfaceRadius(lumenLightTheme, 'md')).toBe(lumenLightTheme.radii.md)
    expect(resolveLumenSurfaceRadius(lumenLightTheme, 'lg')).toBe(lumenLightTheme.radii.lg)
    expect(resolveLumenSurfaceRadius(lumenLightTheme, 'xl')).toBe(lumenLightTheme.radii.xl)
    expect(resolveLumenSurfaceRadius(lumenLightTheme, '2xl')).toBe(lumenLightTheme.radii['2xl'])
    expect(resolveLumenSurfaceRadius(lumenLightTheme, '3xl')).toBe(lumenLightTheme.radii['3xl'])
  })
})

test('keeps Classic card borders full strength without changing ordinary cards', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const classic = createLumenTheme(scheme, { definition: { light: {}, dark: {}, flatCards: true } })
    expect(classic.appearance?.flatCards).toBe(true)
    expect(resolveLumenCardColors(classic, 'default').borderColor).toBe(classic.colors.line)
    expect(createLumenTheme(scheme).appearance?.flatCards).toBeUndefined()
  }
})
