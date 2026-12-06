import type { StyleProp, ViewStyle } from 'react-native'

import { resolveLumenShadowStyle, withLumenAlpha } from './recipes.js'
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

/** Checkbox box colors: a line edge on the surface, or a brand fill and edge once checked (`.ui-checkbox`). */
export const resolveLumenCheckboxBox = (theme: LumenTheme, checked: boolean): LumenCheckboxBoxColors =>
  checked
    ? { backgroundColor: theme.colors.brandSolid, borderColor: theme.colors.brandSolid }
    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.line }
