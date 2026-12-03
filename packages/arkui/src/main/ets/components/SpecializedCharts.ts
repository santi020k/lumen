import {
  type LumenChartDomain,
  LumenChartLabels,
  type LumenChartModel,
  type LumenChartRow,
  LumenChartScale,
  type LumenChartTick,
  LumenChartTone,
  lumenChartCircle,
  lumenChartDomain,
  lumenChartPath,
  lumenChartRatio,
  lumenChartRect,
  lumenChartTone,
  lumenInvalidChart
} from './Charts'

export class LumenSpecializedChartLabels extends LumenChartLabels {
  value = 'Value'
  reference = 'Reference'
  target = 'Target'
  start = 'Start'
  end = 'End'
  count = 'Count'
  density = 'Count per unit'
  total = 'Total'
  delta = 'Change'
  low = 'Low'
  high = 'High'
  minimum = 'Lower whisker'
  firstQuartile = 'First quartile'
  median = 'Median'
  thirdQuartile = 'Third quartile'
  maximum = 'Upper whisker'
  outliers = 'Outliers'
  none = 'None'
  formatDate: (date: string) => string = (date: string): string => date
}

export enum LumenWaterfallKind {
  Delta,
  Total
}
export enum LumenHistogramFrequency {
  Count,
  Density
}
export enum LumenHeatmapColorScale {
  Sequential,
  Diverging
}
export interface LumenWaterfallDatum {
  id: string
  label: string
  value: number
  kind?: LumenWaterfallKind
  tone?: LumenChartTone
}
export interface LumenBulletRange {
  end: number
  label: string
  tone?: LumenChartTone
}
export interface LumenComparisonDatum {
  id: string
  label: string
  value: number | null
  reference?: number | null
  tone?: LumenChartTone
}
export interface LumenHistogramBin {
  start: number
  end: number
  count: number
  label?: string
}
export interface LumenRangeDatum {
  id: string
  x: string | number
  low: number | null
  high: number | null
  label?: string
}
export interface LumenHeatmapDatum {
  id: string
  column: string
  row: string
  value: number | null
  label?: string
}
export interface LumenCalendarHeatmapDatum {
  date: string
  value: number | null
}
export interface LumenFunnelDatum {
  id: string
  label: string
  value: number | null
  tone?: LumenChartTone
}
export interface LumenBoxPlotDatum {
  id: string
  label: string
  min: number | null
  q1: number | null
  median: number | null
  q3: number | null
  max: number | null
  outliers?: number[]
  tone?: LumenChartTone
}

const validText = (value: string): boolean => value.trim().length > 0
const measurement = (value: number | null): boolean => value === null || Number.isFinite(value)
const validTone = (tone: LumenChartTone | undefined): boolean =>
  tone === undefined ||
  (Number.isInteger(tone) && tone >= LumenChartTone.Series1 && tone <= LumenChartTone.DivergingPositive)
const identity = (id: string, label: string, ids: Set<string>): boolean => {
  if (!validText(id) || !validText(label) || ids.has(id)) return false
  ids.add(id)
  return true
}
const valueText = (value: number | null, labels: LumenChartLabels): string =>
  value === null ? labels.missing : labels.formatValue(value)
const xPosition = (value: number, domain: LumenChartDomain): number => 40 + 920 * lumenChartRatio(value, domain)
const yPosition = (value: number, domain: LumenChartDomain): number => 460 - 420 * lumenChartRatio(value, domain)
const modelFor = (domain: LumenChartDomain, rows: LumenChartRow[], empty: boolean): LumenChartModel => ({
  valid: true,
  empty,
  paths: [],
  rows,
  domain,
  xDomain: { min: 0, max: 1 }
})
const selectedIndices = (count: number, maximum = 5): number[] => {
  const result: number[] = []
  const sampleCount = Math.min(count, maximum)
  for (let index = 0; index < sampleCount; index++) {
    result.push(sampleCount === 1 ? 0 : Math.round((index * (count - 1)) / (sampleCount - 1)))
  }
  return result
}
const valueTicks = (domain: LumenChartDomain, labels: LumenChartLabels, vertical: boolean): LumenChartTick[] => {
  const ticks: LumenChartTick[] = []
  for (let index = 0; index <= 4; index++) {
    const ratio = index / 4
    // Weighted endpoints avoid overflowing max - min for finite opposite-sign extremes.
    const value = domain.min * (1 - ratio) + domain.max * ratio
    ticks.push({
      id: `value-${index}`,
      label: labels.formatValue(value),
      position: vertical ? (460 - 420 * ratio) / 500 : (40 + 920 * ratio) / 1000
    })
  }
  return ticks
}
const categoryTicks = (rows: LumenChartRow[], vertical: boolean): LumenChartTick[] =>
  selectedIndices(rows.length).map(index => ({
    id: `category-${index}`,
    label: rows[index]?.label ?? '',
    position: vertical
      ? (40 + (420 * (index + 0.5)) / rows.length) / 500
      : (40 + (920 * (index + 0.5)) / rows.length) / 1000
  }))

