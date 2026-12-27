import { memo, type ReactElement } from 'react'
import { Platform } from 'react-native'
import { Path, Svg } from 'react-native-svg'

import { type LumenDotBox, type LumenDotColors, type LumenDotPath, resolveLumenDotLayerFrame } from './dot-recipes.js'
import { resolveLumenHiddenSvgProps } from './hidden-svg.js'

interface LumenDotLayerProps {
  /** Place and size in the parent; the paths use the same coordinates. */
  box: LumenDotBox
  colors: LumenDotColors
  paths: readonly LumenDotPath[]
  /** Share of the layout size the bitmap is drawn at, from `resolveLumenDotLayerScale`. */
  scale: number
}

/**
 * One static drawing of dots. It never changes while something moves: the views around it move,
 * fade or replace it, so react-native-svg rasterizes it once.
 */
export const LumenDotLayer = memo(({ box, colors, paths, scale }: LumenDotLayerProps): ReactElement => {
  // Browsers draw vectors at any size, so only native bitmaps shrink.
  const { height, left, top, transform, viewBox, width } = resolveLumenDotLayerFrame(
    box,
    Platform.OS === 'web' ? 1 : scale
  )

  return (
    <Svg
      {...resolveLumenHiddenSvgProps(Platform.OS)}
      height={height}
      style={{ left, position: 'absolute', top, transform }}
      viewBox={viewBox}
      width={width}
    >
      {paths.map(({ d, opacity, role }) => (
        <Path d={d} fill={colors[role]} key={`${role}:${opacity}`} opacity={opacity} />
      ))}
    </Svg>
  )
})

LumenDotLayer.displayName = 'LumenDotLayer'
