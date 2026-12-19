import { lumenCssColorTokens, lumenRadii, lumenSpacing } from './foundations.generated.js'
import { clampHslPercentage, fitContrast, formatHslChannels, type HslChannels, normalizeHue } from './hsl-fit.js'
import { type LumenThemePreset, lumenThemePresetDefinitions } from './theme-presets.generated.js'
import { lumenFont, lumenRadius } from './tokens.js'

export {
  type LumenSurfaceMaterial,
  type LumenThemePreset,
  lumenThemePresetDefinitions
} from './theme-presets.generated.js'

export type LumenThemeTokens = Record<string, string>

export interface LumenContrastScore {
  ratio: number
  wcagAA: boolean
  wcagAAA: boolean
}

export interface LumenThemeContrastSuggestion {
  background: string
  foreground: string
  ratio: number
}

export const lumenSemanticColorTokenNames = [
  'canvas',
  'surface',
  'surface-muted',
  'surface-strong',
  'line',
  'ink',
  'ink-soft',
  'ink-muted',
  'brand',
  'brand-solid',
  'brand-soft',
  'on-brand',
  'accent',
  'success',
  'warning',
  'danger',
  'on-danger'
] as const

export const lumenGlassColorTokenNames = [
  'glass-bg',
  'glass-bg-subtle',
  'glass-bg-strong',
  'glass-border',
  'glass-highlight',
  'glass-edge',
  'glass-edge-soft',
  'glass-shade',
  'glass-refraction'
] as const

export const lumenGlassEffectTokenNames = ['glass-blur', 'glass-saturate', 'glass-brightness', 'glass-shadow'] as const

export const lumenGlassTokenNames = [
  'glass-bg',
  'glass-bg-subtle',
  'glass-bg-strong',
  'glass-border',
  'glass-highlight',
  'glass-blur',
  'glass-saturate',
  'glass-brightness',
  'glass-edge',
  'glass-edge-soft',
  'glass-shade',
  'glass-refraction',
  'glass-shadow'
] as const

export const lumenRadiusTokenNames = ['ui-radius-sm', 'ui-radius', 'ui-radius-lg'] as const

export const lumenShadowTokenNames = ['ui-shadow-sm', 'ui-shadow-md', 'ui-shadow-lg'] as const

export const lumenTypographyTokenNames = ['ui-font'] as const

export const lumenMotionTokenNames = [
  'ui-duration-fast',
  'ui-duration',
  'ui-duration-slow',
  'ui-duration-entrance',
  'ui-duration-scene',
  'ui-ease',
  'ui-ease-emphasized',
  'ui-ease-in-out',
  'ui-ease-accelerate'
] as const

export const lumenStructureTokenNames = [
  ...lumenRadiusTokenNames,
  ...lumenShadowTokenNames,
  ...lumenTypographyTokenNames,
  ...lumenMotionTokenNames,
  'ui-border-width',
  'ui-space-zero',
  'ui-space-xs',
  'ui-space-sm',
  'ui-space-md',
  'ui-space-lg',
  'ui-space-xl',
  'ui-space-2xl',
  'ui-space-3xl',
  'ui-space-4xl',
  'ui-space-5xl'
] as const

export const lumenColorTokenNames = [...lumenSemanticColorTokenNames, ...lumenGlassColorTokenNames] as const

export const lumenTokenNames = [
  ...lumenSemanticColorTokenNames,
  ...lumenGlassTokenNames,
  ...lumenStructureTokenNames
] as const

export type LumenSemanticColorTokenName = (typeof lumenSemanticColorTokenNames)[number]
export type LumenGlassColorTokenName = (typeof lumenGlassColorTokenNames)[number]
export type LumenGlassEffectTokenName = (typeof lumenGlassEffectTokenNames)[number]
export type LumenGlassTokenName = (typeof lumenGlassTokenNames)[number]
export type LumenColorTokenName = (typeof lumenColorTokenNames)[number]
export type LumenRadiusTokenName = (typeof lumenRadiusTokenNames)[number]
export type LumenShadowTokenName = (typeof lumenShadowTokenNames)[number]
export type LumenTypographyTokenName = (typeof lumenTypographyTokenNames)[number]
export type LumenMotionTokenName = (typeof lumenMotionTokenNames)[number]
export type LumenStructureTokenName = (typeof lumenStructureTokenNames)[number]
export type LumenThemeTokenName = (typeof lumenTokenNames)[number]

