import { describe, expect, test as it } from 'vitest'

import { getContrastRatio, lumenSemanticColorTokenNames } from './theme.js'
import { themeBuilderHexToHsl } from './theme-builder.js'
import { exportLumenThemePackFigma, parseLumenThemePack } from './theme-pack.js'
import { exportLumenThemePackNative } from './theme-pack-native.js'
import {
  auditLumenPalette,
  createLumenPalette,
  exportLumenPaletteCss,
  type LumenPaletteSeeds,
  lumenPaletteStarters,
  lumenPaletteToThemePack,
  parseLumenPalette,
  parseLumenPaletteSeeds
} from './theme-palette.js'

const schemes = ['light', 'dark'] as const
const saturation = (channels: string): number => Number(channels.split(' ')[1]?.replace('%', ''))
const hue = (channels: string): number => Number(channels.split(' ')[0])

const sweep: LumenPaletteSeeds[] = Array.from({ length: 12 }, (_, index) => index * 30).flatMap(degrees =>
  [0, 0.3, 1].flatMap(neutralTint =>
    (['brand', 'ink'] as const).map(actions => ({ brand: `${degrees} 72% 48%`, neutralTint, actions }))
  )
)

const extremes: LumenPaletteSeeds[] = [
  { brand: '#ffffff' },
  { brand: '#000000' },
  { brand: '#ffff00' },
  { brand: '#facc15', accent: '#0ea5e9' },
  { brand: '0 0% 50%', neutralTint: 1 },
  { brand: '210 100% 95%', accent: '330 100% 5%', neutralHue: 30 }
]

