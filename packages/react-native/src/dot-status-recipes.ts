import type {
  LumenDotStatusPattern,
  LumenDotStatusSize,
  LumenDotStatus as LumenDotStatusState
} from '@santi020k/lumen-core'
import {
  clampDot,
  createDotStatusLattice,
  type DotStatusLatticeDot,
  dotStatusMotion,
  pulseDotStatus,
  stillDotStatus
} from '@santi020k/lumen-core/dot-model'

import { type LumenDotKeyframes, sampleLumenDotKeyframes } from './dot-recipes.js'

const { markDiameter, pulseSeconds, restDiameter, restOpacity, settleSeconds, stepDelay } = dotStatusMotion

/** Seconds a dot that leaves the mark takes to fade. */
const fadeSeconds = 0.3

export const lumenDotStatusSizes: Readonly<Record<LumenDotStatusSize, number>> = { lg: 96, md: 48, sm: 20 }

/** Dots that light up together and draw the same marks, so they share their animation. */
export interface LumenDotStatusCell {
  dots: { left: number; top: number }[]
  error: boolean
  step: number
  success: boolean
}

export interface LumenDotStatusLayout {
  cells: LumenDotStatusCell[]
  /** Side of a dot view at full scale. */
  diameter: number
  dimension: number
  steps: number
}

/** Places the lattice of a pattern at a size, one cell for each step and role. */
export const layoutLumenDotStatus = (
  pattern: LumenDotStatusPattern,
  size: LumenDotStatusSize
): LumenDotStatusLayout => {
  const { dots, grid, steps } = createDotStatusLattice(pattern, size === 'sm')
  const dimension = lumenDotStatusSizes[size]
  const gap = dimension / grid
  const diameter = gap * markDiameter
  const cells = new Map<string, LumenDotStatusCell>()

  for (const { column, error, row, step, success } of dots) {
    const key = `${step}:${error}:${success}`
    const dot = { left: (column + 0.5) * gap - diameter / 2, top: (row + 0.5) * gap - diameter / 2 }
    const cell = cells.get(key)

    if (cell) cell.dots.push(dot)
    else cells.set(key, { dots: [dot], error, step, success })
  }

  return { cells: [...cells.values()], diameter, dimension, steps }
}

/** Scale and opacity of a dot that isn't moving: a result, or a loader under reduced motion. */
export const resolveLumenDotStatusRest = (
  status: LumenDotStatusState,
  dot: Pick<DotStatusLatticeDot, 'error' | 'step' | 'success'>,
  steps: number
): { opacity: number; scale: number } => {
  if (status === 'pending') return { opacity: 1, scale: stillDotStatus(dot.step, steps) / markDiameter }

  return dot[status] ? { opacity: 1, scale: 1 } : { opacity: restOpacity, scale: restDiameter / markDiameter }
}

/** Seconds until the last dot of a result has settled. */
export const resolveLumenDotStatusSettleSeconds = (steps: number): number => settleSeconds + stepDelay * steps

/** Scale of a loading dot over one loop. */
export const createLumenDotStatusPulse = (step: number, steps: number): LumenDotKeyframes =>
  sampleLumenDotKeyframes(40, progress => pulseDotStatus(step, steps, progress * pulseSeconds) / markDiameter)

/** One axis of a cubic curve from 0 to 1 with two control points. */
const bezierAxis = (first: number, second: number, at: number): number =>
  3 * (1 - at) ** 2 * at * first + 3 * (1 - at) * at ** 2 * second + at ** 3

/** The overshoot of the web transition, `cubic-bezier(0.34, 1.56, 0.64, 1)`. */
export const settleLumenDotStatus = (time: number): number => {
  if (time <= 0) return 0

  if (time >= 1) return 1

  let low = 0
  let high = 1

  for (let step = 0; step < 16; step += 1) {
    const middle = (low + high) / 2

    if (bezierAxis(0.34, 0.64, middle) < time) low = middle
    else high = middle
  }

  return bezierAxis(1.56, 1, (low + high) / 2)
}

/** How far a dot has joined a result, and how far the others have faded, over the whole settle. */
export const createLumenDotStatusSettle = (
  step: number,
  steps: number
): { fade: LumenDotKeyframes; grow: LumenDotKeyframes } => {
  const total = resolveLumenDotStatusSettleSeconds(steps)
  const delay = Math.max(0, step) * stepDelay

  return {
    fade: sampleLumenDotKeyframes(24, progress => clampDot((progress * total - delay) / fadeSeconds)),
    grow: sampleLumenDotKeyframes(40, progress => settleLumenDotStatus((progress * total - delay) / settleSeconds))
  }
}