export const exportThemeCss = (tokens: LumenThemeTokens, selector = ':root'): string => {
  const lines = lumenTokenNames
    .filter(token => tokens[token])
    .map(token => {
      const value = tokens[token] ?? ''

      return `  --${token}: ${value};`
    })

  return `${selector} {\n${lines.join('\n')}\n}`
}

const knownThemeTokenNameSet = new Set<string>(lumenTokenNames)

const isHexDigitCode = (code: number): boolean =>
  (code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102)

const isCssWhitespaceCode = (code: number): boolean =>
  code === 32 || code === 9 || code === 10 || code === 12 || code === 13

const isThemeIdentifierCharacter = (code: number): boolean =>
  (code >= 48 && code <= 57) ||
  (code >= 65 && code <= 90) ||
  (code >= 97 && code <= 122) ||
  code === 45 ||
  code === 95 ||
  code === 92 ||
  code >= 128

const readCssEscapeEnd = (css: string, backslashIndex: number): number => {
  let cursor = backslashIndex + 1

  if (cursor >= css.length) return cursor

  if (!isHexDigitCode(css.charCodeAt(cursor))) return cursor + 1

  let hexCount = 0

  while (cursor < css.length && hexCount < 6 && isHexDigitCode(css.charCodeAt(cursor))) {
    cursor += 1

    hexCount += 1
  }

  if (css.charCodeAt(cursor) === 13 && css.charCodeAt(cursor + 1) === 10) {
    return cursor + 2
  }

  return isCssWhitespaceCode(css.charCodeAt(cursor)) ? cursor + 1 : cursor
}

const readThemeIdentifierEnd = (css: string, start: number): number => {
  let cursor = start

  while (cursor < css.length) {
    const code = css.charCodeAt(cursor)

    if (code === 92) {
      cursor = readCssEscapeEnd(css, cursor)

      continue
    }

    if (!isThemeIdentifierCharacter(code)) break

    cursor += 1
  }

  return cursor
}

const getThemeDeclarationTokenName = (
  css: string,
  identifierStart: number,
  identifierEnd: number
): string | undefined => {
  if (
    identifierEnd - identifierStart <= 2 ||
    css.charCodeAt(identifierStart) !== 45 ||
    css.charCodeAt(identifierStart + 1) !== 45 ||
    css.charCodeAt(identifierEnd) !== 58
  ) {
    return undefined
  }

  const tokenName = css.slice(identifierStart + 2, identifierEnd)

  return knownThemeTokenNameSet.has(tokenName) ? tokenName : undefined
}

const skipCssComment = (css: string, index: number): number => {
  const closeIndex = css.indexOf('*/', index + 2)

  return closeIndex === -1 ? css.length : closeIndex + 2
}

const skipCssString = (css: string, index: number): number => {
  const quoteCode = css.charCodeAt(index)
  let cursor = index + 1

  while (cursor < css.length) {
    const code = css.charCodeAt(cursor)

    if (code === quoteCode) return cursor + 1

    if (code === 10 || code === 12 || code === 13) return cursor

    if (code === 92) {
      if (cursor + 1 >= css.length) return css.length

      if (css.charCodeAt(cursor + 1) === 13 && css.charCodeAt(cursor + 2) === 10) {
        cursor += 3
      } else {
        cursor += 2
      }

      continue
    }

    cursor += 1
  }

  return css.length
}

const findThemeDeclarationEnd = (css: string, index: number): number => {
  let cursor = index

  while (cursor < css.length) {
    const code = css.charCodeAt(cursor)

    if (code === 59) return cursor

    if (code === 34 || code === 39) {
      cursor = skipCssString(css, cursor)

      continue
    }

    if (code === 47 && css.charCodeAt(cursor + 1) === 42) {
      cursor = skipCssComment(css, cursor)

      continue
    }

    if (code === 92) {
      cursor = readCssEscapeEnd(css, cursor)

      continue
    }

    cursor += 1
  }

  return -1
}

const skipCssTrivia = (css: string, index: number): number => {
  const code = css.charCodeAt(index)

  if (code === 47 && css.charCodeAt(index + 1) === 42) {
    return skipCssComment(css, index)
  }

  if (code === 34 || code === 39) {
    return skipCssString(css, index)
  }

  return -1
}

