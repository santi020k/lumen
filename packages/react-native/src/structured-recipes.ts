import type { PlatformOSType, TextStyle } from 'react-native'

import {
  type LumenToneMixTone,
  type LumenToneSurfaceColors,
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenHeadingFontFamilyStyle,
  resolveLumenToneSurface
} from './recipes.js'
import type { LumenTheme } from './theme.js'

export type LumenBannerVariant = 'accent' | 'default' | 'destructive' | 'success' | 'warning'

export type LumenMetricTone = 'accent' | 'brand' | 'danger' | 'neutral' | 'success' | 'warning'

export type LumenErrorStateAnnouncement = 'assertive' | 'off' | 'polite'
export type LumenErrorStateKind = 'error' | 'offline'
export type LumenErrorStateLayout = 'compact' | 'default' | 'page'

export const resolveLumenErrorStateLiveRegion = (
  announcement: LumenErrorStateAnnouncement
): 'assertive' | 'none' | 'polite' => (announcement === 'off' ? 'none' : announcement)

export interface LumenListRowState {
  /** Pressed, or hovered by a pointer. */
  active: boolean
  selected: boolean
}

/**
 * Row fills after web list options and sidebar items: a selected row fills with brand-soft, and a resting row
 * stays transparent like `.ui-item`. A pressed or hovered row takes surface-muted, the web hover fill that
 * SwiftUI and Compose rows also use. Selection wins, as in list options, so a selected row keeps its fill
 * while pressed.
 */
export const resolveLumenListRowBackground = (colors: LumenTheme['colors'], state: LumenListRowState): string => {
  if (state.selected) return colors.brandSoft

  return state.active ? colors.surfaceMuted : 'transparent'
}

export const resolveLumenMetricColor = (colors: LumenTheme['colors'], tone: LumenMetricTone): string => {
  if (tone === 'accent') return colors.accent

  if (tone === 'brand') return colors.brand

  if (tone === 'danger') return colors.danger

  if (tone === 'success') return colors.success

  if (tone === 'warning') return colors.warning

  return colors.inkMuted
}

/** The catalog icon a status bar or banner draws for each tone. */
export type LumenStatusBarIconName = 'circle' | 'circle-check' | 'info' | 'octagon-x' | 'triangle-exclamation-point'

export const resolveLumenStatusBarIconName = (tone: LumenMetricTone): LumenStatusBarIconName => {
  if (tone === 'accent' || tone === 'brand') return 'info'

  if (tone === 'danger') return 'octagon-x'

  if (tone === 'success') return 'circle-check'

  if (tone === 'warning') return 'triangle-exclamation-point'

  return 'circle'
}

export const resolveLumenBannerTone = (variant: LumenBannerVariant): LumenMetricTone => {
  if (variant === 'default') return 'brand'

  if (variant === 'destructive') return 'danger'

  return variant
}

const metricMixTone = (tone: LumenMetricTone): LumenToneMixTone =>
  tone === 'danger' || tone === 'warning' ? tone : 'success'

/** An opaque tone surface for metric containers, mixed like alerts instead of an alpha wash. */
export const resolveLumenMetricSurface = (
  colors: LumenTheme['colors'],
  tone: LumenMetricTone
): LumenToneSurfaceColors => resolveLumenToneSurface(colors, resolveLumenMetricColor(colors, tone), metricMixTone(tone))

export interface LumenBannerColors extends LumenToneSurfaceColors {
  accentColor: string
}

export const resolveLumenBannerColors = (
  colors: LumenTheme['colors'],
  variant: LumenBannerVariant
): LumenBannerColors => {
  const tone = resolveLumenBannerTone(variant)
  const accentColor = resolveLumenMetricColor(colors, tone)

  if (variant === 'default') return { accentColor, backgroundColor: colors.surface, borderColor: colors.line }

  return { accentColor, ...resolveLumenMetricSurface(colors, tone) }
}

export interface LumenStatColors {
  /** The icon tile's glyph color. */
  iconColor: string
  /** The icon tile's fill. */
  tileColor: string
  valueColor: string
}

// Web `.ui-stat--tone-*`: status values mix 55% of the tone into ink, and status icon tiles lay the
// tone at 12% over the surface.
const statToneValueWeight = 0.55
const statToneTileWeight = 0.12

