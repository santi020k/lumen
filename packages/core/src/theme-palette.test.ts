import { describe, expect, test as it } from 'vitest'

import { getContrastRatio, lumenSemanticColorTokenNames } from './theme.js'
import { themeBuilderHexToHsl } from './theme-builder.js'
import { exportLumenThemePackFigma, parseLumenThemePack } from './theme-pack.js'
import { exportLumenThemePackNative } from './theme-pack-native.js'
import {
  auditLumenPalette,
  createLumenPalette,
  exportLumenPaletteCss,
  type LumenPalette,
  type LumenPaletteGradient,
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

// Independent of the generator: HSL channels to sRGB, Oklab mixing and WCAG contrast, as the named-theme script does.
type Triple = readonly [number, number, number]

const rgbOf = (channels: string): Triple => {
  const [h = 0, s = 0, l = 0] = channels.replaceAll('%', '').split(' ').map(Number)
  const amplitude = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (offset: number) => {
    const angle = (offset + h / 30) % 12

    return l / 100 - amplitude * Math.max(-1, Math.min(angle - 3, 9 - angle, 1))
  }

  return [channel(0), channel(8), channel(4)]
}

const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const encoded = (value: number) =>
  Math.min(1, Math.max(0, value <= 0.0031308 ? 12.92 * value : 1.055 * Math.max(value, 0) ** (1 / 2.4) - 0.055))
const luminanceOf = (rgb: Triple) => 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])

const ratioOf = (first: Triple, second: Triple) => {
  const [one, two] = [luminanceOf(first), luminanceOf(second)]

  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
}

const interpolate = (from: Triple, to: Triple, amount: number): Triple => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount
]

const oklab = (rgb: Triple): Triple => {
  const [r, g, b] = [linear(rgb[0]), linear(rgb[1]), linear(rgb[2])]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ]
}

