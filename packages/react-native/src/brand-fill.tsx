import { type ReactElement, useState } from 'react'
import { type LayoutChangeEvent, View } from 'react-native'
import { Defs, LinearGradient, Rect, Stop, Svg } from 'react-native-svg'

import { useLumenChartId } from './chart-layout.js'
import { useLumenIncreasedContrast } from './increased-contrast.js'
import { resolveLumenGradientLine, resolveLumenGradientStops } from './recipes.js'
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

interface FillSize {
  height: number
  width: number
}

/**
 * Draws a brand gradient behind a host's content. Render it as the host's first child over a
 * `brandSolid` background: the solid color shows until the gradient draws and whenever the platform
 * asks for more contrast. Before layout the gradient spans a unit box; after layout it follows the CSS
 * angle across the measured size. Internal to the package.
 */
export const LumenBrandGradientFill = ({
  borderWidth = 0,
  coverBorder = false,
  gradient,
  radius
}: LumenBrandGradientFillProps): ReactElement | null => {
  const increasedContrast = useLumenIncreasedContrast()
  const id = useLumenChartId('lumen-brand-fill')
  const [size, setSize] = useState<FillSize | null>(null)

  if (increasedContrast || gradient.stops.length < 2) return null

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { height, width } = event.nativeEvent.layout

    if (!(width > 0 && height > 0)) return

    setSize(current => (current?.width === width && current.height === height ? current : { height, width }))
  }

  const line = resolveLumenGradientLine(gradient.angle, size?.width ?? 1, size?.height ?? 1)
  const inset = coverBorder ? -borderWidth : 0

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={handleLayout}
      pointerEvents="none"
      style={{
        borderRadius: coverBorder ? radius : Math.max(0, radius - borderWidth),
        bottom: inset,
        left: inset,
        overflow: 'hidden',
        position: 'absolute',
        right: inset,
        top: inset
      }}
    >
      <Svg height="100%" width="100%">
        <Defs>
          <LinearGradient
            gradientUnits={size ? 'userSpaceOnUse' : 'objectBoundingBox'}
            id={id}
            x1={line.x1}
            x2={line.x2}
            y1={line.y1}
            y2={line.y2}
          >
            {resolveLumenGradientStops(gradient.stops).map(stop => (
              <Stop key={stop.key} offset={stop.offset} stopColor={stop.color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect fill={`url(#${id})`} height="100%" width="100%" />
      </Svg>
    </View>
  )
}