export const parseThemeCss = (css: string): LumenThemeTokens => {
  const tokens: LumenThemeTokens = {}
  let index = 0

  while (index < css.length) {
    const triviaEnd = skipCssTrivia(css, index)

    if (triviaEnd !== -1) {
      index = triviaEnd

      continue
    }

    if (!isThemeIdentifierCharacter(css.charCodeAt(index))) {
      index += 1

      continue
    }

    const identifierStart = index
    const identifierEnd = readThemeIdentifierEnd(css, identifierStart)
    const tokenName = getThemeDeclarationTokenName(css, identifierStart, identifierEnd)

    if (!tokenName) {
      index = identifierEnd

      continue
    }

    index = identifierEnd + 1

    const semicolonIndex = findThemeDeclarationEnd(css, index)

    if (semicolonIndex === -1) break

    if (semicolonIndex > index && !Object.hasOwn(tokens, tokenName)) {
      tokens[tokenName] = css.slice(index, semicolonIndex).trim()
    }

    index = semicolonIndex + 1
  }

  return tokens
}

const replaceTrailingIntegerPercentage = (value: string, replacement: number): string => {
  if (!value.endsWith('%')) return value

  let digitStart = value.length - 2

  while (digitStart >= 0) {
    const character = value[digitStart]

    if (character === undefined || character < '0' || character > '9') break

    digitStart -= 1
  }

  const percentageStart = digitStart + 1

  if (percentageStart === value.length - 1) return value

  return `${value.slice(0, percentageStart)}${replacement}%`
}

const getHueFromToken = (value: string): number => {
  const hue = Number(value.trim().split(/\s+/)[0])

  return Number.isFinite(hue) ? normalizeHue(hue) : 221
}

const createGlassThemeTokens = (
  hue: number,
  scheme: 'dark' | 'light' = 'light'
): Pick<LumenThemeTokens, LumenGlassTokenName> => {
  const h = normalizeHue(hue)

  if (scheme === 'dark') {
    return {
      'glass-bg': `${h} 20% 13% / 0.78`,
      'glass-bg-strong': `${h} 20% 13% / 0.9`,
      'glass-bg-subtle': `${h} 20% 13% / 0.64`,
      'glass-blur': '22px',
      'glass-border': `${h} 30% 92% / 0.24`,
      'glass-brightness': '1',
      'glass-edge': `${h} 40% 98% / 0.24`,
      'glass-edge-soft': `${h} 40% 98% / 0.08`,
      'glass-highlight': `${h} 30% 96% / 0.1`,
      'glass-refraction': `${h} 91% 56% / 0.1`,
      'glass-saturate': '1.7',
      'glass-shade': `${h} 40% 3% / 0.3`,
      'glass-shadow': '0 1px 2px hsl(0 0% 0% / 0.3), 0 16px 40px hsl(0 0% 0% / 0.34), 0 40px 96px hsl(0 0% 0% / 0.38)'
    }
  }

  return {
    'glass-bg': '0 0% 100% / 0.55',
    'glass-bg-strong': '0 0% 100% / 0.72',
    'glass-bg-subtle': '0 0% 100% / 0.38',
    'glass-blur': '22px',
    'glass-border': `${h} 30% 100% / 0.55`,
    'glass-brightness': '1.05',
    'glass-edge': '0 0% 100% / 0.9',
    'glass-edge-soft': '0 0% 100% / 0.34',
    'glass-highlight': '0 0% 100% / 0.85',
    'glass-refraction': `${h} 83% 53% / 0.08`,
    'glass-saturate': '1.7',
    'glass-shade': `${h} 47% 11% / 0.07`,
    'glass-shadow': `0 1px 2px hsl(${h} 47% 11% / 0.08), 0 12px 32px hsl(${h} 47% 11% / 0.12), 0 32px 80px hsl(${h} 47% 11% / 0.14)`
  }
}

const lumenRadiusTokens: Pick<LumenThemeTokens, LumenRadiusTokenName> = {
  'ui-radius': lumenRadius.base,
  'ui-radius-lg': lumenRadius.lg,
  'ui-radius-sm': lumenRadius.sm
}

const lumenTypographyTokens: Pick<LumenThemeTokens, LumenTypographyTokenName> = {
  'ui-font': lumenFont
}

