import { hslTokenToFigmaColor, type LumenFigmaVariable } from './figma.js'
import { createFigmaColorCollection } from './figma-color-variables.js'
import { figmaThemeStyles, type LumenFigmaThemeStyles } from './figma-theme-styles.js'
import { readingThemePacks } from './reading-theme-packs.generated.js'
import {
  exportThemeCss,
  type LumenThemeTokens,
  lumenColorTokenNames,
  lumenSemanticColorTokenNames,
  lumenTokenNames
} from './theme.js'
import { type BrandGradient, gradientCss, parseBrandGradient } from './theme-gradient.js'
import { lumenSpacing } from './tokens.js'

export interface LumenThemePack {
  schemaVersion: 1
  name: string
  /** Explicit conversion basis for rem values in design and native output; web CSS retains rem. */
  rootFontSize: number
  modes: { light: LumenThemeTokens; dark: LumenThemeTokens }
  /** Resolved stops per mode. The semantic brand-solid color remains the solid fallback. */
  brandGradient?: BrandGradient
}

export interface LumenThemePackInput {
  name: string
  rootFontSize?: number
  modes: LumenThemePack['modes']
  brandGradient?: BrandGradient
}

export type LumenThemePackFigmaVariable =
  | LumenFigmaVariable
  | {
      cssValue: string
      description: string
      name: string
      type: 'FLOAT'
      value: number
    }
  | {
      cssValue: string
      description: string
      name: string
      type: 'STRING'
      value: string
    }

export interface LumenThemePackFigmaCollection {
  collectionName: string
  rootFontSize: number
  modes: (LumenFigmaThemeStyles & { name: 'Light' | 'Dark'; variables: LumenThemePackFigmaVariable[] })[]
}

const knownTokens = new Set<string>(lumenTokenNames)
const colors = new Set<string>(lumenColorTokenNames)
const decimal = /^-?\d+(?:\.\d+)?$/u
const dimension = /^(\d+(?:\.\d+)?)(px|rem)$/u
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasControlCharacters = (value: string): boolean =>
  Array.from(value).some(character => character.charCodeAt(0) < 32)

const hasUnsafeCssControl = (value: string): boolean =>
  Array.from(value).some(character => {
    const code = character.charCodeAt(0)

    return code < 32 && ![9, 10, 12, 13].includes(code)
  })

const percentage = (value: string): boolean =>
  value.endsWith('%') &&
  decimal.test(value.slice(0, -1)) &&
  Number(value.slice(0, -1)) >= 0 &&
  Number(value.slice(0, -1)) <= 100

const validAlpha = (value: string | undefined): boolean =>
  value === undefined || (decimal.test(value) && Number(value) >= 0 && Number(value) <= 1)

const validChannels = (channels: string[]): boolean => {
  const [hue = '', saturation = '', lightness = ''] = channels

  return (
    channels.length === 3 &&
    decimal.test(hue) &&
    Number.isFinite(Number(hue)) &&
    percentage(saturation) &&
    percentage(lightness)
  )
}

const validColor = (value: string): boolean => {
  const pieces = value.split('/')
  const channels = pieces[0]?.trim().split(/\s+/u) ?? []
  const alpha = pieces[1]?.trim()

  return pieces.length <= 2 && validChannels(channels) && validAlpha(alpha)
}

const gradientStop = (value: string): string | null => {
  const channels = value.split(' ')
  const hue = Number(channels[0])

  return validChannels(channels) && hue >= 0 && hue <= 360 ? value : null
}

/** Numeric dimensions are exported as px; unsupported expressions are never guessed. */
export const themePackDimensionToPixels = (value: string, rootFontSize: number): number | null => {
  if (value.length > 128 || !Number.isFinite(rootFontSize) || rootFontSize <= 0) return null

  const normalized = value.trim()

  if (normalized === '0') return 0

  const match = dimension.exec(normalized)

  if (!match) return null

  const pixels = Number(match[1]) * (match[2] === 'rem' ? rootFontSize : 1)

  return Number.isFinite(pixels) && pixels <= 1_000_000 ? pixels : null
}

const validTokenInput = (key: string, value: unknown): value is string =>
  knownTokens.has(key) && typeof value === 'string' && value.length > 0 && value.length <= 2048
