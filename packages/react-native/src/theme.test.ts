import { describe, expect, test as it } from 'vitest'
import { lumenThemeFontSources, lumenThemeFonts } from './fonts.js'
import {
  resolveLumenButtonColors,
  resolveLumenCardBorderColor,
  resolveLumenControlBorderWidth,
  resolveLumenControlPaddingVertical,
  resolveLumenControlRadius,
  resolveLumenOverlayShadowStyle,
  resolveLumenShadowStyle,
  resolveLumenTextStyle
} from './recipes.js'
import { createLumenTheme } from './theme.js'
import { auraTheme } from './themes/aura.js'
import { classicTheme } from './themes/classic.js'
import { dotsTheme } from './themes/dots.js'
import { luminousTheme } from './themes/luminous.js'
import { monoTheme } from './themes/mono.js'
import { paperTheme } from './themes/paper.js'
import { santi020kTheme } from './themes/santi020k.js'
import { signalTheme } from './themes/signal.js'
import { studioTheme } from './themes/studio.js'
import { voltageTheme } from './themes/voltage.js'
import {
  lumenChartColorTokens,
  lumenColorTokens,
  lumenElevation,
  lumenRadii,
  lumenShadows,
  lumenSpacing
} from './tokens.generated.js'

describe('native appearance presets', () => {
  it.each(['light', 'dark'] as const)('uses named motion defaults and accepts explicit standard in %s', scheme => {
    for (const definition of [auraTheme, signalTheme]) {
      const theme = createLumenTheme(scheme, { definition })
      expect(theme.motion).toMatchObject({ intensity: 'expressive', moveSpring: 'bouncy' })
      expect(theme.durations.standard).toBe(192)
      expect(createLumenTheme(scheme, { definition, motionIntensity: 'standard' }).durations.standard).toBe(160)
    }
    expect(createLumenTheme(scheme, { definition: studioTheme }).durations.standard).toBe(120)
    expect(createLumenTheme(scheme, { definition: paperTheme }).durations.standard).toBe(160)
  })

  it.each(['light', 'dark'] as const)('retains default foundations in %s', scheme => {
    const theme = createLumenTheme(scheme)

    expect(theme.colors).toEqual(lumenColorTokens[scheme])
    expect(theme.radii).toEqual(lumenRadii)
    expect(theme.spacing).toEqual(lumenSpacing)
    // The system font by default; Inter only once the app opts in to bundled fonts.
    expect(theme.fonts).toBe('system')
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBeUndefined()
    expect(resolveLumenTextStyle(createLumenTheme(scheme, { fonts: 'bundled' }), 'body', 'ios').fontFamily).toBe(
      'Inter'
    )
  })

  it.each(['light', 'dark'] as const)('uses glass foundations without changing semantic colors in %s', scheme => {
    const theme = createLumenTheme(scheme, { preset: 'glass' })

    expect(theme.colors).toEqual(lumenColorTokens[scheme])
    expect(theme.radii.md).toBeCloseTo(14)
    expect(theme.elevation.raised).toBe(lumenElevation.raised)
    expect(theme.appearance?.material).toBe('glass')
    // Glass shares the foundation font, as on the web.
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBeUndefined()
    expect(
      resolveLumenTextStyle(createLumenTheme(scheme, { fonts: 'bundled', preset: 'glass' }), 'body', 'ios').fontFamily
    ).toBe('Inter')
  })

  it('pairs independent heading and body faces including Android and web fallbacks', () => {
    const theme = createLumenTheme('light', {
      definition: {
        dark: {},
        light: {},
        typography: {
          androidFamily: 'body_static',
          androidHeadingFamily: 'display_static',
          family: 'Body',
          headingFamily: 'Display'
        }
      }
    })
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBe('Body')
    expect(resolveLumenTextStyle(theme, 'caption', 'android').fontFamily).toBe('body_static')
    for (const variant of ['headline', 'title', 'titleSm', 'display'] as const) {
      expect(resolveLumenTextStyle(theme, variant, 'ios').fontFamily).toBe('Display')
      expect(resolveLumenTextStyle(theme, variant, 'android').fontFamily).toBe('display_static')
      expect(resolveLumenTextStyle(theme, variant, 'web').fontFamily).toContain('"Display", "Body"')
    }
  })

  it('customizes precise numeric scales and typography after selecting a preset', () => {
    const theme = createLumenTheme('light', {
      preset: 'glass',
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
    expect(theme.appearance?.material).toBe('glass')
    expect(createLumenTheme('light', { preset: 'glass' }).radii.md).toBeCloseTo(14)
  })
})

describe('optional theme definitions', () => {
  it.each(['light', 'dark'] as const)('applies named colors and component treatments in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: santi020kTheme, fonts: 'bundled' })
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
    expect(theme.appearance?.serifHeadings).toBe(false)
    // santi020k sets Inter like the site and keeps the foundation heading weight and tracking.
    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBe('Inter')
    expect(theme.appearance?.headingWeight).toBeUndefined()
    expect(theme.appearance?.headingTracking).toBeUndefined()
    expect(lumenThemeFontSources(santi020kTheme)).toEqual({ Inter: lumenThemeFonts.inter.source })
    // Paper keeps the system body font beside its serif headings.
    expect(
      resolveLumenTextStyle(createLumenTheme(scheme, { definition: paperTheme }), 'body', 'ios').fontFamily
    ).toBeUndefined()
    expect(createLumenTheme(scheme, { definition: paperTheme }).radii.md).toBe(paperTheme.radii.md)
    expect(createLumenTheme(scheme, { definition: paperTheme }).radii.sm).toBe(paperTheme.radii.sm)
    expect(createLumenTheme(scheme, { definition: paperTheme }).radii.lg).toBe(paperTheme.radii.lg)
    expect(createLumenTheme(scheme, { definition: paperTheme }).colors.brandSolid).toBe(paperTheme[scheme].brandSolid)
    expect(createLumenTheme(scheme, { definition: paperTheme }).appearance?.serifHeadings).toBe(true)
  })

  it('restores the Lumen 5 look through the Classic theme', () => {
    const light = createLumenTheme('light', { definition: classicTheme, fonts: 'bundled' })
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
    { name: 'studio', definition: studioTheme },
    { name: 'mono', definition: monoTheme },
    { name: 'aura', definition: auraTheme },
    { name: 'dots', definition: dotsTheme }
  ] as const

  it.each(['light', 'dark'] as const)(
    'keeps default appearances rounded on the token shadow scale, with Inter on iOS once bundled, in %s',
    scheme => {
      const theme = createLumenTheme(scheme)
      const bundled = createLumenTheme(scheme, { fonts: 'bundled' })
      const title = resolveLumenTextStyle(theme, 'title', 'ios')

      expect(theme.appearance).toEqual({ borderWidth: 1, material: 'solid' })
      expect(resolveLumenTextStyle(theme, 'body', 'ios')).not.toHaveProperty('fontFamily')
      expect(bundled.appearance).toEqual({ borderWidth: 1, fontFamily: 'Inter', material: 'solid' })
      expect(resolveLumenTextStyle(bundled, 'body', 'ios')).toHaveProperty('fontFamily', 'Inter')
      // Android keeps the system font until the host registers static Inter weights.
      expect(resolveLumenTextStyle(bundled, 'body', 'android')).not.toHaveProperty('fontFamily')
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
      expect(createLumenTheme(scheme, { definition: paperTheme, fonts: 'bundled' }).appearance).not.toHaveProperty(
        'fontFamily'
      )
    }
  )

  describe.each(productThemes)('$name', ({ definition }) => {
    it.each(['light', 'dark'] as const)('resolves palette, radii and appearance in %s', scheme => {
      const theme = createLumenTheme(scheme, { definition, fonts: 'bundled' })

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

    it('keeps the system font and heading treatment until the app opts in to bundled fonts', () => {
      const theme = createLumenTheme('light', { definition })

      expect(theme.appearance).not.toHaveProperty('fontFamily')
      expect(theme.appearance).not.toHaveProperty('headingWeight')
      expect(theme.appearance).not.toHaveProperty('headingTracking')
      expect(resolveLumenTextStyle(theme, 'body', 'ios')).not.toHaveProperty('fontFamily')
      // The rest of the theme's look stays.
      expect(theme.appearance).toMatchObject({ controlShape: definition.controlShape, density: definition.density })
    })

    it('applies the family to every text variant and em tracking to titles', () => {
      const theme = createLumenTheme('light', { definition, fonts: 'bundled' })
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

  it('applies typography the app registers itself without opting in to bundled fonts', () => {
    const theme = createLumenTheme('light', {
      definition: { ...luminousTheme, typography: { family: 'App Sans', headingWeight: 650 } }
    })

    expect(resolveLumenTextStyle(theme, 'body', 'ios').fontFamily).toBe('App Sans')
    expect(theme.appearance?.headingWeight).toBe(650)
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
    const variable = createLumenTheme('light', { definition: luminousTheme, fonts: 'bundled' })
    const registered = createLumenTheme('light', {
      definition: { ...luminousTheme, typography: { ...luminousTheme.typography, androidFamily: 'manrope_static' } },
      fonts: 'bundled'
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
    // Paper is the only named theme without a bundled family; santi020k bundles Inter.
    expect(lumenThemeFontSources(paperTheme)).toEqual({})
    expect(lumenThemeFontSources(paperTheme, luminousTheme)).toEqual({
      Manrope: lumenThemeFonts.manrope.source
    })
  })
})

describe('Lumen Classic', () => {
  it.each(['light', 'dark'] as const)('preserves teal actions and Montserrat in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: classicTheme, fonts: 'bundled' })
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

describe('Lumen Studio', () => {
  const channels = (hex: string): readonly [number, number, number] => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16)
  ]

  it.each(['light', 'dark'] as const)('fills primary actions with ink and keeps a blue brand in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: studioTheme })
    const blue = studioTheme.chartBrand[scheme]

    expect(theme.colors).toEqual(studioTheme[scheme])
    // Studio inks its actions through the palette, so the primary label keeps the on-brand color.
    expect(theme.colors.brandSolid).toBe(theme.colors.ink)
    expect(theme.appearance?.inkActions).toBe(false)
    expect(resolveLumenButtonColors(theme.colors, 'primary', theme.appearance)).toEqual({
      backgroundColor: theme.colors.ink,
      borderColor: theme.colors.ink,
      color: theme.colors.onBrand
    })
    expect(theme.colors.brand).toBe(blue)
    expect(theme.chartColors).toMatchObject({
      divergingPositive: blue,
      sequentialHigh: theme.colors.ink,
      sequentialMid: blue,
      series1: blue,
      series2: theme.colors.accent
    })
  })

  it.each(['light', 'dark'] as const)('keeps a violet accent apart from the blue brand in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: studioTheme })
    const [brandRed, brandGreen, brandBlue] = channels(theme.colors.brand)
    const [accentRed, accentGreen, accentBlue] = channels(theme.colors.accent)

    expect(theme.colors.accent).toBe(studioTheme[scheme].accent)
    expect(theme.colors.accent).not.toBe(theme.colors.brand)
    expect(theme.chartColors.series2).not.toBe(theme.chartColors.series1)
    // Blue leads both; the accent's red exceeds its green (violet), while the brand's green exceeds its red (blue).
    expect(brandBlue).toBeGreaterThan(brandGreen)
    expect(brandGreen).toBeGreaterThan(brandRed)
    expect(accentBlue).toBeGreaterThan(accentRed)
    expect(accentRed).toBeGreaterThan(accentGreen)
  })

  it.each(['light', 'dark'] as const)('keeps flat cards, compact controls and 4/6/8 radii in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: studioTheme })

    expect(theme.radii).toMatchObject({ sm: 4, md: 6, lg: 8 })
    expect(theme.appearance).toMatchObject({
      borderWidth: 1,
      controlBorderWidth: 1,
      controlShape: 'rounded',
      density: 'compact',
      elevation: 'ring',
      flatCards: true
    })
    expect(resolveLumenControlRadius(theme)).toBe(4)
    expect(resolveLumenControlPaddingVertical(theme)).toBe(theme.spacing.xs)
    expect(resolveLumenCardBorderColor(theme)).toBe(theme.colors.line)
  })

  it('draws hairline rings tinted with ink in each scheme', () => {
    const ring = (color: string) => ({ offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color })

    expect(resolveLumenShadowStyle(createLumenTheme('light', { definition: studioTheme }), 'sm')).toEqual({
      boxShadow: [ring('rgba(23, 23, 23, 0.06)')]
    })
    expect(resolveLumenShadowStyle(createLumenTheme('dark', { definition: studioTheme }), 'sm')).toEqual({
      boxShadow: [ring('rgba(242, 242, 242, 0.06)')]
    })
  })

  it('renders Inter with 600 headings and shares the bundled Inter file with Voltage', () => {
    const theme = createLumenTheme('light', { definition: studioTheme, fonts: 'bundled' })
    const title = resolveLumenTextStyle(theme, 'title', 'ios')

    expect(title).toMatchObject({ fontFamily: 'Inter', fontWeight: '600' })
    expect(title.letterSpacing).toBeCloseTo(-0.02 * theme.fontSizes['2xl'])
    expect(resolveLumenTextStyle(theme, 'body', 'android')).not.toHaveProperty('fontFamily')
    expect(lumenThemeFontSources(studioTheme)).toEqual({ Inter: lumenThemeFonts.inter.source })
    expect(lumenThemeFontSources(voltageTheme, studioTheme)).toEqual({ Inter: lumenThemeFonts.inter.source })
  })
})

describe('Lumen Aura', () => {
  const glow = {
    light: {
      sm: [
        { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: 'rgba(76, 63, 217, 0.1)' },
        { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(23, 21, 40, 0.06)' }
      ],
      md: { offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: -8, color: 'rgba(76, 63, 217, 0.22)' },
      lg: { offsetX: 0, offsetY: 24, blurRadius: 56, spreadDistance: -16, color: 'rgba(76, 63, 217, 0.28)' }
    },
    dark: {
      sm: [
        { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: 'rgba(147, 145, 247, 0.22)' },
        { offsetX: 0, offsetY: 1, blurRadius: 0, color: 'rgba(255, 255, 255, 0.08)', inset: true }
      ],
      md: [
        { offsetX: 0, offsetY: 0, blurRadius: 24, spreadDistance: -6, color: 'rgba(147, 145, 247, 0.35)' },
        { offsetX: 0, offsetY: 12, blurRadius: 32, spreadDistance: -12, color: 'rgba(0, 0, 0, 0.6)' }
      ],
      lg: { offsetX: 0, offsetY: 0, blurRadius: 48, spreadDistance: -12, color: 'rgba(147, 145, 247, 0.4)' }
    }
  } as const

  it.each(['light', 'dark'] as const)('resolves Geist, glow depth and the %s brand gradient', scheme => {
    const theme = createLumenTheme(scheme, { definition: auraTheme, fonts: 'bundled' })

    expect(theme.colors).toEqual(auraTheme[scheme])
    expect(theme.radii).toMatchObject({ sm: 8, md: 12, lg: 20 })
    expect(theme.appearance).toMatchObject({
      borderWidth: 1,
      brandGradient: { angle: 135, stops: auraTheme.brandGradient[scheme] },
      controlBorderWidth: 1,
      controlShape: 'rounded',
      density: 'comfortable',
      elevation: 'glow',
      fontFamily: 'Geist',
      headingTracking: -0.03,
      headingWeight: 600,
      inkActions: false
    })
    expect(theme.appearance?.flatCards).toBeUndefined()
    expect(resolveLumenControlRadius(theme)).toBe(8)
    expect(resolveLumenControlPaddingVertical(theme)).toBe(theme.spacing.sm)
    expect(resolveLumenCardBorderColor(theme)).toBe(theme.colors.line)
  })

  it.each(['light', 'dark'] as const)('keeps brand-solid as the middle stop and the solid fallback in %s', scheme => {
    const theme = createLumenTheme(scheme, { definition: auraTheme })
    const stops = auraTheme.brandGradient[scheme]

    expect(stops).toHaveLength(3)
    expect(stops[1]).toBe(theme.colors.brandSolid)
    expect(theme.colors.brand).toBe(theme.colors.brandSolid)
    expect(resolveLumenButtonColors(theme.colors, 'primary', theme.appearance)).toEqual({
      backgroundColor: theme.colors.brandSolid,
      borderColor: theme.colors.brandSolid,
      color: theme.colors.onBrand
    })
  })

  it('pairs a white label in light with a dark label on the lighter dark-scheme gradient', () => {
    expect(auraTheme.light.onBrand).toBe('#FFFFFF')
    expect(auraTheme.dark.onBrand).toBe('#130F2E')
  })

  it('gives no other appearance a brand gradient', () => {
    const others = [
      createLumenTheme('light'),
      createLumenTheme('dark', { preset: 'glass' }),
      ...[classicTheme, luminousTheme, paperTheme, santi020kTheme, signalTheme, studioTheme, voltageTheme].flatMap(
        definition => [createLumenTheme('light', { definition }), createLumenTheme('dark', { definition })]
      )
    ]

    for (const theme of others) expect(theme.appearance).not.toHaveProperty('brandGradient')
  })

  it('keeps the solid fill when an application removes the gradient or passes an invalid one', () => {
    const removed = createLumenTheme('light', { definition: { ...auraTheme, brandGradient: null } })

    const oneStop = createLumenTheme('dark', {
      definition: { ...auraTheme, brandGradient: { angle: 90, light: ['#000000', '#FFFFFF'], dark: ['#FFFFFF'] } }
    })

    const badAngle = createLumenTheme('light', {
      definition: { ...auraTheme, brandGradient: { ...auraTheme.brandGradient, angle: Number.NaN } }
    })

    expect(removed.appearance).not.toHaveProperty('brandGradient')
    expect(removed.appearance?.elevation).toBe('glow')
    expect(oneStop.appearance).not.toHaveProperty('brandGradient')
    expect(badAngle.appearance).not.toHaveProperty('brandGradient')
    expect(
      createLumenTheme('light', {
        definition: { light: {}, dark: {}, brandGradient: { angle: 90, light: ['#112233', '#445566'], dark: [] } }
      }).appearance?.brandGradient
    ).toEqual({ angle: 90, stops: ['#112233', '#445566'] })
  })

  it('drops the gradient when application colors replace the brand fill or its label', () => {
    const gradient = { angle: 135, stops: auraTheme.brandGradient.light }
    const custom = { angle: 90, stops: ['#0A7F5A', '#0B5E8C'] }

    const brand = createLumenTheme('light', {
      colors: { brandSolid: '#0A7F5A' },
      definition: auraTheme,
      fonts: 'bundled'
    })
    const label = createLumenTheme('dark', { colors: { onBrand: '#000000' }, definition: auraTheme })

    expect(brand.colors.brandSolid).toBe('#0A7F5A')
    expect(brand.appearance).not.toHaveProperty('brandGradient')
    // The rest of the definition's look stays.
    expect(brand.appearance).toMatchObject({ elevation: 'glow', fontFamily: 'Geist' })
    expect(label.appearance).not.toHaveProperty('brandGradient')

    // Repeating the definition's own colors, in any case, or changing other roles keeps the gradient.
    const same = createLumenTheme('light', {
      colors: {
        brandSolid: auraTheme.light.brandSolid.toLowerCase(),
        onBrand: auraTheme.light.onBrand,
        accent: '#0A7F5A',
        brand: '#0A7F5A'
      },
      definition: auraTheme
    })

    expect(same.appearance?.brandGradient).toEqual(gradient)

    // A gradient the caller passes explicitly survives the recolor.
    const explicit = createLumenTheme('light', {
      appearance: { brandGradient: custom },
      colors: { brandSolid: '#0A7F5A' },
      definition: auraTheme
    })

    expect(explicit.appearance?.brandGradient).toEqual(custom)
  })

  it('lights each level with a brand hairline, light ambient shadows and a dark bloom', () => {
    const light = createLumenTheme('light', { definition: auraTheme })
    const dark = createLumenTheme('dark', { definition: auraTheme })

    expect(resolveLumenShadowStyle(light, 'sm')).toEqual({ boxShadow: glow.light.sm })
    expect(resolveLumenShadowStyle(light, 'md')).toEqual({ boxShadow: [...glow.light.sm, glow.light.md] })
    expect(resolveLumenShadowStyle(light, 'lg')).toEqual({
      boxShadow: [...glow.light.sm, glow.light.md, glow.light.lg]
    })
    expect(resolveLumenShadowStyle(dark, 'sm')).toEqual({ boxShadow: glow.dark.sm })
    expect(resolveLumenShadowStyle(dark, 'md')).toEqual({ boxShadow: [...glow.dark.sm, ...glow.dark.md] })
    expect(resolveLumenShadowStyle(dark, 'lg')).toEqual({
      boxShadow: [...glow.dark.sm, ...glow.dark.md, glow.dark.lg]
    })
  })

  it('gives overlays the large glow once instead of repeating the hairline', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = createLumenTheme(scheme, { definition: auraTheme })

      expect(resolveLumenOverlayShadowStyle(theme)).toEqual(resolveLumenShadowStyle(theme, 'lg'))
    }
  })

  it('renders Geist with 600 headings and bundles its variable font', () => {
    const theme = createLumenTheme('light', { definition: auraTheme, fonts: 'bundled' })
    const title = resolveLumenTextStyle(theme, 'title', 'ios')

    expect(title).toMatchObject({ fontFamily: 'Geist', fontWeight: '600' })
    expect(title.letterSpacing).toBeCloseTo(-0.03 * theme.fontSizes['2xl'])
    expect(resolveLumenTextStyle(theme, 'body', 'android')).not.toHaveProperty('fontFamily')
    expect(lumenThemeFonts.geist).toMatchObject({ family: 'Geist', file: 'Geist.ttf', weights: [100, 900] })
    expect(lumenThemeFontSources(auraTheme)).toEqual({ Geist: lumenThemeFonts.geist.source })
    expect(Object.keys(lumenThemeFontSources(auraTheme, studioTheme)).sort()).toEqual(['Geist', 'Inter'])
  })
})

describe('Mono', () => {
  it('uses a bundled monospace face, square cards and compact spacing', () => {
    expect(lumenThemeFontSources(monoTheme)).toEqual({ 'JetBrains Mono': lumenThemeFonts['jetbrains-mono'].source })
    expect(monoTheme).toMatchObject({ density: 'compact', flatCards: true, radii: { sm: 0, md: 0, lg: 0 } })
  })
})
