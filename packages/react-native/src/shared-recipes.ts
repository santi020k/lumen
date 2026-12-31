import type { LumenSkeletonPattern } from '@santi020k/lumen-core/loading'

import type { LumenSurfacePadding, LumenSurfaceRadius } from './primitives.js'
import {
  type LumenToneMixTone,
  mixLumenColors,
  resolveLumenCardBorderColor,
  resolveLumenToneSurface
} from './recipes.js'
import { hasLumenDotsTreatments, type LumenTheme } from './theme.js'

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

// Inline toned alerts tint one step stronger than toasts (styles.css `.ui-alert.ui-alert--*`).
const inlineAlertFill = { danger: 0.09, success: 0.09, warning: 0.12 } as const

/**
 * Inline alert surfaces. The neutral alert keeps the surface and line edge; toned alerts drop the border
 * and carry a slightly stronger opaque tint than a floating toast, like web inline alerts.
 */
export const resolveLumenInlineAlertColors = (
  colors: LumenTheme['colors'],
  variant: LumenAlertVariant
): LumenAlertColors => {
  if (variant === 'default') return resolveLumenAlertColors(colors, variant)

  const tone = alertTone(variant)

  return {
    backgroundColor: mixLumenColors(colors[tone], colors.surface, inlineAlertFill[tone]),
    borderColor: 'transparent',
    color: colors.ink
  }
}

/** The leading status icon color: brand for the neutral alert and the tone for status alerts, like web. */
export const resolveLumenAlertIconColor = (colors: LumenTheme['colors'], variant: LumenAlertVariant): string =>
  variant === 'default' ? colors.brand : colors[alertTone(variant)]

export const resolveLumenAvatarSize = (size: LumenAvatarSize): number => {
  if (size === 'sm') return 32

  if (size === 'lg') return 56

  return 40
}

/**
 * A round avatar uses half its side. A rounded square takes the theme's medium radius, capped so a
 * large theme radius can't turn it back into a circle.
 */
export const resolveLumenAvatarRadius = (dimension: number, rounded: boolean, themeRadius: number): number => {
  const half = dimension / 2

  if (!rounded) return half

  const cap = half / 2
  return Number.isFinite(themeRadius) ? Math.min(cap, Math.max(0, themeRadius)) : cap
}

const lumenProgressMaxSegments = 24
const lumenProgressSegmentGap = 3

/** One cell draws the plain track. Requests are whole cells from 1 through 24; nonfinite input is 1. */
export const resolveLumenProgressSegments = (segments: number): number => {
  if (!Number.isFinite(segments)) return 1

  return Math.min(lumenProgressMaxSegments, Math.max(1, Math.floor(segments)))
}

/**
 * The gap narrows on small tracks so every cell stays at least as wide as a gap. Before the track
 * is measured, the cells share the space with the preferred gap.
 */
export const resolveLumenProgressSegmentGap = (width: number, segments: number): number => {
  const cells = resolveLumenProgressSegments(segments)

  if (cells === 1) return 0

  if (!Number.isFinite(width) || width <= 0) return lumenProgressSegmentGap

  return Math.min(lumenProgressSegmentGap, width / (2 * cells - 1))
}

/**
 * The percentages at which cell `index` starts and finishes filling. A continuous fill covers the
 * cell linearly between them, so cells fill in turn and a value can end partway through one.
 */
export const resolveLumenProgressCellRange = (index: number, segments: number): [number, number] => {
  const cells = resolveLumenProgressSegments(segments)
  const safeIndex = Number.isFinite(index) ? Math.min(cells - 1, Math.max(0, Math.floor(index))) : 0

  return [(safeIndex * 100) / cells, ((safeIndex + 1) * 100) / cells]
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

/** The Dots halftone edge for one card, in density-independent pixels. Internal to the package. */
export interface LumenCardHalftone {
  band: number
  color: string
  diameter: number
  pitch: number
  /** Each row's dot center below the card's top edge and its opacity. */
  rows: readonly { opacity: number; y: number }[]
}

// `dots.css`: a 1rem band of 6px brand dots at 0.3 alpha in light schemes and 0.38 in dark ones.
export const lumenCardHalftoneMetrics = {
  band: 16,
  darkOpacity: 0.38,
  // The solid core of the web's `radial-gradient(circle closest-side, … 70%, transparent)` tile.
  dotScale: 0.7,
  lightOpacity: 0.3,
  pitch: 6
} as const

/** The opacity of a dot centered `y` below the top edge, fading to zero at the band's end. */
export const resolveLumenCardHalftoneOpacity = (base: number, y: number, band: number): number =>
  !Number.isFinite(y) || y < 0 || !Number.isFinite(band) || band <= 0 ? 0 : base * Math.max(0, 1 - y / band)

/**
 * Still brand dots that fade out over the top band of a standard raised card in the Dots theme, as
 * on the web. Muted, tonal and glass cards stay flat, and increased contrast drops the decoration.
 */
export const resolveLumenCardHalftone = (
  theme: LumenTheme,
  variant: LumenCardVariant,
  increasedContrast = false
): LumenCardHalftone | null => {
  if (!hasLumenDotsTreatments(theme) || variant !== 'default' || increasedContrast) return null

  if (theme.appearance?.material === 'glass') return null

  const { band, darkOpacity, dotScale, lightOpacity, pitch } = lumenCardHalftoneMetrics
  const base = theme.scheme === 'dark' ? darkOpacity : lightOpacity
  const rows: { opacity: number; y: number }[] = []

  for (let y = pitch / 2; y < band; y += pitch) {
    rows.push({ opacity: resolveLumenCardHalftoneOpacity(base, y, band), y })
  }

  return { band, color: theme.colors.brandSolid, diameter: pitch * dotScale, pitch, rows }
}

/** The skeleton fill without an explicit pattern: dots in the Dots theme, solid elsewhere. */
export const resolveLumenDefaultSkeletonPattern = (theme: LumenTheme): LumenSkeletonPattern =>
  hasLumenDotsTreatments(theme) ? 'dots' : 'solid'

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
