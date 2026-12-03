import {
  createLumenChartTickFormatter,
  estimateLumenChartLabelWidth,
  getLumenChartTicks,
  getLumenChartValueRatio,
  type LumenChartDomain
} from '@santi020k/lumen-core/charts'

import { lumenChartOpacities, lumenChartStrokeWidths } from './tokens.generated.js'

/** Room on each side of a box plot so whisker caps and outlier rings never touch the plot edge. */
export const lumenBoxPlotInset = 12

export interface LumenNativeValueAxis {
  labels: readonly string[]
  ticks: readonly number[]
}

/**
 * Labels the ticks of one value axis with one rule. A consumer `formatValue` wins; otherwise labels
 * use grouped thousands and the whole axis switches to compact notation (`15K`, `1.2M`) once a label
 * grows long, without a trailing `.0`.
 */
export const formatLumenNativeValueAxis = (
  ticks: readonly number[],
  formatValue?: (value: number) => string
): LumenNativeValueAxis => {
  const format = createLumenChartTickFormatter(ticks, { formatValue })

  return { labels: ticks.map(tick => format(tick)), ticks }
}

/**
 * A native value axis: the core ticks inside `domain` on 1, 2, 2.5 or 5 × 10ⁿ steps, labelled by
 * {@link formatLumenNativeValueAxis}.
 */
export const resolveLumenNativeValueAxis = (
  domain: LumenChartDomain,
  formatValue?: (value: number) => string,
  count?: number
): LumenNativeValueAxis => formatLumenNativeValueAxis(getLumenChartTicks(domain, count), formatValue)

export interface LumenNativeGridLine {
  /** Zero is the baseline: full-opacity `line`. Other ticks are hairlines at the grid opacity. */
  baseline: boolean
  opacity: number
  strokeWidth: number
  value: number
}

/**
 * The gridline at one value-axis tick, as on the web: every tick, including those on the plot's top
 * and bottom edges, gets a hairline at the token grid opacity and width, and zero is a slightly
 * stronger full-opacity baseline. The plot itself has no border box.
 */
export const getLumenNativeGridLine = (value: number): LumenNativeGridLine => ({
  baseline: value === 0,
  opacity: value === 0 ? 1 : lumenChartOpacities.grid,
  strokeWidth: lumenChartStrokeWidths.grid,
  value
})

export type LumenNativeAxisTickAlign = 'center' | 'end' | 'start'

export interface LumenNativeAxisTick {
  /** Ticks on the plot's ends align inward so their labels stay inside it; others centre on the value. */
  align: LumenNativeAxisTickAlign
  label: string
  /** Position along the plot, from 0 to 1. */
  ratio: number
  value: number
  /** Estimated label width with rounding room, for an absolutely positioned label. */
  width: number
}

const axisTickAlign = (ratio: number): LumenNativeAxisTickAlign => {
  if (ratio <= 0) return 'start'

  return ratio >= 1 ? 'end' : 'center'
}

/** Places the labels of a horizontal value axis along a plot that spans `domain`. */
export const createLumenNativeAxisTicks = (
  axis: LumenNativeValueAxis,
  domain: LumenChartDomain,
  fontSize = 12
): LumenNativeAxisTick[] =>
  axis.ticks.map((value, index) => {
    const ratio = getLumenChartValueRatio(value, domain)
    const label = axis.labels[index] ?? ''

    return {
      align: axisTickAlign(ratio),
      label,
      ratio,
      value,
      width: Math.ceil(estimateLumenChartLabelWidth(label, fontSize)) + 8
    }
  })

/** Lowest calendar heatmap opacity, so the smallest observed value still reads as data. */
const calendarHeatmapRampFloor = 0.15
/** The legend samples the ramp in four equal steps: five swatches. */
const calendarHeatmapRampSteps = 4

/**
 * Series-color opacity of a calendar heatmap cell, as on the web: a continuous ramp from the 0.15
 * floor at the domain minimum to full color at its maximum.
 */
export const getLumenCalendarHeatmapOpacity = (ratio: number): number => {
  const clamped = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0

  return calendarHeatmapRampFloor + clamped * (1 - calendarHeatmapRampFloor)
}

/** The five legend swatches: the cell ramp sampled from the floor to full color in four equal steps. */
export const lumenCalendarHeatmapRamp: readonly number[] = Array.from(
  { length: calendarHeatmapRampSteps + 1 },
  (_, step) => getLumenCalendarHeatmapOpacity(step / calendarHeatmapRampSteps)
)

/**
 * Position of qualitative band `index` of `count` on the bullet's stepped ramp: 0 for the first
 * band and 1 for the last, so later bands read progressively stronger.
 */
export const getLumenBulletBandStep = (index: number, count: number): number =>
  count <= 1 ? 0 : Math.min(1, Math.max(0, index / (count - 1)))
