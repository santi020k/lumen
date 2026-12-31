import { countLumenCharacters } from './character-count.js'

export {
  createLumenChartActivationController,
  createLumenChartDatumActivation,
  createLumenHeatmapDatumActivation,
  createLumenRangeDatumActivation,
  type LumenChartActivationController,
  type LumenChartDatumActivationDetail,
  parseLumenChartDatumActivation
} from './chart-activation.js'

export const lumenChartTones = [
  'series-1',
  'series-2',
  'series-3',
  'series-4',
  'series-5',
  'series-6',
  'series-7',
  'series-8',
  'brand',
  'accent',
  'success',
  'warning',
  'danger',
  'neutral'
] as const

export type LumenChartTone = (typeof lumenChartTones)[number]

export type LumenChartScaleType = 'categorical' | 'linear' | 'time'
export type LumenChartAxisPosition = 'bottom' | 'left' | 'right' | 'top'

export interface LumenChartAxis {
  domain?: Partial<LumenChartDomain>
  label?: string
  position?: LumenChartAxisPosition
  scale?: LumenChartScaleType
  tickCount?: number
  unit?: string
}

export interface LumenChartDatum {
  id?: string
  label?: string
  size?: number | null
  tone?: LumenChartTone
  toneLabel?: string
  x: number | string
  xLabel?: string
  y: number | null
}

export interface LumenChartReference {
  label: string
  tone?: LumenChartTone
  value: number
}

export interface LumenChartSeries {
  data: readonly LumenChartDatum[]
  dash?: 'dashed' | 'dotted' | 'solid'
  id: string
  label: string
  tone?: LumenChartTone
}

export interface LumenChartSelection {
  seriesId: string
  x: number | string
}

export interface LumenChartAnnotation {
  axis?: 'x' | 'y'
  id: string
  label: string
  tone?: LumenChartTone
  value: number | string
}

export interface LumenChartValidationIssue {
  code:
    | 'duplicate-category'
    | 'duplicate-datum-id'
    | 'duplicate-series-id'
    | 'invalid-size'
    | 'invalid-x'
    | 'invalid-y'
    | 'unsorted-x'
  message: string
  path: string
}

export interface LumenChartSummary {
  availablePointCount: number
  maximum: number | null
  minimum: number | null
  missingPointCount: number
  seriesCount: number
}

export interface LumenChartLabels {
  count: string
  density: string
  end: string
  invalidData: string
  start: string
  category: string
  chartData: string
  chartLegend: string
  column: string
  empty: string
  exploreData: string
  high: string
  low: string
  notAvailable: string
  row: string
  series: string
  size: string
  value: string
  viewData: string
  x: string
  formatDatumAction: (context: string) => string
  formatHeatmapSummary: (count: number) => string
  formatRangeSummary: (count: number) => string
  formatSummary: (summary: Readonly<LumenChartSummary>, formatValue: (value: number) => string) => string
}

const formatDefaultLumenChartSummary: LumenChartLabels['formatSummary'] = (summary, formatValue) => {
  if (summary.availablePointCount === 0) return 'No chart data available.'

  const pointLabel = summary.availablePointCount === 1 ? 'point' : 'points'

  const missing =
    summary.missingPointCount === 0
      ? ''
      : ` ${summary.missingPointCount} missing ${summary.missingPointCount === 1 ? 'value' : 'values'}.`

  return (
    `${summary.seriesCount} series, ${summary.availablePointCount} ${pointLabel}. ` +
    `Values range from ${formatValue(summary.minimum ?? 0)} to ${formatValue(summary.maximum ?? 0)}.${missing}`
  )
}

export const lumenChartLabels: Readonly<LumenChartLabels> = Object.freeze({
  count: 'Count',
  density: 'Frequency density',
  end: 'End',
  invalidData: 'Chart data is invalid. Check the supplied values.',
  start: 'Start',
  category: 'Category',
  chartData: 'Chart data',
  chartLegend: 'Chart legend',
  column: 'Column',
  empty: 'No chart data available.',
  exploreData: 'Explore chart data',
  formatDatumAction: (context: string) => `Open details: ${context}`,
  formatHeatmapSummary: (count: number) =>
    count === 0 ? 'No chart data available.' : `${count} available heatmap ${count === 1 ? 'cell' : 'cells'}.`,
  formatRangeSummary: (count: number) =>
    count === 0 ? 'No chart data available.' : `${count} available ${count === 1 ? 'range' : 'ranges'}.`,
  formatSummary: formatDefaultLumenChartSummary,
  high: 'High',
  low: 'Low',
  notAvailable: 'Not available',
  row: 'Row',
  series: 'Series',
  size: 'Size',
  value: 'Value',
  viewData: 'View chart data',
  x: 'X'
})

export const resolveLumenChartLabels = (labels: Partial<LumenChartLabels> | undefined): Readonly<LumenChartLabels> => ({
  ...lumenChartLabels,
  ...labels
})

export interface LumenChartDomain {
  max: number
  min: number
}

export interface LumenChartGeometryPoint extends LumenChartDatum {
  xCoordinate: number
  yCoordinate: number
}

export interface LumenLineGeometry {
  areaPaths: readonly string[]
  domain: LumenChartDomain
  path: string
  points: readonly LumenChartGeometryPoint[]
  xDomain?: LumenChartDomain
}

export interface LumenLineGeometryOptions {
  domain?: Partial<LumenChartDomain>
  height?: number
  includeZero?: boolean
  /**
   * Horizontal space between the plot edges and the first and last x positions, so end markers
   * and their category labels sit centred inside the plot instead of being clipped.
   */
  inset?: number
  padding?: number
  paddingBottom?: number
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  width?: number
  xDomain?: Partial<LumenChartDomain>
  xScale?: LumenChartScaleType
}

export type LumenBarChartLayout = 'grouped' | 'stacked'
export type LumenChartOrientation = 'horizontal' | 'vertical'

export interface LumenBarGeometryMark {
  category: number | string
  height: number
  seriesId: string
  seriesLabel: string
  tone: LumenChartTone
  value: number
  width: number
  x: number
  y: number
}

export interface LumenBarGeometryCategory {
  category: number | string
  label: number | string
  x: number
  y: number
}

export interface LumenBarGeometry {
  categories: readonly LumenBarGeometryCategory[]
  domain: LumenChartDomain
  height: number
  marks: readonly LumenBarGeometryMark[]
  margin: Readonly<{ bottom: number; left: number; right: number; top: number }>
  /** Value-axis labels for `ticks`, formatted with {@link createLumenChartTickFormatter}. */
  tickLabels: readonly string[]
  /** Value-axis ticks; the automatic domain starts and ends on one of them. */
  ticks: readonly number[]
  width: number
}

export interface LumenBarGeometryOptions {
  /** Largest value-axis text size in SVG coordinates; defaults to 11. */
  axisFontSize?: number

  categoryWidth?: number
  /** Finite bounds are kept exactly; omitted bounds round outward to the next tick. */
  domain?: Partial<LumenChartDomain>
  formatCategory?: (category: number | string) => string
  formatValue?: (value: number) => string
  height?: number
  layout?: LumenBarChartLayout
  /** Locale for automatically formatted value ticks. */
  locale?: string | readonly string[]
  orientation?: LumenChartOrientation
  width?: number
}

export type LumenPieChartVariant = 'donut' | 'pie'

const lumenChartToneClassNames: Record<LumenChartTone, string> = {
  accent: 'ui-chart-tone--accent',
  brand: 'ui-chart-tone--brand',
  danger: 'ui-chart-tone--danger',
  neutral: 'ui-chart-tone--neutral',
  'series-1': 'ui-chart-tone--series-1',
  'series-2': 'ui-chart-tone--series-2',
  'series-3': 'ui-chart-tone--series-3',
  'series-4': 'ui-chart-tone--series-4',
  'series-5': 'ui-chart-tone--series-5',
  'series-6': 'ui-chart-tone--series-6',
  'series-7': 'ui-chart-tone--series-7',
  'series-8': 'ui-chart-tone--series-8',
  success: 'ui-chart-tone--success',
  warning: 'ui-chart-tone--warning'
}

const lumenPieChartVariantClassNames: Record<LumenPieChartVariant, string> = {
  donut: 'ui-pie-chart--donut',
  pie: 'ui-pie-chart--pie'
}

export interface LumenPieGeometrySlice {
  label: string
  path: string
  percentage: number
  tone: LumenChartTone
  value: number
  x: number | string
}

export interface LumenPieGeometry {
  center: number
  innerRadius: number
  outerRadius: number
  size: number
  slices: readonly LumenPieGeometrySlice[]
  total: number
}

export interface LumenPieGeometryOptions {
  padding?: number
  size?: number
  variant?: LumenPieChartVariant
}

export type LumenComboMark = 'area' | 'bar' | 'line'

export interface LumenComboSeries extends LumenChartSeries {
  mark: LumenComboMark
}

export interface LumenScatterGeometryPoint extends LumenChartGeometryPoint {
  radius: number
  seriesId: string
  seriesLabel: string
  tone: LumenChartTone
}

export interface LumenScatterGeometry {
  domain: LumenChartDomain
  height: number
  /** Edges of the plotting area that gridlines, clipping, and references share. */
  plot: LumenChartPlotFrame
  points: readonly LumenScatterGeometryPoint[]
  width: number
  xDomain: LumenChartDomain
}

export type LumenScatterScaleType = 'linear' | 'log' | 'time'

export interface LumenScatterGeometryOptions {
  /** Largest value-axis text size in SVG coordinates; defaults to 11. */
  axisFontSize?: number
  formatValue?: (value: number) => string
  locale?: string | readonly string[]

  /** Finite bounds are kept exactly; automatic linear bounds round outward to nice ticks. */
  domain?: Partial<LumenChartDomain>
  height?: number
  maximumRadius?: number
  minimumRadius?: number
  padding?: number
  paddingBottom?: number
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  width?: number
  xDomain?: Partial<LumenChartDomain>
  xScale?: LumenScatterScaleType
}

export interface LumenHeatmapDatum {
  id?: string
  label?: string
  tone?: LumenChartTone
  value: number | null
  x: number | string
  xLabel?: string
  y: number | string
  yLabel?: string
}

export interface LumenHeatmapGeometryCell extends LumenHeatmapDatum {
  height: number
  ratio: number
  width: number
  xCoordinate: number
  yCoordinate: number
}

export interface LumenHeatmapGeometry {
  cells: readonly LumenHeatmapGeometryCell[]
  domain: LumenChartDomain
  height: number
  width: number
  xCategories: readonly (number | string)[]
  yCategories: readonly (number | string)[]
}

export interface LumenRangeDatum {
  high: number | null
  id?: string
  label?: string
  low: number | null
  x: number | string
  xLabel?: string
}

export interface LumenRangeGeometryPoint extends LumenRangeDatum {
  highCoordinate: number
  lowCoordinate: number
  xCoordinate: number
}

