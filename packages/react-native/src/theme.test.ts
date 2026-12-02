import { describe, expect, test as it } from 'vitest'
import { lumenThemeFontSources, lumenThemeFonts } from './fonts.js'
import {
  resolveLumenButtonColors,
  resolveLumenControlBorderWidth,
  resolveLumenControlPaddingVertical,
  resolveLumenControlRadius,
  resolveLumenShadowStyle,
  resolveLumenTextStyle
} from './recipes.js'
import { createLumenTheme } from './theme.js'
import { classicTheme } from './themes/classic.js'
import { clayTheme } from './themes/clay.js'
import { fieldTheme } from './themes/field.js'
import { kinjarTheme } from './themes/kinjar.js'
import { luminousTheme } from './themes/luminous.js'
import { paperTheme } from './themes/paper.js'
import { santi020kTheme } from './themes/santi020k.js'
import { signalTheme } from './themes/signal.js'
import { voltageTheme } from './themes/voltage.js'
import { lumenChartColorTokens, lumenColorTokens, lumenRadii, lumenShadows, lumenSpacing } from './tokens.generated.js'

describe('native appearance presets', () => {
  it.each(['light', 'dark'] as const)('retains default foundations in %s', scheme => {
    const theme = createLumenTheme(scheme)

    expect(theme.colors).toEqual(lumenColorTokens[scheme])
    expect(theme.radii).toEqual(lumenRadii)
    expect(theme.spacing).toEqual(lumenSpacing)
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBe('Inter')
  })

  it.each(['light', 'dark'] as const)('uses studio foundations without changing status colors in %s', scheme => {
    const theme = createLumenTheme(scheme, { preset: 'studio' })

    expect(theme.colors.danger).toBe(lumenColorTokens[scheme].danger)
    expect(theme.colors.brandSolid).toBe(theme.colors.ink)
    expect(theme.radii.md).toBeCloseTo(6)
    expect(theme.elevation.raised).toBe(0)
  })

  it('customizes precise numeric scales and typography after selecting a preset', () => {
    const theme = createLumenTheme('light', {
      preset: 'studio',
      colors: { brand: '#663399' },
      radii: { md: 14 },
      spacing: { lg: 20 },
      fontSizes: { md: 18 },
      appearance: { borderWidth: 2 }
    })

    expect(theme.colors.brand).toBe('#663399')
    expect(theme.radii.md).toBe(14)
    expect(theme.spacing.lg).toBe(20)
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontSize).toBe(18)
    expect(resolveLumenTextStyle(theme, 'body', 'ios').lineHeight).toBe(27)
    expect(theme.appearance?.borderWidth).toBe(2)
    // Studio scales the 10px v6 radius by 0.6.
    expect(createLumenTheme('light', { preset: 'studio' }).radii.md).toBeCloseTo(6)
  })
})