describe('palette generation', () => {
  it('generates every semantic color for both schemes as opaque channels', () => {
    const palette = createLumenPalette({ brand: '#0f766e' })

    for (const scheme of schemes) {
      expect(Object.keys(palette[scheme]).sort()).toEqual([...lumenSemanticColorTokenNames].sort())

      for (const value of Object.values(palette[scheme])) expect(value).toMatch(/^\d{1,3} \d{1,3}% \d{1,3}%$/u)
    }
  })

  it.each([...sweep, ...extremes])('keeps every audited pair readable for %o', seeds => {
    const audit = auditLumenPalette(createLumenPalette(seeds))

    expect(audit.light.findings).toEqual([])
    expect(audit.dark.findings).toEqual([])
    expect(audit.healthy).toBe(true)
  })

  it('reaches 7:1 for text and action labels when AAA contrast is requested', () => {
    const palette = createLumenPalette({ brand: '#2563eb', contrast: 'AAA' })

    for (const scheme of schemes) {
      const colors = palette[scheme]

      expect(getContrastRatio(colors.ink, colors.canvas)).toBeGreaterThanOrEqual(7)
      expect(getContrastRatio(colors['ink-muted'], colors.surface)).toBeGreaterThanOrEqual(7)
      expect(getContrastRatio(colors['on-brand'], colors['brand-solid'])).toBeGreaterThanOrEqual(7)
      expect(getContrastRatio(colors.brand, colors.canvas)).toBeGreaterThanOrEqual(7)
    }
  })

  it('keeps a readable deep brand seed exactly and labels it in white', () => {
    const { light } = createLumenPalette({ brand: '148 38% 27%' })

    expect(light['brand-solid']).toBe('148 38% 27%')
    expect(light['on-brand']).toBe('0 0% 100%')
  })

  it('keeps a bright brand fill bright by switching to a dark label', () => {
    const seed = themeBuilderHexToHsl('#facc15')
    const { light } = createLumenPalette({ brand: '#facc15' })

    expect(light['on-brand']).toBe(light.ink)
    expect(light['brand-solid']).toBe(seed?.value)
    expect(getContrastRatio(light['on-brand'], light['brand-solid'])).toBeGreaterThanOrEqual(4.5)
  })

  it('reads hex and channel seeds identically', () => {
    const channels = themeBuilderHexToHsl('#0f766e')?.value ?? ''

    expect(createLumenPalette({ brand: '#0f766e' })).toEqual(createLumenPalette({ brand: channels }))
    expect(createLumenPalette({ brand: '#0f766e' })).toEqual(createLumenPalette({ brand: '  #0F766E ' }))
  })

  it('drives monochrome actions from ink', () => {
    const palette = createLumenPalette({ brand: '#7c3aed', actions: 'ink' })

    for (const scheme of schemes) {
      const colors = palette[scheme]

      expect(colors.brand).toBe(colors.ink)
      expect(colors['brand-solid']).toBe(colors.ink)
      expect(colors.accent).toBe(colors.ink)
      expect(getContrastRatio(colors['on-brand'], colors['brand-solid'])).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('tints neutrals toward the requested hue and strength', () => {
    const grey = createLumenPalette({ brand: '#0f766e', neutralTint: 0 })
    const warm = createLumenPalette({ brand: '#0f766e', neutralHue: 40, neutralTint: 1 })

    for (const scheme of schemes) {
      for (const token of ['canvas', 'surface', 'surface-muted', 'surface-strong', 'line', 'ink'] as const) {
        expect(saturation(grey[scheme][token])).toBe(0)
        expect(hue(warm[scheme][token])).toBe(40)
        expect(saturation(warm[scheme][token])).toBeGreaterThan(0)
      }
    }
  })

  it('defaults the neutral hue to the brand hue and the accent to a rotated hue', () => {
    const { light } = createLumenPalette({ brand: '200 70% 40%' })

    expect(hue(light.canvas)).toBe(200)
    expect(hue(light.accent)).toBe(350)
  })

  it.each([
    [{ brand: 'red' }, /brand seed/u],
    [{ brand: '' }, /brand seed/u],
    [{ brand: 'hsl(200 50% 50%)' }, /brand seed/u],
    [{ brand: '361 10% 10%' }, /brand seed/u],
    [{ brand: '200 101% 10%' }, /brand seed/u],
    [{ brand: '#12345' }, /brand seed/u],
    [{ brand: '#0f766e', accent: '#zzzzzz' }, /accent seed/u],
    [{ brand: '#0f766e', neutralTint: 2 }, /neutralTint/u],
    [{ brand: '#0f766e', neutralTint: -0.1 }, /neutralTint/u],
    [{ brand: '#0f766e', neutralTint: Number.NaN }, /neutralTint/u],
    [{ brand: '#0f766e', neutralHue: Number.POSITIVE_INFINITY }, /neutralHue/u],
    [{ brand: '#0f766e', actions: 'outline' }, /actions/u],
    [{ brand: '#0f766e', contrast: 'A' }, /contrast/u]
  ])('rejects invalid seeds %o', (seeds, message) => {
    expect(() => parseLumenPaletteSeeds(seeds)).toThrow(message)
  })

  it('normalizes valid seeds to channel triplets and explicit defaults', () => {
    expect(parseLumenPaletteSeeds({ brand: '#0F766E', accent: '26 58% 36%', neutralHue: -320 })).toEqual({
      brand: themeBuilderHexToHsl('#0f766e')?.value,
      accent: '26 58% 36%',
      neutralHue: 40,
      neutralTint: 0.3,
      actions: 'brand',
      contrast: 'AA'
    })
  })

  it('rejects missing seeds and adversarial-length colors without scanning them', () => {
    expect(() => parseLumenPaletteSeeds(null)).toThrow(/palette seeds/u)
    expect(() => parseLumenPaletteSeeds(['#0f766e'])).toThrow(/palette seeds/u)

    const started = performance.now()

    expect(() => createLumenPalette({ brand: `${'1'.repeat(100_000)} 1% 1%` })).toThrow(/brand seed/u)
    expect(() => createLumenPalette({ brand: `#${'f'.repeat(100_000)}` })).toThrow(/brand seed/u)
    expect(performance.now() - started).toBeLessThan(200)
  })
})

describe('palette starters', () => {
  it('offers starting points for each retired color-only theme', () => {
    expect(Object.keys(lumenPaletteStarters)).toEqual(['field', 'clay', 'kinjar', 'studio'])
  })

  it.each(Object.entries(lumenPaletteStarters))('generates a readable %s palette', (_name, starter) => {
    const palette = createLumenPalette(starter.seeds)

    expect(auditLumenPalette(palette).healthy).toBe(true)
    expect(starter.label.length).toBeGreaterThan(0)
    expect(starter.description.length).toBeGreaterThan(0)
  })

  it('keeps the studio starter monochrome', () => {
    const { light, dark } = createLumenPalette(lumenPaletteStarters.studio.seeds)

    expect(light['brand-solid']).toBe(light.ink)
    expect(dark['brand-solid']).toBe(dark.ink)
    expect(saturation(light.canvas)).toBe(0)
  })
})

describe('palette export', () => {
  const palette = createLumenPalette(lumenPaletteStarters.clay.seeds)

  it('applies both schemes through one data-lumen-palette attribute', () => {
    const css = exportLumenPaletteCss('acme', palette)

    expect(css).toContain('[data-lumen-palette="acme"] {')
    expect(css).toContain(':where(:root, [data-theme="light"], [data-theme$="-light"], [data-lumen-scheme="light"]) {')
    expect(css).toContain('[data-lumen-scheme="dark"]) {')
    expect(css).toContain('--ui-on-danger: var(--on-danger);')
    expect(css).toContain(
      '@scope ([data-lumen-palette="acme"]) to ([data-lumen-palette]:not([data-lumen-palette="acme"]))'
    )
    expect(css).toContain(':scope, [data-theme], [data-lumen-scheme], [data-lumen-preset]')
    expect(css).not.toMatch(/@layer|--ui-font|--ui-radius|--ui-shadow|--chart-/u)

    for (const token of lumenSemanticColorTokenNames) {
      expect(css).toContain(`  --${token}: var(--_palette-acme-${token});`)
      expect(css).toContain(`  --_palette-acme-${token}: ${palette.light[token]};`)
      expect(css).toContain(`  --_palette-acme-${token}: ${palette.dark[token]};`)
    }
  })

  it.each(['Acme', '1acme', 'acme_co', 'acme"] body {', '', 'a'.repeat(49)])('rejects the palette name %j', name => {
    expect(() => exportLumenPaletteCss(name, palette)).toThrow(/Palette names/u)
  })

  it('rejects palettes with missing or unsafe color values', () => {
    const { canvas, ...withoutCanvas } = palette.light

    expect(canvas).toBeTruthy()
    expect(() => parseLumenPalette({ light: withoutCanvas, dark: palette.dark })).toThrow(/light\.canvas/u)
    expect(() => parseLumenPalette({ light: palette.light })).toThrow(/dark palette colors/u)
    expect(() => parseLumenPalette('palette')).toThrow(/light and dark/u)

    const unsafe = { light: { ...palette.light, ink: '0 0% 0%; } body { color: red' }, dark: palette.dark }

    expect(() => exportLumenPaletteCss('acme', unsafe)).toThrow(/light\.ink/u)
  })

  it('keeps only semantic colors from stored palettes', () => {
    const stored: unknown = JSON.parse(JSON.stringify({ ...palette, light: { ...palette.light, 'ui-radius': '1rem' } }))

    expect(parseLumenPalette(stored)).toEqual(palette)
  })

  it('converts to a colors-only theme pack that every native and Figma exporter accepts', () => {
    const pack = lumenPaletteToThemePack('Acme', palette, { rootFontSize: 18 })

    expect(parseLumenThemePack(pack)).toEqual(pack)
    expect(pack.rootFontSize).toBe(18)
    expect(pack.modes.light).toEqual(palette.light)
    expect(exportLumenThemePackFigma(pack).modes.map(mode => mode.name)).toEqual(['Light', 'Dark'])

    for (const target of ['react-native', 'swiftui', 'compose'] as const) {
      const native = exportLumenThemePackNative(pack, target)

      expect(native.unsupportedTokens).toEqual([])
      expect(native.source.length).toBeGreaterThan(0)
    }
  })
})