/** Edges of a chart's plotting area in SVG coordinates. */
export interface LumenChartPlotFrame {
  bottom: number
  left: number
  right: number
  top: number
}

export interface LumenRangeGeometry {
  areaPath: string
  domain: LumenChartDomain
  plot: LumenChartPlotFrame
  points: readonly LumenRangeGeometryPoint[]
  /** Value-axis ticks; the automatic domain starts and ends on one of them. */
  ticks: readonly number[]
}

const defaultChartSize = 100
const defaultChartPadding = 4

export const hasLumenChartData = (series: readonly LumenChartSeries[]): boolean =>
  series.some(item => item.data.some(datum => datum.y !== null && Number.isFinite(datum.y)))

export const hasLumenPieData = (data: readonly LumenChartDatum[]): boolean =>
  data.some(datum => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0)

export const getLumenChartDomain = (values: readonly (number | null)[], includeZero = true): LumenChartDomain => {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY

  for (const value of values) {
    if (value === null || !Number.isFinite(value)) continue

    min = Math.min(min, value)

    max = Math.max(max, value)
  }

  if (!Number.isFinite(min) || !Number.isFinite(max)) return { max: 1, min: 0 }

  if (includeZero) {
    min = Math.min(0, min)

    max = Math.max(0, max)
  }

  if (min === max) {
    const offset = Math.max(Number.MIN_VALUE, Math.abs(min || 1) * 0.1)

    min = Math.max(-Number.MAX_VALUE, min - offset)

    max = Math.min(Number.MAX_VALUE, max + offset)
  }

  return { max, min }
}

const resolveLumenChartDomain = (
  values: readonly (number | null)[],
  requested: Partial<LumenChartDomain> | undefined,
  includeZero: boolean
): LumenChartDomain => {
  const calculated = getLumenChartDomain(values, includeZero)

  return {
    max: requested?.max ?? calculated.max,
    min: requested?.min ?? calculated.min
  }
}

export const scaleLumenChartValue = (
  value: number,
  domain: LumenChartDomain,
  rangeStart: number,
  rangeEnd: number
): number => {
  const domainSize = domain.max - domain.min

  if (!Number.isFinite(value) || !Number.isFinite(domain.min) || !Number.isFinite(domain.max) || domainSize === 0)
    return rangeStart

  // A valid domain can span opposite finite extremes whose difference overflows.
  const ratio = Number.isFinite(domainSize)
    ? (value - domain.min) / domainSize
    : (value / 2 - domain.min / 2) / (domain.max / 2 - domain.min / 2)

  return rangeStart + ratio * (rangeEnd - rangeStart)
}

const defaultChartTickCount = 5
const maximumChartTickCount = 4_096

/**
 * Tick steps are 1, 2, 2.5 or 5 × 10ⁿ. A 2.5 step below 10 adds a decimal place that the
 * neighboring 2 and 5 steps avoid, so it ranks behind them when both fit the requested density.
 */
const chartTickMultipliers = [1, 2, 2.5, 5] as const

type LumenChartTickMode = 'inner' | 'outer'

interface LumenChartTickCandidate {
  aligned: boolean
  firstIndex: number
  intervals: number
  lastIndex: number
  penalty: number
  step: number
}

const resolveChartTickCount = (count: number): number =>
  Number.isFinite(count) ? Math.min(maximumChartTickCount, Math.max(2, Math.round(count))) : defaultChartTickCount

const chartTickStep = (multiplier: number, exponent: number): number =>
  exponent < 0 ? multiplier / 10 ** -exponent : multiplier * 10 ** exponent

// Allow division noise near an integer without letting a large offset swallow a fractional step.
const isChartTickQuotientWhole = (quotient: number): boolean =>
  Math.abs(quotient - Math.round(quotient)) <= Math.min(1e-7, Math.max(1e-9, Math.abs(quotient) * 16 * Number.EPSILON))

const floorChartTickQuotient = (quotient: number): number =>
  isChartTickQuotientWhole(quotient) ? Math.round(quotient) : Math.floor(quotient)

const ceilChartTickQuotient = (quotient: number): number =>
  isChartTickQuotientWhole(quotient) ? Math.round(quotient) : Math.ceil(quotient)

const createChartTickCandidate = (
  min: number,
  max: number,
  multiplier: number,
  exponent: number,
  mode: LumenChartTickMode
): LumenChartTickCandidate | undefined => {
  const step = chartTickStep(multiplier, exponent)
  const low = min / step
  const high = max / step

  if (!Number.isFinite(step) || step <= 0 || !Number.isFinite(low) || !Number.isFinite(high)) return undefined

  const firstIndex = mode === 'outer' ? floorChartTickQuotient(low) : ceilChartTickQuotient(low)
  const lastIndex = mode === 'outer' ? ceilChartTickQuotient(high) : floorChartTickQuotient(high)

  return {
    aligned: isChartTickQuotientWhole(low) && isChartTickQuotientWhole(high),
    firstIndex,
    intervals: lastIndex - firstIndex,
    lastIndex,
    penalty: multiplier === 2.5 && exponent <= 0 ? 1 : 0,
    step
  }
}

const createChartTickCandidates = (
  min: number,
  max: number,
  target: number,
  mode: LumenChartTickMode
): LumenChartTickCandidate[] => {
  const rough = (max - min) / target
  const exponent = Math.floor(Math.log10(rough))

  if (!Number.isFinite(rough) || rough <= 0 || !Number.isFinite(exponent)) return []

  const candidates: LumenChartTickCandidate[] = []

  for (let offset = -1; offset <= 1; offset += 1) {
    for (const multiplier of chartTickMultipliers) {
      const candidate = createChartTickCandidate(min, max, multiplier, exponent + offset, mode)

      if (candidate && candidate.intervals >= 1) candidates.push(candidate)
    }
  }

  return candidates
}

const compareChartTickKeys = (left: readonly number[], right: readonly number[]): number => {
  for (const [index, value] of left.entries()) {
    const difference = value - (right[index] ?? 0)

    if (Math.abs(difference) > 1e-9) return difference
  }

  return 0
}

/**
 * Ranks candidate steps so the chosen ticks land within one of the requested count, prefer
 * axis ends that are themselves ticks, avoid needless decimals, waste as little of the plot as
 * possible, and otherwise use the coarser step.
 */
const chartTickCandidateKey = (
  candidate: LumenChartTickCandidate,
  span: number,
  target: number,
  mode: LumenChartTickMode
): number[] => {
  const distance = Math.abs(candidate.intervals - target)
  const acceptable = candidate.intervals >= Math.max(1, target - 1) && candidate.intervals <= target + 1
  const extent = (candidate.intervals * candidate.step) / span
  const density = [acceptable ? 0 : 1, acceptable ? 0 : distance]

  if (mode === 'outer') return [...density, candidate.penalty, extent, distance, -candidate.step]

  return [...density, candidate.aligned ? 0 : 1, candidate.penalty, distance, -extent, -candidate.step]
}

const selectChartTickCandidate = (
  min: number,
  max: number,
  target: number,
  mode: LumenChartTickMode
): LumenChartTickCandidate | undefined => {
  const span = max - min
  let best: LumenChartTickCandidate | undefined
  let bestKey: number[] = []

  for (const candidate of createChartTickCandidates(min, max, target, mode)) {
    const key = chartTickCandidateKey(candidate, span, target, mode)

    if (best === undefined || compareChartTickKeys(key, bestKey) < 0) {
      best = candidate

      bestKey = key
    }
  }

  return best
}

const isUsableChartDomain = (domain: LumenChartDomain): boolean => {
  const span = domain.max - domain.min

  return Number.isFinite(domain.min) && Number.isFinite(domain.max) && Number.isFinite(span) && span > 0
}

const chartTickPrecision = (first: number, last: number, step: number): number => {
  const maxAbs = Math.max(Math.abs(first), Math.abs(last), step)

  return Math.min(15, Math.max(12, Math.ceil(Math.log10(maxAbs / step)) + 2))
}

const formatChartTickValue = (rawValue: number, step: number, precision: number): number => {
  const rounded = Number(rawValue.toPrecision(precision))

  return Number.isFinite(rounded) && Math.abs(rounded - rawValue) <= step * 1e-3 ? rounded : rawValue
}

/**
 * Extends a domain outward to the nearest 1, 2, 2.5 or 5 × 10ⁿ ticks so the data never rises past
 * the last labelled gridline. The result targets `count` ticks (default 5) and keeps within one
 * tick of it. Non-finite, empty, or overflowing domains are returned unchanged.
 */
export const getLumenChartNiceDomain = (domain: LumenChartDomain, count = defaultChartTickCount): LumenChartDomain => {
  const { max, min } = domain

  if (!isUsableChartDomain(domain)) return { max, min }

  const best = selectChartTickCandidate(min, max, resolveChartTickCount(count) - 1, 'outer')

  if (!best) return { max, min }

  const rawMin = best.firstIndex * best.step
  const rawMax = best.lastIndex * best.step
  const precision = chartTickPrecision(rawMin, rawMax, best.step)
  const niceMin = Math.min(min, formatChartTickValue(rawMin, best.step, precision))
  const niceMax = Math.max(max, formatChartTickValue(rawMax, best.step, precision))

  return Number.isFinite(niceMin) && Number.isFinite(niceMax) ? { max: niceMax, min: niceMin } : { max, min }
}

const isFiniteChartBound = (value: number | undefined): value is number => value !== undefined && Number.isFinite(value)

const hasNonZeroChartValue = (values: readonly (number | null)[]): boolean =>
  values.some(value => value !== null && Number.isFinite(value) && value !== 0)

/**
 * The automatic extent of a value axis: the data (and zero when requested) rounded outward to nice
 * ticks. Finite requested bounds stay exact and only the automatic side is rounded. Empty and
 * all-zero data use 0–1 so the axis still has a readable scale.
 */
export const resolveLumenChartAxisDomain = (
  values: readonly (number | null)[],
  requested: Partial<LumenChartDomain> | undefined,
  includeZero = true,
  count = defaultChartTickCount
): LumenChartDomain => {
  const automatic = hasNonZeroChartValue(values) ? getLumenChartDomain(values, includeZero) : { max: 1, min: 0 }
  const requestedMinimum = requested?.min
  const requestedMaximum = requested?.max
  const requestedMin = isFiniteChartBound(requestedMinimum) ? requestedMinimum : undefined
  const requestedMax = isFiniteChartBound(requestedMaximum) ? requestedMaximum : undefined
  const merged = { max: requestedMax ?? automatic.max, min: requestedMin ?? automatic.min }

  if ((requestedMin !== undefined && requestedMax !== undefined) || !(merged.max > merged.min)) return merged

  const nice = getLumenChartNiceDomain(merged, count)

  return { max: requestedMax ?? nice.max, min: requestedMin ?? nice.min }
}

