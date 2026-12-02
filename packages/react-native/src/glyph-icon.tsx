import { createElement, type ReactElement } from 'react'
import { type ColorValue, type StyleProp, View, type ViewStyle } from 'react-native'

import type { LumenIconGraphic } from './icon-primitives.js'

export interface LumenGlyphIconProps {
  color: ColorValue
  icon: LumenIconGraphic
  /** Exact point size; component chrome uses sizes between the named icon steps, such as 10 or 14. */
  size: number
  strokeWidth?: number
  style?: StyleProp<ViewStyle>
}

/**
 * A decorative icon at an exact point size for component chrome: disclosure and sort chevrons,
 * separators and checks. It is hidden from assistive technology because the owning control carries
 * the accessible name and state. Internal to the package; not re-exported from the entry points.
 */
export const LumenGlyphIcon = ({ color, icon, size, strokeWidth = 2, style }: LumenGlyphIconProps): ReactElement => (
  <View
    aria-hidden
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[{ alignItems: 'center', flexShrink: 0, height: size, justifyContent: 'center', width: size }, style]}
  >
    {createElement(icon, { color, size, strokeWidth })}
  </View>
)
