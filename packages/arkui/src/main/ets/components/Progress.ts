export interface LumenProgressValue {
  readonly max: number
  readonly value: number
}

/** Use the same finite range as the other native adapters, including fractional work units. */
export const lumenProgressValue = (value: number, max: number): LumenProgressValue => {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const finiteValue = Number.isFinite(value) ? value : 0

  return { max: safeMax, value: Math.min(safeMax, Math.max(0, finiteValue)) }
}

export const lumenProgressLabel = (label: string): string => (label.trim().length > 0 ? label : 'Progress')

const maxSegments = 24
const preferredSegmentGap = 3

/** One cell draws the plain track. Requests are whole cells from 1 through 24; nonfinite input is 1. */
export const lumenProgressSegments = (segments: number): number => {
  if (!Number.isFinite(segments)) return 1
  return Math.min(maxSegments, Math.max(1, Math.floor(segments)))
}

/**
 * The gap narrows on small tracks so every cell stays at least as wide as a gap. Before the track
 * is measured, the cells share the space with the preferred gap.
 */
export const lumenProgressSegmentGap = (width: number, segments: number): number => {
  const cells = lumenProgressSegments(segments)
  if (cells === 1) return 0
  if (!Number.isFinite(width) || width <= 0) return preferredSegmentGap
  return Math.min(preferredSegmentGap, width / (2 * cells - 1))
}

/**
 * The share of each cell, from 0 through 1, that a continuous fill covers. Cells fill in turn, so a
 * value can end partway through one.
 */
export const lumenProgressSegmentFill = (value: number, max: number, segments: number, index: number): number => {
  const progress = lumenProgressValue(value, max)
  const cells = lumenProgressSegments(segments)
  if (!Number.isInteger(index) || index < 0 || index >= cells) return 0

  return Math.min(1, Math.max(0, (progress.value / progress.max) * cells - index))
}

/**
 * The native bar smooths value changes only when the host allows motion. Hosts that don't set
 * `lumenReducedMotion` keep the instant fill.
 */
export const lumenProgressSmoothing = (reducedMotion: boolean): boolean => !reducedMotion
