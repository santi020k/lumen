import type { LumenSurfacePadding, LumenSurfaceRadius } from './primitives.js'
import { type LumenToneMixTone, resolveLumenCardBorderColor, resolveLumenToneSurface } from './recipes.js'
import type { LumenTheme } from './theme.js'

export type LumenAlertVariant = 'default' | 'destructive' | 'success' | 'warning'
export type LumenAvatarSize = 'lg' | 'md' | 'sm'
export type LumenCardVariant = 'accent' | 'default' | 'destructive' | 'muted' | 'success' | 'warning'

export const resolveLumenSurfacePadding = (theme: LumenTheme, padding: LumenSurfacePadding): number =>
  padding === 'none' ? 0 : theme.spacing[padding]

export const resolveLumenSurfaceRadius = (theme: LumenTheme, radius: LumenSurfaceRadius): number =>
  radius === 'none' ? 0 : theme.radii[radius]

const alertTone = (variant: Exclude<LumenAlertVariant, 'default'>): LumenToneMixTone =>
  variant === 'destructive' ? 'danger' : variant

export interface LumenAlertColors {
  backgroundColor: string
  borderColor: string
  /** Title color; descriptions use `inkSoft`. */
  color: string
}

/**
 * Alert and toast surfaces. Tones mix into the surface and line instead of using alpha, so a floating
 * toast stays opaque over content, and copy stays in ink for every tone, like web.
 */
export const resolveLumenAlertColors = (colors: LumenTheme['colors'], variant: LumenAlertVariant): LumenAlertColors => {
  if (variant === 'default') return { backgroundColor: colors.surface, borderColor: colors.line, color: colors.ink }

  const tone = alertTone(variant)

  return { ...resolveLumenToneSurface(colors, colors[tone], tone), color: colors.ink }
}

export const resolveLumenAvatarSize = (size: LumenAvatarSize): number => {
  if (size === 'sm') return 32

  if (size === 'lg') return 56

  return 40
}

export interface LumenCardColors {
  backgroundColor: string
  borderColor: string
}

const cardTone = (variant: 'accent' | 'destructive' | 'success' | 'warning'): LumenToneMixTone => {
  if (variant === 'destructive') return 'danger'

  // Accent has no dedicated weights, so it uses the danger and success tone mix.
  return variant === 'accent' ? 'success' : variant
}

export const resolveLumenCardColors = (theme: LumenTheme, variant: LumenCardVariant): LumenCardColors => {
  const { colors } = theme

  if (variant === 'default') return { backgroundColor: colors.surface, borderColor: resolveLumenCardBorderColor(theme) }

  // Tonal grouping has no floating edge.
  if (variant === 'muted') return { backgroundColor: colors.surfaceMuted, borderColor: 'transparent' }

  const accentColor = variant === 'destructive' ? colors.danger : colors[variant]

  return resolveLumenToneSurface(colors, accentColor, cardTone(variant))
}

export const resolveLumenCardColor = (theme: LumenTheme, variant: LumenCardVariant): string =>
  resolveLumenCardColors(theme, variant).backgroundColor

export interface LumenProgressValue {
  max: number
  percentage: number
  value: number
}

export const resolveLumenProgressValue = (value: number, max: number): LumenProgressValue => {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const finiteValue = Number.isFinite(value) ? value : 0
  const safeValue = Math.min(safeMax, Math.max(0, finiteValue))

  return {
    max: safeMax,
    percentage: (safeValue / safeMax) * 100,
    value: safeValue
  }
}
