import { describe, expect, test as it } from 'vitest'

import { fitContrast } from './hsl-fit.js'
import { createThemeFromHue, getContrastRatio, type LumenThemeTokens } from './theme.js'

const schemes = [
  { scheme: 'dark', saturation: 88, seed: 60, step: 1 },
  { scheme: 'light', saturation: 85, seed: 53, step: -1 }
] as const

const brandBackgrounds = ['canvas', 'surface', 'surface-muted', 'brand-soft'] as const
const hues = Array.from({ length: 360 }, (_, hue) => hue)

const token = (tokens: LumenThemeTokens, name: string): string => {
  const value = tokens[name]

  if (value === undefined) throw new Error(`Missing --${name}`)

  return value
}

const readChannels = (value: string): [number, number, number] => {
  const [hue = Number.NaN, saturation = Number.NaN, lightness = Number.NaN] = value
    .replaceAll('%', '')
    .split(' ')
    .map(Number)

  return [hue, saturation, lightness]
}

// Browsers serialize an `hsl()` color as 8-bit `rgb()` channels, and axe compares the ratio of those
// channels without rounding it. This converts the channels independently of `theme.ts`.
const toRenderedRgb = (value: string): [number, number, number] => {
  const [hue, saturation, lightness] = readChannels(value)
  const chroma = (saturation / 100) * Math.min(lightness / 100, 1 - lightness / 100)

  const channel = (offset: number): number => {
    const angle = (offset + hue / 30) % 12

    return Math.round((lightness / 100 - chroma * Math.max(-1, Math.min(angle - 3, 9 - angle, 1))) * 255) / 255
  }

  return [channel(0), channel(8), channel(4)]
}

const luminance = (value: string): number => {
  const [red, green, blue] = toRenderedRgb(value).map(channel =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  )

  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0)
}

const unroundedContrast = (foreground: string, background: string): number => {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((first, second) => second - first)

  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05)
}

describe('createThemeFromHue brand text', () => {
  it.each(schemes)('reads at an unrounded 4.5:1 on every $scheme background for every hue', ({ scheme }) => {
    const failures = hues.flatMap(hue => {
      const tokens = createThemeFromHue(hue, { scheme })

      return brandBackgrounds
        .map(background => ({
          background,
          hue,
          ratio: unroundedContrast(token(tokens, 'brand'), token(tokens, background))
        }))
        .filter(({ ratio }) => ratio < 4.5)
    })

    expect(failures).toEqual([])
  })

  it.each(schemes)(
    'keeps the $scheme hue and saturation and moves lightness no further than needed',
    ({ scheme, saturation, seed, step }) => {
      for (const hue of hues) {
        const tokens = createThemeFromHue(hue, { scheme })
        const [brandHue, brandSaturation, lightness] = readChannels(token(tokens, 'brand'))

        expect([brandHue, brandSaturation]).toEqual([hue, saturation])
        expect((lightness - seed) * step).toBeGreaterThanOrEqual(0)

        if (lightness === seed) continue

        // One step back toward the seed must fail on at least one background.
        const closer = `${hue} ${saturation}% ${lightness - step}%`
        const ratios = brandBackgrounds.map(background => unroundedContrast(closer, token(tokens, background)))

        expect(Math.min(...ratios)).toBeLessThan(4.5)
      }
    }
  )

  it('fits the default hue and leaves hues that already pass alone', () => {
    expect(createThemeFromHue(264, { scheme: 'dark' }).brand).toBe('264 88% 70%')
    expect(createThemeFromHue(240, { scheme: 'dark' }).brand).toBe('240 88% 72%')
    expect(createThemeFromHue(150, { scheme: 'dark' }).brand).toBe('150 88% 60%')
    expect(createThemeFromHue(264).brand).toBe('264 85% 53%')
    expect(createThemeFromHue(120).brand).toBe('120 85% 27%')
    expect(createThemeFromHue(-96, { scheme: 'dark' }).brand).toBe('264 88% 70%')
    // A rounded 4.50:1 isn't enough: 221 88% 64% has an unrounded 4.4996:1 on surface-muted.
    expect(createThemeFromHue(221, { scheme: 'dark' }).brand).toBe('221 88% 65%')
    expect(getContrastRatio('221 88% 64%', '221 16% 15%')).toBe(4.5)
  })

  it('leaves the other generated tokens unchanged', () => {
    const dark = createThemeFromHue(264, { scheme: 'dark' })
    const light = createThemeFromHue(120)

    expect([dark.canvas, dark.surface, dark['surface-muted'], dark['brand-soft'], dark['brand-solid']]).toEqual([
      '264 24% 8%',
      '264 18% 11%',
      '264 16% 15%',
      '264 80% 16%',
      '264 88% 46%'
    ])
    expect([light.canvas, light.surface, light['surface-muted'], light['brand-soft'], light['brand-solid']]).toEqual([
      '120 20% 99%',
      '120 20% 100%',
      '120 16% 96%',
      '120 90% 96%',
      '120 85% 45%'
    ])
  })
})

describe('fitContrast', () => {
  it('returns the seed when it already reaches the target', () => {
    expect(fitContrast({ h: 0, s: 0, l: 0 }, ['0 0% 100%'], 1, 4.5, getContrastRatio)).toEqual({ h: 0, s: 0, l: 0 })
  })

  it('steps lightness in the given direction until every background passes', () => {
    const lighter = fitContrast({ h: 264, s: 88, l: 60 }, ['264 24% 8%', '264 80% 16%'], 1, 4.5, getContrastRatio)
    const darker = fitContrast({ h: 120, s: 85, l: 53 }, ['120 20% 99%'], -1, 4.5, getContrastRatio)

    expect(lighter).toMatchObject({ h: 264, s: 88 })
    expect(lighter.l).toBeGreaterThan(60)
    expect(getContrastRatio(`264 88% ${lighter.l}%`, '264 80% 16%')).toBeGreaterThanOrEqual(4.5)
    expect(getContrastRatio(`264 88% ${lighter.l - 1}%`, '264 80% 16%')).toBeLessThan(4.5)
    expect(darker.l).toBeLessThan(53)
    expect(getContrastRatio(`120 85% ${darker.l}%`, '120 20% 99%')).toBeGreaterThanOrEqual(4.5)
  })

  it('measures with the given contrast function', () => {
    expect(fitContrast({ h: 0, s: 0, l: 50 }, ['0 0% 50%'], 1, 4.5, () => 21)).toEqual({ h: 0, s: 0, l: 50 })
  })

  it('stops at the end of the lightness range when the target is out of reach', () => {
    expect(fitContrast({ h: 0, s: 0, l: 50 }, ['0 0% 50%'], 1, 21, getContrastRatio)).toEqual({ h: 0, s: 0, l: 100 })
    expect(fitContrast({ h: 0, s: 0, l: 50 }, ['0 0% 50%'], -1, 21, getContrastRatio)).toEqual({ h: 0, s: 0, l: 0 })
    expect(fitContrast({ h: 0, s: 0, l: 140 }, ['0 0% 0%'], 1, 4.5, getContrastRatio)).toEqual({ h: 0, s: 0, l: 100 })
  })
})
