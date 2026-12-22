import { hslTokenToFigmaColor, type LumenFigmaColorValue } from './figma.js'
import type { LumenThemeTokens } from './theme.js'
import type { LumenPaletteGradient } from './theme-gradient.js'
import { type LumenTextRole, lumenTextStyles } from './tokens.js'

interface Shadow {
  type: 'DROP_SHADOW' | 'INNER_SHADOW'
  color: LumenFigmaColorValue
  offset: { x: number; y: number }
  radius: number
  spread: number
  blendMode: 'NORMAL'
  visible: true
}

export interface LumenFigmaThemeStyles {
  textStyles: {
    name: string
    fontFamily: string
    fontWeight: number
    fontSize: number
    maxFontSize?: number
    lineHeight: { unit: 'PERCENT'; value: number }
  }[]
  paintStyles: {
    name: string
    type: 'GRADIENT_LINEAR'
    /** CSS degrees clockwise from the upward axis, before fitting the paint to the frame. */
    angle: number
    gradientStops: { color: LumenFigmaColorValue; position: number; variable: string }[]
  }[]
  effectStyles: { name: string; effects: Shadow[] }[]
}

// Role names follow CSS. A keyed map keeps each size attached to its role regardless of object order.
const styles = {
  display: lumenTextStyles.display,
  headline: lumenTextStyles.headline,
  title: lumenTextStyles.title,
  'title-sm': lumenTextStyles.titleSm,
  lead: lumenTextStyles.lead,
  body: lumenTextStyles.body,
  'body-md': lumenTextStyles.bodyMd,
  'body-sm': lumenTextStyles.bodySm,
  label: lumenTextStyles.label,
  caption: lumenTextStyles.caption,
  micro: lumenTextStyles.micro
} satisfies Record<LumenTextRole, (typeof lumenTextStyles)[keyof typeof lumenTextStyles]>

const familyName = (stack = 'Inter') => {
  const first = stack.split(',', 1)[0]?.trim().replaceAll(/["']/gu, '') ?? ''
  return first.startsWith('Lumen ') ? first.slice(6) : first || 'Inter'
}

const shadow = (
  color: LumenFigmaColorValue,
  a: number,
  y: number,
  radius: number,
  spread: number,
  inset = false
): Shadow => ({
  type: inset ? 'INNER_SHADOW' : 'DROP_SHADOW',
  color: { ...color, a },
  offset: { x: 0, y },
  radius,
  spread,
  visible: true,
  blendMode: 'NORMAL'
})

const glow = (tokens: LumenThemeTokens, dark: boolean) => {
  const brand = hslTokenToFigmaColor(tokens['brand-solid'] ?? '')
  const hairline = shadow(brand, dark ? 0.22 : 0.1, 0, 0, 1)
  const edge = dark
    ? shadow(hslTokenToFigmaColor('0 0% 100%'), 0.08, 1, 0, 0, true)
    : shadow(hslTokenToFigmaColor(tokens.ink ?? ''), 0.06, 1, 2, 0)
  const small = [hairline, edge]
  const medium = dark
    ? [...small, shadow(brand, 0.35, 0, 24, -6), shadow(hslTokenToFigmaColor('0 0% 0%'), 0.6, 12, 32, -12)]
    : [...small, shadow(brand, 0.22, 8, 24, -8)]
  const large = [...medium, dark ? shadow(brand, 0.4, 0, 48, -12) : shadow(brand, 0.28, 24, 56, -16)]
  return [
    { name: 'glow/sm', effects: small },
    { name: 'glow/md', effects: medium },
    { name: 'glow/lg', effects: large }
  ]
}

/** Derived styles are regenerated from the pack. Only variables participate in import. */
export const figmaThemeStyles = (
  tokens: LumenThemeTokens,
  rootFontSize: number,
  dark: boolean,
  gradient: LumenPaletteGradient | undefined,
  stopNames: readonly [string, string, string]
): LumenFigmaThemeStyles => {
  const scale = rootFontSize / 16
  const fontFamily = familyName(tokens['ui-font'])
  return {
    textStyles: Object.entries(styles).map(([role, style]) => ({
      name: `text/${role}`,
      fontFamily,
      fontSize: style.fontSize * scale,
      ...('maxFontSize' in style ? { maxFontSize: style.maxFontSize * scale } : {}),
      fontWeight: style.fontWeight,
      lineHeight: { unit: 'PERCENT', value: Math.round(style.lineHeight * 100) }
    })),
    paintStyles: gradient
      ? [
          {
            name: 'brand/fill',
            type: 'GRADIENT_LINEAR',
            angle: gradient.angle,
            gradientStops: ([0, 1, 2] as const).map(index => ({
              position: index / 2,
              color: hslTokenToFigmaColor(gradient.stops[index]),
              variable: stopNames[index]
            }))
          }
        ]
      : [],
    effectStyles: glow(tokens, dark)
  }
}