const lumenMotionTokens: Pick<LumenThemeTokens, LumenMotionTokenName> = {
  'ui-duration': '160ms',
  'ui-duration-entrance': '700ms',
  'ui-duration-fast': '120ms',
  'ui-duration-scene': '1000ms',
  'ui-duration-slow': '300ms',
  'ui-ease': 'cubic-bezier(0.32, 0.72, 0, 1)',
  'ui-ease-accelerate': 'cubic-bezier(0.4, 0, 1, 1)',
  'ui-ease-emphasized': 'cubic-bezier(0.22, 1, 0.36, 1)',
  'ui-ease-in-out': 'cubic-bezier(0.76, 0, 0.24, 1)'
}

const createShadowTokens = (
  hue: number,
  scheme: 'dark' | 'light' = 'light'
): Pick<LumenThemeTokens, LumenShadowTokenName> => {
  if (scheme === 'dark') {
    return {
      'ui-shadow-lg': '0 28px 80px hsl(0 0% 0% / 0.36)',
      'ui-shadow-md': '0 12px 32px hsl(0 0% 0% / 0.24)',
      'ui-shadow-sm': '0 1px 2px hsl(0 0% 0% / 0.18)'
    }
  }

  const h = normalizeHue(hue)

  return {
    'ui-shadow-lg': `0 24px 64px hsl(${h} 47% 11% / 0.14)`,
    'ui-shadow-md': `0 8px 24px hsl(${h} 47% 11% / 0.08)`,
    'ui-shadow-sm': `0 1px 2px hsl(${h} 47% 11% / 0.06)`
  }
}

const createStructureTokens = (
  hue: number,
  scheme: 'dark' | 'light' = 'light'
): Pick<LumenThemeTokens, LumenStructureTokenName> => ({
  ...lumenRadiusTokens,
  ...createShadowTokens(hue, scheme),
  ...lumenTypographyTokens,
  ...lumenMotionTokens,
  'ui-border-width': '1px',
  'ui-space-zero': '0rem',
  'ui-space-xs': `${lumenSpacing.xs / 16}rem`,
  'ui-space-sm': `${lumenSpacing.sm / 16}rem`,
  'ui-space-md': `${lumenSpacing.md / 16}rem`,
  'ui-space-lg': `${lumenSpacing.lg / 16}rem`,
  'ui-space-xl': `${lumenSpacing.xl / 16}rem`,
  'ui-space-2xl': `${lumenSpacing['2xl'] / 16}rem`,
  'ui-space-3xl': `${lumenSpacing['3xl'] / 16}rem`,
  'ui-space-4xl': `${lumenSpacing['4xl'] / 16}rem`,
  'ui-space-5xl': `${lumenSpacing['5xl'] / 16}rem`
})

export const mergeThemeTokens = (tokens: LumenThemeTokens, overrides: Partial<LumenThemeTokens>): LumenThemeTokens => ({
  ...tokens,
  ...Object.fromEntries(Object.entries(overrides).filter((entry): entry is [string, string] => Boolean(entry[1])))
})

export interface LumenThemePresetOptions {
  scheme?: 'dark' | 'light'
  overrides?: Partial<LumenThemeTokens>
}

/** A preset configures tokens; components retain explicit control of glass surfaces. */
export const createThemePreset = (
  preset: LumenThemePreset = 'default',
  options: LumenThemePresetOptions = {}
): LumenThemeTokens => {
  const scheme = options.scheme ?? 'light'
  const definition = lumenThemePresetDefinitions[preset]

  const colors = Object.fromEntries(
    lumenSemanticColorTokenNames.map(name => [
      name,
      Object.entries(lumenCssColorTokens[scheme]).find(
        ([key]) => key === name.replaceAll(/-([a-z])/g, (_match: string, character: string) => character.toUpperCase())
      )?.[1] ?? ''
    ])
  )

  const tokens: LumenThemeTokens = {
    ...colors,
    ...definition.cssColors[scheme],
    ...createGlassThemeTokens(220, scheme),
    ...createStructureTokens(222, scheme),
    ...definition.effects[scheme],
    'ui-border-width': `${definition.borderWidth}px`,
    'ui-font': definition.fontFamily
      .map(family => (['ui-sans-serif', 'system-ui', 'sans-serif'].includes(family) ? family : `"${family}"`))
      .join(', '),
    'ui-radius-sm': `${(lumenRadii.sm / 16) * definition.radiusScale}rem`,
    'ui-radius': `${(lumenRadii.md / 16) * definition.radiusScale}rem`,
    'ui-radius-lg': `${(lumenRadii.lg / 16) * definition.radiusScale}rem`,
    ...Object.fromEntries(
      Object.entries(lumenSpacing).map(([name, value]) => [
        `ui-space-${name}`,
        `${(value * definition.spacingScale) / 16}rem`
      ])
    )
  }

  // Generated definitions are literal types; read the scale as a number so a future flat preset still works.
  const elevationScale: number = definition.elevationScale

  if (elevationScale === 0) {
    for (const name of lumenShadowTokenNames) tokens[name] = 'none'
  }

  return mergeThemeTokens(tokens, options.overrides ?? {})
}