/** Every total is an explicit reset; one invalid or overflowing step invalidates the entire balance. */
export const lumenWaterfallChart = (
  data: LumenWaterfallDatum[],
  requested?: LumenChartDomain,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  const values: number[] = []
  const starts: number[] = []
  const ends: number[] = []
  const rows: LumenChartRow[] = []
  let balance = 0
  for (const datum of data) {
    if (
      !identity(datum.id, datum.label, ids) ||
      !Number.isFinite(datum.value) ||
      !validTone(datum.tone) ||
      (datum.kind !== undefined && datum.kind !== LumenWaterfallKind.Delta && datum.kind !== LumenWaterfallKind.Total)
    )
      return lumenInvalidChart()
    const total = datum.kind === LumenWaterfallKind.Total
    const start = total ? 0 : balance
    const end = total ? datum.value : balance + datum.value
    if (!Number.isFinite(end)) return lumenInvalidChart()
    starts.push(start)
    ends.push(end)
    values.push(start, end)
    rows.push({
      id: datum.id,
      label: datum.label,
      values: `${total ? labels.total : labels.delta}: ${labels.formatValue(datum.value)}; ${labels.start}: ${labels.formatValue(start)}; ${labels.end}: ${labels.formatValue(end)}`
    })
    balance = end
  }
  const domain = lumenChartDomain(values, true, requested)
  if (domain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, rows, data.length === 0)
  const band = 920 / Math.max(data.length, 1)
  model.xTicks = categoryTicks(rows, false)
  model.yTicks = valueTicks(domain, labels, true)
  model.paths.push(lumenChartPath('zero', `M40 ${yPosition(0, domain)}H960`, LumenChartTone.Neutral, false, 0.5, 1))
  for (let index = 0; index < data.length; index++) {
    const datum = data[index]
    const start = starts[index]
    const end = ends[index]
    if (datum === undefined || start === undefined || end === undefined) continue
    const left = 40 + band * (index + 0.15)
    const y1 = yPosition(start, domain)
    const y2 = yPosition(end, domain)
    let defaultTone = datum.value < 0 ? LumenChartTone.Danger : LumenChartTone.Success
    if (datum.kind === LumenWaterfallKind.Total) defaultTone = LumenChartTone.Series1
    const tone = datum.tone ?? defaultTone
    model.paths.push(
      lumenChartPath(
        `step:${datum.id}`,
        lumenChartRect(left, Math.min(y1, y2), band * 0.7, Math.abs(y2 - y1)),
        tone,
        true,
        1,
        y1 === y2 ? 2 : 0
      )
    )
    if (index + 1 < data.length)
      model.paths.push(
        lumenChartPath(
          `balance:${datum.id}`,
          `M${left + band * 0.7} ${y2}h${band * 0.3}`,
          LumenChartTone.Neutral,
          false,
          0.65,
          1
        )
      )
  }
  return model
}

