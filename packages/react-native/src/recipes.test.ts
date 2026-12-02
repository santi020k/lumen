import { describe, expect, test as it } from 'vitest'

import {
  resolveLumenButtonColors,
  resolveLumenButtonOpacity,
  resolveLumenButtonSize,
  resolveLumenControlMinHeight,
  resolveLumenFontFamilyStyle,
  resolveLumenIconButtonSize,
  resolveLumenIconSize,
  resolveLumenSurfaceColor,
  resolveLumenTextColor
} from './recipes.js'
import { createLumenTheme, lumenDarkTheme, lumenLightTheme } from './theme.js'

describe('Lumen React Native primitive recipes', () => {
  it('maps shared button intents to semantic theme roles', () => {
    expect(resolveLumenButtonColors(lumenLightTheme.colors, 'primary')).toEqual({
      backgroundColor: lumenLightTheme.colors.brandSolid,
      borderColor: lumenLightTheme.colors.brandSolid,
      color: lumenLightTheme.colors.onBrand
    })
    expect(resolveLumenButtonColors(lumenDarkTheme.colors, 'danger').color).toBe(lumenDarkTheme.colors.onDanger)
  })

  it('keeps semantic tone independent of action hierarchy in both color schemes', () => {
    for (const theme of [lumenLightTheme, lumenDarkTheme]) {
      for (const tone of ['danger', 'success'] as const) {
        const accent = theme.colors[tone]
        expect(resolveLumenButtonColors(theme.colors, 'quiet', undefined, tone)).toEqual({
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          color: accent
        })
        expect(resolveLumenButtonColors(theme.colors, 'secondary', undefined, tone)).toEqual({
          backgroundColor: theme.colors.surfaceMuted,
          borderColor: accent,
          color: accent
        })
        const primary = resolveLumenButtonColors(theme.colors, 'primary', undefined, tone)
        expect(primary.backgroundColor).toBe(accent)
        // Solid success tone uses the same readable ink as the success intent in every scheme.
        const successInk = resolveLumenButtonColors(theme.colors, 'success').color
        expect(primary.color).toBe(tone === 'danger' ? theme.colors.onDanger : successInk)
        expect(resolveLumenButtonColors(theme.colors, 'danger', undefined, tone)).toEqual(primary)
      }
      const appearance = { borderWidth: 1, material: 'solid' } as const
      expect(
        resolveLumenButtonColors(theme.colors, 'quiet', { ...appearance, statusText: theme.colors.ink }, 'success')
          .color
      ).toBe(theme.colors.ink)
      expect(
        resolveLumenButtonColors(theme.colors, 'primary', { ...appearance, onSuccess: theme.colors.ink }, 'success')
          .color
      ).toBe(theme.colors.ink)
    }
  })

  it.each([
    ['#FFFFFF', '#FFFFFF', '#000000'],
    ['#000000', '#000000', '#FFFFFF'],
    ['#004400', '#FFFFFF', '#FFFFFF'],
    ['#ffffff', '#182325', '#182325']
  ])('resolves solid success ink for %s without changing its fill', (success, onBrand, expected) => {
    const colors = { ...lumenLightTheme.colors, success, onBrand }
    for (const intent of ['primary', 'success'] as const) {
      expect(resolveLumenButtonColors(colors, intent, undefined, 'success')).toEqual({
        backgroundColor: success,
        borderColor: success,
        color: expected
      })
    }
    expect(resolveLumenButtonColors(colors, 'success').color).toBe(expected)
  })

  it('keeps touch targets and disabled feedback predictable', () => {
    expect(resolveLumenButtonSize(lumenLightTheme, 'md').container.minHeight).toBe(44)
    expect(resolveLumenControlMinHeight('lg')).toBe(52)
    expect(resolveLumenButtonOpacity(true, false)).toBe(0.52)
    expect(resolveLumenButtonOpacity(false, true)).toBe(0.84)
    expect(resolveLumenIconSize('sm')).toBe(16)
    expect(resolveLumenIconSize('md')).toBe(20)
    expect(resolveLumenIconSize('lg')).toBe(24)
    expect(resolveLumenIconButtonSize('sm')).toEqual({ iconSize: 'sm', touchTarget: 44 })
    expect(resolveLumenIconButtonSize('lg')).toEqual({ iconSize: 'lg', touchTarget: 52 })
  })

  it('maps content and surfaces without platform-specific color literals', () => {
    expect(resolveLumenTextColor(lumenDarkTheme.colors, 'muted')).toBe(lumenDarkTheme.colors.inkMuted)
    expect(resolveLumenSurfaceColor(lumenDarkTheme, 'strong')).toBe(lumenDarkTheme.colors.surfaceStrong)
  })

  it('falls back to the token sans stack only on the web renderer', () => {
    const theme = createLumenTheme('light', { appearance: { androidFontFamily: 'Inter-Android', fontFamily: 'Inter' } })

    expect(resolveLumenFontFamilyStyle(theme, 'ios')).toEqual({ fontFamily: 'Inter' })
    expect(resolveLumenFontFamilyStyle(theme, 'android')).toEqual({ fontFamily: 'Inter-Android' })
    expect(resolveLumenFontFamilyStyle(theme, 'web')).toEqual({
      fontFamily: '"Inter", "Lumen Inter", ui-sans-serif, system-ui, sans-serif'
    })
  })

  it('keeps the system font when a theme declares no family', () => {
    expect(resolveLumenFontFamilyStyle({ ...lumenLightTheme, appearance: undefined }, 'web')).toEqual({})
  })
})