export const createThemePalette = (brand: string, accent = brand): LumenThemeTokens => ({
  accent,
  brand,
  'brand-soft': replaceTrailingIntegerPercentage(brand, 96),
  'brand-solid': brand,
  'on-brand': '0 0% 100%',
  canvas: '0 0% 100%',
  danger: '0 84% 60%',
  ink: '222 47% 11%',
  'ink-muted': '215 12% 48%',
  'ink-soft': '215 16% 32%',
  line: '220 13% 86%',
  'on-danger': '0 0% 0%',
  success: '142 71% 36%',
  surface: '0 0% 100%',
  'surface-muted': '220 14% 96%',
  'surface-strong': '220 13% 91%',
  warning: '38 92% 50%',
  ...createGlassThemeTokens(getHueFromToken(brand)),
  ...createStructureTokens(getHueFromToken(brand))
})

export interface LumenThemeFromHueOptions {
  accentHue?: number
  scheme?: 'dark' | 'light'
}

/**
 * Derives a complete token set from a single brand hue.
 * Neutral surfaces pick up a faint tint of the hue; the accent sits 150deg
 * away on the wheel. Status colors stay fixed for recognizability.
 * `brand` keeps its hue and saturation, and its lightness moves from the seed
 * until it reads as text on `canvas`, `surface`, `surface-muted` and `brand-soft`.
 * The lumen-astro ThemeBuilder runtime calls this through `createThemeBuilderTokens`;
 * `theme_builder_tokens_from_hue` in lumen-dioxus mirrors it.
 */
export const createThemeFromHue = (hue: number, options: LumenThemeFromHueOptions = {}): LumenThemeTokens => {
  const h = normalizeHue(hue)
  const accentHue = normalizeHue(options.accentHue ?? h + 150)

  if (options.scheme === 'dark') {
    const canvas = `${h} 24% 8%`
    const surface = `${h} 18% 11%`
    const surfaceMuted = `${h} 16% 15%`
    const brandSoft = `${h} 80% 16%`

    return {
      accent: `${accentHue} 70% 48%`,
      brand: fitBrandText({ h, s: 88, l: 60 }, [canvas, surface, surfaceMuted, brandSoft], 1),
      'brand-soft': brandSoft,
      'brand-solid': `${h} 88% 46%`,
      'on-brand': '0 0% 100%',
      canvas,
      danger: '0 84% 65%',
      ink: `${h} 20% 96%`,
      'ink-muted': `${h} 10% 62%`,
      'ink-soft': `${h} 14% 77%`,
      line: `${h} 14% 26%`,
      'on-danger': `${h} 24% 8%`,
      success: '142 69% 45%',
      surface,
      'surface-muted': surfaceMuted,
      'surface-strong': `${h} 14% 22%`,
      warning: '38 92% 55%',
      ...createGlassThemeTokens(h, 'dark'),
      ...createStructureTokens(h, 'dark')
    }
  }

  const canvas = `${h} 20% 99%`
  const surface = `${h} 20% 100%`
  const surfaceMuted = `${h} 16% 96%`
  const brandSoft = `${h} 90% 96%`

  return {
    accent: `${accentHue} 70% 40%`,
    brand: fitBrandText({ h, s: 85, l: 53 }, [canvas, surface, surfaceMuted, brandSoft], -1),
    'brand-soft': brandSoft,
    'brand-solid': `${h} 85% 45%`,
    'on-brand': '0 0% 100%',
    canvas,
    danger: '0 84% 60%',
    ink: `${h} 40% 11%`,
    'ink-muted': `${h} 10% 48%`,
    'ink-soft': `${h} 14% 32%`,
    line: `${h} 14% 86%`,
    'on-danger': '0 0% 0%',
    success: '142 71% 36%',
    surface,
    'surface-muted': surfaceMuted,
    'surface-strong': `${h} 14% 91%`,
    warning: '38 92% 50%',
    ...createGlassThemeTokens(h),
    ...createStructureTokens(h)
  }
}

