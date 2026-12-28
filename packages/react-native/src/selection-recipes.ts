import type { StyleProp, ViewStyle } from 'react-native'

import {
  resolveLumenBorderWidth,
  resolveLumenControlBorderWidth,
  resolveLumenShadowStyle,
  withLumenAlpha
} from './recipes.js'
import type { LumenTheme } from './theme.js'

export interface LumenSelectionState {
  disabled: boolean
  opacity: number
  selected: boolean
}

export const resolveLumenSelectionState = (selected: boolean, disabled: boolean): LumenSelectionState => ({
  disabled,
  opacity: disabled ? 0.52 : 1,
  selected
})

export interface LumenSelectionItemAppearance {
  backgroundColor: string
  color: string
  shadow: ViewStyle
}

/**
 * A tab on the muted track (styles.css `.ui-tabs [role="tab"]`): the selected tab lifts onto the
 * surface with the small token shadow and ink text; the label weight stays the same in both states.
 */
export const resolveLumenTabAppearance = (theme: LumenTheme, selected: boolean): LumenSelectionItemAppearance =>
  selected
    ? { backgroundColor: theme.colors.surface, color: theme.colors.ink, shadow: resolveLumenShadowStyle(theme, 'sm') }
    : { backgroundColor: 'transparent', color: theme.colors.inkSoft, shadow: {} }

// Web `.ui-segmented__input:checked + .ui-segmented__label` keeps a fixed `0 1px 2px` ink shadow at 12%.
const segmentShadowOpacity = 0.12

/** Disabled segments fade to half opacity, like web `.ui-segmented__input:disabled + .ui-segmented__label`. */
export const lumenSegmentDisabledOpacity = 0.5

/** A segmented-control option on the strong track: the selected option sits on the surface with ink text. */
export const resolveLumenSegmentAppearance = (theme: LumenTheme, selected: boolean): LumenSelectionItemAppearance =>
  selected
    ? {
        backgroundColor: theme.colors.surface,
        color: theme.colors.ink,
        shadow: {
          boxShadow: [
            { offsetX: 0, offsetY: 1, blurRadius: 2, color: withLumenAlpha(theme.colors.ink, segmentShadowOpacity) }
          ]
        }
      }
    : { backgroundColor: 'transparent', color: theme.colors.inkSoft, shadow: {} }

/**
 * How a segmented control draws its options. Unset keeps the standard segments; `fill` always shares a stretched
 * track equally; `compact` draws shorter, tighter segments; `icons` draws each option's `icon` alone and keeps the
 * label as its accessible name.
 */
export type LumenSegmentedControlAppearance = 'compact' | 'fill' | 'icons'

export interface LumenSegmentMetrics {
  fontSize: number
  hitSlop: { bottom: number; top: number }
  iconSize: number
  lineHeight: number
  paddingHorizontal: number
  paddingVertical: number
}

/** Segment padding for each appearance; the hit slop keeps every segment's touch target at least 44pt tall. */
export const resolveLumenSegmentMetrics = (
  theme: LumenTheme,
  appearance: LumenSegmentedControlAppearance | undefined
): LumenSegmentMetrics => {
  if (appearance === 'compact') {
    return {
      fontSize: theme.fontSizes.xs,
      hitSlop: { bottom: 10, top: 10 },
      iconSize: 14,
      lineHeight: 16,
      paddingHorizontal: 10,
      paddingVertical: 4
    }
  }

  if (appearance === 'icons') {
    return {
      fontSize: theme.fontSizes.sm,
      hitSlop: { bottom: 6, top: 6 },
      iconSize: 18,
      lineHeight: 18,
      paddingHorizontal: 12,
      paddingVertical: 7
    }
  }

  return {
    fontSize: theme.fontSizes.sm,
    hitSlop: { bottom: 6, top: 6 },
    iconSize: 16,
    lineHeight: 20,
    paddingHorizontal: 14,
    paddingVertical: 6
  }
}

export type LumenSegmentedLayout = 'fill' | 'hug'