const fromOklabTriple = ([lightness, a, b]: Triple): Triple => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

  return [
    encoded(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    encoded(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    encoded(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ]
}

/** The lowest label contrast every 2% of each segment, in Oklab and sRGB: finer than the generator samples. */
const lowestGradientRatio = (gradient: LumenPaletteGradient, label: string): number => {
  const stops = gradient.stops.map(rgbOf)
  const text = rgbOf(label)
  let lowest = Number.POSITIVE_INFINITY

  for (const [index, start] of stops.slice(0, -1).entries()) {
    const end = stops[index + 1] ?? start

    for (const amount of Array.from({ length: 51 }, (_, step) => step / 50)) {
      const inOklab = fromOklabTriple(interpolate(oklab(start), oklab(end), amount))

      lowest = Math.min(lowest, ratioOf(inOklab, text), ratioOf(interpolate(start, end, amount), text))
    }
  }

  return lowest
}

const fingerprint = (colors: LumenPalette['light']): string =>
  lumenSemanticColorTokenNames.map(token => colors[token]).join(', ')

// Starter output recorded before brand gradients existed. A palette without a gradient must not move.
const recordedStarters: Record<keyof typeof lumenPaletteStarters, Record<(typeof schemes)[number], string>> = {
  field: {
    light:
      '104 20% 97%, 104 30% 99%, 104 15% 94%, 104 13% 88%, 104 7% 80%, 104 13% 12%, 104 8% 32%, 104 6% 41%, 148 38% 27%, 148 38% 27%, 148 38% 94%, 0 0% 100%, 26 58% 36%, 152 62% 30%, 32 85% 34%, 3 72% 44%, 0 0% 100%',
    dark: '104 11% 8%, 104 10% 11%, 104 8% 15%, 104 7% 21%, 104 6% 30%, 104 10% 95%, 104 7% 78%, 104 5% 66%, 148 38% 68%, 148 38% 62%, 148 38% 18%, 148 38% 10%, 26 58% 70%, 150 50% 58%, 38 88% 60%, 4 85% 70%, 104 11% 8%'
  },
  clay: {
    light:
      '40 18% 97%, 40 27% 99%, 40 14% 94%, 40 11% 88%, 40 6% 80%, 40 11% 12%, 40 7% 32%, 40 5% 42%, 19 74% 38%, 19 74% 38%, 19 70% 94%, 0 0% 100%, 38 80% 31%, 152 62% 30%, 32 85% 34%, 3 72% 44%, 0 0% 100%',
    dark: '40 10% 8%, 40 9% 11%, 40 7% 15%, 40 6% 21%, 40 5% 30%, 40 9% 95%, 40 6% 78%, 40 5% 66%, 19 74% 68%, 19 74% 62%, 19 45% 18%, 19 40% 10%, 38 80% 70%, 150 50% 58%, 38 88% 60%, 4 85% 70%, 40 10% 8%'
  },
  kinjar: {
    light:
      '40 24% 97%, 40 36% 99%, 40 18% 94%, 40 15% 88%, 40 8% 80%, 40 15% 12%, 40 10% 32%, 40 7% 41%, 166 82% 25%, 166 82% 25%, 166 70% 94%, 0 0% 100%, 34 92% 31%, 152 62% 30%, 32 85% 34%, 3 72% 44%, 0 0% 100%',
    dark: '40 13% 8%, 40 12% 11%, 40 10% 15%, 40 8% 21%, 40 7% 30%, 40 12% 95%, 40 8% 78%, 40 6% 66%, 166 82% 68%, 166 82% 62%, 166 45% 18%, 166 40% 10%, 34 80% 70%, 150 50% 58%, 38 88% 60%, 4 85% 70%, 40 13% 8%'
  },
  studio: {
    light:
      '0 0% 97%, 0 0% 99%, 0 0% 94%, 0 0% 88%, 0 0% 80%, 0 0% 12%, 0 0% 32%, 0 0% 42%, 0 0% 12%, 0 0% 12%, 0 0% 92%, 0 0% 99%, 0 0% 12%, 152 62% 30%, 32 85% 34%, 3 72% 44%, 0 0% 100%',
    dark: '0 0% 8%, 0 0% 11%, 0 0% 15%, 0 0% 21%, 0 0% 30%, 0 0% 95%, 0 0% 78%, 0 0% 66%, 0 0% 95%, 0 0% 95%, 0 0% 18%, 0 0% 8%, 0 0% 95%, 150 50% 58%, 38 88% 60%, 4 85% 70%, 0 0% 8%'
  }
}

const gradientSweep: LumenPaletteSeeds[] = Array.from({ length: 12 }, (_, index) => index * 30).flatMap(degrees =>
  (['AA', 'AAA'] as const).flatMap(contrast => [
    { brand: `${degrees} 72% 48%`, contrast, brandGradient: { to: `${(degrees + 120) % 360} 80% 55%` } },
    {
      brand: `${degrees} 90% 70%`,
      contrast,
      brandGradient: { to: `${(degrees + 200) % 360} 90% 30%`, via: '0 0% 50%' }
    }
  ])
)

const gradientExtremes: LumenPaletteSeeds[] = [
  { brand: '#ffffff', brandGradient: { to: '#000000' } },
  { brand: '#000000', brandGradient: { to: '#ffffff', via: '#ffff00' } },
  { brand: '#facc15', brandGradient: { to: '#1e3a8a' } },
  { brand: '#1e3a8a', brandGradient: { to: '#facc15' } },
  { brand: '#ff0000', brandGradient: { to: '#00ff00', via: '#0000ff', angle: 0 } },
  { brand: '0 0% 50%', neutralTint: 1, brandGradient: { to: '180 100% 50%', angle: 360 } },
  // Saturated green-to-magenta pairs dip between the generator's former quarter samples.
  { brand: '#0cac25', brandGradient: { to: '#ec2cdb' } },
  { brand: '#0de579', brandGradient: { to: '#6ed3c1', via: '#e65318' } },
  { brand: '#0cac25', contrast: 'AAA', brandGradient: { to: '#ec2cdb' } }
]

describe('brand gradients', () => {
  const aura: LumenPaletteSeeds = { brand: '#7c3aed', brandGradient: { to: '#2563eb' } }

  it.each(['field', 'clay', 'kinjar', 'studio'] as const)('leaves the %s starter exactly as it was', name => {
    const palette = createLumenPalette(lumenPaletteStarters[name].seeds)
    const recorded = recordedStarters[name]

    expect('gradient' in palette).toBe(false)
    expect(fingerprint(palette.light)).toBe(recorded.light)
    expect(fingerprint(palette.dark)).toBe(recorded.dark)
  })

  it.each(Object.entries(lumenPaletteStarters).filter(([, starter]) => !('actions' in starter.seeds)))(
    'keeps the 17 %s colors identical when a gradient is added',
    (_name, starter) => {
      const plain = createLumenPalette(starter.seeds)
      const graded = createLumenPalette({ ...starter.seeds, brandGradient: { to: '#2563eb', via: '#db2777' } })

      expect(graded.light).toEqual(plain.light)
      expect(graded.dark).toEqual(plain.dark)
      expect(graded.gradient).toBeDefined()
    }
  )

  it('returns three opaque stops per scheme that start at brand-solid', () => {
    const palette = createLumenPalette(aura)

    for (const scheme of schemes) {
      const gradient = palette.gradient?.[scheme]

      expect(gradient?.angle).toBe(135)
      expect(gradient?.stops).toHaveLength(3)

      for (const stop of gradient?.stops ?? []) expect(stop).toMatch(/^\d{1,3} \d{1,3}% \d{1,3}%$/u)

      expect(gradient?.stops[0]).toBe(palette[scheme]['brand-solid'])
    }
  })

  it.each([...gradientSweep, ...gradientExtremes])('keeps on-brand readable at every gradient sample for %o', seeds => {
    const palette = createLumenPalette(seeds)
    const minimum = seeds.contrast === 'AAA' ? 7 : 4.5

    for (const scheme of schemes) {
      const gradient = palette.gradient?.[scheme]

      if (!gradient) throw new Error('Expected a gradient.')

      expect(lowestGradientRatio(gradient, palette[scheme]['on-brand'])).toBeGreaterThanOrEqual(minimum)
    }

    expect(auditLumenPalette(palette).healthy).toBe(true)
  })

  it('uses the Oklab midpoint without via and respects via when given', () => {
    const midpoint = createLumenPalette({ brand: '#1e40af', brandGradient: { to: '#9d174d' } })
    const light = midpoint.gradient?.light.stops ?? ['', '', '']
    const [start, middle, end] = light.map(rgbOf)

    if (!start || !middle || !end) throw new Error('Expected three stops.')

    const expected = fromOklabTriple(interpolate(oklab(start), oklab(end), 0.5))

    // Stops are whole HSL channels, so the midpoint lands within one rounding step.
    for (const [index, channel] of middle.entries())
      expect(Math.abs(channel - (expected[index] ?? 0))).toBeLessThan(0.02)

    const via = createLumenPalette({ brand: '#1e40af', brandGradient: { to: '#9d174d', via: '#047857' } })

    expect(hue(via.gradient?.light.stops[1] ?? '')).toBe(hue(parseLumenPaletteSeeds({ brand: '#047857' }).brand))
    expect(via.gradient?.light.stops[1]).not.toBe(light[1])
  })

  it('lightens dark-scheme stops under the dark label', () => {
    const { dark, gradient } = createLumenPalette({ brand: '#1e3a8a', brandGradient: { to: '#581c87' } })
    const lightness = (channels: string): number => Number(channels.split(' ')[2]?.replace('%', ''))

    expect(lightness(dark['on-brand'])).toBeLessThanOrEqual(10)

    for (const stop of gradient?.dark.stops ?? []) {
      expect(lightness(stop)).toBeGreaterThanOrEqual(62)
      expect(getContrastRatio(dark['on-brand'], stop)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('defaults the angle to 135 and keeps a valid angle', () => {
    expect(parseLumenPaletteSeeds({ brand: '#7c3aed', brandGradient: { to: '#2563eb' } }).brandGradient).toEqual({
      to: themeBuilderHexToHsl('#2563eb')?.value,
      angle: 135
    })
    expect(
      parseLumenPaletteSeeds({ brand: '#7c3aed', brandGradient: { to: '#2563eb', via: '#db2777', angle: 0 } })
        .brandGradient
    ).toEqual({ to: themeBuilderHexToHsl('#2563eb')?.value, via: themeBuilderHexToHsl('#db2777')?.value, angle: 0 })
    expect(createLumenPalette({ ...aura, brandGradient: { to: '#2563eb', angle: 90.125 } }).gradient?.dark.angle).toBe(
      90.13
    )
  })

  it.each([
    [{ brand: '#7c3aed', brandGradient: { to: '#2563eb', angle: -1 } }, /brandGradient\.angle/u],
    [{ brand: '#7c3aed', brandGradient: { to: '#2563eb', angle: 361 } }, /brandGradient\.angle/u],
    [{ brand: '#7c3aed', brandGradient: { to: '#2563eb', angle: Number.NaN } }, /brandGradient\.angle/u],
    [{ brand: '#7c3aed', brandGradient: { to: '#2563eb', angle: '45' } }, /brandGradient\.angle/u],
    [{ brand: '#7c3aed', brandGradient: { to: 'blue' } }, /brandGradient\.to seed/u],
    [{ brand: '#7c3aed', brandGradient: {} }, /brandGradient\.to seed/u],
    [{ brand: '#7c3aed', brandGradient: { to: '#2563eb', via: '#xyz' } }, /brandGradient\.via seed/u],
    [{ brand: '#7c3aed', brandGradient: '#2563eb' }, /brandGradient as an object/u],
    [{ brand: '#7c3aed', brandGradient: null }, /brandGradient as an object/u],
    [{ brand: '#7c3aed', brandGradient: ['#2563eb'] }, /brandGradient as an object/u]
  ])('rejects invalid gradient seeds %o', (seeds, message) => {
    expect(() => parseLumenPaletteSeeds(seeds)).toThrow(message)
  })

  it('refuses a gradient on monochrome ink actions with a TypeError', () => {
    const seeds = { brand: '#7c3aed', actions: 'ink', brandGradient: { to: '#2563eb' } } as const

    expect(() => createLumenPalette(seeds)).toThrow(TypeError)
    expect(() => parseLumenPaletteSeeds(seeds)).toThrow(/brandGradient needs actions: "brand"/u)
  })

  it('round-trips a gradient palette through JSON and keeps only known fields', () => {
    const palette = createLumenPalette(aura)
    const gradient = palette.gradient

    if (!gradient) throw new Error('Expected a gradient.')

    const stored: unknown = JSON.parse(
      JSON.stringify({
        ...palette,
        light: { ...palette.light, 'ui-radius': '1rem' },
        gradient: { ...gradient, light: { ...gradient.light, hover: 'none' }, extra: true },
        extra: 'dropped'
      })
    )

    expect(parseLumenPalette(stored)).toEqual(palette)
    expect(parseLumenPalette(JSON.parse(JSON.stringify(palette)))).toEqual(palette)
  })

  it.each([
    [{ gradient: 'none' }, /palette gradient/u],
    [{ gradient: { light: { angle: 135, stops: ['0 0% 0%', '0 0% 0%', '0 0% 0%'] } } }, /dark brand gradient/u],
    [{ gradient: { light: { angle: 135, stops: ['0 0% 0%', '0 0% 0%'] }, dark: {} } }, /three light brand gradient/u],
    [{ gradient: { light: { stops: ['0 0% 0%', '0 0% 0%', '0 0% 0%'] }, dark: {} } }, /gradient\.light\.angle/u],
    [
      { gradient: { light: { angle: 135, stops: ['0 0% 0%', 'red', '0 0% 0%'] }, dark: {} } },
      /gradient\.light\.stops\.1/u
    ],
    [
      { gradient: { light: { angle: 135, stops: ['0 0% 0%', '0 0% 0%); } body { x: y', '0 0% 0%'] }, dark: {} } },
      /gradient\.light\.stops\.1/u
    ]
  ])('rejects an invalid stored gradient %o', (gradient, message) => {
    const palette = createLumenPalette(aura)

    expect(() => parseLumenPalette({ light: palette.light, dark: palette.dark, ...gradient })).toThrow(message)
  })

  it('rejects adversarial-length gradient input without scanning it', () => {
    const palette = createLumenPalette(aura)
    const long = `${'1'.repeat(100_000)} 1% 1%`
    const started = performance.now()

    expect(() => parseLumenPaletteSeeds({ brand: '#7c3aed', brandGradient: { to: long } })).toThrow(
      /brandGradient\.to/u
    )
    expect(() =>
      parseLumenPaletteSeeds({ brand: '#7c3aed', brandGradient: { to: '#2563eb', via: `#${'f'.repeat(100_000)}` } })
    ).toThrow(/brandGradient\.via/u)
    expect(() =>
      parseLumenPalette({
        light: palette.light,
        dark: palette.dark,
        gradient: { light: { angle: 135, stops: [long, long, long] }, dark: { angle: 135, stops: [long, long, long] } }
      })
    ).toThrow(/gradient\.light\.stops\.0/u)
    expect(() =>
      parseLumenPalette({
        light: palette.light,
        dark: palette.dark,
        gradient: { light: { angle: 135, stops: Array.from({ length: 100_000 }, () => '0 0% 0%') }, dark: {} }
      })
    ).toThrow(/three light brand gradient/u)
    expect(performance.now() - started).toBeLessThan(200)
  })

  it('exports the gradient as a private fill applied through --ui-brand-fill', () => {
    const palette = createLumenPalette(aura)
    const css = exportLumenPaletteCss('acme', palette)
    const stops = (scheme: (typeof schemes)[number]) =>
      (palette.gradient?.[scheme].stops ?? []).map(stop => `hsl(${stop})`).join(', ')

    expect(css).toContain(`  --_palette-acme-fill: linear-gradient(135deg, ${stops('light')});`)
    expect(css).toContain(`  --_palette-acme-fill: linear-gradient(135deg, ${stops('dark')});`)
    expect(css).not.toContain('in oklab')
    expect(css.match(/ {2}--ui-brand-fill: var\(--_palette-acme-fill\);/gu)).toHaveLength(2)
    expect(css).not.toMatch(/@layer|--ui-font|--ui-radius|--ui-shadow|--chart-|--ui-brand-fill-hover/u)

    const [lightBlock = '', darkBlock = ''] = css.split('\n\n').slice(1, 3)

    expect(lightBlock).toContain(stops('light'))
    expect(darkBlock).toContain(stops('dark'))
  })

  it('resets --ui-brand-fill for a palette without a gradient so a theme gradient never shows under it', () => {
    const css = exportLumenPaletteCss('acme', createLumenPalette(lumenPaletteStarters.clay.seeds))

    expect(css.match(/ {2}--ui-brand-fill: initial;/gu)).toHaveLength(2)
    expect(css).not.toContain('--_palette-acme-fill')
  })

  it('keeps the fitted gradient in theme packs alongside both solid palettes', () => {
    const palette = createLumenPalette(aura)
    const pack = lumenPaletteToThemePack('Acme', palette)

    expect(parseLumenThemePack(pack)).toEqual(pack)
    expect(pack.brandGradient).toEqual(palette.gradient)
    expect(pack.brandGradient?.light.stops).not.toBe(palette.gradient?.light.stops)
    expect(pack.modes).toEqual({ light: palette.light, dark: palette.dark })
    expect(lumenPaletteToThemePack('Solid', createLumenPalette({ brand: '#345' }))).not.toHaveProperty('brandGradient')
  })

  it('reports gradient sample points that fall below 4.5:1', () => {
    const palette = createLumenPalette(aura)
    const gradient = palette.gradient

    if (!gradient) throw new Error('Expected a gradient.')

    // A white label over a light yellow middle stop fails around the middle of the gradient.
    const forced: LumenPalette = {
      ...palette,
      light: { ...palette.light, 'on-brand': '0 0% 100%' },
      gradient: {
        ...gradient,
        light: { angle: 135, stops: [gradient.light.stops[0], '55 95% 70%', gradient.light.stops[2]] }
      }
    }
    const audit = auditLumenPalette(forced)
    const findings = audit.light.findings.filter(finding => finding.tokens.includes('ui-brand-fill'))

    expect(audit.healthy).toBe(false)
    expect(audit.dark.findings).toEqual([])
    expect(findings.length).toBeGreaterThan(0)
    expect(findings.every(finding => finding.rule === 'text-contrast' && (finding.ratio ?? 5) < 4.5)).toBe(true)
    expect(
      findings.some(finding => finding.message.endsWith('at 50% of the gradient; normal text requires 4.5:1.'))
    ).toBe(true)
  })

  it('reports an unresolved gradient stop', () => {
    const palette = createLumenPalette(aura)
    const gradient = palette.gradient

    if (!gradient) throw new Error('Expected a gradient.')

    const broken: LumenPalette = {
      ...palette,
      gradient: { ...gradient, dark: { angle: 135, stops: ['var(--x)', '0 0% 50%', '0 0% 50%'] } }
    }

    expect(auditLumenPalette(broken).dark.findings).toEqual([
      expect.objectContaining({ rule: 'unresolved-color', tokens: ['ui-brand-fill'] })
    ])
  })
})