/** Zero-inclusive actual-versus-target comparison; missing actual values never become zero measurements. */
export const lumenBulletChart = (
  value: number | null,
  target: number,
  ranges: LumenBulletRange[] = [],
  requested?: LumenChartDomain,
  tone: LumenChartTone = LumenChartTone.Series1,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  if (!measurement(value) || !Number.isFinite(target) || !validTone(tone)) return lumenInvalidChart()
  const ordered = ranges.slice().sort((a, b) => a.end - b.end)
  const values = [0, target]
  if (value !== null) values.push(value)
  for (const range of ordered) {
    if (!validText(range.label) || !Number.isFinite(range.end) || !validTone(range.tone)) return lumenInvalidChart()
    values.push(range.end)
  }
  const domain = lumenChartDomain(values, true, requested)
  if (domain === undefined) return lumenInvalidChart()
  const rows: LumenChartRow[] = [
    { id: 'actual', label: labels.value, values: valueText(value, labels) },
    { id: 'target', label: labels.target, values: labels.formatValue(target) }
  ]
  const model = modelFor(domain, rows, false)
  model.xDomain = domain
  model.xTicks = valueTicks(domain, labels, false)
  let previous = domain.min
  for (let index = 0; index < ordered.length; index++) {
    const range = ordered[index]
    if (range === undefined) continue
    if (range.end <= previous) return lumenInvalidChart()
    model.paths.push(
      lumenChartPath(
        `range-${index}`,
        lumenChartRect(
          xPosition(previous, domain),
          150,
          xPosition(range.end, domain) - xPosition(previous, domain),
          200
        ),
        range.tone ?? lumenChartTone(index),
        true,
        0.2,
        0
      )
    )
    rows.push({
      id: `range-${index}`,
      label: range.label,
      values: `${labels.start}: ${labels.formatValue(previous)}; ${labels.end}: ${labels.formatValue(range.end)}`
    })
    previous = range.end
  }
  const zero = xPosition(0, domain)
  model.paths.push(lumenChartPath('zero', `M${zero} 125V375`, LumenChartTone.Neutral, false, 0.6, 1))
  if (value !== null) {
    const actual = xPosition(value, domain)
    model.paths.push(
      lumenChartPath(
        'actual',
        lumenChartRect(Math.min(zero, actual), 215, Math.abs(actual - zero), 70),
        tone,
        true,
        1,
        value === 0 ? 3 : 0
      )
    )
  }
  model.paths.push(
    lumenChartPath('target', `M${xPosition(target, domain)} 180V320`, LumenChartTone.Neutral, false, 1, 5)
  )
  return model
}

/** Filled actual and outlined reference dots preserve each independently missing measurement. */
export const lumenComparisonChart = (
  data: LumenComparisonDatum[],
  paired = false,
  requested?: LumenChartDomain,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  const values: number[] = []
  const rows: LumenChartRow[] = []
  for (const datum of data) {
    if (
      !identity(datum.id, datum.label, ids) ||
      !measurement(datum.value) ||
      (datum.reference !== undefined && !measurement(datum.reference)) ||
      !validTone(datum.tone)
    )
      return lumenInvalidChart()
    if (datum.value !== null) values.push(datum.value)
    if (paired && datum.reference !== undefined && datum.reference !== null) values.push(datum.reference)
    rows.push({
      id: datum.id,
      label: datum.label,
      values: `${labels.value}: ${valueText(datum.value, labels)}${paired ? `; ${labels.reference}: ${valueText(datum.reference ?? null, labels)}` : ''}`
    })
  }
  const domain = lumenChartDomain(values, true, requested)
  if (domain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, rows, values.length === 0)
  model.xDomain = domain
  model.xTicks = valueTicks(domain, labels, false)
  model.yTicks = categoryTicks(rows, true)
  model.paths.push(lumenChartPath('zero', `M${xPosition(0, domain)} 40V460`, LumenChartTone.Neutral, false, 0.4, 1))
  for (let index = 0; index < data.length; index++) {
    const datum = data[index]
    if (datum === undefined) continue
    const y = 40 + (420 * (index + 0.5)) / data.length
    const tone = datum.tone ?? lumenChartTone(index)
    const reference = paired ? (datum.reference ?? null) : 0
    if (datum.value !== null && reference !== null)
      model.paths.push(
        lumenChartPath(
          `stem:${datum.id}`,
          `M${xPosition(reference, domain)} ${y}H${xPosition(datum.value, domain)}`,
          tone,
          false,
          0.7,
          4
        )
      )
    if (paired && reference !== null)
      model.paths.push(
        lumenChartPath(`reference:${datum.id}`, lumenChartCircle(xPosition(reference, domain), y, 9), tone, false, 1, 3)
      )
    if (datum.value !== null)
      model.paths.push(
        lumenChartPath(`actual:${datum.id}`, lumenChartCircle(xPosition(datum.value, domain), y, 7), tone, true, 1, 0)
      )
  }
  return model
}

