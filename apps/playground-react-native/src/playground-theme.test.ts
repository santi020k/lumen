import { santi020kTheme } from '@santi020k/lumen-react-native/themes/santi020k'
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
      'Normal',
      'Studio',
      'Glass',
      'santi020k',
      'Paper',
      'Field',
      'Classic'
    ])
    for (const option of themePresetOptions) expect(isThemePreset(option.value)).toBe(true)
    expect(isThemePreset('unknown')).toBe(false)
    expect(isThemePreset(undefined)).toBe(false)
  })

  it.each(['light', 'dark'] as const)('applies Studio and Glass dimensions in %s', scheme => {
    const normal = createPlaygroundTheme('lumen', scheme)
    const studio = createPlaygroundTheme('studio', scheme)
    const glass = createPlaygroundTheme('glass', scheme)
    expect(studio.scheme).toBe(scheme)
    expect(glass.scheme).toBe(scheme)
    expect(studio.colors.brandSolid).toBe(scheme === 'light' ? '#171717' : '#F5F5F5')
    expect(studio.radii.md).toBeLessThan(normal.radii.md)
    expect(studio.elevation.resting).toBe(0)
    expect(glass.radii.md).toBeGreaterThan(normal.radii.md)
    expect(glass.appearance?.material).toBe('glass')
    expect(studio.colors.danger).toBe(normal.colors.danger)
    expect(glass.colors.danger).toBe(normal.colors.danger)
    expect(createPlaygroundTheme('santi020k', scheme).colors).toEqual(santi020kTheme[scheme])
    expect(createPlaygroundTheme('paper', scheme).appearance?.serifHeadings).toBe(true)
    expect(createPlaygroundTheme('field', scheme).radii.md).toBeGreaterThan(normal.radii.md)
  })
})

test('Classic keeps the named card treatment in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    expect(createPlaygroundTheme('classic', scheme).appearance?.flatCards).toBe(true)
  }
})
