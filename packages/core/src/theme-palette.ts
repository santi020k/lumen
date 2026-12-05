import { getContrastRatio, type LumenSemanticColorTokenName, lumenSemanticColorTokenNames } from './theme.js'
import { auditLumenTheme, type LumenThemeAudit, type LumenThemeAuditFinding } from './theme-audit.js'
import { themeBuilderHexToHsl } from './theme-builder.js'
import { createLumenThemePack, type LumenThemePack } from './theme-pack.js'

/** `brand` fills actions with the brand color; `ink` keeps actions monochrome. */
export type LumenPaletteActions = 'brand' | 'ink'

/** WCAG text contrast target for every generated text and action pair. */
export type LumenPaletteContrast = 'AA' | 'AAA'

export interface LumenPaletteSeeds {
  /** Brand color as `#rrggbb`, `#rgb` or an `H S% L%` channel triplet. */
  brand: string
  /** Secondary color in the same formats. Defaults to the brand hue rotated by 150 degrees. */
  accent?: string
  /** Hue that canvas, surfaces, lines and ink lean toward. Defaults to the brand hue. */
  neutralHue?: number
  /** Neutral tint strength from 0 (pure grey) to 1 (strongly tinted). Defaults to 0.3. */
  neutralTint?: number
  /** Defaults to `brand`. */
  actions?: LumenPaletteActions
  /** Defaults to `AA` (4.5:1). `AAA` targets 7:1. */
  contrast?: LumenPaletteContrast
  /**
   * Adds a brand gradient that starts at `brand` and ends at `to`, in the same color formats. `via` sets the
   * middle stop, which defaults to the Oklab midpoint. `angle` is in degrees from 0 to 360 and defaults to 135.
   * Needs `brand` actions.
   */
  brandGradient?: { to: string; via?: string; angle?: number }
}

/** A brand gradient for one scheme: a CSS angle in degrees and three opaque `H S% L%` stops. */
export interface LumenPaletteGradient {
  angle: number
  stops: readonly [string, string, string]
}

/** Semantic color tokens for both schemes, as opaque `H S% L%` channels, and an optional brand gradient. */
export interface LumenPalette {
  light: Record<LumenSemanticColorTokenName, string>
  dark: Record<LumenSemanticColorTokenName, string>
  /** Present when the seeds include `brandGradient`. `on-brand` reads on every point of it. */
  gradient?: { light: LumenPaletteGradient; dark: LumenPaletteGradient }
}

export interface LumenPaletteAudit {
  healthy: boolean
  light: LumenThemeAudit
  dark: LumenThemeAudit
}

export interface LumenPaletteStarter {
  label: string
  description: string
  seeds: Readonly<LumenPaletteSeeds>
}

interface Hsl {
  h: number
  s: number
  l: number
}

type Scheme = 'light' | 'dark'
type Colors = Record<LumenSemanticColorTokenName, string>
type Rgb = readonly [number, number, number]
type Oklab = readonly [number, number, number]

const maxSeedLength = 64
const defaultGradientAngle = 135
// Five evenly spaced points per gradient segment, the same samples the named-theme generator checks.
// Every 5% of each segment: coarser samples miss contrast dips between two stops.
const gradientSamples: readonly number[] = Array.from({ length: 21 }, (_, index) => index / 20)
const channelPattern = /^(\d{1,3}(?:\.\d{1,4})?) (\d{1,3}(?:\.\d{1,4})?)% (\d{1,3}(?:\.\d{1,4})?)%$/u
const paletteNamePattern = /^[a-z][a-z\d-]{0,47}$/u
const white = '0 0% 100%'

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))
const normalizeHue = (hue: number): number => ((Math.round(hue) % 360) + 360) % 360
const format = ({ h, s, l }: Hsl): string =>
  `${normalizeHue(h)} ${Math.round(clamp(s, 0, 100))}% ${Math.round(clamp(l, 0, 100))}%`

const parseChannels = (value: string): Hsl | null => {
  const match = channelPattern.exec(value)

  if (!match) return null

  const [h, s, l] = [match[1], match[2], match[3]].map(Number)

  if (h === undefined || s === undefined || l === undefined || h > 360 || s > 100 || l > 100) return null

  return { h: normalizeHue(h), s, l }
}