describe('optional theme definitions', () => {
  it.each(['light', 'dark'] as const)('applies named colors and component treatments in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: santi020kTheme })
    const primary = resolveLumenButtonColors(theme.colors, 'primary', theme.appearance)
    const danger = resolveLumenButtonColors(theme.colors, 'danger', theme.appearance)

    expect(theme.colors).toEqual(santi020kTheme[scheme])
    expect(primary).toEqual({
      backgroundColor: theme.colors.ink,
      borderColor: theme.colors.ink,
      color: theme.colors.surface
    })
    expect(resolveLumenButtonColors(theme.colors, 'success', theme.appearance)).toEqual({
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.success,
      color: santi020kTheme.onSuccess[scheme]
    })
    expect(danger.color).toBe(theme.colors.onDanger)
    expect(danger.backgroundColor).toBe(theme.colors.danger)
    expect(theme.chartColors.series1).toBe(santi020kTheme.chartBrand[scheme])
    expect(theme.chartColors.series2).toBe(theme.colors.accent)
    expect(theme.chartColors.series3).toBe(lumenChartColorTokens[scheme].series3)
    expect(createLumenTheme(scheme, { definition: paperTheme }).radii.md).toBe(paperTheme.radii.md)
    expect(createLumenTheme(scheme, { definition: fieldTheme }).radii.sm).toBe(fieldTheme.radii.sm)
    expect(createLumenTheme(scheme, { definition: clayTheme }).radii.lg).toBe(clayTheme.radii.lg)
    expect(createLumenTheme(scheme, { definition: clayTheme }).colors.brandSolid).toBe(clayTheme[scheme].brandSolid)
    expect(createLumenTheme(scheme, { definition: clayTheme }).appearance?.serifHeadings).toBe(false)
  })

  it('restores the Lumen 5 look through the Classic theme', () => {
    const light = createLumenTheme('light', { definition: classicTheme })
    const dark = createLumenTheme('dark', { definition: classicTheme })

    expect(light.colors.brand).toBe('#0E6077')
    expect(light.colors.brandSolid).toBe('#115869')
    expect(light.colors.canvas).toBe('#F5F4EF')
    expect(light.colors.brand).not.toBe(lumenColorTokens.light.brand)
    expect(light.radii).toMatchObject(classicTheme.radii)
    expect(light.appearance).toMatchObject({ fontFamily: 'Montserrat', headingWeight: 700, headingTracking: 0 })
    expect(Object.keys(lumenThemeFontSources(classicTheme))).toEqual(['Montserrat'])
    expect(lumenThemeFontSources(classicTheme).Montserrat).toBe(lumenThemeFonts.montserrat.source)
    expect(resolveLumenButtonColors(dark.colors, 'success', dark.appearance).color).toBe(classicTheme.onSuccess.dark)
    expect(resolveLumenButtonColors(light.colors, 'success', light.appearance).color).toBe(classicTheme.onSuccess.light)
  })

  it('merges an application definition before explicit color, appearance and dimension overrides', () => {
    const theme = createLumenTheme('dark', {
      definition: { light: {}, dark: { accent: '#9966FF' }, radii: { md: 12 }, inkActions: true },
      colors: { accent: '#CCAAFF' },
      appearance: { inkActions: false },
      radii: { md: 18 }
    })

    expect(theme.colors.accent).toBe('#CCAAFF')
    expect(theme.colors.surface).toBe(lumenColorTokens.dark.surface)
    expect(theme.radii.md).toBe(18)
    expect(theme.appearance?.inkActions).toBe(false)
    expect(theme.chartColors).toEqual(lumenChartColorTokens.dark)
  })
})

