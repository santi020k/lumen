import type {
  LumenColorTokenName,
  LumenGlassEffectTokenName,
  LumenStructureTokenName,
  LumenThemeTokenName,
  LumenThemeTokens
} from './theme.js'
import {
  lumenColorTokenNames,
  lumenGlassEffectTokenNames,
  lumenStructureTokenNames
} from './theme.js'

export interface LumenFigmaColorValue {
  a: number
  b: number
  g: number
  r: number
}

export interface LumenFigmaVariable {
  cssValue: string
  description: string
  name: string
  type: 'COLOR'
  value: LumenFigmaColorValue
}

export interface LumenFigmaVariableMode {
  name: string
  variables: LumenFigmaVariable[]
}

export interface LumenFigmaVariableCollection {
  collectionName: string
  modes: LumenFigmaVariableMode[]
}

export interface LumenFigmaVariableExportOptions {
  collectionName?: string
  modeName?: string
  variablePrefix?: string
}

export type LumenDesignTokenType =
  | 'color' |
  'cubicBezier' |
  'dimension' |
  'duration' |
  'fontFamily' |
  'number' |
  'shadow'

export interface LumenDesignToken {
  $description: string
  $type: 'color'
  $value: string
}

export interface LumenEffectDesignToken {
  $description: string
  $type: Exclude<LumenDesignTokenType, 'color'>
  $value: number | string
}

export interface LumenStructureDesignToken {
  $description: string
  $type: Exclude<LumenDesignTokenType, 'color'>
  $value: string
}

export interface LumenDesignTokenExport {
  color: Partial<Record<LumenColorTokenName, LumenDesignToken>>
  effect?: Partial<Record<LumenGlassEffectTokenName, LumenEffectDesignToken>>
  structure?: Partial<Record<LumenStructureTokenName, LumenStructureDesignToken>>
}

const lumenTokenDescriptions = {
  accent: 'Secondary action and emphasis color.',
  brand: 'Primary brand color for accents and active states.',
  'brand-soft': 'Soft brand tint for selected or decorative surfaces.',
  'brand-solid': 'Solid brand fill for high-emphasis controls.',
  canvas: 'Base app or page background.',
  danger: 'Destructive, error, or critical status color.',
  'glass-bg': 'Default translucent glass fill.',
  'glass-bg-strong': 'Stronger translucent glass fill for floating surfaces.',
  'glass-bg-subtle': 'Subtle translucent glass fill for nested surfaces.',
  'glass-blur': 'Backdrop blur amount for glass surfaces.',
  'glass-border': 'Translucent glass border color.',
  'glass-brightness': 'Backdrop brightness multiplier for glass surfaces.',
  'glass-edge': 'Specular top edge color for glass surfaces.',
  'glass-edge-soft': 'Soft inner edge color for glass surfaces.',
  'glass-highlight': 'Glass highlight overlay color.',
  'glass-refraction': 'Tint used for glass refraction glow.',
  'glass-saturate': 'Backdrop saturation multiplier for glass surfaces.',
  'glass-shade': 'Inner glass shade color.',
  'glass-shadow': 'Layered depth shadow for glass surfaces.',
  ink: 'Primary readable foreground color.',
  'ink-muted': 'Muted foreground color for secondary content.',
  'ink-soft': 'Soft foreground color for tertiary content.',
  line: 'Borders, dividers, and structural lines.',
  'on-brand': 'Readable foreground placed on a solid brand fill.',
  'on-danger': 'Readable foreground placed on a solid danger fill.',
  success: 'Positive or complete status color.',
  surface: 'Default component surface.',
  'surface-muted': 'Subtle component surface.',
  'surface-strong': 'Raised or stronger component surface.',
  'ui-duration': 'Base transition duration for interactive states.',
  'ui-border-width': 'Structural border width; focus indicators remain independent.',
  'ui-space-zero': 'Zero spacing.',
  'ui-space-xs': 'Extra small spacing.',
  'ui-space-sm': 'Small spacing.',
  'ui-space-md': 'Medium spacing.',
  'ui-space-lg': 'Large spacing.',
  'ui-space-xl': 'Extra large spacing.',
  'ui-space-2xl': 'Section spacing.',
  'ui-space-3xl': 'Large section spacing.',
  'ui-duration-fast': 'Fast transition duration for small state changes.',
  'ui-duration-slow': 'Slow transition duration for larger movements.',
  'ui-duration-entrance': 'Editorial entrance duration for reveals and split text.',
  'ui-duration-scene': 'Scene duration for curtains and page-level transitions.',
  'ui-ease': 'Standard easing curve for interface motion.',
  'ui-ease-emphasized': 'Emphasized easing curve for entrances and overlays.',
  'ui-ease-in-out': 'Symmetric easing curve for movement between two resting states.',
  'ui-ease-accelerate': 'Accelerating easing curve for exits that do not settle.',
  'ui-font': 'Default interface font family stack.',
  'ui-radius': 'Base corner radius for controls and surfaces.',
  'ui-radius-lg': 'Large corner radius for cards and floating surfaces.',
  'ui-radius-sm': 'Small corner radius for compact controls.',
  'ui-shadow-lg': 'High-elevation shadow for overlays and popovers.',
  'ui-shadow-md': 'Medium-elevation shadow for raised surfaces.',
  'ui-shadow-sm': 'Low-elevation shadow for resting surfaces.',
  warning: 'Cautionary status color.'
} as const satisfies Record<LumenThemeTokenName, string>

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

