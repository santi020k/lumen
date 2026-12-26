import { describe, expect, test as it, test } from 'vitest'

import { LumenNamedThemes } from '../src/main/ets/theme/NamedThemes.generated'
import { LumenColorSchemePreference, lumenThemeValues, resolveLumenIsDark } from '../src/main/ets/theme/ThemeValues'
import { LumenColors } from '../src/main/ets/tokens/Tokens.generated'

test('uses the named scheme and registered font without changing the system fallback', () => {
  const { light, dark, fontFamily } = LumenNamedThemes.Mono
  expect(lumenThemeValues(true, light, dark, fontFamily).colors).toBe(dark)
  expect(lumenThemeValues(false, light, dark, fontFamily).headingFamily).toBe('Lumen JetBrains Mono')
  expect(lumenThemeValues(false).colors).toBe(LumenColors.light)
})

test('only the named Dots palettes enable the dot treatments', () => {
  const { light, dark } = LumenNamedThemes.Dots
  for (const isDark of [true, false]) {
    expect(lumenThemeValues(isDark, light, dark).dots).toBe(true)
    expect(lumenThemeValues(isDark, { ...light }, { ...dark }).dots).toBe(false)
  }
})

describe('resolveLumenIsDark', () => {
  it('follows the system only for the system preference', () => {
    expect(resolveLumenIsDark(LumenColorSchemePreference.System, true)).toBe(true)
    expect(resolveLumenIsDark(LumenColorSchemePreference.System, false)).toBe(false)
    expect(resolveLumenIsDark(LumenColorSchemePreference.Light, true)).toBe(false)
    expect(resolveLumenIsDark(LumenColorSchemePreference.Dark, false)).toBe(true)
  })
})

describe('lumenThemeValues', () => {
  it('selects the canonical palette for each scheme', () => {
    expect(lumenThemeValues(false)).toMatchObject({ colors: LumenColors.light, isDark: false })
    expect(lumenThemeValues(true)).toMatchObject({ colors: LumenColors.dark, isDark: true })
  })

  it('accepts replacement palettes', () => {
    const light = { ...LumenColors.light, brand: '#123456' }
    const dark = { ...LumenColors.dark, brand: '#654321' }

    expect(lumenThemeValues(false, light, dark).colors.brand).toBe('#123456')
    expect(lumenThemeValues(true, light, dark).colors.brand).toBe('#654321')
  })

  it('keeps resolved typography independent of light and dark palette selection', () => {
    expect(lumenThemeValues(false, LumenColors.light, LumenColors.dark, 'Body').headingFamily).toBe('Body')
    expect(lumenThemeValues(true, LumenColors.light, LumenColors.dark, 'Body', 'Display')).toMatchObject({
      fontFamily: 'Body',
      headingFamily: 'Display'
    })
    expect(lumenThemeValues(false).fontFamily).toBe('')
    expect(lumenThemeValues(false, LumenColors.light, LumenColors.dark, 'Lumen Inter').fontFamily).toBe('Lumen Inter')
    expect(lumenThemeValues(true, LumenColors.light, LumenColors.dark, 'Company Sans').fontFamily).toBe('Company Sans')
  })
})

describe('generated tokens', () => {
  it('keeps light and dark palettes aligned and opaque', () => {
    expect(Object.keys(LumenColors.dark)).toEqual(Object.keys(LumenColors.light))

    const palettes: Record<string, string>[] = [{ ...LumenColors.light }, { ...LumenColors.dark }]

    for (const color of palettes.flatMap(palette => Object.values(palette))) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/)
    }
  })
})
