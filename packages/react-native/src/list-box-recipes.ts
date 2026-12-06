import type { TextStyle, ViewStyle } from 'react-native'

import { resolveLumenBorderWidth, resolveLumenCardBorderColor, resolveLumenShadowStyle } from './recipes.js'
import type { LumenTheme } from './theme.js'
import { lumenControlMetrics } from './tokens.generated.js'

/**
 * Option list geometry from web `.ui-select__list` and `.ui-list-box__option`: a surface with 6pt
 * inner padding sitting 6pt below its trigger, 44pt rows with 10×12 padding, a 16pt trailing check,
 * and status rows inset 12×10.
 */
export const lumenListBoxMetrics = {
  checkSize: 16,
  checkStrokeWidth: 2.5,
  offset: 6,
  optionLineHeight: 20,
  optionMinHeight: 44,
  optionPaddingHorizontal: 12,
  optionPaddingVertical: 10,
  padding: 6,
  statusPaddingHorizontal: 10,
  statusPaddingVertical: 12
} as const

export interface LumenListOptionState {
  /** Pressed, or highlighted as the keyboard's active suggestion. */
  active: boolean
  disabled: boolean
  selected: boolean
}

export interface LumenListOptionAppearance {
  backgroundColor: string
  /** The trailing check color, or `null` when the option is not selected. */
  checkColor: string | null
  color: string
  fontWeight: TextStyle['fontWeight']
  opacity: number
}

/**
 * Options are quiet rows without dividers. An active option fills with the muted surface; a selected
 * option fills with brand-soft, reads in brand at medium weight and draws a brand check. Disabled
 * options fade with the token disabled opacity and never take the active fill.
 */
export const resolveLumenListOptionAppearance = (
  theme: LumenTheme,
  state: LumenListOptionState
): LumenListOptionAppearance => {
  const { colors } = theme
  const opacity = state.disabled ? lumenControlMetrics.disabledOpacity : 1

  if (state.selected) {
    return {
      backgroundColor: colors.brandSoft,
      checkColor: colors.brand,
      color: colors.brand,
      fontWeight: String(theme.fontWeights.medium) as TextStyle['fontWeight'],
      opacity
    }
  }

  return {
    backgroundColor: state.active && !state.disabled ? colors.surfaceMuted : 'transparent',
    checkColor: null,
    color: colors.ink,
    fontWeight: String(theme.fontWeights.regular) as TextStyle['fontWeight'],
    opacity
  }
}

/** The option list surface: the card border, the medium radius and token shadow, and 6pt inner padding. */
export const resolveLumenListBoxSurfaceStyle = (theme: LumenTheme): ViewStyle => ({
  backgroundColor: theme.colors.surface,
  borderColor: resolveLumenCardBorderColor(theme),
  borderRadius: theme.radii.md,
  borderWidth: resolveLumenBorderWidth(theme),
  padding: lumenListBoxMetrics.padding,
  ...resolveLumenShadowStyle(theme, 'md')
})