/** Interval widths and gaps remain numeric; unequal widths require count-per-unit density. */
export const lumenHistogram = (
  data: LumenHistogramBin[],
  frequency: LumenHistogramFrequency = LumenHistogramFrequency.Count,
  tone: LumenChartTone = LumenChartTone.Series1,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  if (
    (frequency !== LumenHistogramFrequency.Count && frequency !== LumenHistogramFrequency.Density) ||
    !validTone(tone)
  )
    return lumenInvalidChart()
  const bins = data.slice().sort((a, b) => a.start - b.start)
  const boundaries: number[] = []
  const values: number[] = []
  const rows: LumenChartRow[] = []
  let previousEnd: number | undefined
  let firstWidth: number | undefined
  for (const bin of bins) {
    const width = bin.end - bin.start
    const value = frequency === LumenHistogramFrequency.Density ? bin.count / width : bin.count
    if (
      ![bin.start, bin.end, bin.count, width, value].every(Number.isFinite) ||
      width <= 0 ||
      bin.count < 0 ||
      (previousEnd !== undefined && bin.start < previousEnd) ||
      (firstWidth !== undefined &&
        frequency === LumenHistogramFrequency.Count &&
        Math.abs(width - firstWidth) > Math.abs(firstWidth) * 1e-9) ||
      (bin.label !== undefined && !validText(bin.label))
    )
      return lumenInvalidChart()
    firstWidth = firstWidth ?? width
    previousEnd = bin.end
    boundaries.push(bin.start, bin.end)
    values.push(value)
    rows.push({
      id: `bin-${bin.start}`,
      label: bin.label ?? `${labels.formatValue(bin.start)}–${labels.formatValue(bin.end)}`,
      values: `${labels.start}: ${labels.formatValue(bin.start)}; ${labels.end}: ${labels.formatValue(bin.end)}; ${labels.count}: ${labels.formatValue(bin.count)}${frequency === LumenHistogramFrequency.Density ? `; ${labels.density}: ${labels.formatValue(value)}` : ''}`
    })
  }
  const domain = lumenChartDomain(values, true)
  const xDomain = lumenChartDomain(boundaries)
  if (domain === undefined || xDomain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, rows, bins.length === 0)
  model.xDomain = xDomain
  model.xTicks = valueTicks(xDomain, labels, false)
  model.yTicks = valueTicks(domain, labels, true)
  for (let index = 0; index < bins.length; index++) {
    const bin = bins[index]
    const value = values[index]
    if (bin === undefined || value === undefined) continue
    const left = xPosition(bin.start, xDomain)
    const right = xPosition(bin.end, xDomain)
    const y = yPosition(value, domain)
    const zero = yPosition(0, domain)
    model.paths.push(
      lumenChartPath(
        `bin-${bin.start}`,
        lumenChartRect(left, y, right - left, zero - y),
        tone,
        true,
        0.85,
        value === 0 ? 2 : 0
      )
    )
  }
  return model
}

const rangeX = (value: string | number, scale: LumenChartScale): number => {
  if (scale === LumenChartScale.Temporal && typeof value === 'string') return Date.parse(value)
  return typeof value === 'number' ? value : Number.NaN
}

