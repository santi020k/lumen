import type { ViewStyle } from 'react-native'

import type { LumenTheme } from './theme.js'
import { lumenControlHeights } from './tokens.generated.js'

/**
 * Web `.ui-reorderable-list__move`: a 44pt ghost control around an 18pt ink-soft icon that fills with
 * the muted surface on press. Disabled controls mute the icon and drop to half opacity.
 */
export const lumenGhostIconButtonMetrics = {
  disabledOpacity: 0.5,
  iconSize: 18,
  size: lumenControlHeights.md
} as const

export interface LumenGhostIconButtonState {
  disabled: boolean
  pressed: boolean
}

export interface LumenGhostIconButtonAppearance {
  container: ViewStyle
  iconColor: string
}

export const resolveLumenGhostIconButtonAppearance = (
  theme: LumenTheme,
  state: LumenGhostIconButtonState
): LumenGhostIconButtonAppearance => ({
  container: {
    alignItems: 'center',
    backgroundColor: state.pressed && !state.disabled ? theme.colors.surfaceMuted : 'transparent',
    borderRadius: theme.radii.md,
    height: lumenGhostIconButtonMetrics.size,
    justifyContent: 'center',
    opacity: state.disabled ? lumenGhostIconButtonMetrics.disabledOpacity : 1,
    width: lumenGhostIconButtonMetrics.size
  },
  iconColor: state.disabled ? theme.colors.inkMuted : theme.colors.inkSoft
})
