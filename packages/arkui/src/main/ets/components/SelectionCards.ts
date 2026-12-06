import type { LumenIconName } from '../icons/Icons.generated'
import type { LumenColorPalette } from '../tokens/Tokens.generated'

import { type LumenFormOption, lumenFormEditable, lumenFormOptions, lumenMultiSelection } from './FormControls'

export enum LumenSelectionOrientation {
  Vertical,
  Horizontal
}
export enum LumenSelectionCardVariant {
  Outline,
  Soft
}

export interface LumenRadioCardOption extends LumenFormOption {
  icon?: LumenIconName
}

export interface LumenSelectionCardColors {
  background: string
  border: string
  label: string
  description: string
  indicatorBackground: string
  indicatorForeground: string
  borderWidth: number
  opacity: number
}

export const lumenSelectionCardColors = (
  colors: LumenColorPalette,
  selected: boolean,
  variant: LumenSelectionCardVariant,
  invalid: boolean,
  disabled: boolean,
  focused: boolean
): LumenSelectionCardColors => {
  let background = variant === LumenSelectionCardVariant.Soft ? colors.surfaceMuted : colors.surface
  if (selected) background = colors.brandSoft
  if (disabled) background = colors.surfaceMuted
  let border = selected || focused ? colors.brandSolid : colors.inkMuted
  if (invalid) border = colors.danger

  return {
    background,
    border,
    label: disabled ? colors.inkMuted : colors.ink,
    description: disabled ? colors.inkMuted : colors.inkSoft,
    indicatorBackground: selected ? colors.brandSolid : colors.surface,
    indicatorForeground: colors.onBrand,
    borderWidth: selected || invalid || focused ? 2 : 1,
    opacity: disabled ? 0.6 : 1
  }
}

/** An absent/disabled option cannot mutate selection; IDs outside the rendered page stay selected. */
export const lumenCheckboxGroupProposal = (
  values: string[],
  options: LumenFormOption[],
  optionValue: string,
  selected: boolean,
  disabled: boolean,
  readOnly: boolean
): string[] | undefined => {
  const option = lumenFormOptions(options).find(candidate => candidate.value === optionValue)
  if (
    !lumenFormEditable(disabled, readOnly) ||
    option === undefined ||
    (option.disabled ?? false) ||
    values.includes(optionValue) === selected
  )
    return undefined
  return lumenMultiSelection(values, optionValue, selected)
}

export const lumenSelectionCardShouldNotify = (
  current: boolean,
  next: boolean,
  disabled: boolean,
  readOnly: boolean
): boolean => lumenFormEditable(disabled, readOnly) && current !== next

/** The native control's expanded response region covers the measured card, including wrapped text. */
export const lumenSelectionCardDimension = (value: number): number =>
  Number.isFinite(value) ? Math.max(44, value) : 44
