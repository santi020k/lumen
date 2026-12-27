import { LumenIconName } from '../icons/Icons.generated'
import { type LumenColorPalette, LumenRadius } from '../tokens/Tokens.generated'

import { lumenColorWithAlpha } from './Styles'

export enum LumenMetricTone {
  Neutral,
  Brand,
  Accent,
  Success,
  Warning,
  Danger
}
export enum LumenBannerVariant {
  Default,
  Accent,
  Success,
  Warning,
  Destructive
}

/** A rail needs a bounded panel. Unknown dimensions and accessibility text keep content stacked. */
export const lumenWorkspaceRail = (requested: boolean, width: number, fontScale: number): boolean =>
  requested && Number.isFinite(width) && width >= 896 && fontScale > 0 && fontScale < 1.5

export const lumenSectionHasHelp = (label: string, message: string): boolean =>
  label.trim().length > 0 && message.trim().length > 0

export enum LumenButtonGroupOrientation {
  Horizontal,
  Vertical
}
export enum LumenAvatarSize {
  Sm,
  Md,
  Lg
}
export enum LumenErrorStateKind {
  Error,
  Offline
}
export enum LumenErrorStateLayout {
  Default,
  Compact,
  Page
}
export enum LumenImageFit {
  Cover,
  Contain
}
export enum LumenImageRadius {
  None,
  Sm,
  Md,
  Lg,
  Full
}

export interface LumenFeedbackPalette {
  readonly background: string
  readonly border: string
  readonly foreground: string
  readonly description: string
  readonly accent: string
}

export const lumenMetricColor = (colors: LumenColorPalette, tone: LumenMetricTone): string => {
  switch (tone) {
    case LumenMetricTone.Brand:
      return colors.brand
    case LumenMetricTone.Accent:
      return colors.accent
    case LumenMetricTone.Success:
      return colors.success
    case LumenMetricTone.Danger:
      return colors.danger
    // Warning yellow is an accent, not a readable text color.
    case LumenMetricTone.Warning:
      return colors.ink
    default:
      return colors.ink
  }
}

export const lumenStatusIcon = (tone: LumenMetricTone): LumenIconName => {
  switch (tone) {
    case LumenMetricTone.Success:
      return LumenIconName.CircleCheck
    case LumenMetricTone.Warning:
      return LumenIconName.TriangleExclamationPoint
    case LumenMetricTone.Danger:
      return LumenIconName.OctagonX
    case LumenMetricTone.Brand:
    case LumenMetricTone.Accent:
      return LumenIconName.Info
    default:
      return LumenIconName.Circle
  }
}

export const lumenBannerTone = (variant: LumenBannerVariant): LumenMetricTone => {
  switch (variant) {
    case LumenBannerVariant.Accent:
      return LumenMetricTone.Accent
    case LumenBannerVariant.Success:
      return LumenMetricTone.Success
    case LumenBannerVariant.Warning:
      return LumenMetricTone.Warning
    case LumenBannerVariant.Destructive:
      return LumenMetricTone.Danger
    default:
      return LumenMetricTone.Brand
  }
}

export const lumenFeedbackPalette = (colors: LumenColorPalette, variant: LumenBannerVariant): LumenFeedbackPalette => {
  const accent =
    variant === LumenBannerVariant.Warning ? colors.warning : lumenMetricColor(colors, lumenBannerTone(variant))

  return {
    background: colors.surface,
    border: variant === LumenBannerVariant.Default ? colors.line : lumenColorWithAlpha(accent, 0.5),
    foreground: colors.ink,
    description: colors.inkSoft,
    accent
  }
}

export const lumenDisplayAnnouncement = (parts: string[]): string =>
  parts
    .map(part => part.trim())
    .filter(part => part.length > 0)
    .join('. ')

export const lumenDismissLabel = (label: string): string => (label.trim().length > 0 ? label : 'Dismiss')

export const lumenChipRemoveLabel = (label: string, removeLabel: string): string => {
  if (removeLabel.trim().length > 0) return removeLabel
  return label.trim().length > 0 ? `Remove ${label}` : 'Remove'
}

export const lumenDisclosureDescription = (
  expanded: boolean,
  description: string,
  expandedLabel: string,
  collapsedLabel: string
): string => lumenDisplayAnnouncement([description, expanded ? expandedLabel : collapsedLabel])

export const lumenAvatarSize = (size: LumenAvatarSize): number => {
  if (size === LumenAvatarSize.Sm) return 32
  if (size === LumenAvatarSize.Lg) return 56
  return 40
}

/**
 * A round avatar uses half its side. A rounded square takes the theme's medium radius, capped so a
 * large theme radius can't turn it back into a circle.
 */
export const lumenAvatarRadius = (size: LumenAvatarSize, rounded: boolean, themeRadius: number): number => {
  const half = lumenAvatarSize(size) / 2
  if (!rounded) return half
  const cap = half / 2
  return Number.isFinite(themeRadius) ? Math.min(cap, Math.max(0, themeRadius)) : cap
}

export const lumenAvatarFallback = (fallback: string): string => (fallback.trim().length > 0 ? fallback : '?')

export const lumenImageAspectRatio = (aspectRatio: number): number =>
  Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1

export const lumenImageRadius = (radius: LumenImageRadius): number => {
  switch (radius) {
    case LumenImageRadius.None:
      return 0
    case LumenImageRadius.Sm:
      return LumenRadius.sm
    case LumenImageRadius.Md:
      return LumenRadius.md
    case LumenImageRadius.Full:
      return LumenRadius.full
    default:
      return LumenRadius.lg
  }
}

/** A reference is an application-supplied public identifier, never an error object or stack trace. */
export const lumenErrorReference = (reference: string): string => {
  let result = ''

  for (const character of reference) {
    const code = character.codePointAt(0)

    if (code !== undefined && code >= 32 && code !== 127) result += character
    if (result.length >= 128) break
  }

  return result.trim()
}

export const lumenErrorStateInset = (layout: LumenErrorStateLayout): number => {
  if (layout === LumenErrorStateLayout.Compact) return 16
  if (layout === LumenErrorStateLayout.Page) return 40
  return 24
}
