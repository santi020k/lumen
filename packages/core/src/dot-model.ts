/**
 * The dot components without a page: where every dot sits, how it moves and how big it is at a
 * moment in time. The browser modules draw these numbers on a canvas, `@santi020k/lumen-react-native`
 * draws them with SVG, and the SwiftUI, Compose, ArkUI and GPUI adapters port them. Reference values
 * for the ports come from `scripts/generate-dot-fixtures.mjs`, so change a number here first.
 */
import type { LumenDotDensity, LumenDotSurfaceStatus } from './dot-options.js'

export { createDotStatusLattice, type DotStatusLattice, type DotStatusLatticeDot } from './dot-status-lattice.js'

const fullTurn = Math.PI * 2

export const clampDot = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value))

/** Smooth 0–1 ramp between two edges. */
export const rampDot = (from: number, to: number, value: number): number => {
  const position = clampDot((value - from) / (to - from))

  return position * position * (3 - 2 * position)
}

/** Slow start, slow end. */
export const easeDot = (value: number): number => (value < 0.5 ? 4 * value ** 3 : 1 - (2 - 2 * value) ** 3 / 2)

/** 1 at zero, falling to nothing on both sides. */
export const peakDot = (value: number): number => Math.exp(-(value * value))

/** Moves a value toward its target; a still frame lands on it at once. */
export const followDot = (
  value: number,
  target: number,
  frame: { elapsed: number; still: boolean },
  rate: number
): number =>
  frame.still || Math.abs(target - value) < 0.001
    ? target
    : value + (target - value) * (1 - Math.exp(-frame.elapsed * rate))