describe('product theme appearance', () => {
  const productThemes = [
    { name: 'luminous', definition: luminousTheme },
    { name: 'voltage', definition: voltageTheme },
    { name: 'signal', definition: signalTheme },
    { name: 'kinjar', definition: kinjarTheme }
  ] as const

  it.each(['light', 'dark'] as const)(
    'keeps default appearances rounded on the token shadow scale, with Inter on iOS, in %s',
    scheme => {
      const theme = createLumenTheme(scheme)
      const title = resolveLumenTextStyle(theme, 'title', 'ios')

      expect(theme.appearance).toEqual({ borderWidth: 1, fontFamily: 'Inter', material: 'solid' })
      expect(resolveLumenTextStyle(theme, 'body', 'ios')).toHaveProperty('fontFamily', 'Inter')
      // Android keeps the system font until the host registers static Inter weights.
      expect(resolveLumenTextStyle(theme, 'body', 'android')).not.toHaveProperty('fontFamily')
      expect(title).not.toHaveProperty('letterSpacing')
      expect(title.fontWeight).toBe(String(theme.fontWeights.bold))
      expect(resolveLumenControlRadius(theme)).toBe(theme.radii.sm)
      expect(resolveLumenControlPaddingVertical(theme)).toBe(theme.spacing.sm)
      expect(resolveLumenShadowStyle(theme, 'md')).toEqual({
        boxShadow: [
          {
            blurRadius: lumenShadows[scheme].md.blur,
            color: scheme === 'light' ? 'rgba(26, 26, 35, 0.14)' : 'rgba(0, 0, 0, 0.36)',
            offsetX: lumenShadows[scheme].md.offsetX,
            offsetY: lumenShadows[scheme].md.offsetY,
            spreadDistance: lumenShadows[scheme].md.spread
          }
        ]
      })
      expect(createLumenTheme(scheme, { definition: clayTheme }).appearance).not.toHaveProperty('fontFamily')
    }
  )

  describe.each(productThemes)('$name', ({ definition }) => {
    it.each(['light', 'dark'] as const)('resolves palette, radii and appearance in %s', scheme => {
      const theme = createLumenTheme(scheme, { definition })

      expect(theme.colors).toEqual({ ...lumenColorTokens[scheme], ...definition[scheme] })
      expect(theme.radii).toMatchObject(definition.radii)
      expect(theme.appearance).toMatchObject({
        borderWidth: definition.borderWidth,
        controlShape: definition.controlShape,
        density: definition.density,
        elevation: definition.elevation,
        fontFamily: definition.typography.family,
        headingTracking: definition.typography.headingTracking,
        headingWeight: definition.typography.headingWeight,
        inkActions: false,
        serifHeadings: false
      })
    })

    it('applies the family to every text variant and em tracking to titles', () => {
      const theme = createLumenTheme('light', { definition })
      const title = resolveLumenTextStyle(theme, 'title', 'ios')

      for (const variant of ['body', 'caption', 'label', 'title'] as const) {
        expect(resolveLumenTextStyle(theme, variant, 'ios').fontFamily).toBe(definition.typography.family)
      }

      expect(title.fontWeight).toBe(String(definition.typography.headingWeight))
      expect(title.letterSpacing).toBeCloseTo(definition.typography.headingTracking * theme.fontSizes['2xl'])
    })

    it('bundles the theme font under the family the theme renders', () => {
      const font = lumenThemeFonts[definition.typography.font]

      expect(font.family).toBe(definition.typography.family)
      expect(font.file).toBe(definition.typography.file)
      expect(font.source).toBeDefined()
      expect(font.weights[0]).toBeLessThanOrEqual(definition.typography.headingWeight)
      expect(font.weights[1]).toBeGreaterThanOrEqual(definition.typography.headingWeight)
      expect(Object.keys(lumenThemeFontSources(definition))).toEqual([definition.typography.family])
    })
  })

  it('maps control shape, density and elevation to native geometry', () => {
    const luminous = createLumenTheme('light', { definition: luminousTheme })
    const voltage = createLumenTheme('dark', { definition: voltageTheme })
    const signal = createLumenTheme('light', { definition: signalTheme })

    expect(resolveLumenControlRadius(luminous)).toBe(luminous.radii.full)
    expect(resolveLumenControlRadius(voltage)).toBe(voltageTheme.radii.sm)
    expect(resolveLumenControlPaddingVertical(voltage)).toBe(voltage.spacing.xs)
    expect(resolveLumenControlPaddingVertical(luminous)).toBe(luminous.spacing.sm)
    expect(resolveLumenShadowStyle(signal, 'md')).toEqual({
      boxShadow: [{ offsetX: 4, offsetY: 4, blurRadius: 0, color: signalTheme.light.line }]
    })
    expect(resolveLumenShadowStyle(voltage, 'sm')).toEqual({
      boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: 'rgba(243, 244, 247, 0.06)' }]
    })
    expect(resolveLumenShadowStyle(luminous, 'lg').boxShadow).toEqual([
      { offsetX: 0, offsetY: 2, blurRadius: 6, color: 'rgba(17, 24, 39, 0.06)' },
      { offsetX: 0, offsetY: 24, blurRadius: 60, spreadDistance: -16, color: 'rgba(4, 116, 129, 0.3)' }
    ])
    expect(signal.appearance?.borderWidth).toBe(1.5)
  })

  it('tints non-hex colors with neutral black instead of parsing them', () => {
    const theme = createLumenTheme('light', {
      definition: luminousTheme,
      colors: { ink: 'rgb(1, 2, 3)', brandSolid: '#abc' }
    })

    expect(resolveLumenShadowStyle(theme, 'md').boxShadow).toEqual([
      { offsetX: 0, offsetY: 2, blurRadius: 4, color: 'rgba(0, 0, 0, 0.04)' },
      { offsetX: 0, offsetY: 12, blurRadius: 32, spreadDistance: -8, color: 'rgba(0, 0, 0, 0.2)' }
    ])
  })

  it('lets applications keep system fonts and override appearance after a named theme', () => {
    const systemTyped = createLumenTheme('light', { definition: { ...signalTheme, typography: null } })
    const overridden = createLumenTheme('light', {
      definition: luminousTheme,
      appearance: { controlShape: 'rounded', fontFamily: 'Custom Sans', borderWidth: 2 }
    })

    expect(systemTyped.appearance).not.toHaveProperty('fontFamily')
    expect(systemTyped.appearance).not.toHaveProperty('headingWeight')
    expect(resolveLumenTextStyle(systemTyped, 'title', 'ios').fontWeight).toBe(String(systemTyped.fontWeights.bold))
    expect(systemTyped.appearance?.elevation).toBe('offset')
    expect(lumenThemeFontSources({ ...signalTheme, typography: null })).toEqual({})
    expect(resolveLumenControlRadius(overridden)).toBe(overridden.radii.sm)
    expect(resolveLumenTextStyle(overridden, 'body', 'ios').fontFamily).toBe('Custom Sans')
    expect(overridden.appearance?.borderWidth).toBe(2)
  })

  it('keeps the Android system font unless the app registers static weights', () => {
    const variable = createLumenTheme('light', { definition: luminousTheme })
    const registered = createLumenTheme('light', {
      definition: { ...luminousTheme, typography: { ...luminousTheme.typography, androidFamily: 'manrope_static' } }
    })

    expect(resolveLumenTextStyle(variable, 'body', 'android')).not.toHaveProperty('fontFamily')
    expect(resolveLumenTextStyle(variable, 'title', 'android')).toMatchObject({ fontWeight: '700' })
    expect(resolveLumenTextStyle(variable, 'body', 'ios').fontFamily).toBe('Manrope')
    expect(resolveLumenTextStyle(registered, 'body', 'android').fontFamily).toBe('manrope_static')
    expect(resolveLumenTextStyle(registered, 'body', 'ios').fontFamily).toBe('Manrope')
  })

  it('widens control outlines only for a named theme or an explicit control width', () => {
    expect(resolveLumenControlBorderWidth(createLumenTheme('light'))).toBe(1)
    expect(resolveLumenControlBorderWidth(createLumenTheme('light', { appearance: { borderWidth: 0 } }))).toBe(1)
    expect(resolveLumenControlBorderWidth(createLumenTheme('light', { appearance: { borderWidth: 2 } }))).toBe(1)
    expect(resolveLumenControlBorderWidth(createLumenTheme('light', { definition: signalTheme }))).toBe(1.5)
    expect(resolveLumenControlBorderWidth(createLumenTheme('light', { appearance: { controlBorderWidth: 2 } }))).toBe(2)
  })

  it('collects each bundled family once and ignores custom typography', () => {
    const sources = lumenThemeFontSources(
      luminousTheme,
      luminousTheme,
      signalTheme,
      { typography: { family: 'App Sans' } },
      {}
    )

    expect(Object.keys(sources).sort()).toEqual(['Bricolage Grotesque', 'Manrope'])
    expect(sources.Manrope).toBe(lumenThemeFonts.manrope.source)
  })

  it('accepts named themes that keep the system font', () => {
    const systemThemes = [clayTheme, fieldTheme, paperTheme, santi020kTheme] as const

    expect(lumenThemeFontSources(...systemThemes)).toEqual({})
    expect(lumenThemeFontSources(...systemThemes, luminousTheme)).toEqual({
      Manrope: lumenThemeFonts.manrope.source
    })
  })
})

describe('Lumen Classic', () => {
  it.each(['light', 'dark'] as const)('preserves teal actions and Montserrat in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: classicTheme })
    expect(theme.colors).toEqual(classicTheme[scheme])
    expect(theme.radii.md).toBe(10)
    expect(theme.radii.sm).toBe(6)
    expect(theme.appearance?.fontFamily).toBe('Montserrat')
    expect(theme.chartColors.series1).toBe(classicTheme[scheme].brand)
    expect(lumenThemeFontSources(classicTheme).Montserrat).toBe(lumenThemeFonts.montserrat.source)
    expect(resolveLumenButtonColors(theme.colors, 'primary', theme.appearance).backgroundColor).toBe(
      classicTheme[scheme].brandSolid
    )
  })
})
