import type { LumenColorPalette } from '../tokens/Tokens.generated'
import { LumenRadius } from '../tokens/Tokens.generated'

import { lumenColorWithAlpha } from './Styles'

export enum LumenBadgeTone {
  Accent,
  Danger,
  Neutral,
  Success,
  Warning
}

export enum LumenSkeletonShape {
  Circle,
  Rectangle,
  Text
}

export interface LumenBadgePalette {
  readonly background: string
  readonly foreground: string
}

export interface LumenSkeletonMetrics {
  readonly height: number
  readonly radius: number
  readonly width: number | string
}

const badgeAccent = (colors: LumenColorPalette, tone: LumenBadgeTone): string => {
  switch (tone) {
    case LumenBadgeTone.Accent:
      return colors.accent

    case LumenBadgeTone.Danger:
      return colors.danger

    case LumenBadgeTone.Success:
      return colors.success

    default:
      return colors.warning
  }
}

/** Status is conveyed by the label as well as a subtle semantic background. */
export const lumenBadgePalette = (colors: LumenColorPalette, tone: LumenBadgeTone): LumenBadgePalette => {
  if (tone === LumenBadgeTone.Neutral) {
    return { background: colors.surfaceMuted, foreground: colors.inkSoft }
  }

  return { background: lumenColorWithAlpha(badgeAccent(colors, tone), 0.12), foreground: colors.ink }
}

/** Nonpositive/nonfinite widths fill the parent; circles always use their normalized height. */
export const lumenSkeletonMetrics = (
  width: number,
  height: number,
  shape: LumenSkeletonShape
): LumenSkeletonMetrics => {
  const resolvedHeight = Number.isFinite(height) && height > 0 ? height : 16
  const resolvedWidth = Number.isFinite(width) && width > 0 ? width : '100%'

  if (shape === LumenSkeletonShape.Circle) {
    return { height: resolvedHeight, radius: resolvedHeight / 2, width: resolvedHeight }
  }

  return {
    height: resolvedHeight,
    radius: shape === LumenSkeletonShape.Rectangle ? LumenRadius.md : LumenRadius.sm,
    width: resolvedWidth
  }
}

/** Empty labels leave placeholders decorative, including whitespace-only labels. */
export const lumenSkeletonAccessibilityLevel = (label: string): 'no' | 'yes' => (
  label.trim().length > 0 ? 'yes' : 'no'
)