/** A repeatable random sequence, so a component looks the same after every resize. */
export const createDotRandom = (seed: number): (() => number) => {
  let state = seed

  return () => {
    state = Math.trunc(state + 0x6d2b79f5)

    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Every still frame shows the same moment, so repainting one never makes it jump. */
export const stillDotTime = 6

export interface DotRect {
  bottom: number
  left: number
  right: number
  top: number
}

/** Distance from a point to the nearest rectangle; 0 inside one, infinite without any. */
export const distanceToDotRects = (rects: readonly DotRect[], x: number, y: number): number => {
  let nearest = Number.POSITIVE_INFINITY

  for (const rect of rects) {
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const dy = Math.max(rect.top - y, 0, y - rect.bottom)

    nearest = Math.min(nearest, Math.hypot(dx, dy))
  }

  return nearest
}

// Field

export const dotFieldMotion = {
  /** From this lift on, a dot takes the tone instead of the quiet color. */
  litLift: 0.3,
  /** Points a pointer pushes the dots right under it. */
  pushDistance: 9,
  pushRate: 9,
  pushReach: 85,
  /** Ripples that run at once; a new one replaces the oldest. */
  rippleLimit: 4,
  rippleSeconds: 2.2,
  /** Points a second. */
  rippleSpeed: 340
} as const

const densityGap: Readonly<Record<LumenDotDensity, number>> = { high: 12, low: 22, medium: 16 }
const maxFieldDots = 6000

export interface DotFieldDot {
  /** How visible the dot is, from the calm zone and the edges. */
  presence: number
  pushX: number
  pushY: number
  x: number
  y: number
}

export interface DotFieldRipple {
  /** Seconds since the press. */
  age: number
  x: number
  y: number
}

/** Places the lattice and fades it out around text, so the words stay readable. */
export const layoutDotField = (
  width: number,
  height: number,
  density: LumenDotDensity,
  quiet: readonly DotRect[],
  limit = maxFieldDots
): { dots: DotFieldDot[]; gap: number } => {
  const gap = Math.max(densityGap[density], Math.sqrt((width * height) / limit))
  const columns = Math.ceil(width / gap)
  const rows = Math.ceil(height / gap)
  const startX = (width - (columns - 1) * gap) / 2
  const startY = (height - (rows - 1) * gap) / 2
  const dots: DotFieldDot[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = startX + column * gap
      const y = startY + row * gap
      const edge = clampDot(Math.min(x, width - x, y, height - y) / 48 + 0.3)
      const presence = edge * rampDot(10, 96, distanceToDotRects(quiet, x, y))

      if (presence > 0.04) dots.push({ presence, pushX: 0, pushY: 0, x, y })
    }
  }

  return { dots, gap }
}

/** How far the slow wave and the ripples raise a dot; about 0 to 1.7. */
export const liftDotField = (x: number, y: number, time: number, ripples: readonly DotFieldRipple[]): number => {
  const { rippleSeconds, rippleSpeed } = dotFieldMotion
  const wave =
    0.5 +
    0.5 * Math.sin(x * 0.011 + time * 0.55 + 1.6 * Math.sin(y * 0.013 - time * 0.4)) * Math.cos(y * 0.012 + time * 0.3)
  let lift = wave * wave * 0.85

  for (const ripple of ripples) {
    const distance = Math.hypot(x - ripple.x, y - ripple.y)

    lift += 0.9 * peakDot((distance - ripple.age * rippleSpeed) / 30) * (1 - ripple.age / rippleSeconds)
  }

  return lift
}

/** How strongly a pointer at this distance raises and pushes a dot. */
export const nearDotField = (distance: number): number => peakDot(distance / dotFieldMotion.pushReach)

export const dotFieldAlpha = (lift: number): number => (lift > 0.62 ? 0.9 : 0.3 + 0.35 * lift)

export const dotFieldRadius = (presence: number, gap: number, lift: number): number =>
  presence * gap * (0.07 + 0.27 * Math.min(1.25, lift))

// Surface

/** How scattered the lattice rests in each status; an error keeps a slightly loose edge. */
export const dotSurfaceScatter: Readonly<Record<LumenDotSurfaceStatus, number>> = { error: 0.14, pending: 1, ready: 0 }

export const dotSurfaceMotion = {
  failureRate: 5,
  /** Follow rate of the scatter while pending. */
  looseRate: 2.6,
  /** Follow rate of the scatter toward `ready` and `error`. */
  settleRate: 2.2,
  /** Below this scatter the finished content shows. */
  settledScatter: 0.2
} as const

const maxSurfaceDots = 3600

export interface DotSurfaceDot {
  /** Distance a stray dot leaves the surface, or 0 for a dot that stays. */
  drift: number
  /** Below 0.5 the tone, below 0.78 its companion, above that the spark color. */
  hue: number
  phase: number
  scale: number
  speed: number
  x: number
  y: number
}

const isOutsideCorner = (x: number, y: number, width: number, height: number, radius: number): boolean => {
  const dx = Math.max(radius - x, x - (width - radius), 0)
  const dy = Math.max(radius - y, y - (height - radius), 0)

  return dx * dx + dy * dy > radius * radius
}

/** A regular lattice over the surface, with seeded variation for size, tumble and stray dust. */
export const layoutDotSurface = (
  width: number,
  height: number,
  radius: number,
  limit = maxSurfaceDots
): { dots: DotSurfaceDot[]; gap: number } => {
  const gap = Math.max(clampDot(width / 60, 5, 9), Math.sqrt((width * height) / limit))
  const columns = Math.max(1, Math.round(width / gap))
  const rows = Math.max(1, Math.round(height / gap))
  const random = createDotRandom(7)
  const corner = Math.min(radius, width / 2, height / 2)
  const dots: DotSurfaceDot[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = ((column + 0.5) * width) / columns
      const y = ((row + 0.5) * height) / rows
      const dot = {
        drift: random() < 0.13 ? random() : 0,
        hue: random(),
        phase: random() * fullTurn,
        scale: random(),
        speed: 0.6 + random() * 0.9,
        x,
        y
      }

      if (corner === 0 || !isOutsideCorner(x, y, width, height, corner)) dots.push(dot)
    }
  }

  return { dots, gap }
}

export interface DotSurfaceMoment {
  gap: number
  height: number
  /** 1 is fully loose, 0 is settled. */
  scatter: number
  time: number
  width: number
}

export interface DotSurfacePlacement {
  alpha: number
  /** Height of the tumbling dot as a share of its width. */
  flatness: number
  /** How loose this dot is; the right edge of the surface lets go first. */
  loose: number
  radius: number
  x: number
  y: number
}

export const createDotSurfacePlacement = (): DotSurfacePlacement => ({
  alpha: 0,
  flatness: 1,
  loose: 0,
  radius: 0,
  x: 0,
  y: 0
})

