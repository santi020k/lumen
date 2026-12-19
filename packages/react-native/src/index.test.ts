import { readFile } from 'node:fs/promises'

import { describe, expect, test as it, vi } from 'vitest'

import { lumenIconNames, lumenIcons } from './icons.generated.js'
import { LumenLinkBrokenIconGraphic, LumenUnlinkIconGraphic } from './static-icon-exports.generated.js'
import { createLumenTheme, type LumenTheme, lumenDarkTheme, lumenLightTheme, resolveLumenThemeMotion } from './theme.js'
import { lumenChartColorTokens, lumenColorTokens } from './tokens.generated.js'

vi.mock('react-native-svg', () => ({
  Circle: () => null,
  Ellipse: () => null,
  Line: () => null,
  Path: () => null,
  Polygon: () => null,
  Polyline: () => null,
  Rect: () => null,
  Svg: () => null
}))

describe('Lumen React Native foundations', () => {
  it('keeps the optional datetime integration outside the root entrypoint', async () => {
    const [rootSource, datetimeSource, packageManifest] = await Promise.all([
      readFile(new URL('./index.ts', import.meta.url), 'utf8'),
      readFile(new URL('./datetime.ts', import.meta.url), 'utf8'),
      readFile(new URL('../package.json', import.meta.url), 'utf8').then(
        source =>
          JSON.parse(source) as {
            exports: Record<string, unknown>
            peerDependenciesMeta: Record<string, { optional?: boolean }>
          }
      )
    ])

    expect(rootSource).not.toContain('LumenDateField')
    expect(rootSource).not.toContain('@react-native-community/datetimepicker')
    expect(datetimeSource).toContain('LumenDateField')
    expect(packageManifest.exports).toHaveProperty('./datetime')
    expect(packageManifest.peerDependenciesMeta['@react-native-community/datetimepicker']?.optional).toBe(true)
  })

  it('exports the application-supplied safe-area contract from the root entrypoint', async () => {
    const rootSource = await readFile(new URL('./index.ts', import.meta.url), 'utf8')

    expect(rootSource).toContain('type LumenSafeAreaInsets')
  })

  it('provides matching semantic roles for light and dark themes', () => {
    expect(Object.keys(lumenColorTokens.light)).toEqual(Object.keys(lumenColorTokens.dark))
    expect(lumenLightTheme.colors.brand).toBe('#4A2CDD')
    expect(lumenDarkTheme.colors.brand).toBe('#AA99FF')
    expect(Object.keys(lumenChartColorTokens.light)).toEqual(Object.keys(lumenChartColorTokens.dark))
    expect(lumenLightTheme.chartColors.series1).toBe('#4A2CDD')
    expect(lumenDarkTheme.chartColors.series1).toBe('#AA99FF')
  })

  it('creates a complete theme for the requested scheme', () => {
    const theme = createLumenTheme('dark')

    expect(theme.scheme).toBe('dark')
    expect(theme.spacing.lg).toBe(16)
    expect(theme.radii.md).toBe(10)
    expect(theme.durations.standard).toBe(160)
    expect(theme.motion?.intensity).toBe('standard')
  })

  it('scales durations and picks springs for a motion intensity', () => {
    const calm = createLumenTheme('light', { motionIntensity: 'calm' })
    const expressive = createLumenTheme('light', { motionIntensity: 'expressive' })

    expect(calm.durations).toEqual({ entrance: 525, fast: 90, scene: 750, slow: 225, standard: 120 })
    expect(expressive.durations.scene).toBe(1200)
    expect(resolveLumenThemeMotion(expressive)).toMatchObject({ intensity: 'expressive', moveSpring: 'bouncy' })
    expect(resolveLumenThemeMotion({})).toMatchObject({ intensity: 'standard', moveSpring: 'standard' })
  })

  it('accepts application-defined semantic color palettes', () => {
    const baseTheme = createLumenTheme('light')
    const productTheme: LumenTheme = {
      ...baseTheme,
      chartColors: {
        ...baseTheme.chartColors,
        series1: '#5709CE'
      },
      colors: {
        ...baseTheme.colors,
        brand: '#0369A0',
        brandSolid: '#035C8C'
      }
    }

    expect(productTheme.chartColors.series1).toBe('#5709CE')
    expect(productTheme.colors.brand).toBe('#0369A0')
    expect(productTheme.colors.brandSolid).toBe('#035C8C')
    expect(baseTheme.chartColors.series1).toBe(lumenChartColorTokens.light.series1)
    expect(baseTheme.colors.brand).toBe(lumenColorTokens.light.brand)
  })

  it('exposes the complete unique interface and brand icon catalog', () => {
    expect(lumenIconNames).toHaveLength(2_782)
    expect(new Set(lumenIconNames).size).toBe(2_782)
    expect(lumenIconNames).toEqual(
      expect.arrayContaining(['bangladeshi-taka', 'layout-grid-circles', 'letters', 'printer-3d'])
    )
    expect(lumenIconNames.filter(name => name.startsWith('brand:'))).toHaveLength(572)
    expect(lumenIconNames).toContain('search')
    expect(lumenIconNames).toContain('square-bookmark')
    expect(lumenIconNames).toContain('trash')
    expect(lumenIconNames.filter(name => ['album', 'trash-2', 'triangle-alert', 'brand:x'].includes(name))).toEqual([])
    expect(lumenIconNames).toContain('brand:github')
  })

  it('keeps names Lucide renamed and draws the icon under its new name', () => {
    expect(lumenIcons.unlink).toBe(lumenIcons['link-broken'])
    expect(lumenIcons['square-split-horizontal']).toBe(lumenIcons['square-axis-vertical'])
    expect(LumenUnlinkIconGraphic).toBe(LumenLinkBrokenIconGraphic)
  })
})
