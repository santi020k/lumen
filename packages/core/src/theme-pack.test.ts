import { describe, expect, test as it, test } from 'vitest'

import { createFigmaColorCollection } from './figma-color-variables.js'
import { createThemeFromHue, createThemePreset } from './theme.js'
import {
  createLumenReadingThemePack,
  createLumenThemePack,
  exportLumenThemePackCss,
  exportLumenThemePackFigma,
  parseLumenThemePack,
  serializeLumenThemePack,
  themePackDimensionToPixels
} from './theme-pack.js'
import { exportLumenThemePackNative } from './theme-pack-native.js'

const brandGradient = {
  light: { angle: 0, stops: ['0 100% 50%', '120 100% 50%', '240 100% 50%'] },
  dark: { angle: 135.25, stops: ['0 0% 100%', '0 0% 80%', '0 0% 0%'] }
} as const

const makePack = () =>
  createLumenThemePack({
    name: 'Harbor',
    rootFontSize: 20,
    modes: {
      light: {
        ...createThemeFromHue(215),
        'ui-radius-sm': '0.2rem',
        'ui-radius': '0.4rem',
        'ui-radius-lg': '1rem',
        'ui-space-lg': '1.5rem'
      },
      dark: {
        ...createThemeFromHue(215, { scheme: 'dark' }),
        'ui-radius-sm': '4px',
        'ui-radius': '8px',
        'ui-radius-lg': '20px'
      }
    }
  })

