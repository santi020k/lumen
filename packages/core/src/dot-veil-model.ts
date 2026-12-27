/** Where the dots of a DotVeil and of a dotted SecretValue sit and how they clear, without a page. */
import { clampDot, createDotRandom, type DotRect, peakDot, rampDot } from './dot-model.js'

export const dotVeilMotion = {
  /** Points on each side of the opening's edge where dots give way. */
  edge: 14,
  /** Follow rate of the cover while the dots gather again. */
  gatherRate: 9,
  /** Seconds the opening takes to clear everything. */
  openSeconds: 0.7,
  /** Points the edge pushes a dot outward. */
  pushDistance: 12
} as const

const veilGap = 4.2
const maxVeilDots = 2600

export interface DotVeilDot {
  phase: number
  scale: number
  speed: number
  x: number
  y: number
}

/** Dots along one side of a rectangle; even a thin one gets a row. */
const veilSteps = (size: number, gap: number): number => Math.max(1, Math.round(size / gap))

/** A line box is taller than its letters, so the dots leave a little room between lines. */
const trimVeilRect = (rect: DotRect): DotRect => {
  const trim = Math.min(4, (rect.bottom - rect.top) * 0.14)

  return { ...rect, bottom: rect.bottom - trim, top: rect.top + trim }
}

/** Scatters dots over the lines of a text and the pictures in it. */
export const layoutDotVeil = (rects: readonly DotRect[], limit = maxVeilDots): { dots: DotVeilDot[]; gap: number } => {
  const areas = rects.slice(0, limit).map(trimVeilRect)
  const random = createDotRandom(31)
  const dots: DotVeilDot[] = []
  let gap = veilGap

  const count = (): number =>
    areas.reduce(
      (total, { bottom, left, right, top }) => total + veilSteps(right - left, gap) * veilSteps(bottom - top, gap),
      0
    )

  while (count() > limit) gap *= 1.15

  for (const { bottom, left, right, top } of areas) {
    const columns = veilSteps(right - left, gap)
    const rows = veilSteps(bottom - top, gap)

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        dots.push({
          phase: random() * Math.PI * 2,
          scale: random(),
          speed: 0.7 + random() * 1.1,
          x: left + ((column + 0.2 + random() * 0.6) * (right - left)) / columns,
          y: top + ((row + 0.2 + random() * 0.6) * (bottom - top)) / rows
        })
      }
    }
  }

  return { dots, gap }
}

/**
 * Radius of the opening, `age` seconds after it started. It begins below zero, where it touches no
 * dot, and ends past `reach`, the distance to the farthest one.
 */
export const openDotVeil = (age: number, reach: number): number => {
  const { edge, openSeconds } = dotVeilMotion
  const left = 1 - clampDot(age / openSeconds)

  return (reach + 3 * edge) * (1 - left * left) - 2 * edge
}

export interface DotVeilMoment {
  /** 1 covers the text, 0 shows no dots. */
  cover: number
  gap: number
  /** Where the opening grows from. */
  originX: number
  originY: number
  /** From `openDotVeil`; a closed veil uses its value at age 0. */
  radius: number
  time: number
}

export interface DotVeilPlacement {
  alpha: number
  radius: number
  x: number
  y: number
}

/** Places one dot for a moment. It writes to `placed`, so a frame of thousands allocates nothing. */
export const placeDotVeilDot = (dot: DotVeilDot, moment: DotVeilMoment, placed: DotVeilPlacement): void => {
  const { cover, gap, originX, originY, radius, time } = moment
  const { edge, pushDistance } = dotVeilMotion
  const turn = time * dot.speed + dot.phase
  const wander = gap * (0.5 + 1.4 * (1 - cover))
  const x = dot.x + Math.cos(turn) * wander
  const y = dot.y + Math.sin(turn * 0.83 + dot.phase) * wander * 0.8
  const twinkle = (0.5 + 0.5 * Math.sin(time * 1.7 * dot.speed + dot.phase * 3)) ** 2
  const distance = Math.hypot(x - originX, y - originY) || 1
  const beyond = distance - radius
  const push = (peakDot(beyond / edge) * pushDistance) / distance

  placed.alpha = (0.4 + 0.55 * twinkle) * cover * rampDot(-edge, edge, beyond)

  placed.radius = gap * (0.19 + 0.13 * dot.scale + 0.06 * twinkle)

  placed.x = x + (x - originX) * push

  placed.y = y + (y - originY) * push
}
