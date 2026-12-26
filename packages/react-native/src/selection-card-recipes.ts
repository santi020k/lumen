import type { LumenSelectionCardVariant } from '@santi020k/lumen-core/form-appearance'
import type { ViewStyle } from 'react-native'

import { resolveLumenFieldEdge } from './form-look-recipes.js'
import { resolveLumenBorderWidth, resolveLumenCardBorderColor } from './recipes.js'
import type { LumenTheme } from './theme.js'

export interface LumenSelectionCardState {
  checked: boolean
  disabled: boolean
  invalid: boolean
}

/** A card draws its variant, or a row of the joined choice list around it. */
export type LumenSelectionCardLayout = LumenSelectionCardVariant | 'row'

export const lumenSelectionCardMetrics = {
  chipIconSize: 18,
  indicatorSize: 18,
  padding: 16,
  tileIconSize: 28,
  /** Tiles in a horizontal group share a row until they would get narrower than this. */
  tileMinWidth: 140
} as const

export interface LumenSelectionCardRecipe {
  container: ViewStyle
  iconColor: string
  labelColor: string
}

const resolveChip = (theme: LumenTheme, state: LumenSelectionCardState): LumenSelectionCardRecipe => {
  const { colors } = theme
  // The solid fill is the chip's only mark, so a disabled choice keeps it. An error keeps its own edge.
  const solid = state.checked && !state.invalid
  let backgroundColor = state.checked ? colors.brandSoft : colors.surface
  let borderColor = state.invalid ? colors.danger : resolveLumenFieldEdge(colors)

  if (state.disabled) backgroundColor = colors.surfaceMuted

  if (solid) {
    backgroundColor = colors.brandSolid
    borderColor = colors.brandSolid
  }

  const content = solid ? colors.onBrand : colors.ink

  return {
    container: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor,
      borderColor,
      borderRadius: theme.radii.full,
      borderWidth: resolveLumenBorderWidth(theme),
      flexDirection: 'row',
      gap: 8,
      maxWidth: '100%',
      opacity: state.disabled ? 0.6 : 1,
      paddingHorizontal: 16,
      paddingVertical: 6
    },
    iconColor: content,
    labelColor: content
  }
}

const resolveRow = (theme: LumenTheme, state: LumenSelectionCardState): LumenSelectionCardRecipe => {
  const { colors } = theme
  // The list draws the frame and dividers. Only an error adds an edge, taken from the padding.
  const edge = state.invalid ? resolveLumenBorderWidth(theme) : 0
  let backgroundColor = state.checked ? colors.brandSoft : colors.surface

  if (state.disabled) backgroundColor = colors.surfaceMuted

  return {
    container: {
      alignItems: 'center',
      backgroundColor,
      borderColor: colors.danger,
      borderRadius: 0,
      borderWidth: edge,
      flexDirection: 'row',
      gap: 8,
      opacity: state.disabled ? 0.6 : 1,
      // The list clips its rows, so a browser focus outline is drawn inside.
      outlineOffset: -3,
      padding: lumenSelectionCardMetrics.padding - edge
    },
    iconColor: colors.inkSoft,
    labelColor: colors.ink
  }
}

/** The frame and content colors of a selection card in every variant, and as a row of a choice list. */
export const resolveLumenSelectionCard = (
  theme: LumenTheme,
  state: LumenSelectionCardState,
  layout: LumenSelectionCardLayout
): LumenSelectionCardRecipe => {
  if (layout === 'chip') return resolveChip(theme, state)

  if (layout === 'row') return resolveRow(theme, state)

  const { colors } = theme
  const tile = layout === 'tile'
  const border = resolveLumenBorderWidth(theme)
  let borderColor = resolveLumenCardBorderColor(theme)
  let backgroundColor = layout === 'soft' ? colors.surfaceMuted : colors.surface

  if (state.checked) {
    backgroundColor = colors.brandSoft
    borderColor = colors.brand
  }

  if (state.invalid) borderColor = colors.danger

  if (state.disabled) backgroundColor = colors.surfaceMuted

  return {
    container: {
      alignItems: 'flex-start',
      backgroundColor,
      borderColor,
      borderRadius: theme.radii.lg,
      borderWidth: state.checked ? Math.max(2, border) : border,
      flexDirection: tile ? 'column' : 'row',
      gap: tile ? 12 : 8,
      opacity: state.disabled ? 0.6 : 1,
      padding: lumenSelectionCardMetrics.padding
    },
    iconColor: tile ? colors.brand : colors.inkSoft,
    labelColor: colors.ink
  }
}

/** Where a card's text sits: beside the mark, under a tile's icon, or hugging a chip's label. */
export const resolveLumenSelectionCardContentStyle = (layout: LumenSelectionCardLayout, icon: boolean): ViewStyle => {
  if (layout === 'chip') return { flexShrink: 1 }

  // Without an icon the text shares a tile's first row with the mark in its corner.
  if (layout === 'tile') return { alignSelf: 'stretch', gap: 4, paddingEnd: icon ? 0 : 28 }

  return { flex: 1, gap: 4 }
}