const parseHslNumber = (value: string, allowPercent = false): number => {
  const number = allowPercent && value.endsWith('%') ? value.slice(0, -1) : value

  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu.test(number) ? Number(number) : NaN
}

const parseHslToken = (value: string) => {
  const parts = value.split('/').map(part => part.trim())
  const [color = '', alpha = '1'] = parts
  const channels = color.split(/\s+/)

  const [hue = NaN, saturation = NaN, lightness = NaN] = channels
    .map((channel, index) => parseHslNumber(channel, index > 0))

  const opacity = parseHslNumber(alpha)

  if (
    parts.length > 2 || channels.length !== 3 ||
    ![hue, saturation, lightness, opacity].every(Number.isFinite)
  ) {
    throw new Error(`Expected an HSL token value, received "${value}".`)
  }

  return {
    alpha: clamp(opacity, 0, 1),
    hue: ((hue % 360) + 360) % 360,
    lightness: clamp(lightness, 0, 100),
    saturation: clamp(saturation, 0, 100)
  }
}

const hslTokenToRgb = (value: string): [number, number, number] => {
  const { hue, lightness, saturation } = parseHslToken(value)
  const s = saturation / 100
  const l = lightness / 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - c / 2
  let rgb: [number, number, number] = [c, 0, x]

  if (hue < 60) {
    rgb = [c, x, 0]
  } else if (hue < 120) {
    rgb = [x, c, 0]
  } else if (hue < 180) {
    rgb = [0, c, x]
  } else if (hue < 240) {
    rgb = [0, x, c]
  } else if (hue < 300) {
    rgb = [x, 0, c]
  }

  return rgb.map(channel => Math.round((channel + m) * 255)) as [number, number, number]
}

const channelToHex = (channel: number): string => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0')

export const hslTokenToFigmaColor = (value: string): LumenFigmaColorValue => {
  const [r, g, b] = hslTokenToRgb(value)
  const { alpha } = parseHslToken(value)

  return {
    a: alpha,
    b: b / 255,
    g: g / 255,
    r: r / 255
  }
}

export const hslTokenToHexColor = (value: string): string => {
  const [r, g, b] = hslTokenToRgb(value)
  const { alpha } = parseHslToken(value)
  const hex = `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`

  return alpha < 1 ? `${hex}${channelToHex(alpha * 255)}` : hex
}

export const createFigmaVariableName = (
  token: LumenColorTokenName,
  prefix = 'color'
): string => `${prefix}/${token.replaceAll('-', '/')}`

export const exportThemeFigmaVariables = (
  tokens: LumenThemeTokens,
  options: LumenFigmaVariableExportOptions = {}
): LumenFigmaVariableCollection => {
  const collectionName = options.collectionName ?? 'Lumen theme'
  const modeName = options.modeName ?? 'Light'
  const variablePrefix = options.variablePrefix ?? 'color'
  const variables: LumenFigmaVariable[] = []

  for (const token of lumenColorTokenNames) {
    const value = tokens[token]

    if (!value) continue

    variables.push({
      cssValue: `hsl(${value})`,
      description: lumenTokenDescriptions[token],
      name: createFigmaVariableName(token, variablePrefix),
      type: 'COLOR' as const,
      value: hslTokenToFigmaColor(value)
    })
  }

  return {
    collectionName,
    modes: [{ name: modeName, variables }]
  }
}

const getEffectDesignTokenType = (
  token: LumenGlassEffectTokenName
): Exclude<LumenDesignTokenType, 'color'> => {
  if (token === 'glass-blur') return 'dimension'

  if (token === 'glass-shadow') return 'shadow'

  return 'number'
}

const getEffectDesignTokenValue = (
  token: LumenGlassEffectTokenName,
  value: string
): number | string => {
  if (token === 'glass-saturate' || token === 'glass-brightness') {
    const number = Number(value)

    return Number.isFinite(number) ? number : value
  }

  return value
}

const getStructureDesignTokenType = (
  token: LumenStructureTokenName
): Exclude<LumenDesignTokenType, 'color'> => {
  if (token === 'ui-font') return 'fontFamily'

  if (token.startsWith('ui-radius') || token.startsWith('ui-space') || token === 'ui-border-width') return 'dimension'

  if (token.startsWith('ui-shadow')) return 'shadow'

  if (token.startsWith('ui-duration')) return 'duration'

  return 'cubicBezier'
}

export const exportThemeDesignTokens = (
  tokens: LumenThemeTokens
): LumenDesignTokenExport => ({
  color: Object.fromEntries(
    lumenColorTokenNames
      .filter(token => tokens[token])
      .map(token => [
        token,
        {
          $description: lumenTokenDescriptions[token],
          $type: 'color',
          $value: hslTokenToHexColor(tokens[token] ?? '')
        }
      ])
  ),
  effect: Object.fromEntries(
    lumenGlassEffectTokenNames
      .filter(token => tokens[token])
      .map(token => {
        const value = tokens[token] ?? ''

        return [
          token,
          {
            $description: lumenTokenDescriptions[token],
            $type: getEffectDesignTokenType(token),
            $value: getEffectDesignTokenValue(token, value)
          }
        ]
      })
  ),
  structure: Object.fromEntries(
    lumenStructureTokenNames
      .filter(token => tokens[token])
      .map(token => [
        token,
        {
          $description: lumenTokenDescriptions[token],
          $type: getStructureDesignTokenType(token),
          $value: tokens[token] ?? ''
        }
      ])
  )
})
