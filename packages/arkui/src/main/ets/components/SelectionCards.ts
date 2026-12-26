import type { LumenIconName } from '../icons/Icons.generated'
import { type LumenColorPalette, LumenSpacing } from '../tokens/Tokens.generated'

import { lumenFieldEdgeColor } from './FormAppearance'
import { type LumenFormOption, lumenFormEditable, lumenFormOptions, lumenMultiSelection } from './FormControls'
import { lumenTransparent } from './Styles'

export enum LumenSelectionOrientation {
  Vertical,
  Horizontal
}
export enum LumenSelectionCardVariant {
  Outline,
  Soft,
  /** The icon sits over the text and the control in the top trailing corner. */
  Tile,
  /** A pill with a label and an optional icon. Its fill shows the selection instead of a control. */
  Chip
}

/** How a card arranges its control, icon and text. */
export enum LumenSelectionCardLayout {
  Card,
  Tile,
  Chip,
  Row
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
  /** Edge of the native control at rest. */
  indicatorBorder: string
  icon: string
}

/** Where the native control responds, relative to its own top left corner. */
export interface LumenSelectionCardRegion {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** A `LumenChoiceList` draws its cards as rows, whatever their own variant is. */
export const lumenSelectionCardLayout = (
  variant: LumenSelectionCardVariant,
  inChoiceList: boolean
): LumenSelectionCardLayout => {
  if (inChoiceList) return LumenSelectionCardLayout.Row

  if (variant === LumenSelectionCardVariant.Tile) return LumenSelectionCardLayout.Tile

  return variant === LumenSelectionCardVariant.Chip ? LumenSelectionCardLayout.Chip : LumenSelectionCardLayout.Card
}

const cardColors = (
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
  const description = disabled ? colors.inkMuted : colors.inkSoft
  const tileIcon = disabled ? colors.inkMuted : colors.brand

  return {
    background,
    border,
    label: disabled ? colors.inkMuted : colors.ink,
    description,
    indicatorBackground: selected ? colors.brandSolid : colors.surface,
    indicatorForeground: colors.onBrand,
    borderWidth: selected || invalid || focused ? 2 : 1,
    opacity: disabled ? 0.6 : 1,
    indicatorBorder: border,
    icon: variant === LumenSelectionCardVariant.Tile ? tileIcon : description
  }
}

/** The native control stays in a chip, without paint, so its role and checked state reach assistive technology. */
const chipColors = (
  colors: LumenColorPalette,
  selected: boolean,
  invalid: boolean,
  disabled: boolean,
  focused: boolean
): LumenSelectionCardColors => {
  const filled = selected && !invalid
  let background = selected ? colors.brandSoft : colors.surface
  if (filled) background = colors.brandSolid
  else if (disabled) background = colors.surfaceMuted
  let border = filled ? colors.brandSolid : lumenFieldEdgeColor(colors)
  // A filled chip needs a focus edge that differs from its fill.
  if (focused) border = filled && colors.brand === colors.brandSolid ? colors.onBrand : colors.brand
  if (invalid) border = colors.danger
  let foreground = disabled ? colors.inkMuted : colors.ink
  if (filled) foreground = colors.onBrand

  return {
    background,
    border,
    label: foreground,
    description: foreground,
    indicatorBackground: lumenTransparent,
    indicatorForeground: lumenTransparent,
    borderWidth: focused || invalid ? 2 : 1,
    opacity: disabled ? 0.6 : 1,
    indicatorBorder: lumenTransparent,
    icon: foreground
  }
}

/** A row keeps an opaque background, because the dividers of the list are drawn behind it. */
const rowColors = (card: LumenSelectionCardColors, invalid: boolean, focused: boolean): LumenSelectionCardColors => ({
  ...card,
  border: invalid || focused ? card.border : lumenTransparent,
  borderWidth: 2,
  opacity: 1,
  icon: card.description
})

export const lumenSelectionCardColors = (
  colors: LumenColorPalette,
  selected: boolean,
  variant: LumenSelectionCardVariant,
  invalid: boolean,
  disabled: boolean,
  focused: boolean,
  inChoiceList = false
): LumenSelectionCardColors => {
  const layout = lumenSelectionCardLayout(variant, inChoiceList)

  if (layout === LumenSelectionCardLayout.Chip) return chipColors(colors, selected, invalid, disabled, focused)

  const card = cardColors(colors, selected, variant, invalid, disabled, focused)

  return layout === LumenSelectionCardLayout.Row ? rowColors(card, invalid, focused) : card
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

const lumenSelectionCardOffset = (position: number): number => (Number.isFinite(position) ? position : 0)

/**
 * Stretches a native control over its card from the position the control was laid out at, so it also
 * holds in right-to-left layouts, where the control moves to the other side.
 */
export const lumenSelectionCardRegion = (
  controlX: number,
  controlY: number,
  cardWidth: number,
  cardHeight: number
): LumenSelectionCardRegion => ({
  x: 0 - lumenSelectionCardOffset(controlX),
  y: 0 - lumenSelectionCardOffset(controlY),
  width: lumenSelectionCardDimension(cardWidth),
  height: lumenSelectionCardDimension(cardHeight)
})

/** Padding of the tile, chip and row layouts, so the content stays still when the edge gets thicker. */
export const lumenSelectionCardInset = (borderWidth: number): number => LumenSpacing.lg + 1 - borderWidth
