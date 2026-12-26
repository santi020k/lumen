import {
  type DotMask,
  type DotPoint,
  type DotShapeDot,
  dotShapeGap,
  dotShapeMotion,
  layoutDotShape
} from '@santi020k/lumen-core/dot-model'

import { roundLumenDotAlpha } from './dot-recipes.js'

/** The bounds of `lumenDotShapeCountBounds` in core, whose root entry would pull all of core into an app. */
const countBounds = { max: 5000, min: 40 } as const

/** Dots of a shape without an exact count. Every one of them is written again on each frame of a flight. */
const maxDefaultDots = 1200

/** Points tested in a shape. Each one is a synchronous native call, so the grid stays coarse. */
const maxSamples = 5000
const minCell = 1.25

/** An exact number of dots within bounds, or `undefined` to let the size decide. */
export const normalizeLumenDotShapeCount = (count: number | undefined): number | undefined =>
  count === undefined || !Number.isFinite(count) || count <= 0
    ? undefined
    : Math.min(countBounds.max, Math.max(countBounds.min, Math.round(count)))

export interface LumenDotShapeSize {
  height: number
  width: number
}

/** Which cells of a shape are filled, read once so laying out dots needs no more native calls. */
export interface LumenDotShapeGrid extends LumenDotShapeSize {
  cell: number
  cells: boolean[]
  columns: number
  rows: number
}

export const createLumenDotShapeGrid = ({ height, width }: LumenDotShapeSize): LumenDotShapeGrid => {
  const cell = Math.max(minCell, Math.sqrt((width * height) / maxSamples))

  return { cell, cells: [], columns: Math.ceil(width / cell), height, rows: Math.ceil(height / cell), width }
}

/**
 * Fills cells of the grid until `hasTime` says to stop; `true` when the last one is filled. The next
 * call goes on where this one stopped.
 */
export const sampleLumenDotShapeGrid = (grid: LumenDotShapeGrid, mask: DotMask, hasTime: () => boolean): boolean => {
  const { cell, cells, columns, rows } = grid
  const total = columns * rows

  while (cells.length < total) {
    const index = cells.length

    if (index % 16 === 0 && !hasTime()) return false

    cells.push(mask(((index % columns) + 0.5) * cell, (Math.floor(index / columns) + 0.5) * cell))
  }

  return true
}

const probeColumns = 12
const probeRows = 6

/**
 * Whether a shape answers at all. react-native-svg knows an outline only after it has drawn it once,
 * and says "outside" for every point before that.
 */
export const hasLumenDotShapeInk = (mask: DotMask, { height, width }: LumenDotShapeSize): boolean => {
  for (let row = 0; row < probeRows; row += 1) {
    for (let column = 0; column < probeColumns; column += 1) {
      // Every other row shifts by half a step, so thin strokes are not missed.
      const shift = row % 2 === 0 ? 0.25 : 0.75

      if (mask(((column + shift) / probeColumns) * width, ((row + 0.5) / probeRows) * height)) return true
    }
  }

  return false
}

export interface LumenDotShapeLayout extends LumenDotShapeSize {
  gap: number
  points: DotPoint[]
}

/** Fills the shape with dots for a text size, or with an exact number of them. */
export const layoutLumenDotShape = (
  grid: LumenDotShapeGrid,
  size: number,
  count: number | undefined
): LumenDotShapeLayout => {
  const { cell, cells, columns, height, width } = grid
  const mask: DotMask = (x, y) => cells[Math.floor(y / cell) * columns + Math.floor(x / cell)] ?? false
  let layout = layoutDotShape(mask, { height, width }, { count, gap: dotShapeGap(size) })

  while (count === undefined && layout.points.length > maxDefaultDots)
    layout = layoutDotShape(
      mask,
      { height, width },
      { gap: layout.gap * Math.max(1.05, Math.sqrt(layout.points.length / maxDefaultDots)) }
    )

  return { ...layout, height, width }
}

export interface LumenDotShapeStroke {
  d: string
  opacity: number
}

/** Every dot as a round-capped point, in one path for each opacity: a single one once all have appeared. */
export const drawLumenDotShape = (dots: readonly DotShapeDot[]): LumenDotShapeStroke[] => {
  const strokes = new Map<number, string>()

  for (const { opacity, x, y } of dots) {
    const step = roundLumenDotAlpha(opacity)

    if (step === 0) continue

    strokes.set(step, `${strokes.get(step) ?? ''}M${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}h.01`)
  }

  return [...strokes].map(([opacity, d]) => ({ d, opacity }))
}

/** Seconds until the last dot of a change has landed. */
export const lumenDotShapeFlightSeconds = dotShapeMotion.flightSeconds + dotShapeMotion.longestDelay

/** Room around the shape for dots in flight. */
export const resolveLumenDotShapeBleed = ({ height, width }: LumenDotShapeSize): number =>
  Math.ceil(Math.max(height * 0.5, Math.max(height, width) * 0.12))

const defaultViewBox = [0, 0, 24, 24] as const

/** Reads `min-x min-y width height`; anything else falls back to the 24 by 24 icon box. */
export const parseLumenDotViewBox = (viewBox: string): readonly [number, number, number, number] => {
  const [x, y, width, height, ...rest] = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number)

  if (x === undefined || y === undefined || width === undefined || height === undefined || rest.length > 0)
    return defaultViewBox

  return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0
    ? [x, y, width, height]
    : defaultViewBox
}
