import { clampDot, createDotRandom, peakDot, rampDot } from '@santi020k/lumen-core/dot-model'
import {
  type DotVeilDot as LumenDotVeilDot,
  layoutDotVeil,
  dotVeilMotion as lumenDotVeilMotion,
  openDotVeil as openLumenDotVeil
} from '@santi020k/lumen-core/dot-veil-model'

import {
  createLumenDotBatch,
  type LumenDotBox,
  type LumenDotKeyframes,
  type LumenDotPath,
  resolveLumenDotBox,
  sampleLumenDotKeyframes
} from './dot-recipes.js'

export { type LumenDotVeilLabels, resolveLumenDotVeilLabels } from '@santi020k/lumen-core/dot-veil-options'
export { lumenDotVeilMotion, openLumenDotVeil }

const groupCount = 6
const fullTurn = Math.PI * 2

/** Seconds of one drift loop of the closed veil. */
export const lumenDotVeilLoopSeconds = 8

/** Milliseconds the dots take to gather after the veil closes, to within a few percent. */
export const lumenDotVeilGatherMilliseconds = 400

/** The gather curve: the cover follows its target at `gatherRate`, normalized to end at 1. */
export const lumenDotVeilGatherEasing = (progress: number): number => {
  const span = (lumenDotVeilMotion.gatherRate * lumenDotVeilGatherMilliseconds) / 1000
  const time = clampDot(progress)

  return (1 - Math.exp(-span * time)) / (1 - Math.exp(-span))
}

export interface LumenDotVeilLayout {
  dots: LumenDotVeilDot[]
  gap: number
  height: number
  width: number
}

export interface LumenDotVeilPoint {
  x: number
  y: number
}

const isSize = (value: number): boolean => Number.isFinite(value) && value > 0

/** One native box takes the place of the text line rectangles used on the web. */
export const layoutLumenDotVeil = (width: number, height: number, limit = 2600): LumenDotVeilLayout => {
  const cap = Number.isFinite(limit) ? clampDot(Math.floor(limit), 1, 2600) : 2600
  if (!(isSize(width) && isSize(height))) return { ...layoutDotVeil([]), height: 0, width: 0 }

  return { ...layoutDotVeil([{ bottom: height, left: 0, right: width, top: 0 }], cap), height, width }
}

/** Twinkle of a dot drawn at rest; the drift loop adds the rest of its twinkle. */
const restingTwinkle = (phase: number): number => (0.5 + 0.5 * Math.sin(phase * 3)) ** 2

const addVeilDot = (batch: ReturnType<typeof createLumenDotBatch>, dot: LumenDotVeilDot, gap: number): void => {
  const twinkle = restingTwinkle(dot.phase)

  batch.add('tone', 0.4 + 0.55 * twinkle, dot.x, dot.y, gap * (0.19 + 0.13 * dot.scale + 0.06 * twinkle))
}

export interface LumenDotVeilLayer {
  box: LumenDotBox
  key: string
  paths: LumenDotPath[]
}

const drawLayer = (key: string, dots: readonly LumenDotVeilDot[], gap: number): LumenDotVeilLayer | undefined => {
  const batch = createLumenDotBatch()

  for (const dot of dots) addVeilDot(batch, dot, gap)

  const box = resolveLumenDotBox(dots, gap)

  return box ? { box, key, paths: batch.paths() } : undefined
}

/** All dots in one layer, for reduced motion. */
export const createLumenDotVeilStill = (layout: LumenDotVeilLayout): LumenDotVeilLayer | undefined =>
  drawLayer('still', layout.dots, layout.gap)

export interface LumenDotVeilGroup extends LumenDotVeilLayer {
  /** Offsets the group in the drift loop, from 0 to 1. */
  phase: number
}

/** Splits the dots into a few groups that drift and twinkle on their own. */
export const createLumenDotVeilGroups = (layout: LumenDotVeilLayout): LumenDotVeilGroup[] => {
  const random = createDotRandom(37)
  const members: LumenDotVeilDot[][] = Array.from({ length: groupCount }, () => [])

  for (const dot of layout.dots) members[Math.min(groupCount - 1, Math.floor(random() * groupCount))]?.push(dot)

  return members.flatMap((dots, group) => {
    const layer = drawLayer(`group:${group}`, dots, layout.gap)

    return layer ? [{ ...layer, phase: group / groupCount }] : []
  })
}

