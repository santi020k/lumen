import type { BoxShadowValue } from 'react-native'

import { mixLumenColors, withLumenAlpha } from './recipes.js'
import type { LumenTheme } from './theme.js'
import { lumenColorMix, lumenControlMetrics } from './tokens.generated.js'

/**
 * One-time-code segment geometry from web `.ui-input-otp__segment`: cells up to 40pt wide and 44pt
 * tall with 18pt medium digits, 6pt apart, and an 8×2pt dash between the halves of grouped codes.
 */
export const lumenOTPMetrics = {
  cellGap: 6,
  cellMaxWidth: 40,
  cellMinHeight: 44,
  dashHeight: 2,
  dashOpacity: 0.6,
  dashWidth: 8,
  digitSize: 18,
  restingShadowOpacity: 0.05
} as const

/**
 * Cell indexes in display groups. Six- and eight-digit codes read as two halves split by a dash, as
 * on the web; other lengths stay in one group.
 */
export const resolveLumenOTPGroups = (length: number): number[][] => {
  const indexes = Array.from({ length: Number.isInteger(length) && length > 0 ? length : 0 }, (_, index) => index)

  if (indexes.length !== 6 && indexes.length !== 8) return [indexes]

  const half = indexes.length / 2

  return [indexes.slice(0, half), indexes.slice(half)]
}

/** The cell that takes the next digit. A complete code keeps its last cell active, like the web. */
export const resolveLumenOTPActiveIndex = (value: string, length: number): number =>
  Math.max(0, Math.min(length - 1, value.length))

export interface LumenOTPCellState {
  /** The focused field's next cell. */
  active: boolean
  disabled: boolean
  invalid: boolean
}

export interface LumenOTPCellAppearance {
  backgroundColor: string
  borderColor: string
  boxShadow: BoxShadowValue[]
  opacity: number
}

/**
 * Cells rest on the surface with a line edge and a faint ink shadow. The active cell draws a brand
 * edge and a 3pt brand halo; invalid cells mix danger into the edge, and disabled cells fade.
 */
export const resolveLumenOTPCellAppearance = (theme: LumenTheme, state: LumenOTPCellState): LumenOTPCellAppearance => {
  const { colors } = theme
  const opacity = state.disabled ? lumenControlMetrics.disabledOpacity : 1

  if (state.active) {
    return {
      backgroundColor: colors.surface,
      borderColor: colors.brand,
      boxShadow: [
        {
          blurRadius: 0,
          color: withLumenAlpha(colors.brand, lumenControlMetrics.focusHaloOpacity),
          offsetX: 0,
          offsetY: 0,
          spreadDistance: lumenControlMetrics.focusHaloWidth
        }
      ],
      opacity
    }
  }

  return {
    backgroundColor: colors.surface,
    borderColor: state.invalid ? mixLumenColors(colors.danger, colors.line, lumenColorMix.invalidBorder) : colors.line,
    boxShadow: [
      { blurRadius: 2, color: withLumenAlpha(colors.ink, lumenOTPMetrics.restingShadowOpacity), offsetX: 0, offsetY: 1 }
    ],
    opacity
  }
}
