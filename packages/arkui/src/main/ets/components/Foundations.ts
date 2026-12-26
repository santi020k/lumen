import type { LumenColorPalette } from '../tokens/Tokens.generated'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'

import { lumenColorWithAlpha } from './Styles'

export enum LumenBadgeTone {
  Accent,
  Danger,
  Neutral,
  Success,
  Warning
}

export enum LumenSkeletonPattern {
  Solid,
  Dots,
  Theme
}

export const lumenSkeletonUsesDots = (pattern: LumenSkeletonPattern, dots: boolean): boolean =>
  pattern === LumenSkeletonPattern.Dots || (pattern === LumenSkeletonPattern.Theme && dots)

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

interface SkeletonGrid {
  columns: number
  left: number
  pitch: number
  rows: number
  top: number
}

/** The canvas measures in vp. Center short lines and bound work on large surfaces. */
export const lumenSkeletonGrid = (width: number, height: number): SkeletonGrid => {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { columns: 0, left: 0, pitch: 5, rows: 0, top: 0 }
  }

  const pitch = Math.max(5, Math.max(width, height) / 512)
  const columns = Math.max(1, Math.floor(width / pitch))
  const rows = Math.max(1, Math.floor(height / pitch))

  return { columns, left: (width - (columns - 1) * pitch) / 2, pitch, rows, top: (height - (rows - 1) * pitch) / 2 }
}

/** Empty labels leave placeholders decorative, including whitespace-only labels. */
export const lumenSkeletonAccessibilityLevel = (label: string): 'no' | 'yes' => (label.trim().length > 0 ? 'yes' : 'no')

/** Native progress indicators default to the active brand tint; blank overrides are ignored. */
export const lumenSpinnerColor = (colors: LumenColorPalette, tint: string): string =>
  tint.trim().length > 0 ? tint : colors.brand

/** Positive finite vp dimensions are accepted; invalid input uses the canonical 24-vp spacing. */
export const lumenSpinnerSize = (size: number): number => (Number.isFinite(size) && size > 0 ? size : LumenSpacing.xl)

/** A standalone spinner must retain a name even when a consumer passes an empty label. */
export const lumenSpinnerLabel = (label: string): string => (label.trim().length > 0 ? label : 'Loading')
