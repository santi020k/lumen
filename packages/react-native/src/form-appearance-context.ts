import type { LumenFieldVariant, LumenLabelPlacement } from '@santi020k/lumen-core/form-appearance'
import { createContext, type ReactNode, use } from 'react'

import type { LumenFieldCellState } from './form-look-recipes.js'

export interface LumenFieldAppearance {
  fieldVariant: LumenFieldVariant
  /** System text scale. Inside labels reserve room for it, and start labels move back on top when it's large. */
  fontScale: number
  increasedContrast: boolean
  labelPlacement: LumenLabelPlacement
}

/** The look of every field outside a form appearance. */
export const lumenDefaultFieldAppearance: LumenFieldAppearance = {
  fieldVariant: 'outline',
  fontScale: 1,
  increasedContrast: false,
  labelPlacement: 'top'
}

export const LumenFieldAppearanceContext = createContext<LumenFieldAppearance>(lumenDefaultFieldAppearance)

export const useLumenFieldAppearance = (): LumenFieldAppearance => use(LumenFieldAppearanceContext)

/** A cell of a joined frame. It draws the focus and error ring for the fields inside it. */
export interface LumenFieldCell {
  report: (field: string, state: LumenFieldCellState | null) => void
}

export const LumenFieldCellContext = createContext<LumenFieldCell | null>(null)

export const useLumenFieldCell = (): LumenFieldCell | null => use(LumenFieldCellContext)

/** Whether fields here draw their label inside the frame: by placement, or because they share a joined frame. */
export const useLumenInsideLabels = (): boolean => {
  const { labelPlacement } = useLumenFieldAppearance()
  const cell = useLumenFieldCell()

  return cell !== null || labelPlacement === 'inside'
}

/**
 * A field's offer to place its label away from the top. Only a control with one frame claims it, so the label
 * of a checkbox, a choice list or code cells stays on top.
 */
export interface LumenFieldLabelSlot {
  /** Takes the label for a control and returns its release. The first control in a field wins. */
  claim: (control: string) => () => void
  label: ReactNode
  owner: string | null
  placement: 'inside' | 'start'
}

export const LumenFieldLabelSlotContext = createContext<LumenFieldLabelSlot | null>(null)

/** The joined choice list around a selection card, which draws the card as one of its rows. */
export interface LumenChoiceRow {
  /** The list shows a legend, so a radio group inside it doesn't draw its own label again. */
  legend: boolean
}

export const LumenChoiceRowContext = createContext<LumenChoiceRow | null>(null)
