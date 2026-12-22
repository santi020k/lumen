import { describe, expect, test as it } from 'vitest'

import { hslTokenToFigmaColor } from './figma.js'
import { createThemePreset } from './theme.js'
import { createThemeBuilderTokens } from './theme-builder.js'
import {
  createLumenThemePack,
  exportLumenThemePackCss,
  exportLumenThemePackFigma,
  type LumenThemePackFigmaCollection,
  parseLumenThemePack,
  serializeLumenThemePack
} from './theme-pack.js'
import { importLumenThemePackFigma } from './theme-pack-figma-import.js'
import { exportLumenThemePackNative } from './theme-pack-native.js'
import { createLumenPalette, lumenPaletteToThemePack } from './theme-palette.js'

const gradientPack = () =>
  lumenPaletteToThemePack(
    'Aurora',
    createLumenPalette({ brand: '#7c3aed', brandGradient: { to: '#2563eb', angle: 135.25 } })
  )

const makePack = () =>
  createLumenThemePack({
    name: 'Design handoff',
    rootFontSize: 20,
    modes: {
      light: createThemePreset('default', { scheme: 'light' }),
      dark: createThemePreset('default', { scheme: 'dark' })
    }
  })

const variable = (collection: LumenThemePackFigmaCollection, name: string, mode = 'Light') => {
  const found = collection.modes.find(entry => entry.name === mode)?.variables.find(entry => entry.name === name)

  if (!found) throw new Error(`Missing fixture variable ${name}.`)

  return found
}