/** Bounds remain ordered and missing intervals break the band instead of bridging unknown values. */
export const lumenRangeChart = (
  data: LumenRangeDatum[],
  scale: LumenChartScale = LumenChartScale.Categorical,
  requested?: LumenChartDomain,
  tone: LumenChartTone = LumenChartTone.Series1,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  if (
    ![LumenChartScale.Categorical, LumenChartScale.Numeric, LumenChartScale.Temporal].includes(scale) ||
    !validTone(tone)
  )
    return lumenInvalidChart()
  const ids = new Set<string>()
  const positions = new Set<string>()
  const values: number[] = []
  const rows: LumenChartRow[] = []
  const ordered = data.slice()
  for (const datum of ordered) {
    const positionKey =
      scale === LumenChartScale.Categorical ? `${typeof datum.x}:${datum.x}` : String(rangeX(datum.x, scale))
    if (
      !identity(datum.id, datum.label ?? String(datum.x), ids) ||
      positions.has(positionKey) ||
      !measurement(datum.low) ||
      !measurement(datum.high) ||
      (datum.low !== null && datum.high !== null && datum.low > datum.high) ||
      (typeof datum.x === 'number' && !Number.isFinite(datum.x)) ||
      (scale !== LumenChartScale.Categorical && !Number.isFinite(rangeX(datum.x, scale)))
    )
      return lumenInvalidChart()
    positions.add(positionKey)
    if (datum.low !== null) values.push(datum.low)
    if (datum.high !== null) values.push(datum.high)
  }
  if (scale !== LumenChartScale.Categorical) ordered.sort((a, b) => rangeX(a.x, scale) - rangeX(b.x, scale))
  const domain = lumenChartDomain(values, false, requested)
  const xDomain = lumenChartDomain(
    ordered.map((datum, index) => (scale === LumenChartScale.Categorical ? index : rangeX(datum.x, scale)))
  )
  if (domain === undefined || xDomain === undefined) return lumenInvalidChart()
  for (const datum of ordered)
    rows.push({
      id: datum.id,
      label: datum.label ?? String(datum.x),
      values: `${labels.low}: ${valueText(datum.low, labels)}; ${labels.high}: ${valueText(datum.high, labels)}`
    })
  const model = modelFor(domain, rows, !ordered.some(datum => datum.low !== null && datum.high !== null))
  model.xDomain = xDomain
  model.yTicks = valueTicks(domain, labels, true)
  const x = (datum: LumenRangeDatum, index: number): number =>
    scale === LumenChartScale.Categorical
      ? 40 + (920 * (index + 0.5)) / Math.max(1, ordered.length)
      : xPosition(rangeX(datum.x, scale), xDomain)
  model.xTicks = selectedIndices(ordered.length).map(index => {
    const datum = ordered[index]
    return {
      id: `category-${index}`,
      label: rows[index]?.label ?? '',
      position: datum === undefined ? 0 : x(datum, index) / 1000
    }
  })
  let upper = ''
  let lower: string[] = []
  let segment = 0
  for (let index = 0; index <= ordered.length; index++) {
    const datum = ordered[index]
    if (datum === undefined || datum.low === null || datum.high === null) {
      if (upper.length > 0) {
        model.paths.push(lumenChartPath(`band-${segment}`, `${upper}${lower.reverse().join('')}Z`, tone, true, 0.25, 1))
        segment++
        upper = ''
        lower = []
      }
    } else {
      const position = x(datum, index)
      upper += `${upper.length === 0 ? 'M' : 'L'}${position} ${yPosition(datum.high, domain)}`
      lower.push(`L${position} ${yPosition(datum.low, domain)}`)
      model.paths.push(
        lumenChartPath(
          `interval:${datum.id}`,
          `M${position} ${yPosition(datum.low, domain)}V${yPosition(datum.high, domain)}`,
          tone,
          false,
          1,
          2
        )
      )
    }
  }
  return model
}

const heatmapDomain = (
  values: number[],
  colorScale: LumenHeatmapColorScale,
  midpoint: number,
  requested: LumenChartDomain | undefined
): LumenChartDomain | undefined => {
  if (!Number.isFinite(midpoint)) return undefined
  if (colorScale === LumenHeatmapColorScale.Sequential) return lumenChartDomain(values, false, requested)
  if (colorScale !== LumenHeatmapColorScale.Diverging) return undefined
  if (requested !== undefined) {
    const domain = lumenChartDomain(values, false, requested)
    return domain !== undefined && domain.min < midpoint && midpoint < domain.max ? domain : undefined
  }
  let radius = 1
  for (const value of values) radius = Math.max(radius, Math.abs(value - midpoint))
  const min = midpoint - radius
  const max = midpoint + radius
  return Number.isFinite(min) && Number.isFinite(max) && min < midpoint && midpoint < max ? { min, max } : undefined
}