describe('portable theme packs', () => {
  it.each(['default', 'glass'] as const)(
    'round trips both actual %s preset modes including multiline CSS values',
    preset => {
      const modes = {
        light: createThemePreset(preset, { scheme: 'light' }),
        dark: createThemePreset(preset, { scheme: 'dark' })
      }
      const pack = createLumenThemePack({ name: preset, modes })
      const decoded: unknown = JSON.parse(serializeLumenThemePack(pack))

      expect(parseLumenThemePack(decoded).modes).toEqual(modes)
    }
  )

  it('round trips both modes, original token units and appearance without sharing mutable state', () => {
    const original = makePack()
    original.modes.light['ui-shadow-sm'] = ' \t0 1px 2px rgb(0 0 0 / 0.2)\n'
    const decoded: unknown = JSON.parse(serializeLumenThemePack(original))
    const restored = parseLumenThemePack(decoded)

    expect(restored).toEqual(original)
    restored.modes.light.brand = '0 0% 0%'
    expect(original.modes.light.brand).not.toBe('0 0% 0%')
    expect(restored.modes.dark['ui-radius-lg']).toBe('20px')
  })

  it.each([
    null,
    [],
    {},
    { schemaVersion: 2 },
    { ...makePack(), name: '' },
    { ...makePack(), rootFontSize: Number.POSITIVE_INFINITY },
    { ...makePack(), rootFontSize: 0 },
    { ...makePack(), modes: { light: {} } }
  ])('rejects malformed imported packs (%#)', input => {
    expect(() => parseLumenThemePack(input)).toThrow(TypeError)
  })

  it.each([
    'var(--external-color)',
    'Infinity 20% 30%',
    '20 101% 30%',
    '20 20% -1%',
    '20 20% 30% / 2',
    '20 20% 30% / 0.5 / 0.5',
    '0'.repeat(100_000)
  ])('rejects unresolved or malformed colors (%#)', brand => {
    const pack = makePack()
    pack.modes.light.brand = brand
    expect(() => parseLumenThemePack(pack)).toThrow(TypeError)
  })

  it.each([
    '0; color: red',
    'url(https://example.com/file)',
    'x\ncolor: red;',
    'a/*b*/',
    'x</style>',
    '"\\"',
    'x\u0000y'
  ])('rejects declaration injection and external resource values (%#)', value => {
    const pack = makePack()
    pack.modes.light['ui-font'] = value
    expect(() => exportLumenThemePackCss(pack)).toThrow(TypeError)
  })

  it('rejects unknown token keys and missing semantic roles', () => {
    const pack = makePack()
    pack.modes.light.unexpected = '1'
    expect(() => parseLumenThemePack(pack)).toThrow(TypeError)
    delete pack.modes.light.unexpected
    delete pack.modes.light.brand
    expect(() => parseLumenThemePack(pack)).toThrow('Missing light semantic color brand')
  })

  it('requires matching optional token names for both modes', () => {
    const pack = makePack()
    delete pack.modes.dark['ui-font']
    expect(() => parseLumenThemePack(pack)).toThrow('Both theme modes need matching token names')
  })

  it('exports scoped light and dark CSS without interpolating the pack name', () => {
    const pack = makePack()
    pack.name = 'A "special" theme'
    const css = exportLumenThemePackCss(pack)

    expect(css).toContain('[data-lumen-theme-pack="light"] { color-scheme: light; --ui-brand-fill: initial; }')
    expect(css).toContain('[data-lumen-theme-pack="dark"] { color-scheme: dark; --ui-brand-fill: initial; }')
    expect(css).not.toContain(pack.name)
    expect(css).toContain('--ui-radius-lg: 1rem;')
    expect(css).toContain('--ui-radius-lg: 20px;')
  })

  it('preserves separate brand gradients through JSON and emits only resolved CSS stops', () => {
    const pack = createLumenThemePack({ ...makePack(), brandGradient })
    const restored = parseLumenThemePack(JSON.parse(serializeLumenThemePack(pack)))

    expect(restored.brandGradient).toEqual(brandGradient)
    expect(pack.brandGradient?.dark.stops).not.toBe(brandGradient.dark.stops)
    const css = exportLumenThemePackCss(restored)

    expect(css).toContain(
      'color-scheme: light; --ui-brand-fill: linear-gradient(0deg, hsl(0 100% 50%), hsl(120 100% 50%), hsl(240 100% 50%));'
    )
    expect(css).toContain(
      'color-scheme: dark; --ui-brand-fill: linear-gradient(135.25deg, hsl(0 0% 100%), hsl(0 0% 80%), hsl(0 0% 0%));'
    )
  })

  it.each([
    null,
    'linear-gradient(red, blue)',
    { light: brandGradient.light },
    { ...brandGradient, light: { angle: -1, stops: brandGradient.light.stops } },
    { ...brandGradient, dark: { angle: 361, stops: brandGradient.dark.stops } },
    { ...brandGradient, dark: { angle: Number.NaN, stops: brandGradient.dark.stops } },
    { ...brandGradient, dark: { angle: '135', stops: brandGradient.dark.stops } },
    { ...brandGradient, light: { angle: 90, stops: ['red', 'blue'] } },
    { ...brandGradient, light: { angle: 90, stops: Array.from({ length: 100_000 }, () => '0 0% 0%') } }
  ])('rejects incomplete, malformed or oversized gradients (%#)', input => {
    expect(() => parseLumenThemePack({ ...makePack(), brandGradient: input })).toThrow(TypeError)
  })

  it.each([
    '361 50% 50%',
    '0 100% 100% / 0.4',
    '0 100% 100%); } body { color: red',
    'url(https://example.com)',
    'var(--brand)',
    '0'.repeat(100_000)
  ])('revalidates opaque gradient channels at every export boundary (%#)', stop => {
    const pack = createLumenThemePack({ ...makePack(), brandGradient })
    pack.brandGradient = { ...brandGradient, dark: { angle: 90, stops: ['0 0% 0%', stop, '0 0% 100%'] } }

    expect(() => exportLumenThemePackCss(pack)).toThrow(TypeError)
    expect(() => exportLumenThemePackFigma(pack)).toThrow(TypeError)
    expect(() => exportLumenThemePackNative(pack, 'swiftui')).toThrow(TypeError)
  })

  it('exports paired Figma colors and dimensions without changing the legacy color-only export', () => {
    const pack = makePack()
    const collection = exportLumenThemePackFigma(pack)

    expect(collection.modes.map(mode => mode.name)).toEqual(['Light', 'Dark'])
    expect(collection.modes[0]?.variables.find(variable => variable.name === 'appearance/ui/radius/lg')).toMatchObject({
      type: 'FLOAT',
      value: 20,
      cssValue: '1rem'
    })
    expect(collection.modes[0]?.variables.find(variable => variable.name === 'appearance/ui/space/lg')).toMatchObject({
      type: 'FLOAT',
      value: 30
    })
    expect(collection.modes[0]?.variables.find(variable => variable.name === 'appearance/ui/font')?.type).toBe('STRING')
    expect(collection.modes[0]?.variables.find(variable => variable.name === 'color/brand')?.type).toBe('COLOR')
    expect(
      new Set(createFigmaColorCollection(pack.modes.light).modes[0]?.variables.map(variable => variable.type))
    ).toEqual(new Set(['COLOR']))
  })

  it('never approximates unresolved or out-of-range dimensions', () => {
    expect(themePackDimensionToPixels('1.5rem', 20)).toBe(30)
    expect(themePackDimensionToPixels('0', 20)).toBe(0)
    for (const value of ['-1px', '50%', 'calc(1rem + 2px)', 'Infinity', '999999999999999999999999999999999999px'])
      expect(themePackDimensionToPixels(value, 20)).toBeNull()
  })

  it('keeps the Figma variable type stable across modes with different dimension representations', () => {
    const pack = makePack()
    pack.modes.dark['ui-radius-lg'] = 'calc(1rem + 1px)'
    const collection = exportLumenThemePackFigma(pack)
    expect(
      collection.modes.map(mode => mode.variables.find(variable => variable.name === 'appearance/ui/radius/lg')?.type)
    ).toEqual(['STRING', 'STRING'])
  })
})

