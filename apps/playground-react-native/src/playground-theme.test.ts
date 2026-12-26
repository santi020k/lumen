import { auraTheme } from '@santi020k/lumen-react-native/themes/aura'
import { dotsTheme } from '@santi020k/lumen-react-native/themes/dots'
import { monoTheme } from '@santi020k/lumen-react-native/themes/mono'
import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'
import { studioTheme } from '@santi020k/lumen-react-native/themes/studio'
import { describe, expect, test as it, test, vi } from 'vitest'

import { createPlaygroundTheme, isThemePreset, themePresetOptions } from './playground-theme'

// Exercise the real theme implementation without loading native UI modules in Node.
vi.mock('@santi020k/lumen-react-native', async () => {
  const { createLumenTheme } = await import('../../../packages/react-native/src/theme')

  return { createLumenTheme }
})

describe('playground appearance', () => {
  it('offers all shared appearances and preserves the brand theme', () => {
    expect(themePresetOptions.map(option => option.label)).toEqual([
      'Lumen',
      'Classic',
      'Glass',
      'Paper',
      'Luminous',
      'Voltage',
      'Signal',
      'Studio',
      'Mono',
      'Aura',
      'Dots',
      'santi020k'
    ])
    for (const option of themePresetOptions) expect(isThemePreset(option.value)).toBe(true)
    expect(isThemePreset('unknown')).toBe(false)
    expect(isThemePreset('studio')).toBe(true)
    expect(isThemePreset('mono')).toBe(true)
    expect(isThemePreset('aura')).toBe(true)
    expect(isThemePreset('dots')).toBe(true)
    expect(isThemePreset('field')).toBe(false)
    expect(isThemePreset('clay')).toBe(false)
    expect(isThemePreset('kinjar')).toBe(false)
    expect(isThemePreset(undefined)).toBe(false)
  })

  it('uses a system font while the bundled fonts load or fail', () => {
    for (const option of themePresetOptions) {
      const theme = createPlaygroundTheme(option.value, 'light', { fontsLoaded: false })
      expect(theme.appearance?.fontFamily).toBeUndefined()
      expect(theme.appearance?.androidFontFamily).toBeUndefined()
    }
  })

  it.each(['light', 'dark'] as const)('applies Glass dimensions and named themes in %s', scheme => {
    const normal = createPlaygroundTheme('lumen', scheme)
    const glass = createPlaygroundTheme('glass', scheme)
    expect(normal.scheme).toBe(scheme)
    expect(glass.scheme).toBe(scheme)
    expect(glass.colors.brandSolid).toBe(normal.colors.brandSolid)
    expect(glass.radii.md).toBeGreaterThan(normal.radii.md)
    expect(glass.elevation.resting).toBe(normal.elevation.resting)
    expect(glass.appearance?.material).toBe('glass')
    expect(glass.colors.danger).toBe(normal.colors.danger)
    expect(createPlaygroundTheme('santi020k', scheme).colors).toEqual(santi020kTheme[scheme])
    expect(createPlaygroundTheme('paper', scheme).appearance?.serifHeadings).toBe(true)
    expect(createPlaygroundTheme('paper', scheme).radii.md).toBeLessThan(normal.radii.md)
    // Glass and santi020k use Inter like the web; Paper keeps the system body font.
    expect(glass.appearance?.fontFamily).toBe('Inter')
    expect(createPlaygroundTheme('santi020k', scheme).appearance?.fontFamily).toBe('Inter')
    expect(createPlaygroundTheme('paper', scheme).appearance?.fontFamily).toBeUndefined()
  })
})

test('Classic keeps the named card treatment in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    expect(createPlaygroundTheme('classic', scheme).appearance?.flatCards).toBe(true)
  }
})

test('Studio keeps flat compact cards, ink actions and a blue chart brand in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const studio = createPlaygroundTheme('studio', scheme)

    expect(studio.colors).toEqual(studioTheme[scheme])
    expect(studio.radii).toMatchObject({ sm: 4, md: 6, lg: 8 })
    expect(studio.appearance).toMatchObject({
      controlShape: 'rounded',
      density: 'compact',
      elevation: 'ring',
      flatCards: true,
      fontFamily: 'Inter'
    })
    expect(studio.colors.brandSolid).toBe(studio.colors.ink)
    expect(studio.chartColors.series1).toBe(studioTheme.chartBrand[scheme])
  }
})

test('Dots uses the matching palette and pill controls in each scheme', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const theme = createPlaygroundTheme('dots', scheme)

    expect(theme.colors).toEqual(dotsTheme[scheme])
    expect(theme.appearance?.controlShape).toBe('pill')
  }
})

test('Mono keeps square corners, compact controls and JetBrains Mono in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const mono = createPlaygroundTheme('mono', scheme)

    expect(mono.colors).toEqual(monoTheme[scheme])
    expect(mono.radii).toMatchObject({ sm: 0, md: 0, lg: 0 })
    expect(mono.appearance).toMatchObject({ density: 'compact', flatCards: true, fontFamily: 'JetBrains Mono' })
  }
})

test('Aura keeps Geist, glow elevation and a violet-to-blue action gradient in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const aura = createPlaygroundTheme('aura', scheme)

    expect(aura.colors).toEqual(auraTheme[scheme])
    expect(aura.appearance).toMatchObject({ elevation: 'glow', fontFamily: 'Geist' })
    expect(aura.appearance?.brandGradient).toEqual({
      angle: auraTheme.brandGradient.angle,
      stops: auraTheme.brandGradient[scheme]
    })
    expect(aura.appearance?.brandGradient?.stops[1]).toBe(aura.colors.brandSolid)
  }

  // The bundled font fallback keeps the gradient: it only drops the unregistered family.
  const loading = createPlaygroundTheme('aura', 'light', { fontsLoaded: false })

  expect(loading.appearance?.fontFamily).toBeUndefined()
  expect(loading.appearance?.brandGradient?.stops).toEqual(auraTheme.brandGradient.light)
})
