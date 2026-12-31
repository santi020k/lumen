import { type LumenChartTone, lumenChartTones, resolveLumenChartTone } from './charts.js'

/** Number of cells in a waffle chart: a ten by ten grid where each cell is one percent. */
export const lumenWaffleCellCount = 100

export interface LumenWaffleDatum {
  label: string
  value: number
  tone?: LumenChartTone
}

export interface LumenWaffleOptions {
  /** Whole the values are part of. Defaults to their sum; a larger total leaves unfilled cells. */
  total?: number
}

export interface LumenWaffleRow {
  label: string
  value: number
  tone: LumenChartTone
  /** Exact share of the total, from 0 to 1. */
  share: number
  /** Whole cells assigned with the largest remainder method. */
  cells: number
}

export interface LumenWaffleModel {
  valid: boolean
  empty: boolean
  total: number
  rows: readonly LumenWaffleRow[]
  /** Cells not assigned to any row because `total` exceeds the sum of the values. */
  unfilled: number
}

export interface LumenSlopeDatum {
  label: string
  before: number | null
  after: number | null
  tone?: LumenChartTone
}

export interface LumenSlopeDomain {
  min: number
  max: number
}

export interface LumenSlopeOptions {
  domain?: Partial<LumenSlopeDomain>
}

export interface LumenSlopeRow {
  label: string
  before: number | null
  after: number | null
  tone: LumenChartTone
  /** Vertical positions from 0 (top) to 1 (bottom) on the shared domain, or null without a value. */
  beforePosition: number | null
  afterPosition: number | null
  /** Difference `after - before`, or null when either value is missing. */
  change: number | null
}

export interface LumenSlopeModel {
  valid: boolean
  empty: boolean
  domain: LumenSlopeDomain
  rows: readonly LumenSlopeRow[]
}

export interface LumenDataLegendItem {
  label: string
  value: number | string | null
  tone?: LumenChartTone
  /** Draws an outlined swatch for a remainder or baseline entry instead of a tone color. */
  muted?: boolean
}

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

const isLabel = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

const isTone = (value: unknown): value is LumenChartTone =>
  typeof value === 'string' && lumenChartTones.some(tone => tone === value)

const readTone = (value: object): LumenChartTone | undefined => {
  const tone: unknown = Reflect.get(value, 'tone')
  return isTone(tone) ? tone : undefined
}

const hasLabel = (value: unknown): value is { label: string } =>
  typeof value === 'object' && value !== null && isLabel(Reflect.get(value, 'label'))

const isWaffleDatum = (value: unknown): value is LumenWaffleDatum => {
  if (!hasLabel(value)) return false
  const amount: unknown = Reflect.get(value, 'value')
  return isFiniteNumber(amount) && amount >= 0
}

/** Keeps legend entries that have a visible label; data from outside the type system may lack one. */
export const filterLumenDataLegendItems = (
  data: readonly LumenDataLegendItem[] | null | undefined
): LumenDataLegendItem[] => {
  if (!Array.isArray(data)) return []
  const entries: readonly unknown[] = data
  return entries.filter((entry): entry is LumenDataLegendItem => hasLabel(entry))
}

/**
 * Splits `count` whole units between `weights` with the largest remainder (Hamilton) method.
 * Ties go to the earlier weight, so the result is deterministic. Weights must be finite and
 * non-negative; when they sum to zero every share is zero.
 */
export const allocateLumenLargestRemainder = (weights: readonly number[], count: number): number[] => {
  const units = Math.max(0, Math.floor(count))
  let sum = 0
  for (const weight of weights) sum += weight
  if (!(sum > 0) || units === 0) return weights.map(() => 0)

  const exact = weights.map(weight => (weight / sum) * units)
  const shares = exact.map(value => Math.floor(value))
  let remaining = units
  for (const share of shares) remaining -= share

  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .filter(entry => (weights[entry.index] ?? 0) > 0)
    .sort((left, right) => right.remainder - left.remainder || left.index - right.index)

  for (let step = 0; remaining > 0 && step < order.length; step += 1, remaining -= 1) {
    const entry = order[step]
    if (entry) shares[entry.index] = (shares[entry.index] ?? 0) + 1
  }

  return shares
}

const emptyWaffle = (valid: boolean): LumenWaffleModel => ({
  valid,
  empty: valid,
  total: 0,
  rows: [],
  unfilled: lumenWaffleCellCount
})

export const createLumenWaffleModel = (
  data: readonly LumenWaffleDatum[] | null | undefined,
  options: LumenWaffleOptions = {}
): LumenWaffleModel => {
  if (!Array.isArray(data)) return emptyWaffle(data === undefined || data === null)
  if (data.length === 0) return emptyWaffle(true)

  let sum = 0
  const parts: LumenWaffleDatum[] = []
  const entries: readonly unknown[] = data
  for (const entry of entries) {
    if (!isWaffleDatum(entry)) return emptyWaffle(false)
    parts.push(entry)
    sum += entry.value
  }
  // Finite values can still overflow when added together.
  if (!isFiniteNumber(sum)) return emptyWaffle(false)

  const { total: requested } = options
  if (requested !== undefined && (!isFiniteNumber(requested) || requested <= 0)) return emptyWaffle(false)

  // Adding n values can drift by about n rounding steps of the largest magnitude, so a total that
  // differs from the sum by less than that is the same whole: 0.1 + 0.2 must fit a total of 0.3,
  // and a total a rounding step above the sum must not leave a phantom remainder.
  const tolerance = Number.EPSILON * Math.max(sum, requested ?? 0) * (parts.length + 1) * 2
  const close = requested !== undefined && Math.abs(requested - sum) <= tolerance
  if (requested !== undefined && !close && requested < sum) return emptyWaffle(false)

  const total = requested === undefined || close ? sum : requested
  if (!(total > 0)) return emptyWaffle(true)

  const weights = parts.map(datum => datum.value)
  // An unfilled remainder takes part in the allocation so the filled cells stay proportional.
  const rest = total - sum
  const cells = allocateLumenLargestRemainder(rest > 0 ? [...weights, rest] : weights, lumenWaffleCellCount)
  const rows = parts.map(
    (datum, index): LumenWaffleRow => ({
      label: datum.label,
      value: datum.value,
      tone: resolveLumenChartTone(readTone(datum), index),
      share: datum.value / total,
      cells: cells[index] ?? 0
    })
  )
  const filled = rows.reduce((count, row) => count + row.cells, 0)

  return { valid: true, empty: false, total, rows, unfilled: lumenWaffleCellCount - filled }
}

