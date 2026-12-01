import { LumenSpacing } from '../tokens/Tokens.generated'

import { lumenControlMetrics, type LumenControlSize } from './Styles'

export enum LumenSelectionKind {
  Checkbox,
  Toggle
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
