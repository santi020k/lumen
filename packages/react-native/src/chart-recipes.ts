import {
  createLumenChartTickFormatter,
  createLumenLineGeometry,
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

const nativeChartValueFormats = new Map<string, Intl.NumberFormat>()

// Malformed or unsupported locales fall back to the runtime default rather than throwing mid-render.
const nativeChartValueFormat = (locale: string | undefined): Intl.NumberFormat => {
  const key = locale ?? ''
  const cached = nativeChartValueFormats.get(key)

  if (cached) return cached

  let format: Intl.NumberFormat

  try {
    format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  } catch {
    format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
  }

  nativeChartValueFormats.set(key, format)

  return format
}

/**
 * The default exact-value format for chart labels, legends and readable data: locale-aware grouping
 * and at most two decimals with trailing zeros trimmed (`1,200`, `88`, `35.5`). Non-finite values
 * keep their plain spelling so invalid input stays visible.
 */
export const formatLumenNativeChartValue = (value: number, locale?: string): string =>
  Number.isFinite(value) ? nativeChartValueFormat(locale).format(value) : String(value)

/** Smallest and largest calendar heatmap week column, in points, including the gap between cells. */
export const lumenCalendarHeatmapPitch = { maximum: 22, minimum: 12 } as const

export interface LumenCalendarHeatmapLayout {
  /** Side of one day cell. */
  cell: number
  /** Total plot height: seven rows and the month label row. */
  height: number
  /** Room reserved on the leading edge for weekday labels. */
  labelWidth: number
  /** Distance between the starts of two adjacent week columns or day rows. */
  pitch: number
  /** True when the weeks cannot fit at the minimum pitch, so the plot scrolls horizontally. */
  scrolls: boolean
  /** Total plot width. */
  width: number
}

/** Height of the month label row under the calendar grid. */
const calendarHeatmapMonthRow = 18

/**
 * Sizes calendar heatmap cells from the measured width: week columns share the room after the
 * weekday labels, within {@link lumenCalendarHeatmapPitch}. A range too long for the minimum pitch
 * keeps that pitch and scrolls instead of shrinking cells below a readable size.
 */
export const resolveLumenCalendarHeatmapLayout = (
  availableWidth: number,
  weekCount: number,
  labelWidth: number
): LumenCalendarHeatmapLayout => {
  const weeks = Number.isFinite(weekCount) && weekCount > 0 ? Math.ceil(weekCount) : 1
  const labels = Number.isFinite(labelWidth) && labelWidth > 0 ? Math.ceil(labelWidth) : 0
  const room = Number.isFinite(availableWidth) && availableWidth > 0 ? availableWidth - labels : 0
  const fitted = Math.floor(room / weeks)

  const pitch = Math.min(lumenCalendarHeatmapPitch.maximum, Math.max(lumenCalendarHeatmapPitch.minimum, fitted))

  const gap = Math.max(2, Math.round(pitch * 0.2))
  const width = labels + weeks * pitch

  return {
    cell: pitch - gap,
    height: pitch * 7 + calendarHeatmapMonthRow,
    labelWidth: labels,
    pitch,
    scrolls: fitted < lumenCalendarHeatmapPitch.minimum,
    width
  }
}

/**
 * Keeps the month labels whose estimated widths do not collide with the label before them, so a
 * narrow pitch never overlaps month names. The first label always stays.
 */
export const selectLumenCalendarHeatmapMonthLabels = <Label extends { label: string; week: number }>(
  labels: readonly Label[],
  pitch: number,
  fontSize: number
): Label[] => {
  const kept: Label[] = []
  let end = Number.NEGATIVE_INFINITY

  for (const label of labels) {
    const start = label.week * pitch

    if (kept.length > 0 && start < end) continue

    kept.push(label)

    end = start + estimateLumenChartLabelWidth(label.label, fontSize) + 6
  }

  return kept
}

/** Line series dash patterns by series tone, as on the web, so overlapping series do not rely on color. */
const lumenLineSeriesDashes: Readonly<Record<string, string>> = {
  'series-2': '8 5',
  'series-3': '3 4',
  'series-4': '10 4 2 4',
  'series-5': '2 5',
  'series-6': '2 5',
  'series-7': '2 5',
  'series-8': '2 5'
}

/** The web dash pattern for a line series tone; the first series and semantic tones stay solid. */
export const getLumenLineSeriesDash = (tone: string): string | undefined => lumenLineSeriesDashes[tone]

/** Web line charts draw a marker at every point up to 24 categories, then every nth point. */
export const getLumenLineMarkerStep = (categoryCount: number): number =>
  Math.max(1, Math.ceil((Number.isFinite(categoryCount) ? categoryCount : 0) / 24))

export interface LumenNativePlotFrame {
  bottom: number
  left: number
  right: number
  top: number
}

/**
 * Horizontal positions of every range chart interval, including unavailable ones, using the core
 * range inset so labels for missing days still sit on their column.
 */
export const getLumenRangeChartPositions = (count: number, plot: LumenNativePlotFrame, inset = 8): number[] => {
  const plotWidth = Math.max(0, plot.right - plot.left)
  const resolvedInset = Number.isFinite(inset) && inset > 0 ? Math.min(inset, plotWidth / 4) : 0
  const left = plot.left + resolvedInset
  const right = plot.right - resolvedInset
  const length = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0

  return Array.from({ length }, (_, index) =>
    length === 1 ? left + (right - left) / 2 : left + (index / (length - 1)) * (right - left)
  )
}

export interface LumenHeatmapLegendLabel {
  anchor: 'end' | 'middle' | 'start'
  key: 'maximum' | 'midpoint' | 'minimum'
  label: string
  x: number
}

/**
 * Places heatmap legend values on one baseline under the gradient: the minimum at the start, the
 * maximum at the end and a diverging midpoint centred under its gradient stop. A midpoint that would
 * collide with an end label is dropped from the visible row; the legend's accessible label keeps it.
 */
export const placeLumenHeatmapLegendLabels = (
  labels: readonly { key: LumenHeatmapLegendLabel['key']; label: string; position: number }[],
  width: number,
  fontSize = 12
): LumenHeatmapLegendLabel[] => {
  const estimate = (label: string) => estimateLumenChartLabelWidth(label, fontSize)
  const minimum = labels.find(item => item.key === 'minimum')
  const maximum = labels.find(item => item.key === 'maximum')
  const midpoint = labels.find(item => item.key === 'midpoint')
  const placed: LumenHeatmapLegendLabel[] = []

  if (minimum) placed.push({ anchor: 'start', key: 'minimum', label: minimum.label, x: 0 })

  if (midpoint) {
    const x = Math.min(width, Math.max(0, midpoint.position * width))
    const half = estimate(midpoint.label) / 2
    const startEnd = minimum ? estimate(minimum.label) + 8 : 0
    const endStart = maximum ? width - estimate(maximum.label) - 8 : width

    if (x - half >= startEnd && x + half <= endStart) {
      placed.push({ anchor: 'middle', key: 'midpoint', label: midpoint.label, x })
    }
  }

  if (maximum) placed.push({ anchor: 'end', key: 'maximum', label: maximum.label, x: width })

  return placed
}

/** Sparkline height and the inset that keeps its endpoint marker inside the drawing. */
export const lumenSparklineMetrics = { endpointRadius: 2.5, height: 40, inset: 4, minimumWidth: 48 } as const

export interface LumenNativeSparklineGeometry {
  areaPaths: readonly string[]
  endpoint: { x: number; y: number } | undefined
  path: string
  width: number
}

/**
 * A sparkline stretched to the measured width. The endpoint is the last finite value, marked like
 * the web `.ui-sparkline__endpoint`.
 */
export const createLumenNativeSparklineGeometry = (
  values: readonly number[],
  measuredWidth: number
): LumenNativeSparklineGeometry => {
  const width = Math.max(
    lumenSparklineMetrics.minimumWidth,
    Number.isFinite(measuredWidth) ? Math.floor(measuredWidth) : 0
  )

  const geometry = createLumenLineGeometry(
    values.map((value, index) => ({ x: index, y: Number.isFinite(value) ? value : null })),
    { height: lumenSparklineMetrics.height, padding: lumenSparklineMetrics.inset, width }
  )

  const last = geometry.points.at(-1)

  return {
    areaPaths: geometry.areaPaths,
    endpoint: last ? { x: last.xCoordinate, y: last.yCoordinate } : undefined,
    path: geometry.path,
    width
  }
}
