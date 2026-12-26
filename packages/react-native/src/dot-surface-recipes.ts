import type { LumenDotSurfaceStatus } from '@santi020k/lumen-core'
import {
  clampDot,
  createDotRandom,
  createDotSurfacePlacement,
  type DotSurfaceDot,
  dotSurfaceMotion,
  dotSurfaceScatter,
  layoutDotSurface,
  peakDot,
  placeDotSurfaceDot,
  shakeDotSurface,
  stillDotTime
} from '@santi020k/lumen-core/dot-model'

import {
  createLumenDotBatch,
  type LumenDotBox,
  type LumenDotKeyframes,
  type LumenDotPath,
  type LumenDotRole,
  resolveLumenDotBox,
  resolveLumenDotLayerScale,
  sampleLumenDotKeyframes
} from './dot-recipes.js'

const fullTurn = Math.PI * 2
const maxSurfaceDots = 2400

/** Dots that move together. Neighbors belong to different groups, so the surface doesn't move as one. */
const groupCount = 5
const strayGroupCount = 2

/** Seconds until the loose motion repeats: two passes of the light, three twinkles. */
export const lumenDotSurfaceLoopSeconds = 10.952

/** Moment the loose dots are drawn at, with the light outside the surface. */
const looseTime = 5.36

/** The loose layers fade by 15% on average, so they are drawn stronger than on web. */
const looseStrength = 1.3

export interface LumenDotSurfaceLayout {
  dots: DotSurfaceDot[]
  gap: number
  height: number
  width: number
}

export const layoutLumenDotSurface = (width: number, height: number, cornerRadius: number): LumenDotSurfaceLayout => ({
  ...layoutDotSurface(width, height, cornerRadius, maxSurfaceDots),
  height,
  width
})

/**
 * Every layer of a surface covers about thirteen times its area together: five loose groups with
 * ragged edges, two of dust that reach outside, and the lattice. The estimate stays the same while
 * layers come and go, so none is rasterized again.
 */
export const resolveLumenDotSurfaceScale = ({ height, width }: LumenDotSurfaceLayout, pixelRatio: number): number =>
  resolveLumenDotLayerScale([{ height, width: width * 13 }], pixelRatio)

const roleOf = (hue: number): LumenDotRole => {
  if (hue >= 0.78) return 'spark'

  return hue >= 0.5 ? 'second' : 'tone'
}

export interface LumenDotSurfaceLayer {
  box: LumenDotBox
  paths: LumenDotPath[]
}

/** The whole surface at rest, exactly as the web draws it with reduced motion. */
export const createLumenDotSurfaceStill = (
  layout: LumenDotSurfaceLayout,
  status: 'error' | 'pending'
): LumenDotSurfaceLayer | undefined => {
  const batch = createLumenDotBatch()
  const placed = createDotSurfacePlacement()
  const places: { x: number; y: number }[] = []

  for (const dot of layout.dots) {
    placeDotSurfaceDot(dot, { ...layout, scatter: dotSurfaceScatter[status], time: stillDotTime }, placed)

    const { alpha, flatness, radius, x, y } = placed

    if (status === 'error') batch.add('danger', 0.85, x, y, radius, flatness, dot.phase)
    else batch.add(roleOf(dot.hue), alpha, x, y, radius, flatness, dot.phase)

    places.push({ x, y })
  }

  const box = resolveLumenDotBox(places, layout.gap)

  return box && { box, paths: batch.paths() }
}

/** A share of the loose dots that moves and twinkles together. */
export interface LumenDotSurfaceCell extends LumenDotSurfaceLayer {
  /** Horizontal center as a share of the width; it decides when these dots let go. */
  center: number
  /** Whether these dots leave the surface as dust. */
  isStray: boolean
  key: string
  /** Offsets the cell in the loop, from 0 to 1. */
  phase: number
}

/** Vertical bands of the surface, because its right edge lets go first. */
export const countLumenDotSurfaceBands = (width: number): number => clampDot(Math.round(width / 70), 1, 5)

/** Splits the loose dots by column and group. */
export const createLumenDotSurfaceCells = (layout: LumenDotSurfaceLayout): LumenDotSurfaceCell[] => {
  const { dots, gap, width } = layout
  const random = createDotRandom(23)
  const bands = countLumenDotSurfaceBands(width)
  const placed = createDotSurfacePlacement()
  const cells = new Map<string, { band: number; dots: DotSurfaceDot[]; group: number; isStray: boolean }>()

  for (const dot of dots) {
    const isStray = dot.drift > 0
    const group = Math.floor(random() * (isStray ? strayGroupCount : groupCount))
    // A ragged edge between the bands hides that they move on their own.
    const band = isStray ? 0 : clampDot(Math.floor((dot.x / width + (random() - 0.5) * 0.12) * bands), 0, bands - 1)
    const key = isStray ? `stray:${group}` : `${band}:${group}`
    const cell = cells.get(key)

    if (cell) cell.dots.push(dot)
    else cells.set(key, { band, dots: [dot], group, isStray })
  }

  return [...cells].flatMap(([key, cell]) => {
    const batch = createLumenDotBatch()
    const places: { x: number; y: number }[] = []

    for (const dot of cell.dots) {
      placeDotSurfaceDot(dot, { ...layout, scatter: 1, time: looseTime }, placed)

      // Dots that stay are drawn at home: the cell moves them, and home is where they settle.
      const place = cell.isStray ? { x: placed.x, y: placed.y } : { x: dot.x, y: dot.y }

      batch.add(
        roleOf(dot.hue),
        placed.alpha * looseStrength,
        place.x,
        place.y,
        placed.radius,
        placed.flatness,
        dot.phase
      )

      places.push(place)
    }

    const box = resolveLumenDotBox(places, gap)

    if (!box) return []

    return [
      {
        box,
        center: cell.isStray ? 1 : (cell.band + 0.5) / bands,
        isStray: cell.isStray,
        key,
        paths: batch.paths(),
        phase: (cell.group / groupCount + cell.band * 0.37) % 1
      }
    ]
  })
}