const hueToUnitRgb = (hue: number, chroma: number, secondary: number): [number, number, number] => {
  if (hue < 60) return [chroma, secondary, 0]

  if (hue < 120) return [secondary, chroma, 0]

  if (hue < 180) return [0, chroma, secondary]

  if (hue < 240) return [0, secondary, chroma]

  if (hue < 300) return [secondary, 0, chroma]

  return [chroma, 0, secondary]
}

const hslToRgb = (value: string): [number, number, number] => {
  const colorPart = (value.split('/')[0] ?? '').trim()

  const [rawHue = 0, rawSaturation = 0, rawLightness = 0] = colorPart.replaceAll('%', '').split(/\s+/).map(Number)

  const hue = Number.isFinite(rawHue) ? ((rawHue % 360) + 360) % 360 : 0
  const saturation = clampHslPercentage(rawSaturation)
  const lightness = clampHslPercentage(rawLightness)
  const s = saturation / 100
  const l = lightness / 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = hueToUnitRgb(hue, c, x)

  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
}

const getRelativeLuminance = ([r, g, b]: [number, number, number]): number => {
  const [red, green, blue] = [r, g, b].map(channel => {
    const value = channel / 255

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0)
}

/** The WCAG contrast ratio before `getContrastRatio` rounds it, as axe compares it. */
const getUnroundedContrastRatio = (foreground: string, background: string): number => {
  const foregroundLuminance = getRelativeLuminance(hslToRgb(foreground))
  const backgroundLuminance = getRelativeLuminance(hslToRgb(background))
  const lighter = Math.max(foregroundLuminance, backgroundLuminance)
  const darker = Math.min(foregroundLuminance, backgroundLuminance)

  return (lighter + 0.05) / (darker + 0.05)
}

export const getContrastRatio = (foreground: string, background: string): number =>
  Number(getUnroundedContrastRatio(foreground, background).toFixed(2))

/** WCAG AA for normal text: `brand` colors links and the text of pressed and selected controls. */
const brandTextContrast = 4.5

/** Fits on the unrounded ratio, so a brand never passes only because 4.495:1 rounds to 4.5:1. */
const fitBrandText = (seed: HslChannels, backgrounds: readonly string[], direction: 1 | -1): string =>
  formatHslChannels(fitContrast(seed, backgrounds, direction, brandTextContrast, getUnroundedContrastRatio))

export const scoreThemeContrast = (
  tokens: LumenThemeTokens,
  foreground = 'ink',
  background = 'canvas'
): LumenContrastScore => {
  const ratio = getContrastRatio(tokens[foreground] ?? '0 0% 0%', tokens[background] ?? '0 0% 100%')

  return {
    ratio,
    wcagAA: ratio >= 4.5,
    wcagAAA: ratio >= 7
  }
}

export const suggestReadableInk = (background: string): LumenThemeContrastSuggestion => {
  const darkForeground = '0 0% 0%'
  const lightForeground = '0 0% 100%'
  const darkRatio = getContrastRatio(darkForeground, background)
  const lightRatio = getContrastRatio(lightForeground, background)

  return darkRatio >= lightRatio
    ? { background, foreground: darkForeground, ratio: darkRatio }
    : { background, foreground: lightForeground, ratio: lightRatio }
}

export const tuneThemeContrast = (
  tokens: LumenThemeTokens,
  foreground = 'ink',
  background = 'canvas'
): LumenThemeTokens => {
  const current = scoreThemeContrast(tokens, foreground, background)

  if (current.wcagAA) return { ...tokens }

  const suggestion = suggestReadableInk(tokens[background] ?? '0 0% 100%')

  return {
    ...tokens,
    [foreground]: suggestion.foreground
  }
}