/** {@link resolveLumenChartAxisDomain} without requested bounds. */
export const getLumenChartAxisDomain = (
  values: readonly (number | null)[],
  includeZero = true,
  count = defaultChartTickCount
): LumenChartDomain => resolveLumenChartAxisDomain(values, undefined, includeZero, count)

const isValidChartTickSpan = (first: number, last: number, stepCount: number, safeCount: number): boolean =>
  Number.isFinite(first) &&
  Number.isFinite(last) &&
  Number.isFinite(stepCount) &&
  stepCount >= 1 &&
  stepCount <= safeCount * 4

const collectChartTicks = (
  first: number,
  last: number,
  step: number,
  stepCount: number,
  domain: LumenChartDomain
): number[] | undefined => {
  const precision = chartTickPrecision(first, last, step)
  const boundaryTolerance = step * 1e-9
  const ticks: number[] = []

  for (let index = 0; index <= stepCount; index += 1) {
    let tick = formatChartTickValue(first + index * step, step, precision)

    if (!Number.isFinite(tick)) return undefined

    // Formatting may remove decimal noise at a bound. Snap only a tiny fraction of one step;
    // magnitude-relative tolerance would put ticks outside narrow, large-offset domains.
    if (tick < domain.min && domain.min - tick <= boundaryTolerance) tick = domain.min
    if (tick > domain.max && tick - domain.max <= boundaryTolerance) tick = domain.max
    if (tick < domain.min || tick > domain.max) continue

    const previous = ticks.at(-1)

    if (previous !== undefined && tick <= previous) {
      return undefined
    }

    ticks.push(tick)
  }

  return ticks.length >= 2 ? ticks : undefined
}

/**
 * Ticks inside a domain on 1, 2, 2.5 or 5 × 10ⁿ steps. When both domain ends are multiples of a
 * suitable step, as they are for {@link getLumenChartNiceDomain}, the ends are ticks too.
 */
export const getLumenChartTicks = (domain: LumenChartDomain, count = defaultChartTickCount): number[] => {
  const safeCount = resolveChartTickCount(count)

  if (!isUsableChartDomain(domain)) return [domain.min, domain.max]

  const best = selectChartTickCandidate(domain.min, domain.max, safeCount - 1, 'inner')

  if (!best) return [domain.min, domain.max]

  const first = best.firstIndex * best.step
  const last = best.lastIndex * best.step

  if (!isValidChartTickSpan(first, last, best.intervals, safeCount)) {
    return [domain.min, domain.max]
  }

  return collectChartTicks(first, last, best.step, best.intervals, domain) ?? [domain.min, domain.max]
}

/** Characters of a tick label beyond which a value axis switches to compact notation. */
const defaultChartTickLabelLength = 5
/** A fixed default keeps server and client renders identical; pass a locale to localize ticks. */
const defaultChartTickLocale = 'en-US'

export interface LumenChartTickFormatOptions {
  /** A consumer formatter always wins, so units, currency, and percentages stay in their control. */
  formatValue?: ((value: number) => string) | undefined
  /** BCP 47 locale for grouping and decimal separators. Defaults to `en-US`. */
  locale?: string | readonly string[] | undefined
  /** Longest standard label, in characters, before the axis uses compact notation. Defaults to 5. */
  maximumLength?: number | undefined
}

const resolveChartTickLocales = (locale: LumenChartTickFormatOptions['locale']): string | string[] => {
  if (typeof locale === 'string') return locale

  if (locale === undefined) return defaultChartTickLocale

  const locales = Array.from(locale).filter(item => typeof item === 'string')

  return locales.length > 0 ? locales : defaultChartTickLocale
}

// Decoded options are untrusted: malformed or unsupported locales fall back to the default.
const createChartNumberFormat = (
  locale: LumenChartTickFormatOptions['locale'],
  options: Intl.NumberFormatOptions
): Intl.NumberFormat => {
  try {
    return new Intl.NumberFormat(resolveChartTickLocales(locale), options)
  } catch {
    return new Intl.NumberFormat(defaultChartTickLocale, options)
  }
}

// Linear scans instead of regular expressions keep untrusted numbers from causing backtracking.
const trimChartDigits = (digits: string, character: string, fromStart: boolean): string => {
  let start = 0
  let end = digits.length

  if (fromStart) while (start < end && digits[start] === character) start += 1
  else while (end > start && digits[end - 1] === character) end -= 1

  return digits.slice(start, end)
}

const chartTickMantissa = (value: number): { exponent: number; fraction: string; whole: string } => {
  const [mantissa = '', exponent = '0'] = Math.abs(value).toPrecision(15).split('e')
  const [whole = '', fraction = ''] = mantissa.split('.')

  return { exponent: Number(exponent), fraction: trimChartDigits(fraction, '0', false), whole }
}

const chartTickDecimals = (value: number): number => {
  if (!Number.isFinite(value) || value === 0) return 0

  const { exponent, fraction } = chartTickMantissa(value)

  return Math.max(0, Math.min(20, fraction.length - exponent))
}

const chartTickSignificantDigits = (value: number): number => {
  if (!Number.isFinite(value) || value === 0) return 1

  const { fraction, whole } = chartTickMantissa(value)
  const digits = trimChartDigits(trimChartDigits(`${whole}${fraction}`, '0', true), '0', false)

  return Math.max(1, Math.min(21, digits.length))
}

const longestChartLabel = (labels: readonly string[]): number =>
  labels.reduce((longest, label) => Math.max(longest, countLumenCharacters(label)), 0)

/** Narrows uncontrolled input to an array without widening a typed list to `any[]`. */
const isChartList = (value: unknown): value is readonly unknown[] => Array.isArray(value)

/**
 * Formats every tick on one value axis with the same rule. Labels use grouped standard notation
 * (`1,000`, `2.5`). When the longest standard label exceeds `maximumLength` characters (five by
 * default, so `15,000` or `1,250.5`), the whole axis switches to compact notation (`15K`, `1.25M`)
 * with just enough significant digits to keep every tick exact, but only if that is shorter and
 * keeps the labels distinct. A supplied `formatValue` is used unchanged.
 */
export const createLumenChartTickFormatter = (
  ticks: readonly number[],
  options: LumenChartTickFormatOptions = {}
): ((value: number) => string) => {
  if (options.formatValue) return options.formatValue

  const values = isChartList(ticks) ? ticks.filter(value => typeof value === 'number' && Number.isFinite(value)) : []
  const decimals = values.reduce((largest, value) => Math.max(largest, chartTickDecimals(value)), 0)
  const standard = createChartNumberFormat(options.locale, { maximumFractionDigits: decimals })
  const standardLabels = values.map(value => standard.format(value))
  const requestedLength = options.maximumLength

  const maximumLength =
    requestedLength !== undefined && Number.isFinite(requestedLength) && requestedLength >= 1
      ? requestedLength
      : defaultChartTickLabelLength

  const standardLength = longestChartLabel(standardLabels)

  if (standardLength <= maximumLength) return value => standard.format(value)

  const significantDigits = values.reduce((largest, value) => Math.max(largest, chartTickSignificantDigits(value)), 1)
  const compact = createChartNumberFormat(options.locale, {
    maximumSignificantDigits: significantDigits,
    notation: 'compact'
  })
  const compactLabels = values.map(value => compact.format(value))

  const compactIsUsable =
    longestChartLabel(compactLabels) < standardLength && new Set(compactLabels).size === new Set(standardLabels).size

  return compactIsUsable ? value => compact.format(value) : value => standard.format(value)
}

/** Formats a value axis's ticks with {@link createLumenChartTickFormatter}. */
export const formatLumenChartTicks = (
  ticks: readonly number[],
  options: LumenChartTickFormatOptions = {}
): string[] => {
  if (!isChartList(ticks)) return []

  const format = createLumenChartTickFormatter(ticks, options)

  return ticks.map(tick => format(tick))
}

const chartAxisLabelCharacterWidth = 7
const chartAxisLabelNarrowCharacterWidth = 4
const chartAxisLabelWideCharacterWidth = 11
const chartAxisLabelGap = 16
const maximumChartAxisPadding = 240

const chartAxisLabelNarrowCharacters = new Set([' ', '.', ',', ':', ';', '!', '|', "'", 'i', 'j', 'l', 'I'])

const chartAxisLabelWideCharacters = new Set(['M', 'W', '@', '%', '&', '#'])

const chartAxisCombiningCodePointRanges: (readonly [number, number])[] = [
  [0x0300, 0x036f],
  [0x1ab0, 0x1aff],
  [0x1dc0, 0x1dff],
  [0x20d0, 0x20ff],
  [0xfe00, 0xfe0f],
  [0xfe20, 0xfe2f],
  [0x1f3fb, 0x1f3ff]
]

const chartAxisWideCodePointRanges: (readonly [number, number])[] = [
  [0x1100, 0x115f],
  [0x2329, 0x232a],
  [0x2e80, 0xa4cf],
  [0xac00, 0xd7a3],
  [0xf900, 0xfaff],
  [0xfe10, 0xfe19],
  [0xfe30, 0xfe6f],
  [0xff00, 0xff60],
  [0xffe0, 0xffe6],
  [0x1f300, 0x1faff],
  [0x20000, 0x3fffd]
]

const isLumenChartCodePointInRanges = (codePoint: number, ranges: readonly (readonly [number, number])[]): boolean =>
  ranges.some(([start, end]) => codePoint >= start && codePoint <= end)

const isLumenChartCombiningCodePoint = (codePoint: number): boolean =>
  codePoint === 0x200d || isLumenChartCodePointInRanges(codePoint, chartAxisCombiningCodePointRanges)

const isLumenChartWideCodePoint = (codePoint: number): boolean =>
  isLumenChartCodePointInRanges(codePoint, chartAxisWideCodePointRanges)

const getLumenChartAxisCharacterWidth = (character: string): number => {
  const codePoint = character.codePointAt(0) ?? 0

  if (codePoint >= 0x0300 && isLumenChartCombiningCodePoint(codePoint)) return 0

  if (codePoint >= 0x1100 && isLumenChartWideCodePoint(codePoint)) return chartAxisLabelWideCharacterWidth

  if (chartAxisLabelWideCharacters.has(character)) return 10

  if (chartAxisLabelNarrowCharacters.has(character)) return chartAxisLabelNarrowCharacterWidth

  return chartAxisLabelCharacterWidth
}

const estimateLumenChartAxisLabelWidth = (label: string): number => {
  let width = 0

  for (const character of label) {
    width += getLumenChartAxisCharacterWidth(character)
  }

  return Math.max(label.length * chartAxisLabelCharacterWidth, width)
}

/**
 * Reserves enough SVG space for formatted value-axis labels when text measurement is unavailable
 * during server rendering. The estimate targets Lumen's 0.6875rem chart label style and stays
 * bounded so unusually verbose formatters cannot consume the complete plot. Web adapters pass
 * their maximum coordinate font size to reserve room before the SVG scales down.
 */