const heatmapCell = (
  model: LumenChartModel,
  id: string,
  left: number,
  top: number,
  width: number,
  height: number,
  value: number | null,
  colorScale: LumenHeatmapColorScale,
  midpoint: number,
  keyPrefix = ''
): void => {
  const commands = lumenChartRect(left, top, width, height)
  if (value === null) {
    model.paths.push(lumenChartPath(`${keyPrefix}missing:${id}`, commands, LumenChartTone.Neutral, false, 0.4, 1))
    return
  }
  if (colorScale === LumenHeatmapColorScale.Diverging) {
    const negative = value < midpoint
    const half = negative ? { min: model.domain.min, max: midpoint } : { min: midpoint, max: model.domain.max }
    const ratio = lumenChartRatio(value, half)
    model.paths.push(lumenChartPath(`${keyPrefix}base:${id}`, commands, LumenChartTone.DivergingMid, true, 1, 0))
    model.paths.push(
      lumenChartPath(
        `${keyPrefix}value:${id}`,
        commands,
        negative ? LumenChartTone.DivergingNegative : LumenChartTone.DivergingPositive,
        true,
        negative ? 1 - ratio : ratio,
        0
      )
    )
  } else {
    model.paths.push(lumenChartPath(`${keyPrefix}base:${id}`, commands, LumenChartTone.SequentialLow, true, 1, 0))
    model.paths.push(
      lumenChartPath(
        `${keyPrefix}value:${id}`,
        commands,
        LumenChartTone.SequentialHigh,
        true,
        lumenChartRatio(value, model.domain),
        0
      )
    )
  }
}

const heatmapLegend = (model: LumenChartModel, colorScale: LumenHeatmapColorScale, midpoint: number): void => {
  for (let index = 0; index <= 4; index++) {
    const ratio = index / 4
    const value = model.domain.min * (1 - ratio) + model.domain.max * ratio
    heatmapCell(model, String(index), 250 + index * 100, 478, 100, 14, value, colorScale, midpoint, 'legend:')
  }
}

/** Duplicate coordinates fail closed. Missing cells remain outlined instead of receiving a zero shade. */
export const lumenHeatmap = (
  data: LumenHeatmapDatum[],
  colorScale: LumenHeatmapColorScale = LumenHeatmapColorScale.Sequential,
  requested?: LumenChartDomain,
  midpoint = 0,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  const coordinates = new Set<string>()
  const columns: string[] = []
  const rowNames: string[] = []
  const values: number[] = []
  const rows: LumenChartRow[] = []
  for (const datum of data) {
    const key = `${datum.column.length}:${datum.column}${datum.row}`
    if (
      !identity(datum.id, datum.label ?? `${datum.column}, ${datum.row}`, ids) ||
      !validText(datum.column) ||
      !validText(datum.row) ||
      coordinates.has(key) ||
      !measurement(datum.value)
    )
      return lumenInvalidChart()
    coordinates.add(key)
    if (!columns.includes(datum.column)) columns.push(datum.column)
    if (!rowNames.includes(datum.row)) rowNames.push(datum.row)
    if (datum.value !== null) values.push(datum.value)
    rows.push({
      id: datum.id,
      label: datum.label ?? `${datum.column}, ${datum.row}`,
      values: valueText(datum.value, labels)
    })
  }
  const domain = heatmapDomain(values, colorScale, midpoint, requested)
  if (domain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, rows, values.length === 0)
  model.xTicks = selectedIndices(columns.length).map(index => ({
    id: `column-${index}`,
    label: columns[index] ?? '',
    position: (40 + (920 * (index + 0.5)) / columns.length) / 1000
  }))
  model.yTicks = selectedIndices(rowNames.length).map(index => ({
    id: `row-${index}`,
    label: rowNames[index] ?? '',
    position: (40 + (420 * (index + 0.5)) / rowNames.length) / 500
  }))
  const cellWidth = 920 / Math.max(1, columns.length)
  const cellHeight = 420 / Math.max(1, rowNames.length)
  for (const datum of data) {
    heatmapCell(
      model,
      datum.id,
      40 + columns.indexOf(datum.column) * cellWidth,
      40 + rowNames.indexOf(datum.row) * cellHeight,
      cellWidth * 0.94,
      cellHeight * 0.94,
      datum.value,
      colorScale,
      midpoint
    )
  }
  heatmapLegend(model, colorScale, midpoint)
  return model
}

