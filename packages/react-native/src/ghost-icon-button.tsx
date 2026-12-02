import type { ReactElement } from 'react'
import { Pressable } from 'react-native'

import { lumenGhostIconButtonMetrics, resolveLumenGhostIconButtonAppearance } from './ghost-icon-button-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenGhostIconButtonProps {
  accessibilityLabel: string
  disabled: boolean
  icon: LumenIconGraphic
  onLongPress?: () => void
  onPress?: () => void
  onPressOut?: () => void
}

/**
 * A quiet icon-only action for component chrome, such as range navigation and reorder controls. The
 * label names the action for assistive technology. Internal to the package.
 */
export const LumenGhostIconButton = ({
  accessibilityLabel,
  disabled,
  icon,
  onLongPress,
  onPress,
  onPressOut
}: LumenGhostIconButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const { iconColor } = resolveLumenGhostIconButtonAppearance(theme, { disabled, pressed: false })

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onLongPress={onLongPress}
      onPress={onPress}
      onPressOut={onPressOut}
      style={({ pressed }) => resolveLumenGhostIconButtonAppearance(theme, { disabled, pressed }).container}
    >
      <LumenGlyphIcon color={iconColor} icon={icon} size={lumenGhostIconButtonMetrics.iconSize} />
    </Pressable>
  )
}
