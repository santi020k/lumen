import type { ReactElement } from 'react'
import { Platform, View, type ViewStyle } from 'react-native'

import { useLumenIncreasedContrast } from './increased-contrast.js'
import { resolveLumenGradientImage } from './recipes.js'
import type { LumenBrandGradient } from './theme.js'

export interface LumenBrandGradientFillProps {
  gradient: LumenBrandGradient
  /** The host's outer corner radius. */
  radius: number
  /** The host's border width. */
  borderWidth?: number
  /**
   * Whether the gradient runs under the host's transparent border to its outer edge, like web
   * `background-origin: border-box`. A visible border keeps the gradient inside it.
   */
  coverBorder?: boolean
}

// React Native 0.86 and 0.87 read only the prefixed key; 0.88 adds the standard name and keeps the
// prefixed alias. The web renderer passes `backgroundImage` through as CSS.
const gradientStyle = (image: string): ViewStyle =>
  Platform.OS === 'web' ? { backgroundImage: image } : { backgroundImage: image, experimental_backgroundImage: image }

/**
 * Draws a brand gradient behind a host's content with the platform's CSS `linear-gradient`
 * background, so the foundations entry needs no SVG renderer. Render it as the host's first child over
 * a `brandSolid` background: the solid color shows wherever the gradient doesn't draw and whenever the
 * platform asks for more contrast. The fill has no border of its own, so React Native's padding-box
 * background origin covers all of it. Internal to the package.
 */
export const LumenBrandGradientFill = ({
  borderWidth = 0,
  coverBorder = false,
  gradient,
  radius
}: LumenBrandGradientFillProps): ReactElement | null => {
  const increasedContrast = useLumenIncreasedContrast()
  const image = resolveLumenGradientImage(gradient)

  if (increasedContrast || image === undefined) return null

  const inset = coverBorder ? -borderWidth : 0

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{
        ...gradientStyle(image),
        borderRadius: coverBorder ? radius : Math.max(0, radius - borderWidth),
        bottom: inset,
        left: inset,
        position: 'absolute',
        right: inset,
        top: inset
      }}
    />
  )
}
