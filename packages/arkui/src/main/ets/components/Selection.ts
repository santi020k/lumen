import { LumenSpacing } from '../tokens/Tokens.generated'

import { lumenControlMetrics, type LumenControlSize } from './Styles'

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

/** Reserve the entire native touch target in layout, including compact density. */
export const lumenSelectionMetrics = (
  size: LumenControlSize,
  kind: LumenSelectionKind
): LumenSelectionMetrics => {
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
export const lumenSelectionShouldNotify = (
  current: boolean,
  next: boolean,
  disabled: boolean
): boolean => !disabled && current !== next

/** Notify only when an enabled radio option becomes newly selected. */
export const lumenRadioShouldSelect = (
  currentValue: string,
  optionValue: string,
  isChecked: boolean,
  groupDisabled: boolean,
  optionDisabled: boolean
): boolean => !groupDisabled && !optionDisabled && isChecked && currentValue !== optionValue

/** Resolve a non-empty ArkUI radio group name from explicit `groupName` or visible `label`. */
export const lumenRadioGroupName = (groupName: string, label: string): string => {
  const explicit = groupName.trim()

  if (explicit.length > 0) return explicit

  const fallback = label.trim()

  return fallback.length > 0 ? fallback : 'lumen-radio-group'
}