describe('paired Figma theme import', () => {
  it('preserves scaled page spacing in both schemes', () => {
    const pack = createLumenThemePack({
      name: 'Compact reading',
      rootFontSize: 16,
      modes: {
        light: createThemeBuilderTokens({ scheme: 'light', spacingScale: 0.5 }).tokens,
        dark: createThemeBuilderTokens({ scheme: 'dark', spacingScale: 1.5 }).tokens
      }
    })
    const collection = exportLumenThemePackFigma(pack)

    expect(variable(collection, 'appearance/ui/space/4xl')).toMatchObject({ type: 'FLOAT', value: 32 })
    expect(variable(collection, 'appearance/ui/space/5xl', 'Dark')).toMatchObject({ type: 'FLOAT', value: 144 })
    expect(importLumenThemePackFigma(collection)).toEqual(pack)
  })

  it('round trips a fitted gradient with independent editable stop and angle variables', () => {
    const pack = gradientPack()
    const collection = exportLumenThemePackFigma(pack)
    const angle = variable(collection, 'appearance/brand-fill/angle', 'Dark')
    const middle = variable(collection, 'color/brand-fill/mid', 'Dark')

    expect(variable(collection, 'color/brand-fill/start').cssValue).toBe(`hsl(${pack.brandGradient?.light.stops[0]})`)
    expect(variable(collection, 'color/brand-fill/end').cssValue).toBe(`hsl(${pack.brandGradient?.light.stops[2]})`)
    expect(angle).toMatchObject({ type: 'FLOAT', value: 135.25, cssValue: '135.25deg' })
    expect(importLumenThemePackFigma(JSON.parse(JSON.stringify(collection)))).toEqual(pack)

    if (angle.type !== 'FLOAT' || middle.type !== 'COLOR') throw new Error('Expected editable gradient values.')

    angle.value = 90
    middle.value = { r: 1, g: 0, b: 0, a: 1 }
    const edited = importLumenThemePackFigma(collection)

    expect(edited.brandGradient?.light).toEqual(pack.brandGradient?.light)
    expect(edited.brandGradient?.dark.angle).toBe(90)
    expect(edited.brandGradient?.dark.stops[1]).toBe('0 100% 50%')
    expect(edited.modes).toEqual(pack.modes)
    expect(exportLumenThemePackCss(edited)).toContain('linear-gradient(90deg,')
    expect(exportLumenThemePackNative(edited, 'react-native').source).toContain('"#ff0000"')
    expect(exportLumenThemePackNative(edited, 'swiftui').source).toContain('LumenBrandGradient(angle: 90,')
    expect(exportLumenThemePackNative(edited, 'compose').source).toContain('LumenBrandGradient(angle = 90f,')
  })

  it('rejects partial or translucent stops and invalid gradient metadata on import', () => {
    const collection = exportLumenThemePackFigma(gradientPack())
    const start = variable(collection, 'color/brand-fill/start')
    const angle = variable(collection, 'appearance/brand-fill/angle')

    if (start.type !== 'COLOR' || angle.type !== 'FLOAT') throw new Error('Expected editable gradient values.')

    start.value.a = 0.5
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    start.value.a = 1
    angle.value = Number.POSITIVE_INFINITY
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    angle.value = 360
    angle.cssValue = '361deg'
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    angle.cssValue = `${'0'.repeat(100_000)}deg`
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    angle.cssValue = '0deg'

    const modes = collection.modes.map(mode => ({
      ...mode,
      variables: mode.variables.filter(entry => entry !== start)
    }))

    expect(() => importLumenThemePackFigma({ ...collection, modes })).toThrow(TypeError)
  })

  it('retains selected typography and flat elevation through JSON and paired Figma round trips', () => {
    const appearance = { preset: 'default', fontFamily: 'serif', elevation: 'flat' }
    const pack = createLumenThemePack({
      name: 'Editorial workspace',
      modes: {
        light: createThemeBuilderTokens({ ...appearance, scheme: 'light' }).tokens,
        dark: createThemeBuilderTokens({ ...appearance, scheme: 'dark' }).tokens
      }
    })
    const decoded: unknown = JSON.parse(serializeLumenThemePack(pack))
    const restored = importLumenThemePackFigma(exportLumenThemePackFigma(parseLumenThemePack(decoded)))

    expect(restored).toEqual(pack)

    for (const scheme of ['light', 'dark'] as const) {
      expect(restored.modes[scheme]).toMatchObject({
        'ui-font': 'ui-serif, Georgia, serif',
        'ui-shadow-sm': 'none',
        'ui-shadow-md': 'none',
        'ui-shadow-lg': 'none'
      })

      for (const target of ['react-native', 'swiftui', 'compose'] as const) {
        expect(exportLumenThemePackNative(restored, target).unsupportedTokens).toEqual(
          expect.arrayContaining([
            { scheme, token: 'ui-font' },
            { scheme, token: 'ui-shadow-sm' },
            { scheme, token: 'ui-shadow-md' },
            { scheme, token: 'ui-shadow-lg' }
          ])
        )
      }
    }
  })

  it.each(['default', 'glass'] as const)(
    'round trips both %s modes, original units, CSS effects and the root size',
    preset => {
      const pack = createLumenThemePack({
        name: preset,
        rootFontSize: 20,
        modes: {
          light: createThemePreset(preset, { scheme: 'light' }),
          dark: createThemePreset(preset, { scheme: 'dark' })
        }
      })
      const decoded: unknown = JSON.parse(JSON.stringify(exportLumenThemePackFigma(pack)))

      expect(importLumenThemePackFigma(decoded)).toEqual(pack)
    }
  )

  it('propagates a changed FLOAT into CSS and all native outputs instead of restoring stale rem metadata', () => {
    const collection = exportLumenThemePackFigma(makePack())
    const radius = variable(collection, 'appearance/ui/radius')

    if (radius.type !== 'FLOAT') throw new Error('Expected numeric fixture radius.')

    radius.value = 24
    const imported = importLumenThemePackFigma(collection)

    expect(imported.modes.light['ui-radius']).toBe('24px')
    expect(imported.modes.dark['ui-radius']).toBe(makePack().modes.dark['ui-radius'])
    expect(exportLumenThemePackCss(imported)).toContain('--ui-radius: 24px;')
    expect(exportLumenThemePackNative(imported, 'react-native').source).toContain('"md":24')
    expect(exportLumenThemePackNative(imported, 'swiftui').source).toContain('md: 24')
    expect(exportLumenThemePackNative(imported, 'compose').source).toContain('md = 24f')
  })

  it('uses edited design colors including alpha, and edited STRING values', () => {
    const collection = exportLumenThemePackFigma(makePack())
    const brand = variable(collection, 'color/brand', 'Dark')
    const font = variable(collection, 'appearance/ui/font')

    if (brand.type !== 'COLOR' || font.type !== 'STRING') throw new Error('Expected fixture color and font.')

    brand.value = { r: 1, g: 0, b: 0, a: 0.25 }
    font.value = 'Georgia, serif'
    const imported = importLumenThemePackFigma(collection)

    expect(imported.modes.dark.brand).toBe('0 100% 50% / 0.25')
    expect(imported.modes.light['ui-font']).toBe('Georgia, serif')
  })

  it.each([0, 1, 1e-8])('handles achromatic colors and small alpha (%s)', alpha => {
    const collection = exportLumenThemePackFigma(makePack())
    const brand = variable(collection, 'color/brand')

    if (brand.type !== 'COLOR') throw new Error('Expected fixture color.')

    brand.value = { r: 1, g: 1, b: 1, a: alpha }
    const imported = importLumenThemePackFigma(collection)

    expect(hslTokenToFigmaColor(imported.modes.light.brand ?? '')).toEqual(brand.value)
  })

  it('accepts an explicit name/root size when a design adapter omits collection metadata', () => {
    const { modes } = exportLumenThemePackFigma(makePack())
    expect(importLumenThemePackFigma({ modes }, { name: 'Reviewed', rootFontSize: 20 })).toMatchObject({
      name: 'Reviewed',
      rootFontSize: 20
    })
  })

  it.each([null, {}, { modes: [] }, { modes: Array.from({ length: 10_000 }, () => ({})) }])(
    'rejects malformed or excessive mode input (%#)',
    input => {
      expect(() => importLumenThemePackFigma(input)).toThrow(TypeError)
    }
  )

  it('rejects duplicate modes, variables, unknown names and missing metadata', () => {
    const collection = exportLumenThemePackFigma(makePack())
    const light = collection.modes.find(mode => mode.name === 'Light')

    if (!light) throw new Error('Expected fixture light mode.')

    expect(() => importLumenThemePackFigma({ ...collection, modes: [light, light] })).toThrow(TypeError)
    const brand = variable(collection, 'color/brand')
    light.variables.push(brand)
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    light.variables.pop()
    brand.name = 'color/unknown'
    expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    expect(() => importLumenThemePackFigma({ modes: collection.modes })).toThrow(TypeError)
  })

  it('rejects changed variable types across modes and unsafe edited CSS', () => {
    const collection = exportLumenThemePackFigma(makePack())
    const radius = variable(collection, 'appearance/ui/radius')
    const changedType = { ...radius, type: 'STRING', value: '1rem' }
    const modes = collection.modes.map(mode => ({
      ...mode,
      variables: mode.variables.map(entry => (entry === radius ? changedType : entry))
    }))

    expect(() => importLumenThemePackFigma({ ...collection, modes })).toThrow('matching variable types')
    const font = variable(collection, 'appearance/ui/font')

    if (font.type !== 'STRING') throw new Error('Expected fixture font.')

    font.value = 'url(https://example.com/style)'
    expect(() => importLumenThemePackFigma(collection)).toThrow('Unsafe')
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, 1_000_001])(
    'rejects out-of-range edited dimensions (%s)',
    value => {
      const collection = exportLumenThemePackFigma(makePack())
      const radius = variable(collection, 'appearance/ui/radius')

      if (radius.type !== 'FLOAT') throw new Error('Expected fixture radius.')

      radius.value = value
      expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    }
  )

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -0.1, 1.1])(
    'rejects out-of-range edited color channels (%s)',
    channel => {
      const collection = exportLumenThemePackFigma(makePack())
      const brand = variable(collection, 'color/brand')

      if (brand.type !== 'COLOR') throw new Error('Expected fixture color.')

      brand.value.r = channel
      expect(() => importLumenThemePackFigma(collection)).toThrow(TypeError)
    }
  )
})
