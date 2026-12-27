import type { LumenDotDensity } from '@santi020k/lumen-core'
import {
  type DotFieldDot,
  type DotRect,
  dotFieldAlpha,
  dotFieldMotion,
  dotFieldRadius,
  layoutDotField,
  liftDotField,
  peakDot,
  stillDotTime
} from '@santi020k/lumen-core/dot-model'

import {
  createLumenDotBatch,
  type LumenDotBox,
  type LumenDotKeyframes,
  type LumenDotPath,
  resolveLumenDotBox,
  sampleLumenDotKeyframes
} from './dot-recipes.js'

/** Dots of a whole phone screen at medium density; a larger field spaces them out. */
const maxFieldDots = 1500

/** Drawings of the wave in one loop. Two neighbors show at a time, so eight look continuous. */
export const lumenDotFieldFrames = 8

/** The last loop frame meets the first one after this many seconds. */
export const lumenDotFieldLoopSeconds = 13.361

/**
 * The wave never repeats in place, so the loop also moves the point it samples, by about 14 points
 * a second across and 5 up. Over one loop its three angles then turn by 3, -2 and 1 half turns,
 * which brings back the same picture.
 */
const loopShift = {
  x: (3 * Math.PI - 0.55 * lumenDotFieldLoopSeconds) / 0.011,
  y: (0.4 * lumenDotFieldLoopSeconds - 2 * Math.PI) / 0.013
}

export interface LumenDotFieldLayout {
  dots: DotFieldDot[]
  gap: number
  height: number
  width: number
}

export const layoutLumenDotField = (
  width: number,
  height: number,
  density: LumenDotDensity,
  quiet: readonly DotRect[]
): LumenDotFieldLayout => ({ ...layoutDotField(width, height, density, quiet, maxFieldDots), height, width })

/** Lift of the wave at a point of the loop; `progress` 0 and 1 are the same frame. */
export const liftLumenDotFieldLoop = (x: number, y: number, progress: number): number =>
  liftDotField(
    x + loopShift.x * progress,
    y + loopShift.y * progress,
    stillDotTime + lumenDotFieldLoopSeconds * progress,
    []
  )

/** One drawing of the whole lattice: the wave lights dots in the tone. Progress 0 is also the still frame under reduced motion. */
export const createLumenDotFieldFrame = ({ dots, gap }: LumenDotFieldLayout, progress: number): LumenDotPath[] => {
  const batch = createLumenDotBatch()

  for (const { presence, x, y } of dots) {
    const lift = liftLumenDotFieldLoop(x, y, progress)

    batch.add(
      lift > dotFieldMotion.litLift ? 'tone' : 'quiet',
      dotFieldAlpha(lift),
      x,
      y,
      dotFieldRadius(presence, gap, lift)
    )
  }

  return batch.paths()
}

/**
 * Opacity of one frame over the loop. Two half-visible drawings of the same dot look lighter than
 * one full one, so the curve stays above a straight crossfade.
 */
export const createLumenDotFieldFade = (frame: number, frames: number = lumenDotFieldFrames): LumenDotKeyframes =>
  sampleLumenDotKeyframes(frames * 4, progress => {
    const ahead = Math.abs(progress * frames - frame)
    const distance = Math.min(ahead, frames - ahead)

    return distance >= 1 ? 0 : Math.cos((distance * Math.PI) / 2) ** 1.4
  })

export interface LumenDotFieldRing {
  box: LumenDotBox
  /** Points from the press to the middle of the ring. */
  distance: number
  fade: LumenDotKeyframes
  paths: LumenDotPath[]
}

export interface LumenDotFieldRipple {
  rings: LumenDotFieldRing[]
  seconds: number
}

const ringWidth = 44
const maxRings = 12

/** Average lift of the wave, which the ripple adds to. */
const waveLift = 0.2

/**
 * Sorts the dots around a press by distance. Each ring is drawn once at its brightest and fades in
 * and out as the front passes it.
 */
export const createLumenDotFieldRipple = (
  { dots, gap, height, width }: LumenDotFieldLayout,
  x: number,
  y: number
): LumenDotFieldRipple => {
  const { litLift, rippleSeconds, rippleSpeed } = dotFieldMotion
  const farthest = Math.hypot(Math.max(x, width - x), Math.max(y, height - y))
  const reach = Math.min(farthest, rippleSeconds * rippleSpeed)
  const step = Math.max(ringWidth, reach / maxRings)
  const seconds = Math.min(rippleSeconds, (reach + 2 * ringWidth) / rippleSpeed)
  const members = new Map<number, DotFieldDot[]>()

  for (const dot of dots) {
    const ring = Math.floor(Math.hypot(dot.x - x, dot.y - y) / step)
    const ringDots = members.get(ring)

    if (ring >= maxRings) continue

    if (ringDots) ringDots.push(dot)
    else members.set(ring, [dot])
  }

  const inOrder = [...members].sort(([first], [second]) => first - second)

  const rings = inOrder.flatMap(([ring, ringDots]): LumenDotFieldRing[] => {
    const distance = (ring + 0.5) * step
    const lift = waveLift + 0.9 * Math.max(0, 1 - distance / rippleSpeed / rippleSeconds)
    const box = resolveLumenDotBox(ringDots, gap / 2)
    const batch = createLumenDotBatch()

    if (!box || lift <= litLift) return []

    for (const dot of ringDots)
      batch.add('tone', dotFieldAlpha(lift), dot.x, dot.y, dotFieldRadius(dot.presence, gap, lift))

    return [
      {
        box,
        distance,
        // The last sample is always 0, so nothing is left when the ripple is removed.
        fade: sampleLumenDotKeyframes(60, progress =>
          progress === 1 ? 0 : peakDot((distance - progress * seconds * rippleSpeed) / (step * 0.7))
        ),
        paths: batch.paths()
      }
    ]
  })

  return { rings, seconds }
}

/** The frame of the content, which the lattice fades out around. */
export const resolveLumenDotQuietRects = (
  content: { height: number; width: number; x: number; y: number } | undefined
): DotRect[] =>
  content && content.width > 0 && content.height > 0
    ? [{ bottom: content.y + content.height, left: content.x, right: content.x + content.width, top: content.y }]
    : []

const tapDistance = 10
const tapMilliseconds = 500

export interface LumenDotTouch {
  at: number
  x: number
  y: number
}

/** A press that stayed in place, so scrolling and dragging never send a ripple. */
export const isLumenDotTap = (start: LumenDotTouch | undefined, end: LumenDotTouch): boolean =>
  start !== undefined &&
  end.at - start.at < tapMilliseconds &&
  Math.hypot(end.x - start.x, end.y - start.y) < tapDistance
