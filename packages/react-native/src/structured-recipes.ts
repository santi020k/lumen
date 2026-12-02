import type { LumenIconName } from './icons.generated.js'
import { type LumenToneMixTone, type LumenToneSurfaceColors, resolveLumenToneSurface } from './recipes.js'
import type { LumenTheme } from './theme.js'

export type LumenBannerVariant = 'accent' | 'default' | 'destructive' | 'success' | 'warning'

export type LumenMetricTone = 'accent' | 'brand' | 'danger' | 'neutral' | 'success' | 'warning'

export type LumenErrorStateAnnouncement = 'assertive' | 'off' | 'polite'
export type LumenErrorStateKind = 'error' | 'offline'
export type LumenErrorStateLayout = 'compact' | 'default' | 'page'

export const resolveLumenErrorStateLiveRegion = (
  announcement: LumenErrorStateAnnouncement
): 'assertive' | 'none' | 'polite' => (announcement === 'off' ? 'none' : announcement)

export const resolveLumenMetricColor = (colors: LumenTheme['colors'], tone: LumenMetricTone): string => {
  if (tone === 'accent') return colors.accent

  if (tone === 'brand') return colors.brand

  if (tone === 'danger') return colors.danger

  if (tone === 'success') return colors.success

  if (tone === 'warning') return colors.warning

  return colors.inkMuted
}

export const resolveLumenStatusBarIconName = (tone: LumenMetricTone): LumenIconName => {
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
