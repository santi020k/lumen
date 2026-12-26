import type { LumenDotTone } from '@santi020k/lumen-core'
import { clampDot } from '@santi020k/lumen-core/dot-model'

import type { LumenTheme } from './theme.js'

/**
 * Shared drawing rules of the dot components. React Native has no canvas, so nothing here draws a
 * frame: dots become a few static SVG paths, and the native animation driver moves or fades the
 * views around them. The numbers of every dot come from `@santi020k/lumen-core/dot-model`.
 */

/** Opacity steps of a layer, so thousands of dots share a handful of paths. */
const alphaSteps = 20

/** The opacity step of a dot, from 0 to 1. Dots of one step share a path. */
export const roundLumenDotAlpha = (alpha: number): number => Math.round(clampDot(alpha) * alphaSteps) / alphaSteps

/** Bitmaps never need more than two pixels a point, as on web. */
const maxLayerPixelRatio = 2

/** Pixels of all the bitmaps one component holds, or 24 MB. */
export const lumenDotMaxPixels = 6_000_000

export interface LumenDotBox {
  height: number
  width: number
  x: number
  y: number
}

/** Color of a dot. `second` and `spark` are the companions of the tone on a loose surface. */
export type LumenDotRole = 'danger' | 'quiet' | 'second' | 'spark' | 'tone'

export type LumenDotColors = Readonly<Record<LumenDotRole, string>>

/** Dots of one color and opacity. */
export interface LumenDotPath {
  d: string
  opacity: number
  role: LumenDotRole
}

export interface LumenDotKeyframes {
  inputRange: number[]
  outputRange: number[]
}

export const resolveLumenDotColors = (colors: LumenTheme['colors'], tone: LumenDotTone): LumenDotColors => {
  const shared = { danger: colors.danger, quiet: colors.inkMuted }

  if (tone === 'accent') return { ...shared, second: colors.brand, spark: colors.inkSoft, tone: colors.accent }

  if (tone === 'neutral') return { ...shared, second: colors.inkMuted, spark: colors.brand, tone: colors.inkSoft }

  return { ...shared, second: colors.accent, spark: colors.inkSoft, tone: colors.brand }
}

const tenths = (value: number): number => Math.round(value * 10) / 10
const twentieths = (value: number): number => Math.round(value * 20) / 20

const ellipse = (x: number, y: number, radius: number, flatness: number, angle: number): string => {
  const reachX = radius * Math.cos(angle)
  const reachY = radius * Math.sin(angle)
  const arc = `a${twentieths(radius)} ${twentieths(radius * flatness)} ${Math.round((angle * 180) / Math.PI)} 0 1 `
  const across = `${twentieths(2 * reachX)} ${twentieths(2 * reachY)}`
  const back = `${twentieths(-2 * reachX)} ${twentieths(-2 * reachY)}`

  return `M${tenths(x - reachX)} ${tenths(y - reachY)}${arc}${across}${arc}${back}`
}

export interface LumenDotBatch {
  add: (
    role: LumenDotRole,
    alpha: number,
    x: number,
    y: number,
    radius: number,
    flatness?: number,
    angle?: number
  ) => void
  paths: () => LumenDotPath[]
}

/** Collects dots by color and opacity step. */
export const createLumenDotBatch = (): LumenDotBatch => {
  const paths = new Map<string, LumenDotPath>()
  // Circles of one radius share their arcs, which keeps thousands of dots cheap to write.
  const circles = new Map<number, string>()

  const circle = (radius: number): string => {
    let arcs = circles.get(radius)

    if (arcs === undefined) {
      const arc = `a${radius} ${radius} 0 0 1 `

      arcs = `m${-radius} 0${arc}${2 * radius} 0${arc}${-2 * radius} 0`

      circles.set(radius, arcs)
    }

    return arcs
  }

  return {
    add: (role, alpha, x, y, radius, flatness = 1, angle = 0) => {
      const opacity = roundLumenDotAlpha(alpha)

      if (radius < 0.15 || opacity === 0) return

      const key = `${role}:${opacity}`

      const d =
        flatness === 1
          ? `M${tenths(x)} ${tenths(y)}${circle(twentieths(radius))}`
          : ellipse(x, y, radius, flatness, angle)

      const path = paths.get(key)

      if (path) path.d += d
      else paths.set(key, { d, opacity, role })
    },
    paths: () => [...paths.values()]
  }
}

/** The smallest box around the dots of a layer, so its bitmap covers nothing else. */
export const resolveLumenDotBox = (
  dots: readonly { x: number; y: number }[],
  reach: number
): LumenDotBox | undefined => {
  let left = Number.POSITIVE_INFINITY
  let top = Number.POSITIVE_INFINITY
  let right = Number.NEGATIVE_INFINITY
  let bottom = Number.NEGATIVE_INFINITY

  for (const { x, y } of dots) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }

  if (right < left) return undefined

  const x = Math.floor(left - reach)
  const y = Math.floor(top - reach)

  return { height: Math.ceil(bottom + reach) - y, width: Math.ceil(right + reach) - x, x, y }
}

/**
 * How much smaller than its layout a layer draws itself. react-native-svg keeps a bitmap for each
 * `Svg` at the full density of the screen; a smaller `Svg` scaled back up holds fewer pixels.
 */
export const resolveLumenDotLayerScale = (
  boxes: readonly { height: number; width: number }[],
  pixelRatio: number,
  maxPixels: number = lumenDotMaxPixels
): number => {
  let area = 0

  for (const { height, width } of boxes) area += height * width

  if (area <= 0 || !(pixelRatio > 0)) return 1

  return Math.min(1, Math.min(maxLayerPixelRatio, Math.sqrt(maxPixels / area)) / pixelRatio)
}

export interface LumenDotLayerFrame {
  height: number
  left: number
  top: number
  transform: { scale: number }[]
  viewBox: string
  width: number
}

/** Size and place of an `Svg` that draws a box at a share of its layout size. */
export const resolveLumenDotLayerFrame = (box: LumenDotBox, scale: number): LumenDotLayerFrame => {
  const height = box.height * scale
  const width = box.width * scale

  return {
    height,
    left: box.x + (box.width - width) / 2,
    top: box.y + (box.height - height) / 2,
    transform: [{ scale: 1 / scale }],
    viewBox: `${box.x} ${box.y} ${box.width} ${box.height}`,
    width
  }
}

/** Samples a value over an animation that runs from 0 to 1, for a native interpolation. */
export const sampleLumenDotKeyframes = (samples: number, valueAt: (progress: number) => number): LumenDotKeyframes => {
  const inputRange: number[] = []
  const outputRange: number[] = []

  for (let index = 0; index <= samples; index += 1) {
    const progress = index / samples

    inputRange.push(progress)
    // Four decimals keep the numbers sent to the native driver short.
    outputRange.push(Math.round(valueAt(progress) * 10_000) / 10_000)
  }

  return { inputRange, outputRange }
}
