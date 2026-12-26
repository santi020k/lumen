/** How the dots of a WorldMap route drift, settle into its line and draw a new one, without a page. */
import { clampDot, type DotPoint, peakDot } from './dot-model.js'

export const dotRouteMotion = {
  /** Radius of a dot in a finished line. */
  doneRadius: 1.125,
  /** Seconds a new route takes to reach its end. */
  drawSeconds: 1.1,
  /** Points between the loose dots of a planned route. */
  gap: 5.5,
  /** Radius of a loose dot. */
  plannedRadius: 1.375,
  /** Seconds loose dots take to settle into a line. */
  settleSeconds: 0.9,
  /** Points a second along the route. */
  speed: 7,
  /** Points a loose dot leaves the line. */
  wander: 0.9
} as const

/** A line as points with the distance to each of them, so steps along it can be even. */
export interface DotPath {
  length: number
  lengths: readonly number[]
  points: readonly DotPoint[]
}

export const measureDotPath = (points: readonly DotPoint[]): DotPath => {
  const lengths: number[] = []
  let length = 0
  let previous = points[0]

  for (const point of points) {
    if (previous) length += Math.hypot(point.x - previous.x, point.y - previous.y)

    lengths.push(length)

    previous = point
  }

  return { length, lengths, points }
}

/** The point `along` a path and `side` to the left of it. A distance outside the path stays at its end. */
export const followDotPath = ({ length, lengths, points }: DotPath, along: number, side = 0): DotPoint => {
  const distance = clampDot(along, 0, length)
  let high = lengths.findIndex(value => value >= distance)

  high = Math.max(1, high)

  const from = points[high - 1]
  const to = points[high]

  if (!from || !to) return points[0] ?? { x: 0, y: 0 }

  const start = lengths[high - 1] ?? 0
  const size = (lengths[high] ?? 0) - start || 1
  const share = (distance - start) / size

  return {
    x: from.x + (to.x - from.x) * share + ((to.y - from.y) / size) * side,
    y: from.y + (to.y - from.y) * share - ((to.x - from.x) / size) * side
  }
}

/** Dots of a finished line for each loose dot. */
const routeFill = 3

export interface DotRouteMoment {
  /** How much of the route is drawn, from its start. */
  drawn: number
  gap: number
  length: number
  /** 0 is planned, 1 is done. */
  settled: number
  time: number
}

export interface DotRoutePlacement {
  /** Distance from the start of the route. */
  along: number
  alpha: number
  radius: number
  /** Distance to the left of the route. */
  side: number
}

/** How many dots a route needs, with the ones that fill the line once it is done. */
export const countDotRoute = (length: number, gap: number): number => (Math.ceil(length / gap) + 1) * routeFill

/**
 * Places one dot of a route. Loose dots drift from the start to the end. While the route settles
 * they stop, and the dots between them fill the line. It writes to `placed`.
 */
export const placeDotRouteDot = (index: number, moment: DotRouteMoment, placed: DotRoutePlacement): void => {
  const { drawn, gap, length, settled, time } = moment
  const { doneRadius, plannedRadius, speed, wander } = dotRouteMotion
  const fill = index % routeFill
  const loose = 1 - settled
  const travel = (time * speed) / gap
  const step = Math.floor(travel)
  const serial = (index - fill) / routeFill
  const along = (serial + (travel - step) * loose + fill / routeFill) * gap
  const head = drawn * length
  // Both ends fade while dots enter and leave; a finished line reaches them.
  const end = clampDot(Math.min(along, length - along) / (gap * 1.5) + settled)
  const isInside = along <= length && along <= head

  placed.along = along

  placed.alpha = isInside ? end * (fill === 0 ? 1 : settled) : 0

  placed.radius =
    plannedRadius + (doneRadius - plannedRadius) * settled + (drawn < 1 ? 1.2 * peakDot((head - along) / 9) : 0)

  // The offset belongs to the moving dot, not to its place, so it doesn't jump when the row wraps.
  placed.side = Math.sin(time * 1.1 + (serial - step) * 2.4) * wander * loose
}