/** One band of the settled lattice. */
export interface LumenDotSurfaceBand extends LumenDotSurfaceLayer {
  center: number
}

/** The lattice the loose dots settle into: the tone for `ready`, the danger color for `error`. */
export const createLumenDotSurfaceBands = (
  layout: LumenDotSurfaceLayout,
  status: 'error' | 'ready'
): LumenDotSurfaceBand[] => {
  const { dots, gap, width } = layout
  const bands = countLumenDotSurfaceBands(width)
  const placed = createDotSurfacePlacement()
  const random = createDotRandom(29)
  const members: DotSurfaceDot[][] = Array.from({ length: bands }, () => [])

  for (const dot of dots) {
    // Bands mix over their whole width, or they would let go as blocks with straight edges.
    const band = clampDot(Math.floor((dot.x / width) * bands + random() - 0.5), 0, bands - 1)

    members[band]?.push(dot)
  }

  return members.flatMap((bandDots, band) => {
    const batch = createLumenDotBatch()
    const places: { x: number; y: number }[] = []

    for (const dot of bandDots) {
      placeDotSurfaceDot(dot, { ...layout, scatter: dotSurfaceScatter[status], time: stillDotTime }, placed)

      const { flatness, radius, x, y } = placed

      batch.add(
        status === 'error' ? 'danger' : 'tone',
        status === 'error' ? 0.85 : 0.6,
        x,
        y,
        radius,
        flatness,
        dot.phase
      )

      places.push({ x, y })
    }

    const box = resolveLumenDotBox(places, gap)

    return box ? [{ box, center: (band + 0.5) / bands, paths: batch.paths() }] : []
  })
}

/** How loose a column is while the scatter runs from 0 to 1; the same rule as `placeDotSurfaceDot`. */
export const createLumenDotSurfaceLooseness = (center: number): { from: number; to: number } => {
  const held = (1 - center) * 0.7

  return { from: held / 1.7, to: Math.min(1, (1 + held) / 1.7) }
}

/** Drift, twinkle and passing light of one cell over the loop. */
export const createLumenDotSurfaceDrift = (
  { center, isStray, phase }: Pick<LumenDotSurfaceCell, 'center' | 'isStray' | 'phase'>,
  gap: number
): { opacity: LumenDotKeyframes; x: LumenDotKeyframes; y: LumenDotKeyframes } => {
  const start = phase * fullTurn
  const reach = gap * (isStray ? 0.9 : 0.3)
  const flow = (turn: number): number => Math.sin(center * 5 + turn) * Math.cos(start * 0.2 - turn)

  return {
    opacity: sampleLumenDotKeyframes(48, progress => {
      const twinkle = (0.5 + 0.5 * Math.sin(progress * fullTurn * 3 + start)) ** 2
      const sweep = ((progress * 2) % 1) * 2.3 - 0.4
      const light = isStray ? 0 : peakDot((center - sweep) * 4)

      return clampDot(0.6 + 0.4 * twinkle + 0.4 * light)
    }),
    x: sampleLumenDotKeyframes(48, progress => {
      const turn = progress * fullTurn

      return reach * Math.cos(turn * 2 + start) + gap * 0.4 * flow(turn)
    }),
    y: sampleLumenDotKeyframes(48, progress => {
      const turn = progress * fullTurn

      return reach * Math.sin(turn * 2 + start) + gap * 0.28 * flow(turn)
    })
  }
}

/** The short shake of a surface that turns into an error, over one second. */
export const lumenDotSurfaceShake = sampleLumenDotKeyframes(50, seconds =>
  seconds === 1 ? 0 : shakeDotSurface(1 - Math.exp(-seconds * dotSurfaceMotion.failureRate), seconds)
)

export interface LumenDotSurfaceChange {
  from: number
  /** Milliseconds since the epoch. */
  startedAt: number
  status: LumenDotSurfaceStatus
}

const rateOf = (status: LumenDotSurfaceStatus): number =>
  status === 'pending' ? dotSurfaceMotion.looseRate : dotSurfaceMotion.settleRate

/** Where the scatter is by now. The native driver doesn't tell JavaScript, so it is computed again. */
export const readLumenDotSurfaceScatter = ({ from, startedAt, status }: LumenDotSurfaceChange, now: number): number => {
  const target = dotSurfaceScatter[status]

  return target + (from - target) * Math.exp((-Math.max(0, now - startedAt) / 1000) * rateOf(status))
}

export interface LumenDotSurfaceTiming {
  easing: (time: number) => number
  milliseconds: number
  /** Milliseconds until the finished content shows, for `ready`. */
  shownAfter: number
}

/** The exponential follow of the web engine as a timed animation that lands on its target. */
export const resolveLumenDotSurfaceTiming = (from: number, status: LumenDotSurfaceStatus): LumenDotSurfaceTiming => {
  const rate = rateOf(status)
  const seconds = Math.max(0, Math.log(Math.abs(from - dotSurfaceScatter[status]) / 0.002) / rate)
  const total = 1 - Math.exp(-rate * seconds)

  return {
    easing: time => (total > 0 ? (1 - Math.exp(-rate * seconds * time)) / total : 1),
    milliseconds: seconds * 1000,
    shownAfter: (Math.max(0, Math.log(from / dotSurfaceMotion.settledScatter)) / rate) * 1000
  }
}