export const getLumenChartAxisPadding = (labels: readonly string[], minimum = 44, fontSize = 11): number => {
  const safeMinimum = Math.max(0, minimum)

  const widestLabelWidth = labels.reduce(
    (widest, label) => Math.max(widest, estimateLumenChartAxisLabelWidth(label)),
    0
  )

  const scale = Number.isFinite(fontSize) && fontSize > 0 ? fontSize / 11 : 1
  const estimated = widestLabelWidth * scale + chartAxisLabelGap

  return Math.min(maximumChartAxisPadding, Math.max(safeMinimum, estimated))
}

export interface LumenChartCategoryTick {
  index: number
  label: string
  /** Where to draw the label: its band or point, moved inward only to stay inside `bounds`. */
  position: number
  /** Labels are centred on `position`; the wider union remains for renderer compatibility. */
  textAnchor: 'end' | 'middle' | 'start'
}

export interface LumenChartCategoryTickOptions {
  /**
   * The extent labels may occupy, usually the SVG viewport. Labels are always centred on their
   * point or band and move inward only when they would cross these bounds. Omit to leave centred
   * labels unconstrained.
   */
  bounds?: Readonly<{ end: number; start: number }>
  end: number
  /** SVG label font size in user units; defaults to the regular 11px chart label. */
  fontSize?: number
  /**
   * Largest size the renderer may draw these labels at, such as the bigger labels of a compact
   * container. Only `bounds` placement uses it, so labels never overflow at any size while
   * culling still matches `fontSize`. Defaults to `fontSize`.
   */
  maximumFontSize?: number
  /** Smallest space between neighboring labels, in SVG units. Defaults to 8. */
  minimumGap?: number
  positions?: readonly number[]
  start: number
}

const defaultChartCategoryLabelGap = 8

interface LumenChartCategoryTickCandidate extends LumenChartCategoryTick {
  width: number
}

// Returns the fitted label with its estimated width so each label is measured once when it fits.
const fitLumenChartLabel = (label: string, maximumWidth: number): Readonly<{ label: string; width: number }> => {
  const labelWidth = estimateLumenChartAxisLabelWidth(label)

  if (labelWidth <= maximumWidth) return { label, width: labelWidth }

  const suffix = '…'
  let result = ''
  let width = estimateLumenChartAxisLabelWidth(suffix)

  for (const character of label) {
    width += Math.max(chartAxisLabelCharacterWidth, getLumenChartAxisCharacterWidth(character))

    if (width > maximumWidth) break

    result += character
  }

  const fitted = result + suffix

  return { label: fitted, width: estimateLumenChartAxisLabelWidth(fitted) }
}

const chartCategoryLabelsCollide = (
  previous: LumenChartCategoryTickCandidate,
  next: LumenChartCategoryTickCandidate,
  gap: number
): boolean => next.position - next.width / 2 < previous.position + previous.width / 2 + gap

// Keeps every `stride`-th label, then the final label in place of any stride labels it would hit.
const selectChartCategoryStride = (
  candidates: readonly LumenChartCategoryTickCandidate[],
  stride: number,
  gap: number
): LumenChartCategoryTickCandidate[] | undefined => {
  const selected: LumenChartCategoryTickCandidate[] = []

  for (let index = 0; index < candidates.length; index += stride) {
    const candidate = candidates[index]
    const previous = selected.at(-1)

    if (!candidate) break

    if (previous && chartCategoryLabelsCollide(previous, candidate, gap)) return undefined

    selected.push(candidate)
  }

  const last = candidates.at(-1)

  if (!last || selected.at(-1) === last) return selected

  let previous = selected.at(-1)

  while (selected.length > 1 && previous && chartCategoryLabelsCollide(previous, last, gap)) {
    selected.pop()

    previous = selected.at(-1)
  }

  if (previous && chartCategoryLabelsCollide(previous, last, gap)) return undefined

  selected.push(last)

  return selected
}

/**
 * Culls labels only when centred labels would actually collide. It keeps an even rhythm by
 * showing every n-th label with the smallest n that fits, and always keeps the first and last
 * labels when both fit. Each stride visits candidates.length / stride labels, so the search stays
 * O(n log n) for adversarially long axes.
 */
const selectLumenChartCategoryTicks = (
  candidates: readonly LumenChartCategoryTickCandidate[],
  gap: number
): LumenChartCategoryTickCandidate[] => {
  const first = candidates[0]

  if (!first) return []

  for (let stride = 1; stride < candidates.length; stride += 1) {
    const selected = selectChartCategoryStride(candidates, stride, gap)

    if (selected) return selected
  }

  return [first]
}

const resolveChartLabelBounds = (
  bounds: LumenChartCategoryTickOptions['bounds']
): Readonly<{ end: number; start: number }> | undefined => {
  if (bounds === undefined || typeof bounds !== 'object') return undefined

  const { end, start } = bounds

  return Number.isFinite(start) && Number.isFinite(end) && end > start ? { end, start } : undefined
}

const placeChartCategoryLabel = (
  position: number,
  width: number,
  bounds: Readonly<{ end: number; start: number }> | undefined
): number => {
  if (!bounds) return position

  const half = Math.min(width, bounds.end - bounds.start) / 2

  return Math.min(bounds.end - half, Math.max(bounds.start + half, position))
}

const resolveLumenChartTickPositions = (
  count: number,
  end: number,
  positions: readonly number[] | undefined,
  start: number
): readonly number[] => {
  const validPositions =
    positions?.length === count &&
    positions.every(
      (position, index) =>
        Number.isFinite(position) && position >= start && position <= end && position >= (positions[index - 1] ?? start)
    )

  if (validPositions) return positions

  return Array.from({ length: count }, (_, index) => start + (count === 1 ? 0.5 : index / (count - 1)) * (end - start))
}

const chartLabelFontScale = (fontSize = 11): number => (Number.isFinite(fontSize) && fontSize > 0 ? fontSize / 11 : 1)

/** Estimated rendered width of a chart label at `fontSize` SVG units (11 by default). */
export const estimateLumenChartLabelWidth = (label: string, fontSize = 11): number =>
  typeof label === 'string' ? estimateLumenChartAxisLabelWidth(label) * chartLabelFontScale(fontSize) : 0

/**
 * Selects readable axis labels without changing or downsampling the underlying chart data. Every
 * label is centred on its point or band; renderers should give edge points a small plot inset (or
 * pass `bounds`) rather than shifting labels away from the data they describe.
 */
export const getLumenChartCategoryTicks = (
  labels: readonly string[],
  {
    bounds,
    end,
    fontSize,
    maximumFontSize,
    minimumGap = defaultChartCategoryLabelGap,
    positions,
    start
  }: LumenChartCategoryTickOptions
): LumenChartCategoryTick[] => {
  if (labels.length === 0 || !Number.isFinite(start) || !Number.isFinite(end) || end < start) return []

  const fontScale = chartLabelFontScale(fontSize)
  const placementScale = Math.max(fontScale, chartLabelFontScale(maximumFontSize ?? fontSize))
  const gap = Number.isFinite(minimumGap) ? Math.max(0, minimumGap) : defaultChartCategoryLabelGap
  const labelBounds = resolveChartLabelBounds(bounds)
  const resolvedPositions = resolveLumenChartTickPositions(labels.length, end, positions, start)
  const span = (resolvedPositions.at(-1) ?? end) - (resolvedPositions[0] ?? start)
  const axisWidth = Math.max(0, labels.length === 1 ? end - start : (span - gap) / 2)
  const maximumWidth = labelBounds ? Math.min(axisWidth, labelBounds.end - labelBounds.start) : axisWidth

  const candidates = labels.map((label, index): LumenChartCategoryTickCandidate => {
    const fitted = fitLumenChartLabel(label, maximumWidth / fontScale)
    const width = fitted.width * fontScale

    return {
      index,
      label: fitted.label,
      position: placeChartCategoryLabel(
        resolvedPositions[index] ?? start,
        (width / fontScale) * placementScale,
        labelBounds
      ),
      textAnchor: 'middle',
      width
    }
  })

  return selectLumenChartCategoryTicks(candidates, gap).map(({ index, label, position, textAnchor }) => ({
    index,
    label,
    position,
    textAnchor
  }))
}

/** Axis labels prefer xLabel; detail labels prefer an explicitly supplied full formatter. */
export const getLumenChartCategoryLabel = (
  series: readonly LumenChartSeries[],
  category: number | string,
  formatCategory?: (category: number | string) => string,
  context: 'axis' | 'detail' = 'axis'
): string => {
  if (context === 'detail' && formatCategory) return formatCategory(category)

  for (const item of series) {
    const label = item.data.find(datum => datum.x === category)?.xLabel

    if (label !== undefined) return label
  }

  return formatCategory?.(category) ?? String(category)
}

export const resolveLumenChartTone = (tone: LumenChartTone | undefined, index = 0): LumenChartTone =>
  tone ?? lumenChartTones[index % 8] ?? 'series-1'

export const getLumenChartToneClassName = (tone: LumenChartTone | undefined, index = 0): string =>
  lumenChartToneClassNames[resolveLumenChartTone(tone, index)]

export const getLumenPieChartVariantClassName = (variant: LumenPieChartVariant): string =>
  lumenPieChartVariantClassNames[variant]

interface LumenPolarPoint {
  x: number
  y: number
}

const polarPoint = (center: number, radius: number, angle: number): LumenPolarPoint => {
  const radians = (angle * Math.PI) / 180

  return {
    x: center + Math.cos(radians) * radius,
    y: center + Math.sin(radians) * radius
  }
}

const formatPieCoordinate = (value: number): string => value.toFixed(3)

const pieArc = (radius: number, largeArc: boolean, sweep: 0 | 1, point: LumenPolarPoint): string =>
  [
    'A',
    formatPieCoordinate(radius),
    formatPieCoordinate(radius),
    0,
    largeArc ? 1 : 0,
    sweep,
    formatPieCoordinate(point.x),
    formatPieCoordinate(point.y)
  ].join(' ')

const fullPiePath = (center: number, outerRadius: number, innerRadius: number): string => {
  const topOuter = polarPoint(center, outerRadius, -90)
  const bottomOuter = polarPoint(center, outerRadius, 90)

  const outer = [
    `M ${formatPieCoordinate(topOuter.x)} ${formatPieCoordinate(topOuter.y)}`,
    pieArc(outerRadius, true, 1, bottomOuter),
    pieArc(outerRadius, true, 1, topOuter),
    'Z'
  ]

  if (innerRadius === 0) return outer.join(' ')

  const topInner = polarPoint(center, innerRadius, -90)
  const bottomInner = polarPoint(center, innerRadius, 90)

  return [
    ...outer,
    `M ${formatPieCoordinate(topInner.x)} ${formatPieCoordinate(topInner.y)}`,
    pieArc(innerRadius, true, 0, bottomInner),
    pieArc(innerRadius, true, 0, topInner),
    'Z'
  ].join(' ')
}