describe('editable native theme output', () => {
  it('emits native gradients with the selected angle, both sets of stops and existing appearance settings', () => {
    const pack = createLumenThemePack({ ...makePack(), brandGradient })
    const react = exportLumenThemePackNative(pack, 'react-native').source
    const swift = exportLumenThemePackNative(pack, 'swiftui').source
    const compose = exportLumenThemePackNative(pack, 'compose').source

    expect(react).toContain(
      'appearance: { borderWidth: 1, brandGradient: { angle: 0, stops: ["#ff0000", "#00ff00", "#0000ff"] }'
    )
    expect(react).toContain('brandGradient: { angle: 135.25, stops: ["#ffffff", "#cccccc", "#000000"] }')
    expect(swift).toContain('private static let lightStops = [')
    expect(swift).toContain('Color(red: 1, green: 0, blue: 0, opacity: 1)')
    expect(compose).toContain('import com.santi020k.lumen.LumenBrandGradient')
    expect(compose).toContain('private val darkStops = listOf(')
    expect(compose).toContain('Color(red = 0.8f, green = 0.8f, blue = 0.8f, alpha = 1f)')

    for (const angle of [0, 135.25]) {
      expect(swift).toContain(`LumenBrandGradient(angle: ${angle}, light: lightStops, dark: darkStops)`)
      expect(compose).toContain(`LumenBrandGradient(angle = ${angle}f, light = lightStops, dark = darkStops)`)
    }
  })

  it('emits React Native paired theme options including exact spacing and borders', () => {
    const result = exportLumenThemePackNative(makePack(), 'react-native')
    expect(result.filename).toBe('lumen-theme.ts')
    expect(result.source).toContain("createLumenTheme('light'")
    expect(result.source).toContain("createLumenTheme('dark'")
    expect(result.source).toContain('"lg":30')
    expect(result.source).toContain('appearance: { borderWidth: 1 }')
    expect(result.unsupportedTokens).not.toContainEqual({ scheme: 'light', token: 'ui-space-lg' })
    expect(result.unsupportedTokens).toContainEqual({ scheme: 'light', token: 'ui-font' })
  })

  it('emits public SwiftUI and Compose paired palette/radius APIs and explicit unsupported mappings', () => {
    const swift = exportLumenThemePackNative(makePack(), 'swiftui')
    const compose = exportLumenThemePackNative(makePack(), 'compose')
    expect(swift.source).toContain('LumenThemeRadii(sm: 4, md: 8, lg: 20)')
    expect(swift.source).toContain('scheme: .dark')
    expect(compose.source).toContain('LumenThemeRadii(sm = 4f, md = 8f, lg = 20f)')
    expect(compose.source).toContain('LumenNamedTheme(light = lightColors, dark = darkColors')
    for (const result of [swift, compose]) {
      expect(result.unsupportedTokens).toContainEqual({ scheme: 'light', token: 'ui-space-lg' })
      expect(result.unsupportedTokens).toContainEqual({ scheme: 'light', token: 'ui-border-width' })
      expect(result.unsupportedTokens).not.toContainEqual({ scheme: 'light', token: 'ui-radius-lg' })
    }
  })

  it('reports incomplete native radii instead of inventing a missing dimension', () => {
    const pack = makePack()
    pack.modes.light['ui-radius'] = 'calc(1rem + 1px)'
    const result = exportLumenThemePackNative(pack, 'swiftui')
    expect(result.unsupportedTokens).toContainEqual({ scheme: 'light', token: 'ui-radius' })
    expect(result.unsupportedTokens).toContainEqual({ scheme: 'light', token: 'ui-radius-sm' })
    expect(result.source).not.toContain('calc(')
  })
})