const parseSeedColor = (value: unknown, label: string): Hsl => {
  const text = typeof value === 'string' && value.length <= maxSeedLength ? value.trim() : ''
  const hex = text.startsWith('#') ? themeBuilderHexToHsl(text) : null
  const color = hex ? parseChannels(hex.value) : parseChannels(text)

  if (!color) throw new TypeError(`Expected the ${label} seed as #rrggbb, #rgb or "H S% L%".`)

  return color
}

const parseUnit = (value: unknown, label: string, fallback: number): number => {
  if (value === undefined) return fallback

  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
    throw new TypeError(`Expected ${label} between 0 and 1.`)

  return value
}

const parseHue = (value: unknown, fallback: number): number => {
  if (value === undefined) return fallback

  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('Expected neutralHue as a number.')

  return normalizeHue(value)
}

/** Angles keep at most two decimals so the CSS output stays a plain decimal number. */
const parseAngle = (value: unknown, label: string, fallback?: number): number => {
  if (value === undefined && fallback !== undefined) return fallback

  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 360)
    throw new TypeError(`Expected ${label} as a number of degrees from 0 to 360.`)

  return Math.round(value * 100) / 100
}

const parseChoice = <Choice extends string>(
  value: unknown,
  choices: readonly Choice[],
  label: string,
  fallback: Choice
): Choice => {
  if (value === undefined) return fallback

  const match = choices.find(choice => choice === value)

  if (!match) throw new TypeError(`Expected ${label} as ${choices.join(' or ')}.`)

  return match
}

/**
 * Walks lightness one step at a time from the seed until the color reaches the target contrast against
 * every background, so the result stays as close to the seed as the contrast target allows.
 */
const fitContrast = (color: Hsl, backgrounds: readonly string[], direction: 1 | -1, minimum: number): Hsl => {
  for (let lightness = Math.round(clamp(color.l, 0, 100)); lightness >= 0 && lightness <= 100; lightness += direction) {
    const candidate = { ...color, l: lightness }
    const channels = format(candidate)

    if (backgrounds.every(background => getContrastRatio(channels, background) >= minimum)) return candidate
  }

  return { ...color, l: direction === 1 ? 100 : 0 }
}

/** A filled action keeps whichever label (light or dark) needs the smaller lightness shift from the seed. */
const fillWithLabel = (seed: Hsl, darkLabel: string, minimum: number): { fill: string; label: string } => {
  const lightLabelFill = fitContrast(seed, [white], -1, minimum)
  const darkLabelFill = fitContrast(seed, [darkLabel], 1, minimum)

  return Math.abs(lightLabelFill.l - seed.l) <= Math.abs(darkLabelFill.l - seed.l)
    ? { fill: format(lightLabelFill), label: white }
    : { fill: format(darkLabelFill), label: darkLabel }
}

// Gradient sampling works on unrounded sRGB channels from 0 to 1, so it is at least as strict as what renders.
const toRgb = ({ h, s, l }: Hsl): Rgb => {
  const lightness = clamp(l, 0, 100) / 100
  const amplitude = (clamp(s, 0, 100) / 100) * Math.min(lightness, 1 - lightness)
  const hue = ((h % 360) + 360) % 360

  const channel = (offset: number): number => {
    const angle = (offset + hue / 30) % 12

    return lightness - amplitude * Math.max(-1, Math.min(angle - 3, 9 - angle, 1))
  }

  return [channel(0), channel(8), channel(4)]
}

const fromRgb = ([red, green, blue]: Rgb): Hsl => {
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  const delta = max - min

  if (delta === 0) return { h: 0, s: 0, l: lightness * 100 }

  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  let hue = 60 * ((red - green) / delta + 4)

  if (max === red) hue = 60 * (((green - blue) / delta) % 6)
  else if (max === green) hue = 60 * ((blue - red) / delta + 2)

  return { h: ((hue % 360) + 360) % 360, s: saturation * 100, l: lightness * 100 }
}

const toLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
const fromLinear = (channel: number): number =>
  clamp(channel <= 0.0031308 ? 12.92 * channel : 1.055 * Math.max(channel, 0) ** (1 / 2.4) - 0.055, 0, 1)

const luminance = (rgb: Rgb): number =>
  0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2])

const contrast = (first: Rgb, second: Rgb): number => {
  const [one, two] = [luminance(first), luminance(second)]

  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
}

const toOklab = (rgb: Rgb): Oklab => {
  const [red, green, blue] = [toLinear(rgb[0]), toLinear(rgb[1]), toLinear(rgb[2])]
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ]
}

const fromOklab = ([lightness, a, b]: Oklab): Rgb => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3

  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ]
}

const mix = (from: Rgb, to: Rgb, amount: number): Rgb => [
  from[0] + (to[0] - from[0]) * amount,
  from[1] + (to[1] - from[1]) * amount,
  from[2] + (to[2] - from[2]) * amount
]

const mixOklab = (from: Rgb, to: Rgb, amount: number): Rgb => fromOklab(mix(toOklab(from), toOklab(to), amount))

interface GradientSample {
  segment: number
  amount: number
  ratio: number
}

/**
 * Label contrast at five points of every segment. The CSS and the native adapters interpolate in sRGB, and the
 * explicit Oklab midpoint stop keeps that close to an Oklab blend, so each point keeps the lower of the two
 * ratios and either rendering passes.
 */
const sampleGradient = (stops: readonly Rgb[], label: Rgb): GradientSample[] =>
  stops.slice(0, -1).flatMap((start, segment) => {
    const end = stops[segment + 1] ?? start

    return gradientSamples.map(amount => ({
      segment,
      amount,
      ratio: Math.min(contrast(mixOklab(start, end, amount), label), contrast(mix(start, end, amount), label))
    }))
  })

/** Rounds a color to the channels `format` writes, so fitting checks exactly what the CSS will draw. */
const rounded = (color: Hsl): Hsl => ({
  h: normalizeHue(color.h),
  s: Math.round(clamp(color.s, 0, 100)),
  l: Math.round(clamp(color.l, 0, 100))
})

// Enough steps to walk all three stops across the full lightness range one at a time.
const maxGradientSteps = 3 * 101

/** Lightness direction that raises contrast against a label: darker under a light label, lighter under a dark one. */
const awayFrom = (label: string): 1 | -1 => {
  const rgb = toRgb(parseChannels(label) ?? { h: 0, s: 0, l: 0 })

  return contrast(rgb, [1, 1, 1]) < contrast(rgb, [0, 0, 0]) ? -1 : 1
}

/**
 * Fits each stop to the label with `fitContrast`, then keeps stepping the stop nearest any failing sample toward
 * the label's opposite until the label passes at every sample point. Pure black or white stops always pass, so
 * the walk ends.
 */
const fitGradient = (stops: readonly [Hsl, Hsl, Hsl], label: string, minimum: number): [string, string, string] => {
  const labelRgb = toRgb(parseChannels(label) ?? { h: 0, s: 0, l: 0 })
  const direction = awayFrom(label)
  const fitted = stops.map(stop => fitContrast(rounded(stop), [label], direction, minimum))
  const movable = (index: number): boolean => {
    const lightness = fitted[index]?.l

    return lightness !== undefined && (direction === 1 ? lightness < 100 : lightness > 0)
  }

  for (let step = 0; step < maxGradientSteps; step += 1) {
    const failing = sampleGradient(fitted.map(toRgb), labelRgb).filter(sample => sample.ratio < minimum)

    if (failing.length === 0) break

    const moves = new Set<number>()

    for (const { segment, amount } of failing) {
      const nearest = [amount <= 0.5 ? segment : null, amount >= 0.5 ? segment + 1 : null].filter(
        (index): index is number => index !== null && movable(index)
      )

      for (const index of nearest.length > 0 ? nearest : [segment, segment + 1].filter(movable)) moves.add(index)
    }

    if (moves.size === 0) break

    for (const index of moves) {
      const stop = fitted[index]

      if (stop) fitted[index] = { ...stop, l: stop.l + direction }
    }
  }

  const [start = white, middle = white, end = white] = fitted.map(format)

  return [start, middle, end]
}

