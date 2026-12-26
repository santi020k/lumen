/**
 * The dot components without a page: where every dot sits, how it moves and how big it is at a moment
 * in time. This is a port of `packages/core/src/dot-model.ts` and `dot-status-lattice.ts`, so change a
 * number there first. `tests/fixtures/dot-reference.txt` holds the web's values, and the tests compare
 * this file against them.
 */

const fullTurn = Math.PI * 2

export const clampDot = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value))

/** Smooth 0-1 ramp between two edges. */
export const rampDot = (from: number, to: number, value: number): number => {
  const position = clampDot((value - from) / (to - from))
  return position * position * (3 - 2 * position)
}

/** Slow start, slow end. */
export const easeDot = (value: number): number => (value < 0.5 ? 4 * value ** 3 : 1 - (2 - 2 * value) ** 3 / 2)

/** 1 at zero, falling to nothing on both sides. */
export const peakDot = (value: number): number => Math.exp(-(value * value))

/** Moves a value toward its target; a still frame lands on it at once. */
export const followDot = (value: number, target: number, elapsed: number, still: boolean, rate: number): number =>
  still || Math.abs(target - value) < 0.001 ? target : value + (target - value) * (1 - Math.exp(-elapsed * rate))

/** A repeatable random sequence, so a component looks the same after every resize. */
export class DotRandom {
  private state: number

  constructor(seed: number) {
    this.state = seed
  }