/** Places one dot for a moment. It writes to `placed`, so a frame of thousands allocates nothing. */
export const placeDotSurfaceDot = (dot: DotSurfaceDot, moment: DotSurfaceMoment, placed: DotSurfacePlacement): void => {
  const { gap, height, scatter, time, width } = moment
  const loose = clampDot(scatter * 1.7 - (1 - dot.x / width) * 0.7)
  const flow = Math.sin(dot.x * 0.018 + time * 0.8) * Math.cos(dot.y * 0.022 - time * 0.6)
  const turn = time * dot.speed + dot.phase
  let x = dot.x + loose * gap * (Math.cos(turn) * 0.42 * dot.scale + flow * 0.5)
  let y = dot.y + loose * gap * (Math.sin(turn * 0.9) * 0.42 * dot.scale + flow * 0.35)

  if (dot.drift > 0) {
    const fromX = dot.x / width - 0.5
    const fromY = dot.y / height - 0.5
    const length = Math.hypot(fromX, fromY) || 1
    const reach = Math.max(width, height) * 0.2
    const away = loose * dot.drift * dot.drift * reach * (0.75 + 0.25 * Math.sin(time * 0.7 + dot.phase))

    x += (fromX / length) * away

    y += (fromY / length) * away
  }

  const sweep = ((time * 0.42) % 2.3) - 0.4
  const light = peakDot(((dot.x + dot.y * 0.45) / width - sweep) * 5) * loose
  const twinkle = (0.5 + 0.5 * Math.sin(time * 1.8 * dot.speed + dot.phase)) ** 2

  placed.alpha = clampDot(0.35 + 0.35 * twinkle + 0.5 * light - (dot.drift > 0 ? 0.15 : 0), 0.15)

  placed.flatness = 1 - loose * 0.75 * Math.abs(Math.sin(time * 1.2 * dot.speed + dot.phase))

  placed.loose = loose

  placed.radius = gap * (0.4 * (1 - loose) + loose * (0.1 + 0.3 * twinkle * dot.scale + 0.16 * light))

  placed.x = x

  placed.y = y
}

/** Sideways offset of the whole surface while it turns into an error; `failure` runs from 0 to 1. */
export const shakeDotSurface = (failure: number, time: number): number =>
  Math.sin(time * 34) * failure * (1 - failure) * 16

// Shape

export const dotShapeMotion = {
  /** Seconds a new dot takes to appear, so the first shape doesn't start as a full box of loose dots. */
  appearSeconds: 0.35,
  /** Seconds one dot travels. */
  flightSeconds: 0.95,
  /** Seconds until the last dot of a change leaves. */
  longestDelay: 0.8,
  pushDistance: 40,
  pushRate: 10,
  pushReach: 96,
  /** Dot radius as a share of the gap. */
  radius: 0.38,
  resizeRate: 5
} as const

const maxShapeDots = 5000

export interface DotPoint {
  x: number
  y: number
}

/** Whether a point is inside the shape. */
export type DotMask = (x: number, y: number) => boolean

const hexPoints = (mask: DotMask, width: number, height: number, gap: number, limit: number): DotPoint[] => {
  const points: DotPoint[] = []
  const rowGap = gap * 0.866

  for (let row = 0; row * rowGap < height && points.length <= limit; row += 1) {
    const y = row * rowGap + gap / 2

    for (let x = row % 2 === 0 ? gap / 2 : gap; x < width; x += gap) if (mask(x, y)) points.push({ x, y })
  }

  return points
}

/** Space between dots for a text size, before a `count` tightens it. */
export const dotShapeGap = (fontSize: number): number => clampDot(fontSize / 22, 3.2, 14)

/**
 * Fills a shape with a hexagonal lattice. With `count` the lattice tightens until the shape holds
 * exactly that many dots; a shape too small for them gets as many as fit.
 */
export const layoutDotShape = (
  mask: DotMask,
  size: { height: number; width: number },
  options: { count?: number | undefined; gap: number }
): { gap: number; points: DotPoint[] } => {
  const { height, width } = size
  const { count } = options

  if (count === undefined) {
    let { gap } = options
    let points = hexPoints(mask, width, height, gap, maxShapeDots)

    while (points.length > maxShapeDots) {
      gap *= 1.2

      points = hexPoints(mask, width, height, gap, maxShapeDots)
    }

    return { gap, points }
  }

  let low = 1.5
  let high = Math.max(low, Math.sqrt((width * height) / count) * 2)
  let gap = low
  let points: DotPoint[] = []

  for (let step = 0; step < 14; step += 1) {
    const middle = (low + high) / 2
    const found = hexPoints(mask, width, height, middle, maxShapeDots * 4)

    if (found.length >= count) {
      points = found

      gap = middle

      low = middle
    } else high = middle
  }

  if (points.length === 0) points = hexPoints(mask, width, height, gap, maxShapeDots)

  // Remove the few extra dots evenly instead of from one side.
  const extra = points.length - count

  if (extra > 0) {
    const every = points.length / extra

    points = points.filter((_, index) => Math.floor((index + 1) / every) === Math.floor(index / every))

    points.length = Math.min(points.length, count)
  }

  return { gap, points }
}