/** Drift and twinkle of one group over the loop. */
export const createLumenDotVeilDrift = (
  phase: number,
  gap: number
): { opacity: LumenDotKeyframes; x: LumenDotKeyframes; y: LumenDotKeyframes } => {
  const start = phase * fullTurn
  const wander = gap * 0.5

  return {
    opacity: sampleLumenDotKeyframes(32, progress => {
      const twinkle = (0.5 + 0.5 * Math.sin(progress * fullTurn * 3 + start * 3)) ** 2

      return clampDot(0.55 + 0.45 * twinkle)
    }),
    x: sampleLumenDotKeyframes(32, progress => wander * Math.cos(progress * fullTurn * 2 + start)),
    y: sampleLumenDotKeyframes(32, progress => wander * 0.8 * Math.sin(progress * fullTurn * 2 + start * 2))
  }
}

/** Distance from a point to the farthest corner of the box. */
export const resolveLumenDotVeilReach = ({ x, y }: LumenDotVeilPoint, width: number, height: number): number =>
  Math.hypot(Math.max(x, width - x), Math.max(y, height - y))

/**
 * Where the opening starts: the press on the dots, or else the point of the covered box closest to
 * the toggle. Without a toggle position it starts at the middle of the bottom edge, above the toggle.
 */
export const resolveLumenDotVeilOrigin = (
  width: number,
  height: number,
  press?: LumenDotVeilPoint,
  toggleCenter?: LumenDotVeilPoint
): LumenDotVeilPoint => {
  const safeWidth = isSize(width) ? width : 0
  const safeHeight = isSize(height) ? height : 0
  const target = press ?? toggleCenter ?? { x: safeWidth / 2, y: safeHeight }
  const x = Number.isFinite(target.x) ? target.x : safeWidth / 2
  const y = Number.isFinite(target.y) ? target.y : safeHeight

  return { x: clampDot(x, 0, safeWidth), y: clampDot(y, 0, safeHeight) }
}

export interface LumenDotVeilRing extends LumenDotVeilLayer {
  /** Opacity over the opening, from 0 to 1. */
  opacity: LumenDotKeyframes
  /** Outward push over the opening, as a scale around the origin. */
  scale: LumenDotKeyframes
}

const maxRings = 16
const minRings = 4

/**
 * Splits the dots into rings around the origin. The opening's edge passes each ring in turn: it
 * pushes the ring outward and fades it, the way the web veil clears dot by dot.
 */
export const createLumenDotVeilRings = (layout: LumenDotVeilLayout, origin: LumenDotVeilPoint): LumenDotVeilRing[] => {
  const { edge, openSeconds, pushDistance } = lumenDotVeilMotion
  const reach = resolveLumenDotVeilReach(origin, layout.width, layout.height)

  if (!(reach > 0) || layout.dots.length === 0) return []

  const count = clampDot(Math.round(reach / edge), minRings, maxRings)
  const width = reach / count
  const members: LumenDotVeilDot[][] = Array.from({ length: count }, () => [])

  for (const dot of layout.dots) {
    const ring = Math.min(count - 1, Math.floor(Math.hypot(dot.x - origin.x, dot.y - origin.y) / width))

    members[ring]?.push(dot)
  }

  return members.flatMap((dots, ring) => {
    const layer = drawLayer(`ring:${ring}`, dots, layout.gap)

    if (!layer) return []

    const distance = Math.max(1, (ring + 0.5) * width)
    const beyondAt = (progress: number): number => distance - openLumenDotVeil(progress * openSeconds, reach)

    return [
      {
        ...layer,
        opacity: sampleLumenDotKeyframes(24, progress =>
          progress === 1 ? 0 : rampDot(-edge, edge, beyondAt(progress))
        ),
        scale: sampleLumenDotKeyframes(
          24,
          progress => 1 + (peakDot(beyondAt(progress) / edge) * pushDistance) / distance
        )
      }
    ]
  })
}

export interface LumenDotVeilSize {
  height: number
  width: number
}

/**
 * Whether a closed native veil must mount its content once more, hidden, to learn its height: it
 * has never been measured, or the width it was measured at changed.
 */
export const needsLumenDotVeilMeasure = (held: LumenDotVeilSize | undefined, width: number): boolean =>
  held === undefined || (isSize(width) && Math.abs(held.width - width) > 0.5)