interface ResolvedGradient {
  to: Hsl
  via: Hsl | null
  angle: number
}

interface Resolved {
  brand: Hsl
  accent: Hsl
  neutralHue: number
  tint: number
  actions: LumenPaletteActions
  minimum: number
  gradient: ResolvedGradient | null
}

const neutral = (resolved: Resolved, saturation: number, lightness: number): Hsl => ({
  h: resolved.neutralHue,
  s: saturation * resolved.tint,
  l: lightness
})

// Dark fills use a light tone of the seed with a deep label, like the light theme's ink on canvas.
const darkFill = (seed: Hsl, canvas: string, minimum: number): Hsl =>
  fitContrast({ h: seed.h, s: Math.min(seed.s, 85), l: Math.max(seed.l, 62) }, [canvas], 1, minimum)

const lightPalette = (resolved: Resolved): Colors => {
  const { brand, accent, minimum } = resolved
  const canvas = format(neutral(resolved, 40, 97))
  const surface = format(neutral(resolved, 60, 99))
  const surfaceMuted = format(neutral(resolved, 30, 94))
  const surfaceStrong = format(neutral(resolved, 25, 88))
  const reading = [canvas, surface, surfaceMuted]
  const ink = format(fitContrast(neutral(resolved, 25, 12), [...reading, surfaceStrong], -1, minimum))
  const danger = format(fitContrast({ h: 3, s: 72, l: 44 }, [...reading, white], -1, minimum))
  const status = {
    success: format(fitContrast({ h: 152, s: 62, l: 30 }, reading, -1, minimum)),
    warning: format(fitContrast({ h: 32, s: 85, l: 34 }, reading, -1, minimum)),
    danger,
    'on-danger': white
  }
  const neutrals = {
    canvas,
    surface,
    'surface-muted': surfaceMuted,
    'surface-strong': surfaceStrong,
    line: format(neutral(resolved, 14, 80)),
    ink,
    'ink-soft': format(fitContrast(neutral(resolved, 16, 32), reading, -1, minimum)),
    'ink-muted': format(fitContrast(neutral(resolved, 12, 42), reading, -1, minimum))
  }

  if (resolved.actions === 'ink') {
    const brandSoft = format(neutral(resolved, 25, 92))

    return {
      ...neutrals,
      brand: ink,
      'brand-solid': ink,
      'brand-soft': brandSoft,
      'on-brand': surface,
      accent: ink,
      ...status
    }
  }

  const brandSoft = format({ h: brand.h, s: Math.min(brand.s, 70), l: 94 })
  const solid = fillWithLabel(brand, ink, minimum)

  return {
    ...neutrals,
    brand: format(fitContrast(brand, [...reading, brandSoft], -1, minimum)),
    'brand-solid': solid.fill,
    'brand-soft': brandSoft,
    'on-brand': solid.label,
    accent: format(fitContrast(accent, reading, -1, minimum)),
    ...status
  }
}

