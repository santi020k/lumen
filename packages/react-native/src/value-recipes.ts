export interface LumenSliderValue {
  max: number
  min: number
  percentage: number
  step: number
  value: number
}

const finiteOr = (value: number, fallback: number): number => (Number.isFinite(value) ? value : fallback)

export const resolveLumenSliderValue = (value: number, min: number, max: number, step?: number): LumenSliderValue => {
  const safeMin = finiteOr(min, 0)
  const candidateMax = finiteOr(max, safeMin + 100)
  const safeMax = candidateMax > safeMin ? candidateMax : safeMin + 100
  const range = safeMax - safeMin
  const safeStep = Number.isFinite(step) && (step ?? 0) > 0 ? Math.min(step ?? 1, range) : range / 100
  const finiteValue = finiteOr(value, safeMin)
  const clampedValue = Math.min(safeMax, Math.max(safeMin, finiteValue))
  const stepIndex = Math.round((clampedValue - safeMin) / safeStep)
  const steppedValue = Math.min(safeMax, Math.max(safeMin, safeMin + stepIndex * safeStep))

  return {
    max: safeMax,
    min: safeMin,
    percentage: ((steppedValue - safeMin) / range) * 100,
    step: safeStep,
    value: steppedValue
  }
}

/** Sliders draw step ticks only for coarse scales, as on every Lumen platform. */
export const lumenSliderMaxTickSteps = 10

/**
 * How a slider draws its track. `continuous` (default) keeps today's track, with ticks only for a coarse explicit
 * `step`; `stepped` always snaps to steps and marks them, using `step` or ten equal steps when none is given;
 * `labeled` adds the minimum and maximum values under the track.
 */
export type LumenSliderAppearance = 'continuous' | 'labeled' | 'stepped'

/** The step a slider snaps to: `stepped` falls back to ten equal steps when no usable step is given. */
export const resolveLumenSliderAppearanceStep = (
  appearance: LumenSliderAppearance,
  min: number,
  max: number,
  step: number | undefined
): number | undefined => {
  if (appearance !== 'stepped' || (Number.isFinite(step) && (step ?? 0) > 0)) return step

  const range = Number.isFinite(max) && Number.isFinite(min) ? max - min : 0

  return range > 0 ? range / lumenSliderMaxTickSteps : undefined
}

/**
 * Interior tick positions, as percentages of the track, for an explicit step grid of at most ten
 * steps. Finer or continuous scales return no ticks, so the track never becomes a dotted row.
 */
export const resolveLumenSliderTicks = (value: LumenSliderValue, explicitStep: boolean): readonly number[] => {
  const range = value.max - value.min

  if (!explicitStep || !(value.step > 0) || !(range > 0)) return []

  const steps = range / value.step

  if (!Number.isFinite(steps) || Math.ceil(steps - 1e-9) > lumenSliderMaxTickSteps) return []

  const ticks: number[] = []

  for (let index = 1; index * value.step < range - 1e-9; index += 1) {
    ticks.push(((index * value.step) / range) * 100)
  }

  return ticks
}

export const resolveLumenSliderPosition = (position: number, width: number, value: LumenSliderValue): number => {
  if (!Number.isFinite(width) || width <= 0) return value.value

  const safePosition = Math.min(width, Math.max(0, finiteOr(position, 0)))
  const rawValue = value.min + (safePosition / width) * (value.max - value.min)

  return resolveLumenSliderValue(rawValue, value.min, value.max, value.step).value
}

export const stepLumenSliderValue = (value: LumenSliderValue, direction: 'decrement' | 'increment'): number =>
  resolveLumenSliderValue(
    value.value + (direction === 'increment' ? value.step : -value.step),
    value.min,
    value.max,
    value.step
  ).value

/** Reject unusable bounds before constructing native controls. Never mutate caller state. */
export const resolveLumenRangeValue = (
  value: readonly [number, number],
  min: number,
  max: number,
  step?: number
): readonly [number, number] => {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max || !Number.isFinite(max - min)) {
    throw new RangeError('Range bounds must be finite, increasing, and have a finite span.')
  }

  if (step !== undefined && (!Number.isFinite(step) || step <= 0 || !Number.isFinite((max - min) / step))) {
    throw new RangeError('Range step must be finite, positive, and representable within the bounds.')
  }

  if ((max - min) / 100 === 0) throw new RangeError('Range span must support adjustment.')

  const start = resolveLumenSliderValue(finiteOr(value[0], min), min, max, step).value
  const end = resolveLumenSliderValue(finiteOr(value[1], max), min, max, step).value

  return [Math.min(start, end), Math.max(start, end)]
}
