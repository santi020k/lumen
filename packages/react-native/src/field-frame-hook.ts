import { type ReactNode, use, useId, useLayoutEffect } from 'react'
import type { ViewStyle } from 'react-native'

import { LumenFieldLabelSlotContext, useLumenFieldAppearance, useLumenFieldCell } from './form-appearance-context.js'
import {
  type LumenFieldFrameRecipe,
  type LumenInsideLabelSpace,
  type LumenTextFieldAppearance,
  lumenFieldLabelMetrics,
  resolveLumenFieldFrame,
  resolveLumenInsideLabelSpace,
  resolveLumenTextFieldVariant
} from './form-look-recipes.js'
import type { LumenFieldState } from './recipes.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenFieldFrame extends LumenFieldFrameRecipe {
  /** Height left for the content between the frame's top and bottom edges. */
  contentMinHeight: number
  /** The field can hand over its label, so the frame needs its own view from the first render. */
  hostsLabel: boolean
  /** The label to draw inside the frame, or `null` when the field shows it elsewhere. */
  insideLabel: ReactNode
  /** Moves a leading decoration down to the line of the value below an inside label. */
  labelShift: number
  /** Padding for the inside label; empty without one, so it can be spread over the control's own padding. */
  labelSpace: Partial<LumenInsideLabelSpace>
  minHeight: number
  /** Today's box: no look and no joined frame. */
  outline: boolean
}

/**
 * Resolves the frame of a field control from the look, label placement and joined frame around it. Every framed
 * field uses it, so a form's appearance needs no code in the fields themselves.
 */
export const useLumenFieldFrame = (
  state: LumenFieldState,
  minHeight: number,
  fieldAppearance?: LumenTextFieldAppearance
): LumenFieldFrame => {
  const theme = useLumenTheme()
  const appearance = useLumenFieldAppearance()
  const cell = useLumenFieldCell()
  const slot = use(LumenFieldLabelSlotContext)
  const id = useId()
  const claim = slot?.claim
  const report = cell?.report
  const focused = state.focused && !state.disabled
  const invalid = state.invalid && !state.disabled

  // Layout effects settle the label and the cell's ring before the first paint.
  useLayoutEffect(() => claim?.(id), [claim, id])

  useLayoutEffect(() => {
    if (!report) return

    report(id, { focused, invalid })

    return () => {
      report(id, null)
    }
  }, [focused, id, invalid, report])

  const hostsLabel = slot?.placement === 'inside'
  const labelled = hostsLabel && slot.owner === id
  const frameMinHeight = labelled ? Math.max(minHeight, lumenFieldLabelMetrics.insideMinHeight) : minHeight

  const variant = resolveLumenTextFieldVariant(fieldAppearance, appearance.fieldVariant)

  const recipe = resolveLumenFieldFrame(theme, state, {
    grouped: cell !== null,
    increasedContrast: appearance.increasedContrast,
    variant
  })

  const labelSpace = labelled ? resolveLumenInsideLabelSpace(theme, appearance.fontScale) : null

  return {
    ...recipe,
    contentMinHeight: frameMinHeight - recipe.container.borderWidth - recipe.bottomEdge,
    hostsLabel,
    insideLabel: labelled ? slot.label : null,
    labelShift: labelSpace === null ? 0 : labelSpace.paddingTop - labelSpace.paddingBottom,
    labelSpace: labelSpace ?? {},
    minHeight: frameMinHeight,
    outline: cell === null && variant === 'outline'
  }
}

/**
 * Space around what a field shows below its frame, such as an option panel. A joined cell has no padding of its
 * own, so that content would touch the edges. `null` everywhere else.
 */
export const useLumenFieldCellInset = (): ViewStyle | null => {
  const theme = useLumenTheme()
  const cell = useLumenFieldCell()

  return cell === null ? null : { marginBottom: theme.spacing.sm, marginHorizontal: theme.spacing.sm }
}