const darkPalette = (resolved: Resolved): Colors => {
  const { brand, accent, minimum } = resolved
  const canvas = format(neutral(resolved, 22, 8))
  const surface = format(neutral(resolved, 20, 11))
  const surfaceMuted = format(neutral(resolved, 16, 15))
  const surfaceStrong = format(neutral(resolved, 14, 21))
  const reading = [canvas, surface, surfaceMuted]
  const ink = format(fitContrast(neutral(resolved, 20, 95), [...reading, surfaceStrong], 1, minimum))
  const danger = format(fitContrast({ h: 4, s: 85, l: 70 }, [...reading], 1, minimum))
  const status = {
    success: format(fitContrast({ h: 150, s: 50, l: 58 }, reading, 1, minimum)),
    warning: format(fitContrast({ h: 38, s: 88, l: 60 }, reading, 1, minimum)),
    danger,
    'on-danger': canvas
  }
  const neutrals = {
    canvas,
    surface,
    'surface-muted': surfaceMuted,
    'surface-strong': surfaceStrong,
    line: format(neutral(resolved, 12, 30)),
    ink,
    'ink-soft': format(fitContrast(neutral(resolved, 14, 78), reading, 1, minimum)),
    'ink-muted': format(fitContrast(neutral(resolved, 10, 66), reading, 1, minimum))
  }

  if (resolved.actions === 'ink') {
    return {
      ...neutrals,
      brand: ink,
      'brand-solid': ink,
      'brand-soft': format(neutral(resolved, 14, 18)),
      'on-brand': canvas,
      accent: ink,
      ...status
    }
  }

  const brandSoft = format({ h: brand.h, s: Math.min(brand.s, 45), l: 18 })
  const fill = darkFill(brand, canvas, minimum)
  const solid = format(fill)

  return {
    ...neutrals,
    brand: format(fitContrast({ ...fill, l: Math.max(fill.l, 68) }, [...reading, brandSoft], 1, minimum)),
    'brand-solid': solid,
    'brand-soft': brandSoft,
    'on-brand': format(fitContrast({ h: brand.h, s: Math.min(brand.s, 40), l: 10 }, [solid], -1, minimum)),
    accent: format(
      fitContrast({ ...accent, s: Math.min(accent.s, 80), l: Math.max(accent.l, 70) }, reading, 1, minimum)
    ),
    ...status
  }
}

/**
 * Builds one scheme's gradient around the `on-brand` label the colors already chose, so the gradient never
 * changes them. Light stops start from the seeds; dark stops start from the same light tone as the dark fill.
 * Without `via`, the middle stop is the Oklab midpoint of the fitted ends.
 */