export interface DotShapeDot {
  bend: number
  delay: number
  fromX: number
  fromY: number
  homeX: number
  homeY: number
  /** Rises from 0 to 1 as a new dot sets off. Dots of an earlier shape keep theirs. */
  opacity: number
  pushX: number
  pushY: number
  x: number
  y: number
}

/** Sends the dots of the previous shape, or loose ones the first time, to the points of a new one. */
export const gatherDotShape = (
  points: readonly DotPoint[],
  previous: readonly Pick<DotShapeDot, 'opacity' | 'x' | 'y'>[],
  size: { height: number; width: number },
  random: () => number
): DotShapeDot[] =>
  [...points]
    .sort((first, second) => first.x - second.x)
    .map((point, index) => {
      const origin = previous[Math.floor((index * previous.length) / points.length)]
      const bend = (random() - 0.5) * size.height * 0.7
      const delay = random() * 0.45 + (index / points.length) * 0.35
      const fromX = origin?.x ?? size.width * random()
      const fromY = origin?.y ?? size.height * (random() * 1.6 - 0.3)

      // A dot waits where it starts, so a second layout before the first frame still finds it loose.
      return {
        bend,
        delay,
        fromX,
        fromY,
        homeX: point.x,
        homeY: point.y,
        opacity: origin?.opacity ?? 0,
        pushX: 0,
        pushY: 0,
        x: fromX,
        y: fromY
      }
    })

/** Moves a dot along its curve; `age` is the number of seconds since the shape changed. */
export const moveDotShapeDot = (dot: DotShapeDot, age: number): void => {
  const { appearSeconds, flightSeconds } = dotShapeMotion
  const travel = easeDot(clampDot((age - dot.delay) / flightSeconds))

  // A dot never fades back, so a shape that is laid out again in flight doesn't blink.
  dot.opacity = Math.max(dot.opacity, clampDot((age - dot.delay) / appearSeconds))

  dot.x = dot.fromX + (dot.homeX - dot.fromX) * travel

  dot.y = dot.fromY + (dot.homeY - dot.fromY) * travel + Math.sin(travel * Math.PI) * dot.bend
}

/** Points a pointer at this distance pushes a dot away. */
export const pushDotShape = (distance: number): number => {
  const { pushDistance, pushReach } = dotShapeMotion

  return distance < pushReach ? (1 - distance / pushReach) ** 2 * pushDistance : 0
}

// Status. CSS animates the web version; these are the same keyframes for adapters without CSS.

export const dotStatusMotion = {
  /** Diameter of a mark dot, in lattice cells. */
  markDiameter: 0.92,
  /** Seconds of one loading loop. */
  pulseSeconds: 1.6,
  /** Diameter of a resting dot, in lattice cells. */
  restDiameter: 0.2,
  restOpacity: 0.35,
  /** Seconds a dot takes to join or leave a result. */
  settleSeconds: 0.45,
  /** Seconds each step waits before it settles. */
  stepDelay: 0.016
} as const

/** Diameter of a loading dot, in cells. `time` is in seconds; a resting dot has step `-1`. */
export const pulseDotStatus = (step: number, steps: number, time: number): number => {
  const { markDiameter, pulseSeconds, restDiameter } = dotStatusMotion

  if (step < 0) return restDiameter

  const turns = time / pulseSeconds - step / steps
  const phase = turns - Math.floor(turns)

  if (phase >= 0.6) return restDiameter

  const rise = phase < 0.22 ? phase / 0.22 : 1 - (phase - 0.22) / 0.38

  return restDiameter + (markDiameter - restDiameter) * (0.5 - 0.5 * Math.cos(rise * Math.PI))
}

/** Diameter of a loading dot under reduced motion, where the pattern reads as a gradient of sizes. */
export const stillDotStatus = (step: number, steps: number): number => 0.18 + (0.62 * Math.max(0, step)) / steps