/**
 * Stat value and icon colors (styles.css `.ui-stat`). Neutral stats read in ink with a brand icon on
 * the brand-soft tile; brand and accent use their own color; success, warning and danger mix the tone
 * into ink, or use a theme's legible status text, with a 12% tone tile.
 */
export const resolveLumenStatColors = (theme: LumenTheme, tone: LumenMetricTone): LumenStatColors => {
  const { colors } = theme

  if (tone === 'neutral') return { iconColor: colors.brand, tileColor: colors.brandSoft, valueColor: colors.ink }

  if (tone === 'brand') return { iconColor: colors.brand, tileColor: colors.brandSoft, valueColor: colors.brand }

  const toneColor = colors[tone]
  // Mixing the surface toward the tone keeps the surface when either color is not a hex token.
  const tileColor = mixLumenColors(colors.surface, toneColor, 1 - statToneTileWeight)

  if (tone === 'accent') return { iconColor: toneColor, tileColor, valueColor: toneColor }

  const valueColor = theme.appearance?.statusText ?? mixLumenColors(toneColor, colors.ink, statToneValueWeight)

  return { iconColor: valueColor, tileColor, valueColor }
}

export interface LumenStatePanelStyle {
  backgroundColor: string
  borderColor: string
  borderRadius: number
  borderStyle: 'dashed' | 'solid'
  borderWidth: number
  gap: number
  padding: number
}

// Web `.ui-empty`: a dashed edge mixing 35% muted ink into the line over the muted surface at 55%.
const emptyBorderWeight = 0.35
const emptyFillWeight = 0.55

/** The empty-state panel: a centered, dashed, softly filled panel with a 32pt inset and 12pt gap. */
export const resolveLumenEmptyStatePanel = (theme: LumenTheme): LumenStatePanelStyle => ({
  backgroundColor: mixLumenColors(theme.colors.surfaceMuted, theme.colors.surface, emptyFillWeight),
  borderColor: mixLumenColors(theme.colors.inkMuted, theme.colors.line, emptyBorderWeight),
  borderRadius: theme.radii.lg,
  borderStyle: 'dashed',
  borderWidth: 1,
  gap: theme.spacing.md,
  padding: theme.spacing['2xl']
})

// Web `.ui-error-state` separates its parts by 1.25rem, and compact panels inset 1.25rem.
const errorStateGap = 20
const compactErrorStatePadding = 20

/**
 * The error-state panel (styles.css `.ui-error-state`): a neutral surface with the card edge, so the
 * tone lives on the graphic. Compact panels tighten to a 20pt inset, a 12pt gap and the medium radius;
 * page layouts drop the frame.
 */
export const resolveLumenErrorStatePanel = (theme: LumenTheme, layout: LumenErrorStateLayout): LumenStatePanelStyle => {
  const framed = layout !== 'page'
  const compact = layout === 'compact'

  return {
    backgroundColor: framed ? theme.colors.surface : 'transparent',
    borderColor: framed ? resolveLumenCardBorderColor(theme) : 'transparent',
    borderRadius: compact ? theme.radii.md : theme.radii.lg,
    borderStyle: 'solid',
    borderWidth: resolveLumenBorderWidth(theme),
    gap: compact ? theme.spacing.md : errorStateGap,
    padding: compact ? compactErrorStatePadding : theme.spacing['2xl']
  }
}

/** Error states tint their graphic with danger; offline states stay neutral. */
export const resolveLumenErrorStateToneColor = (colors: LumenTheme['colors'], kind: LumenErrorStateKind): string =>
  kind === 'offline' ? colors.inkMuted : colors.danger

// Web `.ui-section-header__title`: an 18pt heading at 1.25 in the theme's heading face and weight (bold by
// default), with -0.01em tracking unless the theme sets its own.
const sectionTitleSize = 18
const defaultSectionTitleTracking = -0.01

/** Section titles follow the theme's heading face, weight and tracking, including Paper's serif headings. */
export const resolveLumenSectionTitleStyle = (theme: LumenTheme, platform: PlatformOSType): TextStyle => ({
  color: theme.colors.ink,
  fontSize: sectionTitleSize,
  fontWeight: String(theme.appearance?.headingWeight ?? theme.fontWeights.bold) as TextStyle['fontWeight'],
  letterSpacing: (theme.appearance?.headingTracking ?? defaultSectionTitleTracking) * sectionTitleSize,
  lineHeight: sectionTitleSize * 1.25,
  ...resolveLumenHeadingFontFamilyStyle(theme, platform)
})