const pieSlicePath = (
  center: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
): string => {
  if (endAngle - startAngle >= 359.999) {
    return fullPiePath(center, outerRadius, innerRadius)
  }

  const outerStart = polarPoint(center, outerRadius, startAngle)
  const outerEnd = polarPoint(center, outerRadius, endAngle)
  const largeArc = endAngle - startAngle > 180

  if (innerRadius === 0) {
    return [
      `M ${formatPieCoordinate(center)} ${formatPieCoordinate(center)}`,
      `L ${formatPieCoordinate(outerStart.x)} ${formatPieCoordinate(outerStart.y)}`,
      pieArc(outerRadius, largeArc, 1, outerEnd),
      'Z'
    ].join(' ')
  }

  const innerStart = polarPoint(center, innerRadius, startAngle)
  const innerEnd = polarPoint(center, innerRadius, endAngle)

  return [
    `M ${formatPieCoordinate(outerStart.x)} ${formatPieCoordinate(outerStart.y)}`,
    pieArc(outerRadius, largeArc, 1, outerEnd),
    `L ${formatPieCoordinate(innerEnd.x)} ${formatPieCoordinate(innerEnd.y)}`,
    pieArc(innerRadius, largeArc, 0, innerStart),
    'Z'
  ].join(' ')
}

export const createLumenPieGeometry = (
  data: readonly LumenChartDatum[],
  options: LumenPieGeometryOptions = {}
): LumenPieGeometry => {
  const size = Math.max(1, options.size ?? 320)
  const padding = Math.max(0, options.padding ?? 12)
  const center = size / 2
  const outerRadius = Math.max(0, center - padding)
  const innerRadius = options.variant === 'pie' ? 0 : outerRadius * 0.58

  const available = data.filter(
    (datum): datum is LumenChartDatum & { y: number } => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0
  )

  const total = available.reduce((sum, datum) => sum + datum.y, 0)
  let angle = -90

  const slices = available.map((datum, index) => {
    const percentage = total === 0 ? 0 : datum.y / total
    const startAngle = angle

    const endAngle = index === available.length - 1 ? 270 : startAngle + percentage * 360

    angle = endAngle

    return {
      label: datum.label ?? datum.xLabel ?? String(datum.x),
      path: pieSlicePath(center, outerRadius, innerRadius, startAngle, endAngle),
      percentage,
      tone: resolveLumenChartTone(datum.tone, index),
      value: datum.y,
      x: datum.x
    }
  })

  return {
    center,
    innerRadius,
    outerRadius,
    size,
    slices,
    total
  }
}

export const getLumenChartNumericX = (
  value: number | string,
  scale: Exclude<LumenChartScaleType, 'categorical'>
): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null

  if (scale === 'linear') {
    if (!value.trim()) return null

    const numeric = Number(value)

    return Number.isFinite(numeric) ? numeric : null
  }

  const timestamp = Date.parse(value)

  return Number.isFinite(timestamp) ? timestamp : null
}

const getLumenChartXDomain = (
  data: readonly LumenChartDatum[],
  scale: Exclude<LumenChartScaleType, 'categorical'>,
  requested: Partial<LumenChartDomain> | undefined
): LumenChartDomain => {
  const calculated = getLumenChartDomain(
    data.map(datum => getLumenChartNumericX(datum.x, scale)),
    false
  )

  return {
    max: requested?.max ?? calculated.max,
    min: requested?.min ?? calculated.min
  }
}

const getLumenLineXCoordinate = (
  datum: LumenChartDatum,
  index: number,
  dataLength: number,
  paddingLeft: number,
  drawableWidth: number,
  xScale: LumenChartScaleType,
  xDomain: LumenChartDomain | undefined
): number | null => {
  if (xScale === 'categorical') {
    const denominator = Math.max(1, dataLength - 1)

    return paddingLeft + (dataLength === 1 ? 0.5 : index / denominator) * drawableWidth
  }

  const numericX = getLumenChartNumericX(datum.x, xScale)

  if (numericX === null || xDomain === undefined) return null

  return scaleLumenChartValue(numericX, xDomain, paddingLeft, paddingLeft + drawableWidth)
}

const isAvailableLumenChartY = (value: number | null): value is number => value !== null && Number.isFinite(value)

const splitGeometrySegments = (
  data: readonly LumenChartDatum[],
  domain: LumenChartDomain,
  width: number,
  height: number,
  paddingBottom: number,
  paddingLeft: number,
  paddingRight: number,
  paddingTop: number,
  xScale: LumenChartScaleType,
  xDomain: LumenChartDomain | undefined
): LumenChartGeometryPoint[][] => {
  const drawableWidth = Math.max(0, width - paddingLeft - paddingRight)
  const drawableHeight = Math.max(0, height - paddingTop - paddingBottom)
  const segments: LumenChartGeometryPoint[][] = []
  let current: LumenChartGeometryPoint[] = []

  for (const [index, datum] of data.entries()) {
    const xCoordinate = getLumenLineXCoordinate(datum, index, data.length, paddingLeft, drawableWidth, xScale, xDomain)

    if (!isAvailableLumenChartY(datum.y) || xCoordinate === null) {
      if (current.length > 0) segments.push(current)

      current = []

      continue
    }

    current.push({
      ...datum,
      xCoordinate,
      yCoordinate: scaleLumenChartValue(datum.y, domain, paddingTop + drawableHeight, paddingTop)
    })
  }

  if (current.length > 0) segments.push(current)

  return segments
}