const flattenLumenViewStyle = (entry: unknown, result: ViewStyle = {}): ViewStyle => {
  if (Array.isArray(entry)) {
    const items: readonly unknown[] = entry

    for (const item of items) flattenLumenViewStyle(item, result)
  } else if (typeof entry === 'object' && entry !== null) {
    Object.assign(result, entry)
  }

  return result
}

/**
 * Web `.ui-segmented` is inline-flex, so the control hugs its segments, as the SwiftUI segmented picker does.
 * Stretching it with `alignSelf: 'stretch'`, or giving it a width, fills that space instead.
 */
export const resolveLumenSegmentedLayout = (style: StyleProp<ViewStyle>): LumenSegmentedLayout => {
  const flattened = flattenLumenViewStyle(style)

  return flattened.alignSelf === 'stretch' || flattened.width !== undefined ? 'fill' : 'hug'
}

export interface LumenSegmentedLayoutStyles {
  root: ViewStyle
  segment: ViewStyle
  track: ViewStyle
}

/**
 * A hugging control keeps each segment at its label width, starting at the leading edge. A filling control
 * stretches its track and shares the width equally between segments, as native segmented controls do; a
 * label that no longer fits truncates.
 */
export const resolveLumenSegmentedLayoutStyles = (layout: LumenSegmentedLayout): LumenSegmentedLayoutStyles =>
  layout === 'fill'
    ? {
        root: {},
        segment: { flexBasis: 0, flexGrow: 1, flexShrink: 1 },
        track: { alignSelf: 'stretch' }
      }
    : {
        root: { alignSelf: 'flex-start', maxWidth: '100%' },
        segment: { flexBasis: 'auto', flexGrow: 0, flexShrink: 1 },
        track: { alignSelf: 'flex-start', maxWidth: '100%' }
      }

export interface LumenCheckboxBoxColors {
  backgroundColor: string
  borderColor: string
}

/** Checkbox box colors: a muted ink edge on the surface, or a brand fill and edge once checked (`.ui-checkbox`). */
export const resolveLumenCheckboxBox = (theme: LumenTheme, checked: boolean): LumenCheckboxBoxColors =>
  checked
    ? { backgroundColor: theme.colors.brandSolid, borderColor: theme.colors.brandSolid }
    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.inkMuted }

/**
 * How a checkbox draws its box. `solid` is the default brand fill; `tinted` fills a soft brand box with a brand
 * mark; `outlined` keeps the surface with a brand edge and mark; `compact` draws the solid box smaller in a tighter
 * row that still keeps the 44pt target.
 */
export type LumenCheckboxAppearance =
  'rounded' | 'circular' | 'card' | 'descriptive' | 'compact' | 'outlined' | 'solid' | 'tinted'

export interface LumenCheckboxBoxRecipe extends LumenCheckboxBoxColors {
  /** Color of the check or minus mark. */
  markColor: string
  markSize: number
  size: number
}

/**
 * Checkbox box for every appearance. Enabled empty boxes draw a strong `inkMuted` edge,
 * while a disabled empty box keeps the quieter line, and the mixed mark stays drawn.
 */
export const resolveLumenCheckboxBoxAppearance = (
  theme: LumenTheme,
  appearance: LumenCheckboxAppearance,
  marked: boolean,
  disabled: boolean
): LumenCheckboxBoxRecipe => {
  const { colors } = theme
  const compact = appearance === 'compact'
  const size = compact ? 16 : 18
  const markSize = compact ? 10 : 12

  const emptyEdge = disabled ? colors.line : colors.inkMuted

  if (!marked) {
    return { backgroundColor: colors.surface, borderColor: emptyEdge, markColor: colors.onBrand, markSize, size }
  }

  if (appearance === 'tinted') {
    return {
      backgroundColor: colors.brandSoft,
      borderColor: colors.brandSolid,
      markColor: colors.brand,
      markSize,
      size
    }
  }

  if (appearance === 'outlined') {
    return { backgroundColor: colors.surface, borderColor: colors.brandSolid, markColor: colors.brand, markSize, size }
  }

  return {
    backgroundColor: colors.brandSolid,
    borderColor: colors.brandSolid,
    markColor: colors.onBrand,
    markSize,
    size
  }
}

