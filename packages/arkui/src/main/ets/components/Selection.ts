import { type LumenColorPalette, LumenSpacing } from '../tokens/Tokens.generated'

import { type LumenControlSize, lumenControlMetrics } from './Styles'

export enum LumenSelectionKind {
  Checkbox,
  Radio,
  Toggle
}

export interface LumenRadioOption {
  readonly value: string
  readonly label: string
  readonly description?: string
  readonly disabled?: boolean
}

export interface LumenSelectionMetrics {
  readonly width: number
  readonly height: number
  readonly targetSize: number
  readonly targetX: number
  readonly targetY: number
}

export interface LumenSelectionPalette {
  readonly selectedBackground: string
  readonly selectedForeground: string
  readonly unselectedBackground: string
  readonly unselectedBorder: string
}

/** Visible control boundaries use readable ink instead of the decorative separator color. */
export const lumenSelectionPalette = (colors: LumenColorPalette): LumenSelectionPalette => ({
  selectedBackground: colors.brandSolid,
  selectedForeground: colors.onBrand,
  unselectedBackground: colors.inkMuted,
  unselectedBorder: colors.inkMuted
})

/**
 * The native switch has no edge of its own, so its inactive track fills with muted ink and the thumb takes the
 * surface color. An on-brand thumb would fade into that track in dark themes whose on-brand is white.
 */
export const lumenToggleThumbColor = (colors: LumenColorPalette, value: boolean): string =>
  value ? colors.onBrand : colors.surface

/** Reserve the entire native touch target in layout, including compact density. */
export const lumenSelectionMetrics = (size: LumenControlSize, kind: LumenSelectionKind): LumenSelectionMetrics => {
  const targetSize = Math.max(44, lumenControlMetrics(size).minHeight)
  const width = kind === LumenSelectionKind.Toggle ? 44 : LumenSpacing.xl
  const height = LumenSpacing.xl

  return {
    width,
    height,
    targetSize,
    targetX: (width - targetSize) / 2,
    targetY: (height - targetSize) / 2
  }
}

/** Native controls may report state synchronization as well as user changes. */
export const lumenSelectionShouldNotify = (current: boolean, next: boolean, disabled: boolean): boolean =>
  !disabled && current !== next

/** Notify only when an enabled radio option becomes newly selected. */
export const lumenRadioShouldSelect = (
  currentValue: string,
  optionValue: string,
  isChecked: boolean,
  groupDisabled: boolean,
  optionDisabled: boolean
): boolean => !groupDisabled && !optionDisabled && isChecked && currentValue !== optionValue

let nextRadioGroupId = 0

/** Allocates a unique fallback ArkUI radio group name per component instance. */
export const createLumenRadioGroupFallback = (): string => {
  nextRadioGroupId += 1

  return `lumen-radio-group-${nextRadioGroupId}`
}

/** Resolve a non-empty ArkUI radio group name from explicit `groupName` or instance fallback. */
export const lumenRadioGroupName = (groupName: string, fallbackGroupName: string): string => {
  const explicit = groupName.trim()

  if (explicit.length > 0) return explicit

  return fallbackGroupName.trim() || 'lumen-radio-group'
}