const schemeGradient = (
  resolved: Resolved,
  gradient: ResolvedGradient,
  scheme: Scheme,
  colors: Colors
): LumenPaletteGradient => {
  const { minimum } = resolved
  const label = colors['on-brand']
  const direction = awayFrom(label)
  const tone = (seed: Hsl): Hsl => (scheme === 'light' ? seed : darkFill(seed, colors.canvas, minimum))
  const fitted = (seed: Hsl): Hsl => fitContrast(rounded(tone(seed)), [label], direction, minimum)
  const start = fitted(resolved.brand)
  const end = fitted(gradient.to)
  const middle = gradient.via ? tone(gradient.via) : fromRgb(mixOklab(toRgb(start), toRgb(end), 0.5))

  return { angle: gradient.angle, stops: fitGradient([start, middle, end], label, minimum) }
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseGradientSeed = (value: unknown): NonNullable<LumenPaletteSeeds['brandGradient']> => {
  if (!record(value)) throw new TypeError('Expected brandGradient as an object with a "to" color.')

  const to = format(parseSeedColor(value.to, 'brandGradient.to'))
  const angle = parseAngle(value.angle, 'brandGradient.angle', defaultGradientAngle)

  return value.via === undefined
    ? { to, angle }
    : { to, via: format(parseSeedColor(value.via, 'brandGradient.via')), angle }
}

/** Validates untrusted seeds, such as form or JSON input, and returns them with colors as channel triplets. */
export const parseLumenPaletteSeeds = (input: unknown): LumenPaletteSeeds => {
  if (!record(input)) throw new TypeError('Expected palette seeds.')

  const seeds: LumenPaletteSeeds = {
    brand: format(parseSeedColor(input.brand, 'brand')),
    neutralTint: parseUnit(input.neutralTint, 'neutralTint', 0.3),
    actions: parseChoice(input.actions, ['brand', 'ink'] as const, 'actions', 'brand'),
    contrast: parseChoice(input.contrast, ['AA', 'AAA'] as const, 'contrast', 'AA')
  }

  if (input.accent !== undefined) seeds.accent = format(parseSeedColor(input.accent, 'accent'))

  if (input.neutralHue !== undefined) seeds.neutralHue = parseHue(input.neutralHue, 0)

  if (input.brandGradient !== undefined) {
    if (seeds.actions === 'ink')
      throw new TypeError('brandGradient needs actions: "brand". Ink actions stay monochrome and take no gradient.')

    seeds.brandGradient = parseGradientSeed(input.brandGradient)
  }

  return seeds
}

const resolveSeeds = (input: LumenPaletteSeeds): Resolved => {
  const seeds = parseLumenPaletteSeeds(input)
  const brand = parseSeedColor(seeds.brand, 'brand')
  const accent =
    seeds.accent === undefined
      ? { h: normalizeHue(brand.h + 150), s: Math.max(brand.s * 0.8, brand.s > 0 ? 45 : 0), l: 40 }
      : parseSeedColor(seeds.accent, 'accent')
  const gradient = seeds.brandGradient

  return {
    brand,
    accent,
    neutralHue: seeds.neutralHue ?? brand.h,
    tint: seeds.neutralTint ?? 0.3,
    actions: seeds.actions ?? 'brand',
    minimum: seeds.contrast === 'AAA' ? 7 : 4.5,
    gradient:
      gradient === undefined
        ? null
        : {
            to: parseSeedColor(gradient.to, 'brandGradient.to'),
            via: gradient.via === undefined ? null : parseSeedColor(gradient.via, 'brandGradient.via'),
            angle: gradient.angle ?? defaultGradientAngle
          }
  }
}

/**
 * Generates a light and dark palette from one brand color. Neutrals carry an adjustable tint, status colors
 * keep recognizable hues, and every text and action pair is pushed to the contrast target. With
 * `brandGradient`, the colors stay exactly as they would without it, and each scheme gains three gradient stops
 * whose lightness moves until `on-brand` meets the contrast target at every sample point.
 */
export const createLumenPalette = (seeds: LumenPaletteSeeds): LumenPalette => {
  const resolved = resolveSeeds(seeds)
  const light = lightPalette(resolved)
  const dark = darkPalette(resolved)

  if (!resolved.gradient) return { light, dark }

  return {
    light,
    dark,
    gradient: {
      light: schemeGradient(resolved, resolved.gradient, 'light', light),
      dark: schemeGradient(resolved, resolved.gradient, 'dark', dark)
    }
  }
}

const readableChannels = (value: string): Hsl | null =>
  value.length <= maxSeedLength ? parseChannels(value.trim()) : null

const percent = (position: number): string => `${Number((position * 100).toFixed(1))}%`

/** One finding per gradient position where `on-brand` falls below 4.5:1 in Oklab or sRGB. */
const gradientFindings = (gradient: LumenPaletteGradient, label: string): LumenThemeAuditFinding[] => {
  const labelColor = readableChannels(label)

  // auditLumenTheme already reports an unresolved on-brand value.
  if (!labelColor) return []

  const stops: Rgb[] = []

  for (const stop of gradient.stops) {
    const color = readableChannels(stop)

    if (!color)
      return [
        {
          rule: 'unresolved-color',
          tokens: ['ui-brand-fill'],
          message: '--ui-brand-fill needs three resolved opaque HSL stops for this contrast check.'
        }
      ]

    stops.push(toRgb(color))
  }

  const lowest = new Map<number, number>()
  const segments = stops.length - 1

  for (const { segment, amount, ratio } of sampleGradient(stops, toRgb(labelColor))) {
    const position = (segment + amount) / segments

    lowest.set(position, Math.min(ratio, lowest.get(position) ?? ratio))
  }

  return [...lowest]
    .filter(([, ratio]) => ratio < 4.5)
    .map(([position, ratio]): LumenThemeAuditFinding => {
      // Rounded down, so a failing ratio never displays as 4.5.
      const shown = Math.floor(ratio * 100) / 100

      return {
        rule: 'text-contrast',
        tokens: ['on-brand', 'ui-brand-fill'],
        ratio: shown,
        message: `--on-brand on --ui-brand-fill has ${shown}:1 contrast at ${percent(position)} of the gradient; normal text requires 4.5:1.`
      }
    })
}

const withGradient = (
  audit: LumenThemeAudit,
  gradient: LumenPaletteGradient | undefined,
  label: string
): LumenThemeAudit => {
  if (!gradient) return audit

  const findings = [...audit.findings, ...gradientFindings(gradient, label)]

  return { findings, healthy: findings.length === 0 }
}

/** Audits both schemes' text pairs and, when present, `on-brand` at every sample point of the brand gradient. */
export const auditLumenPalette = (palette: LumenPalette): LumenPaletteAudit => {
  const light = withGradient(auditLumenTheme(palette.light), palette.gradient?.light, palette.light['on-brand'])
  const dark = withGradient(auditLumenTheme(palette.dark), palette.gradient?.dark, palette.dark['on-brand'])

  return { healthy: light.healthy && dark.healthy, light, dark }
}

const assertPaletteName = (name: string): void => {
  if (typeof name !== 'string' || !paletteNamePattern.test(name))
    throw new TypeError(
      'Palette names use lowercase letters, digits and hyphens, start with a letter, and stay under 49 characters.'
    )
}

const parseColors = (colors: unknown, scheme: Scheme): Colors => {
  if (!record(colors)) throw new TypeError(`Expected ${scheme} palette colors.`)

  const read = (token: LumenSemanticColorTokenName): string => {
    const value = colors[token]
    const channels = typeof value === 'string' && value.length <= maxSeedLength ? parseChannels(value.trim()) : null

    if (!channels) throw new TypeError(`Expected opaque "H S% L%" channels for ${scheme}.${token}.`)

    return format(channels)
  }

  return {
    canvas: read('canvas'),
    surface: read('surface'),
    'surface-muted': read('surface-muted'),
    'surface-strong': read('surface-strong'),
    line: read('line'),
    ink: read('ink'),
    'ink-soft': read('ink-soft'),
    'ink-muted': read('ink-muted'),
    brand: read('brand'),
    'brand-solid': read('brand-solid'),
    'brand-soft': read('brand-soft'),
    'on-brand': read('on-brand'),
    accent: read('accent'),
    success: read('success'),
    warning: read('warning'),
    danger: read('danger'),
    'on-danger': read('on-danger')
  }
}

const parseGradient = (gradient: unknown, scheme: Scheme): LumenPaletteGradient => {
  if (!record(gradient)) throw new TypeError(`Expected the ${scheme} brand gradient.`)

  if (!Array.isArray(gradient.stops) || gradient.stops.length !== 3)
    throw new TypeError(`Expected three ${scheme} brand gradient stops.`)

  const stops: readonly unknown[] = gradient.stops

  const read = (index: 0 | 1 | 2): string => {
    const value = stops[index]
    const channels = typeof value === 'string' ? readableChannels(value) : null

    if (!channels) throw new TypeError(`Expected opaque "H S% L%" channels for gradient.${scheme}.stops.${index}.`)

    return format(channels)
  }

  return { angle: parseAngle(gradient.angle, `gradient.${scheme}.angle`), stops: [read(0), read(1), read(2)] }
}

/**
 * Validates an untrusted palette, such as stored JSON, and keeps only its semantic color tokens and, when
 * present, its brand gradient.
 */
export const parseLumenPalette = (input: unknown): LumenPalette => {
  if (!record(input)) throw new TypeError('Expected a palette with light and dark colors.')

  const palette: LumenPalette = { light: parseColors(input.light, 'light'), dark: parseColors(input.dark, 'dark') }

  if (input.gradient === undefined) return palette

  if (!record(input.gradient)) throw new TypeError('Expected the palette gradient with light and dark stops.')

  return {
    ...palette,
    gradient: { light: parseGradient(input.gradient.light, 'light'), dark: parseGradient(input.gradient.dark, 'dark') }
  }
}

const schemeSelectors: Record<Scheme, string> = {
  light: ':where(:root, [data-theme="light"], [data-theme$="-light"], [data-lumen-scheme="light"])',
  dark: ':where(:is([data-theme="dark"], [data-theme$="-dark"]):not([data-lumen-scheme="light"]), [data-lumen-scheme="dark"])'
}

// No interpolation space: Dioxus Native and older browsers drop `in oklab` gradients.
const gradientCss = ({ angle, stops }: LumenPaletteGradient): string =>
  `linear-gradient(${angle}deg, ${stops.map(stop => `hsl(${stop})`).join(', ')})`

/**
 * Emits CSS that applies the palette wherever `data-lumen-palette="<name>"` is set. Scheme values follow the
 * nearest light or dark boundary, the same way style presets do, so one attribute covers both schemes. The CSS
 * is unlayered on purpose: it overrides the colors of any `data-lumen-preset` style on the same element or an
 * ancestor and leaves typography, shape, elevation and density alone. Engines without CSS @scope require
 * the palette attribute on every nested scheme or preset boundary. Nested different palettes stay isolated.
 *
 * The brand gradient counts as a color: a palette with one sets `--ui-brand-fill` to it, and a palette without
 * one resets `--ui-brand-fill`, so a theme's gradient never shows under the palette's colors.
 */
export const exportLumenPaletteCss = (name: string, palette: LumenPalette): string => {
  assertPaletteName(name)

  const modes = parseLumenPalette(palette)
  const variable = (token: string) => `--_palette-${name}-${token}`
  const { gradient } = modes

  const schemeBlocks = (['light', 'dark'] as const).map(scheme =>
    [
      `${schemeSelectors[scheme]} {`,
      ...lumenSemanticColorTokenNames.map(token => `  ${variable(token)}: ${modes[scheme][token]};`),
      ...(gradient ? [`  ${variable('fill')}: ${gradientCss(gradient[scheme])};`] : []),
      '}'
    ].join('\n')
  )

  const selector = `[data-lumen-palette="${name}"]`
  const declarations = [
    ...lumenSemanticColorTokenNames.map(token => `  --${token}: var(${variable(token)});`),
    '  --ui-on-danger: var(--on-danger);',
    `  --ui-brand-fill: ${gradient ? `var(${variable('fill')})` : 'initial'};`
  ]
  const apply = [`${selector} {`, ...declarations, '}'].join('\n')
  const scoped = [
    `@scope (${selector}) to ([data-lumen-palette]:not(${selector})) {`,
    '  :scope, [data-theme], [data-lumen-scheme], [data-lumen-preset] {',
    ...declarations.map(line => `  ${line}`),
    '  }',
    '}'
  ].join('\n')

  return [
    `/* Lumen palette "${name}". Load after the Lumen stylesheet and set data-lumen-palette="${name}". */`,
    ...schemeBlocks,
    apply,
    scoped
  ].join('\n\n')
}

/**
 * Wraps a palette in a theme pack so the Figma and native exporters can consume it. Theme packs hold colors
 * only, so a brand gradient stays out and those targets show the solid `brand-solid` fill.
 */
export const lumenPaletteToThemePack = (
  name: string,
  palette: LumenPalette,
  options: { rootFontSize?: number } = {}
): LumenThemePack => {
  const { light, dark } = parseLumenPalette(palette)

  return createLumenThemePack({
    name,
    ...(options.rootFontSize === undefined ? {} : { rootFontSize: options.rootFontSize }),
    modes: { light, dark }
  })
}

/** Starting points based on the color-only themes Lumen 6 retired. Pass `seeds` to `createLumenPalette`. */
export const lumenPaletteStarters = {
  field: {
    label: 'Field',
    description: 'Botanical green and copper on sage neutrals.',
    seeds: { brand: '148 38% 27%', accent: '26 58% 36%', neutralHue: 104, neutralTint: 0.5 }
  },
  clay: {
    label: 'Clay',
    description: 'Terracotta and ochre on warm stone neutrals.',
    seeds: { brand: '19 74% 38%', accent: '38 80% 31%', neutralHue: 40, neutralTint: 0.45 }
  },
  kinjar: {
    label: 'KinJar',
    description: 'Deep teal and amber on warm paper neutrals.',
    seeds: { brand: '166 82% 25%', accent: '34 92% 31%', neutralHue: 40, neutralTint: 0.6 }
  },
  studio: {
    label: 'Studio',
    description: 'Pure greys with monochrome ink actions.',
    seeds: { brand: '0 0% 9%', neutralTint: 0, actions: 'ink' }
  }
} as const satisfies Record<string, LumenPaletteStarter>

export type LumenPaletteStarterName = keyof typeof lumenPaletteStarters