test('exports the Dots palette, type and corners for both schemes', () => {
  const pack = createLumenReadingThemePack('dots')
  expect(pack.modes.light['brand-solid']).toBe('22 96% 38%')
  expect(pack.modes.dark['brand-solid']).toBe('26 100% 60%')
  for (const mode of exportLumenThemePackFigma(pack).modes) {
    expect(mode.textStyles[0]?.fontFamily).toBe('Geist')
    expect(mode.variables.find(variable => variable.name === 'appearance/ui/radius')?.value).toBe(14)
    expect(mode.paintStyles).toEqual([])
  }
})

test('exports Aura paint stops, scheme-specific glow layers and text roles beside the variables', () => {
  const collection = exportLumenThemePackFigma(createLumenReadingThemePack('aura'))
  for (const mode of collection.modes) {
    expect(mode.paintStyles[0]?.angle).toBe(135)
    expect(mode.paintStyles[0]?.gradientStops.map(stop => stop.position)).toEqual([0, 0.5, 1])
    for (const stop of mode.paintStyles[0]?.gradientStops ?? []) {
      expect(mode.variables.find(variable => variable.name === stop.variable)?.value).toEqual(stop.color)
    }
    expect(mode.textStyles).toHaveLength(11)
    expect(mode.textStyles[0]).toMatchObject({
      name: 'text/display',
      fontSize: 36,
      maxFontSize: 64,
      fontFamily: 'Geist'
    })
    expect(mode.effectStyles[1]?.effects[2]?.color.a).toBe(mode.name === 'Dark' ? 0.35 : 0.22)
  }
})

test('preserves square corners and scales type from the pack root size without inventing a paint', () => {
  const pack = createLumenReadingThemePack('mono')
  pack.rootFontSize = 20
  const light = exportLumenThemePackFigma(pack).modes[0]
  expect(light?.paintStyles).toEqual([])
  expect(light?.variables.find(variable => variable.name === 'appearance/ui/space/lg')?.value).toBe(20)
  expect(light?.variables.find(variable => variable.name === 'appearance/ui/radius')?.value).toBe(0)
  expect(light?.textStyles.find(style => style.name === 'text/body')).toMatchObject({
    fontSize: 20,
    fontFamily: 'JetBrains Mono',
    lineHeight: { unit: 'PERCENT', value: 160 }
  })
})