/**
 * How a radio group draws its options. `ring` is the default leading ring; `solid` fills the selected ring with
 * the brand and an on-brand dot; `trailing` moves the ring after the label; `row` drops the ring and tints the
 * whole selected row with a brand edge, keeping a trailing check.
 */
export type LumenRadioAppearance = 'tile' | 'icon' | 'horizontal' | 'ring' | 'row' | 'solid' | 'trailing'

export interface LumenRadioIndicatorRecipe {
  backgroundColor: string
  borderColor: string
  dotColor: string
}

export const resolveLumenRadioIndicator = (
  theme: LumenTheme,
  appearance: LumenRadioAppearance,
  selected: boolean
): LumenRadioIndicatorRecipe => {
  const { colors } = theme

  if (!selected) return { backgroundColor: 'transparent', borderColor: colors.inkSoft, dotColor: 'transparent' }

  if (appearance === 'solid') {
    return { backgroundColor: colors.brandSolid, borderColor: colors.brandSolid, dotColor: colors.onBrand }
  }

  return { backgroundColor: 'transparent', borderColor: colors.brandSolid, dotColor: colors.brandSolid }
}

/** A `row` radio option: the selected row sits on the soft brand tint with a brand edge. */
export const resolveLumenRadioRowStyle = (theme: LumenTheme, selected: boolean): ViewStyle => ({
  alignItems: 'center',
  backgroundColor: selected ? theme.colors.brandSoft : theme.colors.surface,
  borderColor: selected ? theme.colors.brandSolid : theme.colors.line,
  borderRadius: theme.radii.md,
  borderWidth: Math.max(1, resolveLumenControlBorderWidth(theme)),
  paddingHorizontal: theme.spacing.md
})

/**
 * How tabs draw their list. `track` is the default muted track; `underline` drops the track and marks the selected
 * tab with a brand line; `pill` puts the selected tab on a soft brand pill.
 */
export type LumenTabsAppearance = 'icons' | 'iconLabel' | 'badge' | 'fill' | 'pill' | 'track' | 'underline'

export interface LumenTabItemRecipe extends LumenSelectionItemAppearance {
  borderRadius: number
  /** Color of the line under the tab, `transparent` when the look draws none. */
  indicatorColor: string
}

export interface LumenTabListRecipe {
  backgroundColor: string
  borderBottomColor: string
  borderBottomWidth: number
  borderRadius: number
}

export const resolveLumenTabListAppearance = (
  theme: LumenTheme,
  appearance: LumenTabsAppearance
): LumenTabListRecipe => {
  if (appearance === 'underline') {
    return {
      backgroundColor: 'transparent',
      borderBottomColor: theme.colors.line,
      borderBottomWidth: Math.max(1, resolveLumenBorderWidth(theme)),
      borderRadius: 0
    }
  }

  if (appearance === 'pill') {
    return { backgroundColor: 'transparent', borderBottomColor: 'transparent', borderBottomWidth: 0, borderRadius: 0 }
  }

  return {
    backgroundColor: theme.colors.surfaceMuted,
    borderBottomColor: 'transparent',
    borderBottomWidth: 0,
    borderRadius: theme.radii.md
  }
}

export const resolveLumenTabItemAppearance = (
  theme: LumenTheme,
  appearance: LumenTabsAppearance,
  selected: boolean
): LumenTabItemRecipe => {
  if (appearance === 'underline') {
    return {
      backgroundColor: 'transparent',
      borderRadius: 0,
      color: selected ? theme.colors.ink : theme.colors.inkSoft,
      indicatorColor: selected ? theme.colors.brand : 'transparent',
      shadow: {}
    }
  }

  if (appearance === 'pill') {
    return {
      backgroundColor: selected ? theme.colors.brandSoft : 'transparent',
      borderRadius: theme.radii.full,
      color: selected ? theme.colors.brand : theme.colors.inkSoft,
      indicatorColor: 'transparent',
      shadow: {}
    }
  }

  return { ...resolveLumenTabAppearance(theme, selected), borderRadius: theme.radii.sm, indicatorColor: 'transparent' }
}