  next(): number {
    this.state = Math.trunc(this.state + 0x6d2b79f5)
    const state = this.state
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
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
export const distanceToDotRects = (rects: DotRect[], x: number, y: number): number => {
  let nearest = Number.POSITIVE_INFINITY
  for (const rect of rects) {
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const dy = Math.max(rect.top - y, 0, y - rect.bottom)
    nearest = Math.min(nearest, Math.hypot(dx, dy))
  }
  return nearest
}

// Field

/** From this lift on, a dot takes the tone instead of the quiet color. */
export const dotFieldLitLift = 0.3
/** Distance, in vp, a pointer pushes the dots right under it. */
export const dotFieldPushDistance = 9
export const dotFieldPushRate = 9
const dotFieldPushReach = 85
/** Ripples that run at once; a new one replaces the oldest. */
export const dotFieldRippleLimit = 4
export const dotFieldRippleSeconds = 2.2
/** In vp a second. */
const dotFieldRippleSpeed = 340
/** The most dots the web draws. */
const maxFieldDots = 6000

/** Space between dots, in vp, for each density. */
export const dotFieldLowGap = 22
export const dotFieldMediumGap = 16
export const dotFieldHighGap = 12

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

export interface DotFieldLayout {
  dots: DotFieldDot[]
  gap: number
}

/** Places the lattice and fades it out around the quiet areas, so the content stays readable. */
export const layoutDotField = (
  width: number,
  height: number,
  densityGap: number,
  quiet: DotRect[],
  limit: number = maxFieldDots
): DotFieldLayout => {
  const gap = Math.max(densityGap, Math.sqrt((width * height) / limit))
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
export const liftDotField = (x: number, y: number, time: number, ripples: DotFieldRipple[]): number => {
  const wave =
    0.5 +
    0.5 * Math.sin(x * 0.011 + time * 0.55 + 1.6 * Math.sin(y * 0.013 - time * 0.4)) * Math.cos(y * 0.012 + time * 0.3)
  let lift = wave * wave * 0.85
  for (const ripple of ripples) {
    const distance = Math.hypot(x - ripple.x, y - ripple.y)
    lift += 0.9 * peakDot((distance - ripple.age * dotFieldRippleSpeed) / 30) * (1 - ripple.age / dotFieldRippleSeconds)
  }
  return lift
}

/** How strongly a pointer at this distance raises and pushes a dot. */
export const nearDotField = (distance: number): number => peakDot(distance / dotFieldPushReach)

export const dotFieldAlpha = (lift: number): number => (lift > 0.62 ? 0.9 : 0.3 + 0.35 * lift)

export const dotFieldRadius = (presence: number, gap: number, lift: number): number =>
  presence * gap * (0.07 + 0.27 * Math.min(1.25, lift))

// Surface

/** How scattered the lattice rests in each status; an error keeps a slightly loose edge. */
export const dotSurfaceErrorScatter = 0.14
export const dotSurfacePendingScatter = 1
export const dotSurfaceReadyScatter = 0
export const dotSurfaceFailureRate = 5
/** Follow rate of the scatter while pending. */
export const dotSurfaceLooseRate = 2.6
/** Follow rate of the scatter toward ready and error. */
export const dotSurfaceSettleRate = 2.2
/** Below this scatter the finished content shows. */
export const dotSurfaceSettledScatter = 0.2
/** The most dots the web draws. */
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

export interface DotSurfaceLayout {
  dots: DotSurfaceDot[]
  gap: number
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
  limit: number = maxSurfaceDots
): DotSurfaceLayout => {
  const gap = Math.max(clampDot(width / 60, 5, 9), Math.sqrt((width * height) / limit))
  const columns = Math.max(1, Math.round(width / gap))
  const rows = Math.max(1, Math.round(height / gap))
  const random = new DotRandom(7)
  const corner = Math.min(radius, width / 2, height / 2)
  const dots: DotSurfaceDot[] = []
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = ((column + 0.5) * width) / columns
      const y = ((row + 0.5) * height) / rows
      // Every dot takes its numbers in this order, also the ones a round corner drops.
      const drift = random.next() < 0.13 ? random.next() : 0
      const hue = random.next()
      const phase = random.next() * fullTurn
      const scale = random.next()
      const speed = 0.6 + random.next() * 0.9
      if (corner === 0 || !isOutsideCorner(x, y, width, height, corner)) {
        dots.push({ drift, hue, phase, scale, speed, x, y })
      }
    }
  }
  return { dots, gap }
}

/** One moment of a surface. `scatter` is 1 when fully loose and 0 when settled. */
export class DotSurfaceMoment {
  gap = 0
  height = 0
  scatter = 0
  time = 0
  width = 0
}

/** Where one dot is drawn. A single instance is reused, so a frame of thousands allocates nothing. */
export class DotSurfacePlacement {
  alpha = 0
  /** Height of the tumbling dot as a share of its width. */
  flatness = 1
  /** How loose this dot is; the right edge of the surface lets go first. */
  loose = 0
  radius = 0
  x = 0
  y = 0
}

/** Places one dot for a moment and writes the result to `placed`. */
export const placeDotSurfaceDot = (dot: DotSurfaceDot, moment: DotSurfaceMoment, placed: DotSurfacePlacement): void => {
  const gap = moment.gap
  const height = moment.height
  const time = moment.time
  const width = moment.width
  const loose = clampDot(moment.scatter * 1.7 - (1 - dot.x / width) * 0.7)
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

/** Seconds a dot of the first shape takes to appear, so it doesn't start as a full box of loose dots. */
const dotShapeAppearSeconds = 0.35
/** Seconds one dot travels. */
export const dotShapeFlightSeconds = 0.95
/** Seconds until the last dot of a change leaves. */
export const dotShapeLongestDelay = 0.8
const dotShapePushDistance = 40
export const dotShapePushRate = 10
const dotShapePushReach = 96
/** Dot radius as a share of the gap. */
export const dotShapeRadius = 0.38
export const dotShapeResizeRate = 5
const maxShapeDots = 5000

export interface DotPoint {
  x: number
  y: number
}

/** Whether a point is inside the shape. */
export type DotMask = (x: number, y: number) => boolean

export interface DotShapeLayout {
  gap: number
  points: DotPoint[]
}

const hexPoints = (mask: DotMask, width: number, height: number, gap: number, limit: number): DotPoint[] => {
  const points: DotPoint[] = []
  const rowGap = gap * 0.866
  for (let row = 0; row * rowGap < height && points.length <= limit; row += 1) {
    const y = row * rowGap + gap / 2
    for (let x = row % 2 === 0 ? gap / 2 : gap; x < width; x += gap) if (mask(x, y)) points.push({ x, y })
  }
  return points
}

/** Space between dots for a text size, before a count tightens it. */
export const dotShapeGap = (fontSize: number): number => clampDot(fontSize / 22, 3.2, 14)

/**
 * Fills a shape with a hexagonal lattice. With `count` the lattice tightens until the shape holds
 * exactly that many dots; a shape too small for them gets as many as fit.
 */
export const layoutDotShape = (
  mask: DotMask,
  width: number,
  height: number,
  count: number | undefined,
  startGap: number
): DotShapeLayout => {
  if (count === undefined) {
    let looseGap = startGap
    let all = hexPoints(mask, width, height, looseGap, maxShapeDots)
    while (all.length > maxShapeDots) {
      looseGap *= 1.2
      all = hexPoints(mask, width, height, looseGap, maxShapeDots)
    }
    return { gap: looseGap, points: all }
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
    } else {
      high = middle
    }
  }
  if (points.length === 0) points = hexPoints(mask, width, height, gap, maxShapeDots)
  // Remove the few extra dots evenly instead of from one side.
  const extra = points.length - count
  if (extra > 0) {
    const every = points.length / extra
    points = points
      .filter((_point: DotPoint, index: number) => Math.floor((index + 1) / every) === Math.floor(index / every))
      .slice(0, count)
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
  points: DotPoint[],
  previous: DotShapeDot[],
  width: number,
  height: number,
  random: DotRandom
): DotShapeDot[] =>
  [...points]
    .sort((first: DotPoint, second: DotPoint) => first.x - second.x)
    .map((point: DotPoint, index: number): DotShapeDot => {
      const origin: DotShapeDot | undefined = previous[Math.floor((index * previous.length) / points.length)]
      const bend = (random.next() - 0.5) * height * 0.7
      const delay = random.next() * 0.45 + (index / points.length) * 0.35
      const fromX = origin === undefined ? width * random.next() : origin.x
      const fromY = origin === undefined ? height * (random.next() * 1.6 - 0.3) : origin.y
      // A dot waits where it starts, so a second layout before the first frame still finds it loose.
      return {
        bend,
        delay,
        fromX,
        fromY,
        homeX: point.x,
        homeY: point.y,
        opacity: origin === undefined ? 0 : origin.opacity,
        pushX: 0,
        pushY: 0,
        x: fromX,
        y: fromY
      }
    })

/** Moves a dot along its curve; `age` is the number of seconds since the shape changed. */
export const moveDotShapeDot = (dot: DotShapeDot, age: number): void => {
  const travel = easeDot(clampDot((age - dot.delay) / dotShapeFlightSeconds))
  // A dot never fades back, so a shape that is laid out again in flight doesn't blink.
  dot.opacity = Math.max(dot.opacity, clampDot((age - dot.delay) / dotShapeAppearSeconds))
  dot.x = dot.fromX + (dot.homeX - dot.fromX) * travel
  dot.y = dot.fromY + (dot.homeY - dot.fromY) * travel + Math.sin(travel * Math.PI) * dot.bend
}

/** Distance, in vp, a pointer this far away pushes a dot. */
export const pushDotShape = (distance: number): number =>
  distance < dotShapePushReach ? (1 - distance / dotShapePushReach) ** 2 * dotShapePushDistance : 0

// Status

/** Diameter of a mark dot, in lattice cells. */
export const dotStatusMarkDiameter = 0.92
/** Seconds of one loading loop. */
const dotStatusPulseSeconds = 1.6
/** Diameter of a resting dot, in lattice cells. */
export const dotStatusRestDiameter = 0.2
export const dotStatusRestOpacity = 0.35
/** Seconds a dot takes to join or leave a result. */
export const dotStatusSettleSeconds = 0.45
/** Seconds a dot takes to reach the opacity of its new state. */
export const dotStatusFadeSeconds = 0.3
/** Seconds each step waits before it settles. */
export const dotStatusStepDelay = 0.016

/** Diameter of a loading dot, in cells. `time` is in seconds; a resting dot has step -1. */
export const pulseDotStatus = (step: number, steps: number, time: number): number => {
  if (step < 0) return dotStatusRestDiameter
  const turns = time / dotStatusPulseSeconds - step / steps
  const phase = turns - Math.floor(turns)
  if (phase >= 0.6) return dotStatusRestDiameter
  const rise = phase < 0.22 ? phase / 0.22 : 1 - (phase - 0.22) / 0.38
  return (
    dotStatusRestDiameter + (dotStatusMarkDiameter - dotStatusRestDiameter) * (0.5 - 0.5 * Math.cos(rise * Math.PI))
  )
}

/** Diameter of a loading dot under reduced motion, where the pattern reads as a gradient of sizes. */
export const stillDotStatus = (step: number, steps: number): number => 0.18 + (0.62 * Math.max(0, step)) / steps

const bezierPoint = (first: number, second: number, at: number): number => {
  const rest = 1 - at
  return 3 * rest * rest * at * first + 3 * rest * at * at * second + at * at * at
}

/** The web's cubic-bezier(.34, 1.56, .64, 1): a settling dot grows a little past its size and returns. */
export const overshootDot = (progress: number): number => {
  if (progress <= 0) return 0
  if (progress >= 1) return 1
  let low = 0
  let high = 1
  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2
    if (bezierPoint(0.34, 0.64, middle) < progress) low = middle
    else high = middle
  }
  return bezierPoint(1.56, 1, (low + high) / 2)
}

export interface DotStatusLatticeDot {
  column: number
  /** Whether this dot draws the cross. */
  error: boolean
  row: number
  /** Position in the loading loop; -1 rests. */
  step: number
  /** Whether this dot draws the check. */
  success: boolean
}

export interface DotStatusLattice {
  dots: DotStatusLatticeDot[]
  /** Dots per side. */
  grid: number
  /** Steps in one loop. */
  steps: number
}

const smallError: string[] = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#']
const smallSuccess: string[] = ['.....', '....#', '#..#.', '.##..', '.....']
const largeError: string[] = [
  '.........',
  '.#.....#.',
  '..#...#..',
  '...#.#...',
  '....#....',
  '...#.#...',
  '..#...#..',
  '.#.....#.',
  '.........'
]
const largeSuccess: string[] = [
  '.........',
  '........#',
  '.......##',
  '......##.',
  '#....##..',
  '##..##...',
  '.####....',
  '..##.....',
  '.........'
]

/** Loading patterns of a LumenDotStatus. */
export enum LumenDotStatusPattern {
  /** Rings that grow from the center. */
  Ripple,
  /** A light that travels around a ring. */
  Orbit,
  /** A column that sweeps across. */
  Scan
}

/** Steps of the clockwise orbit; the ring dots share them by angle. */
const orbitSteps = 16

const patternStep = (pattern: LumenDotStatusPattern, column: number, row: number, grid: number): number => {
  if (pattern === LumenDotStatusPattern.Scan) return column
  const middle = (grid - 1) / 2
  const x = column - middle
  const y = row - middle
  const distance = Math.hypot(x, y)
  if (pattern === LumenDotStatusPattern.Ripple) return Math.round(distance * 2)
  // The orbit is a ring: its corners and center rest.
  if (distance > middle + 0.5 || distance < middle * 0.45) return -1
  const turn = Math.atan2(x, -y) / fullTurn
  return Math.floor((turn + 1 + 0.5 / orbitSteps) * orbitSteps) % orbitSteps
}

const patternSteps = (pattern: LumenDotStatusPattern, grid: number): number => {
  if (pattern === LumenDotStatusPattern.Orbit) return orbitSteps
  return pattern === LumenDotStatusPattern.Scan ? grid : Math.round(Math.hypot(grid - 1, grid - 1)) + 1
}

/** Lists the lattice row by row. The small size keeps five dots a side so it reads inline. */
export const createDotStatusLattice = (pattern: LumenDotStatusPattern, isSmall: boolean): DotStatusLattice => {
  const grid = isSmall ? 5 : 9
  const error = isSmall ? smallError : largeError
  const success = isSmall ? smallSuccess : largeSuccess
  const dots: DotStatusLatticeDot[] = []
  for (let row = 0; row < grid; row += 1) {
    for (let column = 0; column < grid; column += 1) {
      dots.push({
        column,
        error: error[row]?.charAt(column) === '#',
        row,
        step: patternStep(pattern, column, row, grid),
        success: success[row]?.charAt(column) === '#'
      })
    }
  }
  return { dots, grid, steps: patternSteps(pattern, grid) }
}
