import { getContrastRatio, type LumenSemanticColorTokenName, lumenSemanticColorTokenNames } from './theme.js'
import { auditLumenTheme, type LumenThemeAudit } from './theme-audit.js'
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
}

/** Semantic color tokens for both schemes, as opaque `H S% L%` channels. */
export interface LumenPalette {
  light: Record<LumenSemanticColorTokenName, string>
  dark: Record<LumenSemanticColorTokenName, string>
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

type Scheme = keyof LumenPalette
type Colors = Record<LumenSemanticColorTokenName, string>

const maxSeedLength = 64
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

interface Resolved {
  brand: Hsl
  accent: Hsl
  neutralHue: number
  tint: number
  actions: LumenPaletteActions
  minimum: number
}

const neutral = (resolved: Resolved, saturation: number, lightness: number): Hsl => ({
  h: resolved.neutralHue,
  s: saturation * resolved.tint,
  l: lightness
})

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
  // Dark fills use a light tone of the brand with a deep label, like the light theme's ink on canvas.
  const fill = fitContrast({ h: brand.h, s: Math.min(brand.s, 85), l: Math.max(brand.l, 62) }, [canvas], 1, minimum)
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

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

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

  return seeds
}

const resolveSeeds = (input: LumenPaletteSeeds): Resolved => {
  const seeds = parseLumenPaletteSeeds(input)
  const brand = parseSeedColor(seeds.brand, 'brand')
  const accent =
    seeds.accent === undefined
      ? { h: normalizeHue(brand.h + 150), s: Math.max(brand.s * 0.8, brand.s > 0 ? 45 : 0), l: 40 }
      : parseSeedColor(seeds.accent, 'accent')

  return {
    brand,
    accent,
    neutralHue: seeds.neutralHue ?? brand.h,
    tint: seeds.neutralTint ?? 0.3,
    actions: seeds.actions ?? 'brand',
    minimum: seeds.contrast === 'AAA' ? 7 : 4.5
  }
}

/**
 * Generates a light and dark palette from one brand color. Neutrals carry an adjustable tint, status colors
 * keep recognizable hues, and every text and action pair is pushed to the contrast target.
 */
export const createLumenPalette = (seeds: LumenPaletteSeeds): LumenPalette => {
  const resolved = resolveSeeds(seeds)

  return { light: lightPalette(resolved), dark: darkPalette(resolved) }
}

export const auditLumenPalette = (palette: LumenPalette): LumenPaletteAudit => {
  const light = auditLumenTheme(palette.light)
  const dark = auditLumenTheme(palette.dark)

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

/** Validates an untrusted palette, such as stored JSON, and keeps only its semantic color tokens. */
export const parseLumenPalette = (input: unknown): LumenPalette => {
  if (!record(input)) throw new TypeError('Expected a palette with light and dark colors.')

  return { light: parseColors(input.light, 'light'), dark: parseColors(input.dark, 'dark') }
}

const schemeSelectors: Record<Scheme, string> = {
  light: ':where(:root, [data-theme="light"], [data-theme$="-light"], [data-lumen-scheme="light"])',
  dark: ':where(:is([data-theme="dark"], [data-theme$="-dark"]):not([data-lumen-scheme="light"]), [data-lumen-scheme="dark"])'
}

/**
 * Emits CSS that applies the palette wherever `data-lumen-palette="<name>"` is set. Scheme values follow the
 * nearest light or dark boundary, the same way style presets do, so one attribute covers both schemes. The CSS
 * is unlayered on purpose: it overrides the colors of any `data-lumen-preset` style on the same element or an
 * ancestor and leaves typography, shape, elevation and density alone. Engines without CSS @scope require
 * the palette attribute on every nested scheme or preset boundary. Nested different palettes stay isolated.
 */
export const exportLumenPaletteCss = (name: string, palette: LumenPalette): string => {
  assertPaletteName(name)

  const modes = parseLumenPalette(palette)
  const variable = (token: string) => `--_palette-${name}-${token}`

  const schemeBlocks = (['light', 'dark'] as const).map(scheme =>
    [
      `${schemeSelectors[scheme]} {`,
      ...lumenSemanticColorTokenNames.map(token => `  ${variable(token)}: ${modes[scheme][token]};`),
      '}'
    ].join('\n')
  )

  const selector = `[data-lumen-palette="${name}"]`
  const declarations = [
    ...lumenSemanticColorTokenNames.map(token => `  --${token}: var(${variable(token)});`),
    '  --ui-on-danger: var(--on-danger);'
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

/** Wraps a palette in a theme pack so the Figma and native exporters can consume it. */
export const lumenPaletteToThemePack = (
  name: string,
  palette: LumenPalette,
  options: { rootFontSize?: number } = {}
): LumenThemePack =>
  createLumenThemePack({
    name,
    ...(options.rootFontSize === undefined ? {} : { rootFontSize: options.rootFontSize }),
    modes: parseLumenPalette(palette)
  })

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