const dayMilliseconds = 86_400_000
/** Strict proleptic Gregorian date identity in UTC; no locale, DST or overflow normalization. */
export const parseLumenCalendarDate = (value: string): number | null => {
  if (value.length !== 10 || value.charAt(4) !== '-' || value.charAt(7) !== '-') return null
  for (let index = 0; index < value.length; index++) {
    if (index === 4 || index === 7) continue
    const code = value.charCodeAt(index)
    if (code < 48 || code > 57) return null
  }
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date.getTime()
    : null
}

/** Includes every civil day; omitted observations and explicit nulls stay missing. */
export const lumenCalendarHeatmap = (
  data: LumenCalendarHeatmapDatum[],
  startDate: string,
  endDate: string,
  weekStartsOn = 0,
  requested?: LumenChartDomain,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels(),
  weekdayLabels: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
): LumenChartModel => {
  const start = parseLumenCalendarDate(startDate)
  const end = parseLumenCalendarDate(endDate)
  if (
    start === null ||
    end === null ||
    end < start ||
    (weekStartsOn !== 0 && weekStartsOn !== 1) ||
    weekdayLabels.length !== 7 ||
    weekdayLabels.some(label => !validText(label))
  )
    return lumenInvalidChart()
  const count = (end - start) / dayMilliseconds + 1
  if (count > 3660) return lumenInvalidChart()
  const observations = new Map<string, number | null>()
  const values: number[] = []
  for (const datum of data) {
    const timestamp = parseLumenCalendarDate(datum.date)
    if (
      timestamp === null ||
      timestamp < start ||
      timestamp > end ||
      observations.has(datum.date) ||
      !measurement(datum.value)
    )
      return lumenInvalidChart()
    observations.set(datum.date, datum.value)
    if (datum.value !== null) values.push(datum.value)
  }
  const domain = lumenChartDomain(values, false, requested)
  if (domain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, [], values.length === 0)
  const offset = (new Date(start).getUTCDay() - weekStartsOn + 7) % 7
  const weeks = Math.ceil((offset + count) / 7)
  const width = 920 / weeks
  const height = 420 / 7
  const firstDates = new Map<number, string>()
  for (let index = 0; index < count; index++) {
    const date = new Date(start + index * dayMilliseconds).toISOString().slice(0, 10)
    const value = observations.get(date) ?? null
    const week = Math.floor((offset + index) / 7)
    const day = (offset + index) % 7
    if (!firstDates.has(week)) firstDates.set(week, date)
    model.rows.push({ id: date, label: labels.formatDate(date), values: valueText(value, labels) })
    heatmapCell(
      model,
      date,
      40 + week * width,
      40 + day * height,
      width * 0.9,
      height * 0.9,
      value,
      LumenHeatmapColorScale.Sequential,
      0
    )
  }
  model.xTicks = selectedIndices(weeks).map(week => ({
    id: `week-${week}`,
    label: labels.formatDate(firstDates.get(week) ?? startDate),
    position: (40 + (week + 0.5) * width) / 1000
  }))
  model.yTicks = [0, 2, 4, 6].map(day => ({
    id: `day-${day}`,
    label: weekdayLabels[(day + weekStartsOn) % 7] ?? '',
    position: (40 + (day + 0.5) * height) / 500
  }))
  heatmapLegend(model, LumenHeatmapColorScale.Sequential, 0)
  return model
}

/** Centered stages compare magnitudes on one scale without inventing conversion percentages. */
export const lumenFunnelChart = (
  data: LumenFunnelDatum[],
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  const rows: LumenChartRow[] = []
  let maximum = 0
  let available = 0
  for (const datum of data) {
    if (
      !identity(datum.id, datum.label, ids) ||
      !measurement(datum.value) ||
      (datum.value !== null && datum.value < 0) ||
      !validTone(datum.tone)
    )
      return lumenInvalidChart()
    if (datum.value !== null) {
      maximum = Math.max(maximum, datum.value)
      available++
    }
    rows.push({ id: datum.id, label: datum.label, values: valueText(datum.value, labels) })
  }
  const model = modelFor({ min: 0, max: maximum || 1 }, rows, available === 0)
  model.yTicks = categoryTicks(rows, true)
  const band = 420 / Math.max(1, data.length)
  for (let index = 0; index < data.length; index++) {
    const datum = data[index]
    if (datum === undefined || datum.value === null) continue
    const width = maximum === 0 ? 0 : (datum.value / maximum) * 920
    model.paths.push(
      lumenChartPath(
        datum.id,
        lumenChartRect(500 - width / 2, 40 + band * (index + 0.1), width, band * 0.8),
        datum.tone ?? lumenChartTone(index),
        true,
        1,
        datum.value === 0 ? 2 : 0
      )
    )
  }
  return model
}