const slopeValue = (value: unknown): number | null | undefined => {
  if (value === null || value === undefined) return null
  return isFiniteNumber(value) ? value : undefined
}

const emptySlope = (valid: boolean): LumenSlopeModel => ({
  valid,
  empty: valid,
  domain: { min: 0, max: 1 },
  rows: []
})

/** Resolves one domain for both columns so before and after values are compared on the same scale. */
const resolveSlopeDomain = (
  values: readonly number[],
  domain: Partial<LumenSlopeDomain> | undefined
): LumenSlopeDomain | null => {
  const requestedMin = domain?.min
  const requestedMax = domain?.max
  if (requestedMin !== undefined && !isFiniteNumber(requestedMin)) return null
  if (requestedMax !== undefined && !isFiniteNumber(requestedMax)) return null

  let low = Number.POSITIVE_INFINITY
  let high = Number.NEGATIVE_INFINITY
  for (const value of values) {
    if (value < low) low = value
    if (value > high) high = value
  }
  const hasValues = values.length > 0
  if (!hasValues) {
    low = requestedMin ?? Math.min(0, requestedMax ?? 0)
    high = requestedMax ?? low + 1
  }

  let min = requestedMin ?? Math.min(low, requestedMax ?? low)
  let max = requestedMax ?? Math.max(high, min)
  if (requestedMin !== undefined && requestedMax !== undefined && requestedMin >= requestedMax) return null
  // A supplied domain must contain every value; clipping would misstate the comparison.
  if (hasValues && (low < min || high > max)) return null
  // Pad a flat domain away from the bound the caller fixed, so an explicit max stays the max.
  if (max === min) {
    const pad = Math.abs(min) || 1
    if (requestedMax === undefined) max = min + pad
    else min = max - pad
  }
  if (!Number.isFinite(max - min) || max <= min) return null

  return { min, max }
}

export const createLumenSlopeModel = (
  data: readonly LumenSlopeDatum[] | null | undefined,
  options: LumenSlopeOptions = {}
): LumenSlopeModel => {
  if (!Array.isArray(data)) return emptySlope(data === undefined || data === null)
  if (data.length === 0) return emptySlope(true)

  const values: number[] = []
  const parsed: { label: string; before: number | null; after: number | null; tone: LumenChartTone | undefined }[] = []
  const entries: readonly unknown[] = data
  for (const entry of entries) {
    if (!hasLabel(entry)) return emptySlope(false)
    const before = slopeValue(Reflect.get(entry, 'before'))
    const after = slopeValue(Reflect.get(entry, 'after'))
    if (before === undefined || after === undefined) return emptySlope(false)
    if (before !== null) values.push(before)
    if (after !== null) values.push(after)
    parsed.push({ label: entry.label, before, after, tone: readTone(entry) })
  }

  const domain = resolveSlopeDomain(values, options.domain)
  if (!domain) return emptySlope(false)

  const position = (value: number | null): number | null =>
    value === null ? null : 1 - (value - domain.min) / (domain.max - domain.min)

  const rows = parsed.map(
    (row, index): LumenSlopeRow => ({
      label: row.label,
      before: row.before,
      after: row.after,
      tone: resolveLumenChartTone(row.tone, index),
      beforePosition: position(row.before),
      afterPosition: position(row.after),
      change: row.before === null || row.after === null ? null : row.after - row.before
    })
  )

  return { valid: true, empty: values.length === 0, domain, rows }
}

/** CSS color for a chart tone, read from the shared chart and status tokens. */
export const getLumenSummaryToneColor = (tone: LumenChartTone | undefined, index = 0): string => {
  // Only known tones reach the inline style, so arbitrary strings cannot add CSS declarations.
  const resolved = resolveLumenChartTone(isTone(tone) ? tone : undefined, index)
  if (resolved.startsWith('series-')) return `hsl(var(--chart-${resolved}))`
  if (resolved === 'neutral') return 'hsl(var(--ink-soft))'
  return `hsl(var(--${resolved}))`
}

/** Formats a share from 0 to 1 as a whole or one-decimal percentage. */
export const formatLumenSummaryPercent = (share: number): string => {
  if (!Number.isFinite(share)) return ''
  const percent = Math.round(share * 1000) / 10
  return `${Number.isInteger(percent) ? percent.toFixed(0) : percent.toFixed(1)}%`
}

export * from './radar-treemap.js'
export { type RadialProps, radialReading } from './radial.js'