const segmentPath = (points: readonly LumenChartGeometryPoint[]): string =>
  points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.xCoordinate.toFixed(3)} ${point.yCoordinate.toFixed(3)}`)
    .join(' ')

const lumenLineAreaPath = (points: readonly LumenChartGeometryPoint[], baseline: number): string => {
  const first = points[0]
  const last = points[points.length - 1]

  if (!first || !last) return ''

  return [
    segmentPath(points),
    'L',
    last.xCoordinate.toFixed(3),
    baseline.toFixed(3),
    'L',
    first.xCoordinate.toFixed(3),
    baseline.toFixed(3),
    'Z'
  ].join(' ')
}

const resolveLumenLinePadding = (value: number | undefined, fallback: number): number => value ?? fallback

/** Insets stay non-negative and never consume more than half of the plot width. */
const resolveLumenChartInset = (inset: number | undefined, plotWidth: number): number =>
  inset !== undefined && Number.isFinite(inset) && inset > 0 ? Math.min(inset, Math.max(0, plotWidth) / 4) : 0

export const createLumenLineGeometry = (
  data: readonly LumenChartDatum[],
  options: LumenLineGeometryOptions = {}
): LumenLineGeometry => {
  const {
    domain: requestedDomain,
    height = defaultChartSize,
    includeZero = false,
    inset: requestedInset,
    padding = defaultChartPadding,
    paddingBottom: requestedPaddingBottom,
    paddingLeft: requestedPaddingLeft,
    paddingRight: requestedPaddingRight,
    paddingTop: requestedPaddingTop,
    width = defaultChartSize,
    xDomain: requestedXDomain,
    xScale = 'categorical'
  } = options

  const paddingBottom = resolveLumenLinePadding(requestedPaddingBottom, padding)
  const paddingTop = resolveLumenLinePadding(requestedPaddingTop, padding)
  const plotLeft = resolveLumenLinePadding(requestedPaddingLeft, padding)
  const plotRight = resolveLumenLinePadding(requestedPaddingRight, padding)
  const inset = resolveLumenChartInset(requestedInset, width - plotLeft - plotRight)
  const paddingLeft = plotLeft + inset
  const paddingRight = plotRight + inset

  const domainValues =
    xScale === 'categorical'
      ? data.map(datum => datum.y)
      : data.filter(datum => getLumenChartNumericX(datum.x, xScale) !== null).map(datum => datum.y)

  const domain = resolveLumenChartDomain(domainValues, requestedDomain, includeZero)

  const xDomain = xScale === 'categorical' ? undefined : getLumenChartXDomain(data, xScale, requestedXDomain)

  const segments = splitGeometrySegments(
    data,
    domain,
    width,
    height,
    paddingBottom,
    paddingLeft,
    paddingRight,
    paddingTop,
    xScale,
    xDomain
  )

  const baseline = scaleLumenChartValue(
    Math.max(domain.min, Math.min(domain.max, 0)),
    domain,
    height - paddingBottom,
    paddingTop
  )

  return {
    areaPaths: segments.map(points => lumenLineAreaPath(points, baseline)).filter(Boolean),
    domain,
    path: segments.map(segmentPath).join(' '),
    points: segments.flat(),
    ...(xDomain === undefined ? {} : { xDomain })
  }
}

export const getLumenChartValueRatio = (value: number, domain: LumenChartDomain): number => {
  const ratio = scaleLumenChartValue(value, domain, 0, 1)

  return Math.max(0, Math.min(1, ratio))
}

export const getLumenChartCategories = (series: readonly LumenChartSeries[]): (number | string)[] => {
  const categories = new Map<string, number | string>()

  for (const item of series) {
    for (const datum of item.data) {
      const key = `${typeof datum.x}:${String(datum.x)}`

      if (!categories.has(key)) categories.set(key, datum.x)
    }
  }

  return [...categories.values()]
}

const lumenChartCategoryKey = (category: number | string): string => `${typeof category}:${String(category)}`

const indexLumenChartSeries = (series: LumenChartSeries): ReadonlyMap<string, LumenChartDatum> =>
  new Map(series.data.map(datum => [lumenChartCategoryKey(datum.x), datum]))

export const alignLumenChartSeries = (
  series: LumenChartSeries,
  categories: readonly (number | string)[]
): LumenChartSeries => {
  const indexed = indexLumenChartSeries(series)

  return {
    ...series,
    data: categories.map(
      category =>
        indexed.get(lumenChartCategoryKey(category)) ?? {
          x: category,
          y: null
        }
    )
  }
}

const getDatumValue = (series: ReadonlyMap<string, LumenChartDatum>, category: number | string): number => {
  const value = series.get(lumenChartCategoryKey(category))?.y

  return value !== null && value !== undefined && Number.isFinite(value) ? value : 0
}

const getStackedTotals = (series: readonly LumenChartSeries[], categories: readonly (number | string)[]): number[] => {
  const indexedSeries = series.map(indexLumenChartSeries)

  const totals = categories.flatMap(category => {
    let positive = 0
    let negative = 0

    for (const item of indexedSeries) {
      const value = getDatumValue(item, category)

      if (value >= 0) positive += value
      else negative += value
    }

    return [negative, positive]
  })

  return totals
}

const getBarStartValue = (
  layout: LumenBarChartLayout,
  value: number,
  positiveOffset: number,
  negativeOffset: number
): number => {
  if (layout !== 'stacked') return 0

  return value >= 0 ? positiveOffset : negativeOffset
}

export const createLumenBarGeometry = (
  series: readonly LumenChartSeries[],
  options: LumenBarGeometryOptions = {}
): LumenBarGeometry => {
  const width = options.width ?? 640
  const height = options.height ?? 320
  const orientation = options.orientation ?? 'vertical'
  const layout = options.layout ?? 'grouped'
  const categories = getLumenChartCategories(series)
  const indexedSeries = series.map(indexLumenChartSeries)
  const values =
    layout === 'stacked'
      ? getStackedTotals(series, categories)
      : indexedSeries.flatMap(item => [...item.values()].map(datum => datum.y))

  const domain = resolveLumenChartAxisDomain(values, options.domain)
  const ticks = getLumenChartTicks(domain)
  const tickLabels = formatLumenChartTicks(ticks, { formatValue: options.formatValue, locale: options.locale })

  const margin =
    orientation === 'horizontal'
      ? {
          bottom: 24,
          left: Math.max(
            64,
            Math.min(
              240,
              options.categoryWidth ??
                getLumenChartAxisPadding(
                  categories.map(category => getLumenChartCategoryLabel(series, category, options.formatCategory)),
                  112
                )
            )
          ),
          right: 20,
          top: 16
        }
      : {
          bottom: 52,
          left: Math.min(width - 56, getLumenChartAxisPadding(tickLabels, 52, options.axisFontSize)),
          right: 16,
          top: 16
        }

  const plotWidth = Math.max(1, width - margin.left - margin.right)
  const plotHeight = Math.max(1, height - margin.top - margin.bottom)

  const categorySize = (orientation === 'horizontal' ? plotHeight : plotWidth) / Math.max(1, categories.length)

  const categoryGap = Math.min(16, categorySize * 0.24)
  const usableCategorySize = Math.max(1, categorySize - categoryGap)
  const seriesSize = usableCategorySize / Math.max(1, series.length)
  const marks: LumenBarGeometryMark[] = []
  const categoryPositions: LumenBarGeometryCategory[] = []

  for (const [categoryIndex, category] of categories.entries()) {
    const categoryStart =
      (orientation === 'horizontal' ? margin.top : margin.left) + categoryIndex * categorySize + categoryGap / 2

    let positiveOffset = 0
    let negativeOffset = 0

    categoryPositions.push({
      category,
      label: getLumenChartCategoryLabel(series, category, options.formatCategory),
      x: orientation === 'horizontal' ? margin.left - 8 : categoryStart + usableCategorySize / 2,
      y: orientation === 'horizontal' ? categoryStart + usableCategorySize / 2 : height - 20
    })

    for (const [seriesIndex, item] of series.entries()) {
      const indexed = indexedSeries[seriesIndex]

      if (!indexed) continue

      const value = indexed.get(lumenChartCategoryKey(category))?.y

      if (value === null || value === undefined || !Number.isFinite(value)) continue

      const tone = resolveLumenChartTone(item.tone, seriesIndex)

      if (orientation === 'horizontal') {
        const startValue = getBarStartValue(layout, value, positiveOffset, negativeOffset)

        const endValue = startValue + value

        const start = scaleLumenChartValue(startValue, domain, margin.left, margin.left + plotWidth)

        const end = scaleLumenChartValue(endValue, domain, margin.left, margin.left + plotWidth)

        marks.push({
          category,
          height: layout === 'stacked' ? usableCategorySize : Math.max(1, seriesSize - 2),
          seriesId: item.id,
          seriesLabel: item.label,
          tone,
          value,
          width: Math.abs(end - start),
          x: Math.min(start, end),
          y: categoryStart + (layout === 'stacked' ? 0 : seriesIndex * seriesSize + 1)
        })
      } else {
        const startValue = getBarStartValue(layout, value, positiveOffset, negativeOffset)

        const endValue = startValue + value

        const start = scaleLumenChartValue(startValue, domain, margin.top + plotHeight, margin.top)

        const end = scaleLumenChartValue(endValue, domain, margin.top + plotHeight, margin.top)

        marks.push({
          category,
          height: Math.abs(end - start),
          seriesId: item.id,
          seriesLabel: item.label,
          tone,
          value,
          width: layout === 'stacked' ? usableCategorySize : Math.max(1, seriesSize - 2),
          x: categoryStart + (layout === 'stacked' ? 0 : seriesIndex * seriesSize + 1),
          y: Math.min(start, end)
        })
      }

      if (layout === 'stacked') {
        if (value >= 0) positiveOffset += value
        else negativeOffset += value
      }
    }
  }

  return {
    categories: categoryPositions,
    domain,
    height,
    margin,
    marks,
    tickLabels,
    ticks,
    width
  }
}

export const summarizeLumenChart = (series: readonly LumenChartSeries[]): LumenChartSummary => {
  let availablePointCount = 0
  let maximum = Number.NEGATIVE_INFINITY
  let minimum = Number.POSITIVE_INFINITY
  let missingPointCount = 0

  for (const item of series) {
    for (const datum of item.data) {
      if (datum.y === null || !Number.isFinite(datum.y)) {
        missingPointCount += 1

        continue
      }

      availablePointCount += 1

      maximum = Math.max(maximum, datum.y)

      minimum = Math.min(minimum, datum.y)
    }
  }

  return {
    availablePointCount,
    maximum: Number.isFinite(maximum) ? maximum : null,
    minimum: Number.isFinite(minimum) ? minimum : null,
    missingPointCount,
    seriesCount: series.length
  }
}

export const formatLumenChartSummary = (
  series: readonly LumenChartSeries[],
  formatValue: (value: number) => string = String,
  labels?: Partial<LumenChartLabels>
): string => {
  const summary = summarizeLumenChart(series)
  const resolvedLabels = resolveLumenChartLabels(labels)

  return resolvedLabels.formatSummary(summary, formatValue)
}

interface LumenChartDatumValidationContext {
  categories: Set<string>
  datumIds: Set<string>
  issues: LumenChartValidationIssue[]
  path: string
  previousX: number
  xScale: LumenChartScaleType
}

const validateLumenChartDatumId = (datum: LumenChartDatum, context: LumenChartDatumValidationContext): void => {
  if (datum.id === undefined) return

  if (context.datumIds.has(datum.id)) {
    context.issues.push({
      code: 'duplicate-datum-id',
      message: `Datum id "${datum.id}" must be unique within its series.`,
      path: `${context.path}.id`
    })
  }

  context.datumIds.add(datum.id)
}

const validateLumenChartDatumNumbers = (datum: LumenChartDatum, context: LumenChartDatumValidationContext): void => {
  if (datum.y !== null && !Number.isFinite(datum.y)) {
    context.issues.push({
      code: 'invalid-y',
      message: 'Chart values must be finite numbers or null.',
      path: `${context.path}.y`
    })
  }

  if (datum.size === undefined || datum.size === null) return

  if (!Number.isFinite(datum.size) || datum.size < 0) {
    context.issues.push({
      code: 'invalid-size',
      message: 'Bubble sizes must be finite, non-negative numbers or null.',
      path: `${context.path}.size`
    })
  }
}

const validateLumenChartDatumX = (datum: LumenChartDatum, context: LumenChartDatumValidationContext): number => {
  if (context.xScale === 'categorical') {
    const key = lumenChartCategoryKey(datum.x)

    if (context.categories.has(key)) {
      context.issues.push({
        code: 'duplicate-category',
        message: 'Category x values must be unique within a series. Use xLabel for repeated display labels.',
        path: `${context.path}.x`
      })
    }

    context.categories.add(key)

    return context.previousX
  }

  const numericX = getLumenChartNumericX(datum.x, context.xScale)

  if (numericX === null) {
    context.issues.push({
      code: 'invalid-x',
      message: `The ${context.xScale} x-axis requires finite numbers or valid ISO dates.`,
      path: `${context.path}.x`
    })

    return context.previousX
  }

  if (numericX < context.previousX) {
    context.issues.push({
      code: 'unsorted-x',
      message: `The ${context.xScale} x-axis data must be sorted in ascending order.`,
      path: `${context.path}.x`
    })
  }

  return numericX
}

const validateLumenChartDatum = (datum: LumenChartDatum, context: LumenChartDatumValidationContext): number => {
  validateLumenChartDatumId(datum, context)

  validateLumenChartDatumNumbers(datum, context)

  return validateLumenChartDatumX(datum, context)
}

export const validateLumenChartSeries = (
  series: readonly LumenChartSeries[],
  xScale: LumenChartScaleType = 'categorical'
): LumenChartValidationIssue[] => {
  const issues: LumenChartValidationIssue[] = []
  const seriesIds = new Set<string>()

  for (const [seriesIndex, item] of series.entries()) {
    const seriesPath = `series[${seriesIndex}]`

    if (seriesIds.has(item.id)) {
      issues.push({
        code: 'duplicate-series-id',
        message: `Series id "${item.id}" must be unique.`,
        path: `${seriesPath}.id`
      })
    }

    seriesIds.add(item.id)

    const datumIds = new Set<string>()
    const categories = new Set<string>()
    let previousX = Number.NEGATIVE_INFINITY

    for (const [datumIndex, datum] of item.data.entries()) {
      previousX = validateLumenChartDatum(datum, {
        categories,
        datumIds,
        issues,
        path: `${seriesPath}.data[${datumIndex}]`,
        previousX,
        xScale
      })
    }
  }

  return issues
}

const selectLumenChartBucketDatum = (
  bucket: readonly LumenChartDatum[],
  first: LumenChartDatum,
  last: LumenChartDatum,
  expectedRatio: number
): LumenChartDatum | undefined => {
  const missing = bucket.find(datum => !isAvailableLumenChartY(datum.y))

  if (missing) return missing

  const expected =
    !isAvailableLumenChartY(first.y) || !isAvailableLumenChartY(last.y)
      ? 0
      : first.y + (last.y - first.y) * expectedRatio

  let selected = bucket[0]
  let largestDistance = Number.NEGATIVE_INFINITY

  for (const datum of bucket) {
    const distance = isAvailableLumenChartY(datum.y) ? Math.abs(datum.y - expected) : 0

    if (distance <= largestDistance) continue

    largestDistance = distance

    selected = datum
  }

  return selected
}

export const downsampleLumenChartData = (data: readonly LumenChartDatum[], threshold: number): LumenChartDatum[] => {
  const safeThreshold = Math.max(3, Math.floor(threshold))

  if (data.length <= safeThreshold) return [...data]

  const sampled: LumenChartDatum[] = []
  const first = data[0]
  const last = data[data.length - 1]

  if (!first || !last) return []

  sampled.push(first)

  const bucketSize = (data.length - 2) / (safeThreshold - 2)

  for (let bucketIndex = 0; bucketIndex < safeThreshold - 2; bucketIndex += 1) {
    const start = 1 + Math.floor(bucketIndex * bucketSize)
    const end = Math.min(data.length - 1, 1 + Math.floor((bucketIndex + 1) * bucketSize))
    const bucket = data.slice(start, Math.max(start + 1, end))
    const expectedRatio = (bucketIndex + 1) / (safeThreshold - 1)
    const selected = selectLumenChartBucketDatum(bucket, first, last, expectedRatio)

    if (selected) sampled.push(selected)
  }

  sampled.push(last)

  return sampled
}

export const appendLumenChartDatum = (
  series: LumenChartSeries,
  datum: LumenChartDatum,
  maximumPoints = 500
): LumenChartSeries => {
  const safeMaximum = Math.max(1, Math.floor(maximumPoints))
  const data = [...series.data, datum]

  return {
    ...series,
    data: data.slice(Math.max(0, data.length - safeMaximum))
  }
}

const getLumenScatterNumericX = (value: number | string, scale: LumenScatterScaleType): number | null => {
  const numeric = getLumenChartNumericX(value, scale === 'log' ? 'linear' : scale)

  return scale === 'log' && numeric !== null && numeric <= 0 ? null : numeric
}

const validScatterDomain = (domain: LumenChartDomain, scale: LumenScatterScaleType): boolean => {
  const finite = Number.isFinite(domain.min) && Number.isFinite(domain.max)

  return finite && domain.max > domain.min && (scale !== 'log' || domain.min > 0)
}

const getLumenScatterXDomain = (
  data: readonly LumenChartDatum[],
  scale: LumenScatterScaleType,
  requested: Partial<LumenChartDomain> | undefined
): LumenChartDomain => {
  const values = data.map(datum => getLumenScatterNumericX(datum.x, scale))

  const calculated =
    scale === 'log' && !values.some(value => value !== null) ? { min: 1, max: 10 } : getLumenChartDomain(values, false)

  const domain = { min: requested?.min ?? calculated.min, max: requested?.max ?? calculated.max }

  if (!validScatterDomain(domain, scale))
    throw new RangeError('Scatter x domain must be finite, ordered, and positive for log scales')

  return domain
}

export const scaleLumenScatterX = (
  value: number,
  domain: LumenChartDomain,
  rangeStart: number,
  rangeEnd: number,
  scale: LumenScatterScaleType = 'linear'
): number => {
  if (scale !== 'log') return scaleLumenChartValue(value, domain, rangeStart, rangeEnd)

  if (value <= 0 || !Number.isFinite(value)) return Number.NaN

  return scaleLumenChartValue(
    Math.log10(value),
    { min: Math.log10(domain.min), max: Math.log10(domain.max) },
    rangeStart,
    rangeEnd
  )
}

export const getLumenScatterXTicks = (domain: LumenChartDomain, scale: LumenScatterScaleType): number[] =>
  scale === 'log'
    ? getLumenChartTicks({ min: Math.log10(domain.min), max: Math.log10(domain.max) }).map(value => 10 ** value)
    : getLumenChartTicks(domain)

export interface LumenScatterReference {
  id: string
  label: string
  x?: number
  y?: number
  /** Supplying both ranges creates a reference region. */
  xEnd?: number
  yEnd?: number
}

export interface LumenScatterReferenceGeometry extends LumenScatterReference {
  x1: number
  x2: number
  y1: number
  y2: number
  region: boolean
}

const scatterReferenceCoordinate = (
  value: number | undefined,
  fallback: number,
  project: (value: number) => number
): number => {
  if (value === undefined) return fallback

  return project(value)
}

const isLumenScatterReference = (value: unknown): value is LumenScatterReference => {
  if (typeof value !== 'object' || value === null || !('id' in value) || !('label' in value)) return false

  if (typeof value.id !== 'string' || typeof value.label !== 'string') return false

  return ['x', 'y', 'xEnd', 'yEnd'].every(key => {
    const coordinate: unknown = Reflect.get(value, key)

    return coordinate === undefined || (typeof coordinate === 'number' && Number.isFinite(coordinate))
  })
}

const uniformLumenChartPlotFrame = (width: number, height: number, padding: number): LumenChartPlotFrame => ({
  bottom: height - padding,
  left: padding,
  right: width - padding,
  top: padding
})

const isLumenChartPlotFrame = (value: unknown): value is LumenChartPlotFrame =>
  typeof value === 'object' &&
  value !== null &&
  ['bottom', 'left', 'right', 'top'].every(key => {
    const coordinate: unknown = Reflect.get(value, key)

    return typeof coordinate === 'number' && Number.isFinite(coordinate)
  })

/**
 * Projects references with the scatter geometry's own plot frame. Passing `padding` keeps the
 * earlier uniform-padding projection for geometry created with matching uniform padding.
 */
export const createLumenScatterReferences = (
  references: readonly LumenScatterReference[],
  geometry: LumenScatterGeometry,
  scale: LumenScatterScaleType = 'linear',
  padding?: number
): LumenScatterReferenceGeometry[] => {
  const result: LumenScatterReferenceGeometry[] = []

  if (!Array.isArray(references)) return result

  const frame =
    padding === undefined && isLumenChartPlotFrame(geometry.plot)
      ? geometry.plot
      : uniformLumenChartPlotFrame(geometry.width, geometry.height, padding ?? 44)

  const x = (value: number) => scaleLumenScatterX(value, geometry.xDomain, frame.left, frame.right, scale)
  const y = (value: number) => scaleLumenChartValue(value, geometry.domain, frame.bottom, frame.top)

  for (const reference of references) {
    if (!isLumenScatterReference(reference)) continue

    const region = reference.xEnd !== undefined && reference.yEnd !== undefined
    const x1 = scatterReferenceCoordinate(reference.x, frame.left, x)
    const y1 = scatterReferenceCoordinate(reference.y, frame.top, y)

    const x2 = scatterReferenceCoordinate(reference.xEnd, reference.x === undefined ? frame.right : x1, x)

    const y2 = scatterReferenceCoordinate(reference.yEnd, reference.y === undefined ? frame.bottom : y1, y)

    if ([x1, x2, y1, y2].every(Number.isFinite)) result.push({ ...reference, x1, x2, y1, y2, region })
  }

  return result
}

interface LumenScatterPointContext {
  domain: LumenChartDomain
  maximumRadius: number
  minimumRadius: number
  plot: LumenChartPlotFrame
  series: LumenChartSeries
  seriesIndex: number
  sizeDomain: LumenChartDomain
  xDomain: LumenChartDomain
  xScale: LumenScatterScaleType
}

interface ResolvedLumenScatterGeometryOptions {
  height: number
  maximumRadius: number
  minimumRadius: number
  plot: LumenChartPlotFrame
  requestedDomain: Partial<LumenChartDomain> | undefined
  requestedXDomain: Partial<LumenChartDomain> | undefined
  width: number
  xScale: LumenScatterScaleType
}

const resolveLumenScatterGeometryOptions = (
  options: LumenScatterGeometryOptions
): ResolvedLumenScatterGeometryOptions => {
  const height = options.height ?? 320
  const padding = options.padding ?? 44
  const width = options.width ?? 640

  return {
    height,
    maximumRadius: options.maximumRadius ?? 18,
    minimumRadius: options.minimumRadius ?? 4,
    plot: {
      bottom: height - resolveLumenLinePadding(options.paddingBottom, padding),
      left: resolveLumenLinePadding(options.paddingLeft, padding),
      right: width - resolveLumenLinePadding(options.paddingRight, padding),
      top: resolveLumenLinePadding(options.paddingTop, padding)
    },
    requestedDomain: options.domain,
    requestedXDomain: options.xDomain,
    width,
    xScale: options.xScale ?? 'linear'
  }
}

const createLumenScatterPoint = (
  datum: LumenChartDatum,
  context: LumenScatterPointContext
): LumenScatterGeometryPoint | null => {
  const numericX = getLumenScatterNumericX(datum.x, context.xScale)

  if (numericX === null || !isAvailableLumenChartY(datum.y)) return null

  const radius =
    datum.size === null || datum.size === undefined || !Number.isFinite(datum.size) || datum.size < 0
      ? context.minimumRadius
      : scaleLumenChartValue(datum.size, context.sizeDomain, context.minimumRadius, context.maximumRadius)

  return {
    ...datum,
    radius,
    seriesId: context.series.id,
    seriesLabel: context.series.label,
    tone: resolveLumenChartTone(datum.tone ?? context.series.tone, context.seriesIndex),
    xCoordinate: scaleLumenScatterX(numericX, context.xDomain, context.plot.left, context.plot.right, context.xScale),
    yCoordinate: scaleLumenChartValue(datum.y, context.domain, context.plot.bottom, context.plot.top)
  }
}

const finiteLumenScatterBound = (value: number, fallback: number, scale: LumenScatterScaleType): number =>
  Number.isFinite(value) && (scale !== 'log' || value > 0) ? value : fallback

// Automatic extents leave room for the complete bubble, including its stroke.
// Explicit bounds remain exact so consumers can intentionally crop a viewport.
const padLumenScatterDomain = (
  domain: LumenChartDomain,
  values: readonly number[],
  requested: Partial<LumenChartDomain> | undefined,
  extent: number,
  radius: number,
  scale: LumenScatterScaleType = 'linear'
): LumenChartDomain => {
  if (values.length === 0 || extent <= 0) return domain

  const project = (value: number) => (scale === 'log' ? Math.log10(value) : value)
  const fromScale = (value: number) => (scale === 'log' ? 10 ** value : value)
  const min = project(domain.min)
  const max = project(domain.max)
  const inset = Math.min(radius + 2, extent / 4)
  const extra = ((max - min) * inset) / (extent - 2 * inset)
  const projected = values.map(project)

  const bounds = projected.reduce(
    (result, value) => ({
      min: Math.min(result.min, value),
      max: Math.max(result.max, value)
    }),
    { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY }
  )

  const paddedMin = fromScale(Math.min(min, bounds.min - extra))
  const paddedMax = fromScale(Math.max(max, bounds.max + extra))

  return {
    min: requested?.min ?? finiteLumenScatterBound(paddedMin, domain.min, scale),
    max: requested?.max ?? finiteLumenScatterBound(paddedMax, domain.max, scale)
  }
}

// Linear extents end on nice ticks; log and time axes keep their padded data extents.
const niceLumenScatterDomain = (
  domain: LumenChartDomain,
  requested: Partial<LumenChartDomain> | undefined,
  scale: LumenScatterScaleType
): LumenChartDomain => {
  if (scale !== 'linear') return domain

  const nice = getLumenChartNiceDomain(domain)
  const requestedMin = requested?.min
  const requestedMax = requested?.max

  return {
    max: isFiniteChartBound(requestedMax) ? domain.max : nice.max,
    min: isFiniteChartBound(requestedMin) ? domain.min : nice.min
  }
}

export const createLumenScatterGeometry = (
  series: readonly LumenChartSeries[],
  options: LumenScatterGeometryOptions = {}
): LumenScatterGeometry => {
  const {
    height,
    maximumRadius: requestedMaximumRadius,
    minimumRadius: requestedMinimumRadius,
    plot,
    requestedDomain,
    requestedXDomain,
    width,
    xScale
  } = resolveLumenScatterGeometryOptions(options)

  const data = series.flatMap(item => item.data)

  const projectedData = data.filter(
    datum => getLumenScatterNumericX(datum.x, xScale) !== null && isAvailableLumenChartY(datum.y)
  )

  const calculatedDomain = resolveLumenChartDomain(
    projectedData.map(datum => datum.y),
    requestedDomain,
    false
  )

  if (!validScatterDomain(calculatedDomain, 'linear')) {
    throw new RangeError('Scatter y domain must be finite and increasing')
  }

  const calculatedXDomain = getLumenScatterXDomain(projectedData, xScale, requestedXDomain)

  const sizes = projectedData.map(datum =>
    datum.size !== undefined && datum.size !== null && datum.size >= 0 ? datum.size : null
  )

  const sizeDomain = getLumenChartDomain(sizes, false)
  const minimumRadius = Math.max(1, requestedMinimumRadius)
  const maximumRadius = Math.max(minimumRadius, requestedMaximumRadius)
  const yValues = projectedData.flatMap(datum => (datum.y === null ? [] : [datum.y]))

  const domain = niceLumenScatterDomain(
    padLumenScatterDomain(calculatedDomain, yValues, requestedDomain, plot.bottom - plot.top, maximumRadius),
    requestedDomain,
    'linear'
  )

  if (options.paddingLeft === undefined && options.axisFontSize !== undefined) {
    plot.left = Math.min(
      plot.right - 40,
      getLumenChartAxisPadding(
        formatLumenChartTicks(getLumenChartTicks(domain), options),
        plot.left,
        options.axisFontSize
      )
    )
  }

  const xDomain = niceLumenScatterDomain(
    padLumenScatterDomain(
      calculatedXDomain,
      projectedData.flatMap(datum => {
        const value = getLumenScatterNumericX(datum.x, xScale)

        return value === null ? [] : [value]
      }),
      requestedXDomain,
      plot.right - plot.left,
      maximumRadius,
      xScale
    ),
    requestedXDomain,
    xScale
  )

  const points: LumenScatterGeometryPoint[] = []

  for (const [seriesIndex, item] of series.entries()) {
    for (const datum of item.data) {
      const point = createLumenScatterPoint(datum, {
        domain,
        maximumRadius,
        minimumRadius,
        plot,
        series: item,
        seriesIndex,
        sizeDomain,
        xDomain,
        xScale
      })

      if (point) points.push(point)
    }
  }

  return { domain, height, plot, points, width, xDomain }
}

const uniqueLumenChartCategories = (values: readonly (number | string)[]): (number | string)[] => {
  const categories = new Map<string, number | string>()

  for (const value of values) categories.set(lumenChartCategoryKey(value), value)

  return [...categories.values()]
}

interface LumenHeatmapCellContext {
  cellHeight: number
  cellWidth: number
  domain: LumenChartDomain
  xIndexes: ReadonlyMap<string, number>
  yIndexes: ReadonlyMap<string, number>
}

const isHeatmapRecord = (value: unknown): value is Record<string, unknown> => {
  if (Array.isArray(value)) return false

  return typeof value === 'object' && value !== null
}

const isHeatmapCoordinate = (value: unknown): value is number | string =>
  typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))
const isOptionalHeatmapLabel = (value: unknown): boolean => value === undefined || typeof value === 'string'

const isHeatmapTone = (value: unknown): boolean => {
  if (value === undefined) return true

  return lumenChartTones.some(tone => tone === value)
}

const isHeatmapDatum = (datum: unknown): datum is LumenHeatmapDatum => {
  if (!isHeatmapRecord(datum)) return false

  return (
    isHeatmapCoordinate(datum.x) &&
    isHeatmapCoordinate(datum.y) &&
    // Non-finite measurements are missing cells; coordinates still require finite numbers.
    (datum.value === null || typeof datum.value === 'number') &&
    [datum.id, datum.label, datum.xLabel, datum.yLabel].every(isOptionalHeatmapLabel) &&
    isHeatmapTone(datum.tone)
  )
}

/** Reject the whole decoded collection before adapters read or format cell fields. */
export const normalizeLumenHeatmapData = (data: readonly unknown[]): LumenHeatmapDatum[] => {
  if (!Array.isArray(data)) return []

  const rows = Array.from(data)

  return rows.every(isHeatmapDatum) ? rows : []
}

const createLumenHeatmapCell = (
  datum: LumenHeatmapDatum,
  context: LumenHeatmapCellContext
): LumenHeatmapGeometryCell | null => {
  const xIndex = context.xIndexes.get(lumenChartCategoryKey(datum.x))
  const yIndex = context.yIndexes.get(lumenChartCategoryKey(datum.y))

  if (xIndex === undefined || yIndex === undefined) return null

  return {
    ...datum,
    height: context.cellHeight,
    ratio:
      datum.value === null || !Number.isFinite(datum.value) ? 0 : getLumenChartValueRatio(datum.value, context.domain),
    width: context.cellWidth,
    xCoordinate: xIndex * context.cellWidth,
    yCoordinate: yIndex * context.cellHeight
  }
}

export const createLumenHeatmapGeometry = (
  rawData: readonly unknown[],
  width = 640,
  height = 320
): LumenHeatmapGeometry => {
  const data = normalizeLumenHeatmapData(rawData)
  const xCategories = uniqueLumenChartCategories(data.map(datum => datum.x))
  const yCategories = uniqueLumenChartCategories(data.map(datum => datum.y))
  const domain = getLumenChartDomain(
    data.map(datum => datum.value),
    false
  )
  const cellWidth = width / Math.max(1, xCategories.length)
  const cellHeight = height / Math.max(1, yCategories.length)

  const xIndexes = new Map(xCategories.map((category, index) => [lumenChartCategoryKey(category), index]))

  const yIndexes = new Map(yCategories.map((category, index) => [lumenChartCategoryKey(category), index]))

  const cells = data.flatMap(datum => {
    const cell = createLumenHeatmapCell(datum, {
      cellHeight,
      cellWidth,
      domain,
      xIndexes,
      yIndexes
    })

    return cell ? [cell] : []
  })

  return { cells, domain, height, width, xCategories, yCategories }
}

const createLumenRangePoint = (
  datum: LumenRangeDatum,
  index: number,
  length: number,
  frame: LumenChartPlotFrame,
  domain: LumenChartDomain
): LumenRangeGeometryPoint | null => {
  if (datum.low === null || datum.high === null || !Number.isFinite(datum.low) || !Number.isFinite(datum.high))
    return null

  const denominator = Math.max(1, length - 1)

  const xCoordinate = frame.left + (length === 1 ? 0.5 : index / denominator) * (frame.right - frame.left)

  return {
    ...datum,
    highCoordinate: scaleLumenChartValue(datum.high, domain, frame.bottom, frame.top),
    lowCoordinate: scaleLumenChartValue(datum.low, domain, frame.bottom, frame.top),
    xCoordinate
  }
}

export interface LumenRangeGeometryOptions extends LumenLineGeometryOptions {
  /** Largest value-axis text size in SVG coordinates; omitted values retain explicit padding. */
  axisFontSize?: number
  formatValue?: (value: number) => string
  locale?: string | readonly string[]
}

/** Range charts inset their first and last intervals so edge strokes and labels stay centred. */
const defaultLumenRangeInset = 8

/**
 * Lays out low–high intervals. Automatic value bounds round outward to nice ticks; `plot` reports
 * the frame gridlines should span, and points sit `inset` units inside its left and right edges.
 */
export const createLumenRangeGeometry = (
  data: readonly LumenRangeDatum[],
  options: LumenRangeGeometryOptions = {}
): LumenRangeGeometry => {
  const {
    domain: requestedDomain,
    height = 320,
    includeZero = false,
    inset = defaultLumenRangeInset,
    padding = 44,
    width = 640
  } = options

  const values = data.flatMap(datum =>
    datum.low !== null && datum.high !== null && Number.isFinite(datum.low) && Number.isFinite(datum.high)
      ? [datum.low, datum.high]
      : []
  )

  const domain = resolveLumenChartAxisDomain(values, requestedDomain, includeZero)

  const right = width - resolveLumenLinePadding(options.paddingRight, padding)
  const plot: LumenChartPlotFrame = {
    bottom: height - resolveLumenLinePadding(options.paddingBottom, padding),
    left:
      options.paddingLeft === undefined && options.axisFontSize !== undefined
        ? Math.min(
            right - 40,
            getLumenChartAxisPadding(
              formatLumenChartTicks(getLumenChartTicks(domain), options),
              padding,
              options.axisFontSize
            )
          )
        : resolveLumenLinePadding(options.paddingLeft, padding),
    right,
    top: resolveLumenLinePadding(options.paddingTop, padding)
  }

  const pointInset = resolveLumenChartInset(inset, plot.right - plot.left)
  const pointFrame = { ...plot, left: plot.left + pointInset, right: plot.right - pointInset }

  const segments: LumenRangeGeometryPoint[][] = []
  let currentSegment: LumenRangeGeometryPoint[] = []

  for (const [index, datum] of data.entries()) {
    const point = createLumenRangePoint(datum, index, data.length, pointFrame, domain)

    if (!point) {
      if (currentSegment.length > 0) segments.push(currentSegment)

      currentSegment = []

      continue
    }

    currentSegment.push(point)
  }

  if (currentSegment.length > 0) segments.push(currentSegment)

  const areaPath = segments
    .map(segment => {
      const upper = segment.map(
        (point, index) =>
          `${index === 0 ? 'M' : 'L'} ${point.xCoordinate.toFixed(3)} ${point.highCoordinate.toFixed(3)}`
      )

      const lower = [...segment]
        .reverse()
        .map(point => `L ${point.xCoordinate.toFixed(3)} ${point.lowCoordinate.toFixed(3)}`)

      return [...upper, ...lower, 'Z'].join(' ')
    })
    .join(' ')

  return {
    areaPath,
    domain,
    plot,
    points: segments.flat(),
    ticks: getLumenChartTicks(domain)
  }
}

export { createLumenBulletGeometry, type LumenBulletOptions, type LumenBulletRange } from './bullet-chart.js'
export {
  createLumenHeatmapModel,
  createLumenHistogramGeometry,
  createLumenWaterfallGeometry,
  getLumenHeatmapColorMix,
  type LumenHeatmapOptions,
  type LumenHistogramBin,
  type LumenWaterfallDatum
} from './chart-models.js'
export {
  createLumenComparisonGeometry,
  type LumenComparisonDatum,
  type LumenComparisonOptions
} from './comparison-chart.js'
export * from './extended-charts.js'