const unsafeToken = (value: string): boolean =>
  !value ||
  /[;{}<>\\]/u.test(value) ||
  hasUnsafeCssControl(value) ||
  value.includes('/*') ||
  /(?:url\s*\(|@)/iu.test(value)

const validateToken = (key: string, raw: unknown, scheme: string): string => {
  if (!validTokenInput(key, raw)) throw new TypeError(`Invalid ${scheme} theme token ${key.slice(0, 80)}.`)

  const value = raw.trim()

  // Packs contain resolved declaration values, never CSS rules, imports, links or executable source.
  if (unsafeToken(value)) throw new TypeError(`Unsafe ${scheme} theme token ${key}.`)

  if (colors.has(key) && !validColor(value)) throw new TypeError(`Expected resolved HSL channels for ${scheme}.${key}.`)

  return raw
}

const validateTokens = (input: unknown, scheme: string): LumenThemeTokens => {
  if (!record(input) || Object.keys(input).length > lumenTokenNames.length)
    throw new TypeError(`Invalid ${scheme} theme tokens.`)

  const result: LumenThemeTokens = {}

  for (const [key, raw] of Object.entries(input)) result[key] = validateToken(key, raw, scheme)

  for (const key of lumenSemanticColorTokenNames) {
    if (!Object.hasOwn(result, key)) throw new TypeError(`Missing ${scheme} semantic color ${key}.`)
  }

  return result
}

const validPackName = (name: unknown): name is string =>
  typeof name === 'string' && name.trim().length > 0 && name.length <= 120 && !hasControlCharacters(name)
const validRootSize = (size: unknown): size is number =>
  typeof size === 'number' && Number.isFinite(size) && size > 0 && size <= 1000

/** Validate decoded JSON and detach both palettes. No defaults silently replace imported colors. */
export const parseLumenThemePack = (input: unknown): LumenThemePack => {
  if (!record(input) || input.schemaVersion !== 1 || !validPackName(input.name))
    throw new TypeError('Expected a named Lumen theme pack with schemaVersion 1.')

  if (!validRootSize(input.rootFontSize))
    throw new TypeError('Theme pack rootFontSize must be greater than zero and at most 1000 pixels.')

  if (!record(input.modes)) throw new TypeError('Theme packs require light and dark modes.')

  const light = validateTokens(input.modes.light, 'light')
  const dark = validateTokens(input.modes.dark, 'dark')

  if (
    Object.keys(light).length !== Object.keys(dark).length ||
    Object.keys(light).some(token => !Object.hasOwn(dark, token))
  )
    throw new TypeError('Both theme modes need matching token names.')

  return {
    schemaVersion: 1,
    name: input.name.trim(),
    rootFontSize: input.rootFontSize,
    ...(input.brandGradient === undefined
      ? {}
      : { brandGradient: parseBrandGradient(input.brandGradient, gradientStop) }),
    modes: { light, dark }
  }
}

export const createLumenThemePack = (input: LumenThemePackInput): LumenThemePack =>
  parseLumenThemePack({
    ...input,
    schemaVersion: 1,
    rootFontSize: input.rootFontSize ?? 16
  })

export type LumenReadingTheme = keyof typeof readingThemePacks

/** An editable copy of the named palette, type family, radii and optional gradient. */
export const createLumenReadingThemePack = (name: LumenReadingTheme): LumenThemePack => {
  if (!Object.hasOwn(readingThemePacks, name)) throw new TypeError('Unknown Lumen reading theme.')
  const source = readingThemePacks[name]
  const spacing = Object.fromEntries(
    Object.entries(lumenSpacing).map(([step, value]) => [`ui-space-${step}`, `${value / 16}rem`])
  )
  return createLumenThemePack({
    ...source,
    modes: {
      light: { ...spacing, ...source.modes.light },
      dark: { ...spacing, ...source.modes.dark }
    }
  })
}

/** The JSON pack is the lossless interchange format; import using JSON.parse followed by validation. */
export const serializeLumenThemePack = (pack: LumenThemePack): string =>
  `${JSON.stringify(parseLumenThemePack(pack), null, 2)}\n`

export const exportLumenThemePackCss = (input: LumenThemePack): string => {
  const pack = parseLumenThemePack(input)

  return (['light', 'dark'] as const)
    .map(scheme => {
      const selector = `[data-lumen-theme-pack="${scheme}"]`
      const fill = pack.brandGradient ? gradientCss(pack.brandGradient[scheme]) : 'initial'

      return `${selector} { color-scheme: ${scheme}; --ui-brand-fill: ${fill}; }\n${exportThemeCss(pack.modes[scheme], selector)}`
    })
    .join('\n\n')
}

// Figma COLOR variables describe the stops individually. An adapter binds them to a gradient paint.
export const gradientStopVariables = ['color/brand-fill/start', 'color/brand-fill/mid', 'color/brand-fill/end'] as const
export const gradientAngleVariable = 'appearance/brand-fill/angle'

/** Both modes share variable names; dimensions use FLOAT while CSS-only values remain STRING. */
export const exportLumenThemePackFigma = (input: LumenThemePack): LumenThemePackFigmaCollection => {
  const pack = parseLumenThemePack(input)

  const numericTokens = new Set(
    lumenTokenNames.filter(
      token =>
        themePackDimensionToPixels(pack.modes.light[token] ?? '', pack.rootFontSize) !== null &&
        themePackDimensionToPixels(pack.modes.dark[token] ?? '', pack.rootFontSize) !== null
    )
  )

  return {
    collectionName: pack.name,
    rootFontSize: pack.rootFontSize,
    modes: (['light', 'dark'] as const).map(scheme => {
      const tokens = pack.modes[scheme]
      const colorMode = createFigmaColorCollection(tokens).modes[0]
      const variables: LumenThemePackFigmaVariable[] = [...(colorMode?.variables ?? [])]
      const gradient = pack.brandGradient?.[scheme]

      if (gradient) {
        for (const index of [0, 1, 2] as const) {
          const stop = gradient.stops[index]

          variables.push({
            cssValue: `hsl(${stop})`,
            description: 'Opaque brand gradient stop.',
            name: gradientStopVariables[index],
            type: 'COLOR',
            value: hslTokenToFigmaColor(stop)
          })
        }

        variables.push({
          cssValue: `${gradient.angle}deg`,
          description: 'Brand gradient angle in CSS degrees.',
          name: gradientAngleVariable,
          type: 'FLOAT',
          value: gradient.angle
        })
      }

      for (const token of lumenTokenNames) {
        const value = tokens[token]

        if (value === undefined || colors.has(token)) continue

        const pixels = numericTokens.has(token) ? themePackDimensionToPixels(value, pack.rootFontSize) : null
        const common = {
          cssValue: value,
          description: `Lumen ${token} token.`,
          name: `appearance/${token.replaceAll('-', '/')}`
        }

        variables.push(
          pixels === null ? { ...common, type: 'STRING', value } : { ...common, type: 'FLOAT', value: pixels }
        )
      }

      return {
        name: scheme === 'light' ? 'Light' : 'Dark',
        variables,
        ...figmaThemeStyles(tokens, pack.rootFontSize, scheme === 'dark', gradient, gradientStopVariables)
      }
    })
  }
}
