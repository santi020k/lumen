import { lumenTokenDescriptions } from './figma-token-descriptions.js'
import type {
  LumenColorTokenName,
  LumenGlassEffectTokenName,
  LumenStructureTokenName,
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