/** Precomputed quartiles must be complete and ordered; every finite outlier expands the common scale. */
export const lumenBoxPlot = (
  data: LumenBoxPlotDatum[],
  requested?: LumenChartDomain,
  labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  const values: number[] = []
  const rows: LumenChartRow[] = []
  for (const datum of data) {
    if (!identity(datum.id, datum.label, ids) || !validTone(datum.tone)) return lumenInvalidChart()
    const stats = [datum.min, datum.q1, datum.median, datum.q3, datum.max]
    const missing = stats.every(value => value === null)
    const outliers = datum.outliers ?? []
    if (outliers.some(value => !Number.isFinite(value)) || (missing && outliers.length > 0)) return lumenInvalidChart()
    if (!missing) {
      let previous = Number.NEGATIVE_INFINITY
      for (const stat of stats) {
        if (stat === null || !Number.isFinite(stat) || stat < previous) return lumenInvalidChart()
        previous = stat
        values.push(stat)
      }
      values.push(...outliers)
    }
    rows.push({
      id: datum.id,
      label: datum.label,
      values: missing
        ? labels.missing
        : `${labels.minimum}: ${valueText(datum.min, labels)}; ${labels.firstQuartile}: ${valueText(datum.q1, labels)}; ${labels.median}: ${valueText(datum.median, labels)}; ${labels.thirdQuartile}: ${valueText(datum.q3, labels)}; ${labels.maximum}: ${valueText(datum.max, labels)}; ${labels.outliers}: ${outliers.map(value => labels.formatValue(value)).join(', ') || labels.none}`
    })
  }
  const domain = lumenChartDomain(values, false, requested)
  if (domain === undefined) return lumenInvalidChart()
  const model = modelFor(domain, rows, values.length === 0)
  model.xDomain = domain
  model.xTicks = valueTicks(domain, labels, false)
  model.yTicks = categoryTicks(rows, true)
  const band = 420 / Math.max(1, data.length)
  const halfHeight = Math.min(24, band * 0.3)
  for (let index = 0; index < data.length; index++) {
    const datum = data[index]
    if (
      datum === undefined ||
      datum.min === null ||
      datum.q1 === null ||
      datum.median === null ||
      datum.q3 === null ||
      datum.max === null
    )
      continue
    const y = 40 + band * (index + 0.5)
    const tone = datum.tone ?? lumenChartTone(index)
    const min = xPosition(datum.min, domain)
    const max = xPosition(datum.max, domain)
    const q1 = xPosition(datum.q1, domain)
    const q3 = xPosition(datum.q3, domain)
    const median = xPosition(datum.median, domain)
    model.paths.push(
      lumenChartPath(
        `whiskers:${datum.id}`,
        `M${min} ${y}H${max}M${min} ${y - halfHeight / 2}V${y + halfHeight / 2}M${max} ${y - halfHeight / 2}V${y + halfHeight / 2}`,
        tone,
        false,
        1,
        2
      )
    )
    model.paths.push(
      lumenChartPath(
        `box:${datum.id}`,
        lumenChartRect(q1, y - halfHeight, q3 - q1, halfHeight * 2),
        tone,
        true,
        0.25,
        2
      )
    )
    model.paths.push(
      lumenChartPath(`median:${datum.id}`, `M${median} ${y - halfHeight}V${y + halfHeight}`, tone, false, 1, 4)
    )
    const outliers = datum.outliers ?? []
    for (let point = 0; point < outliers.length; point++) {
      const value = outliers[point]
      if (value !== undefined)
        model.paths.push(
          lumenChartPath(
            `outlier:${datum.id}:${point}`,
            lumenChartCircle(xPosition(value, domain), y, 5),
            tone,
            false,
            1,
            2
          )
        )
    }
  }
  return model
}
