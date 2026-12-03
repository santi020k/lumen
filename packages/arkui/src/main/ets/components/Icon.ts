import type { LumenColorPalette } from '../tokens/Tokens.generated'

import {
  LumenControlSize,
  type LumenTextTone,
  lumenControlMetrics,
  lumenDisabledOpacity,
  lumenTextColor
} from './Styles'

export interface LumenIconButtonMetrics {
  readonly iconSize: number
  readonly targetSize: number
}

/** Positive finite vp sizes are accepted; invalid input uses the medium 20-vp icon. */
export const lumenIconSize = (size: number): number => (Number.isFinite(size) && size > 0 ? size : 20)

/** Explicit tint wins; blank overrides use the current semantic text tone. */
export const lumenIconColor = (colors: LumenColorPalette, tone: LumenTextTone, tint: string): string =>
  tint.trim().length > 0 ? tint : lumenTextColor(colors, tone)

/** Icons are decorative unless a nonblank label names the artwork. */
export const lumenIconAccessibilityLevel = (label: string): 'no' | 'yes' => (label.trim().length > 0 ? 'yes' : 'no')

export const lumenIconButtonMetrics = (size: LumenControlSize): LumenIconButtonMetrics => {
  let iconSize = 20

  if (size === LumenControlSize.Sm) iconSize = 16

  if (size === LumenControlSize.Lg) iconSize = 24

  return { iconSize, targetSize: Math.max(44, lumenControlMetrics(size).minHeight) }
}

/** An icon-only action cannot activate without an accessible action label. */
export const lumenIconButtonCanPress = (label: string, isDisabled: boolean, loading: boolean): boolean =>
  label.trim().length > 0 && !isDisabled && !loading

export const lumenIconButtonLoadingLabel = (label: string): string => (label.trim().length > 0 ? label : 'Loading')

/** Loading blocks activation without reducing the action foreground contrast. */
export const lumenIconButtonOpacity = (label: string, isDisabled: boolean): number =>
  isDisabled || label.trim().length === 0 ? lumenDisabledOpacity : 1
