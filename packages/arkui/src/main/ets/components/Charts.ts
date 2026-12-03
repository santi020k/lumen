import { LumenChartColors, type LumenColorPalette } from '../tokens/Tokens.generated'

export enum LumenChartScale {
  Categorical,
  Numeric,
  Temporal
}
export enum LumenChartMark {
  Line,
  Area,
  Bar
}
export enum LumenChartTone {
  Series1,
  Series2,
  Series3,
  Series4,
  Series5,
  Series6,
  Series7,
  Series8,
  Brand,
  Success,
  Warning,
  Danger,
  Neutral,
  SequentialLow,
  SequentialHigh,
  DivergingNegative,
  DivergingMid,
  DivergingPositive
}

export interface LumenChartDatum {
  id: string
  x: string | number
  y: number | null
  label?: string
  size?: number
}

export interface LumenChartSeries {
  id: string
  label: string
  data: LumenChartDatum[]
  tone?: LumenChartTone
  mark?: LumenChartMark
}

export interface LumenChartDomain {
  min: number
  max: number
}
export interface LumenChartPath {
  id: string
  commands: string
  tone: LumenChartTone
  filled: boolean
  opacity: number
  strokeWidth: number
}
export interface LumenChartRow {
  id: string
  label: string
  values: string
}
export interface LumenChartLegend {
  id: string
  label: string
  tone: LumenChartTone
}
export interface LumenChartTick {
  id: string
  label: string
  position: number
}
export interface LumenChartModel {
  valid: boolean
  empty: boolean
  paths: LumenChartPath[]
  rows: LumenChartRow[]
  domain: LumenChartDomain
  xDomain: LumenChartDomain
  legend?: LumenChartLegend[]
  xTicks?: LumenChartTick[]
  yTicks?: LumenChartTick[]
}

export class LumenChartLabels {
  empty = 'No chart data available.'
  invalid = 'Chart data is invalid.'
  missing = 'Not available'
  showData = 'Show chart data'
  hideData = 'Hide chart data'
  formatValue: (value: number) => string = (value: number): string => value.toLocaleString()
  formatSummary: (count: number, min: string, max: string) => string = (
    count: number,
    min: string,
    max: string
  ): string => `${count} observations. Value range ${min} to ${max}.`
}

export const lumenChartHeight = (value: number): number => (Number.isFinite(value) && value >= 80 ? value : 200)
const seriesTones: LumenChartTone[] = [
  LumenChartTone.Series1,
  LumenChartTone.Series2,
  LumenChartTone.Series3,
  LumenChartTone.Series4,
  LumenChartTone.Series5,
  LumenChartTone.Series6,
  LumenChartTone.Series7,
  LumenChartTone.Series8
]
export const lumenChartTone = (index: number): LumenChartTone =>
  seriesTones[index % seriesTones.length] ?? LumenChartTone.Neutral
export const lumenChartColor = (tone: LumenChartTone, colors: LumenColorPalette, dark: boolean): string => {
  const chart = dark ? LumenChartColors.dark : LumenChartColors.light
  switch (tone) {
    case LumenChartTone.Series1:
      return chart.series1
    case LumenChartTone.Series2:
      return chart.series2
    case LumenChartTone.Series3:
      return chart.series3
    case LumenChartTone.Series4:
      return chart.series4
    case LumenChartTone.Series5:
      return chart.series5
    case LumenChartTone.Series6:
      return chart.series6
    case LumenChartTone.Series7:
      return chart.series7
    case LumenChartTone.Series8:
      return chart.series8
    case LumenChartTone.Brand:
      return colors.brand
    case LumenChartTone.Success:
      return colors.success
    case LumenChartTone.Warning:
      return colors.warning
    case LumenChartTone.Danger:
      return colors.danger
    case LumenChartTone.SequentialLow:
      return chart.sequentialLow
    case LumenChartTone.SequentialHigh:
      return chart.sequentialHigh
    case LumenChartTone.DivergingNegative:
      return chart.divergingNegative
    case LumenChartTone.DivergingMid:
      return chart.divergingMid
    case LumenChartTone.DivergingPositive:
      return chart.divergingPositive
    default:
      return colors.inkMuted
  }
}

export const lumenInvalidChart = (): LumenChartModel => ({
  valid: false,
  empty: true,
  paths: [],
  rows: [],
  domain: { min: 0, max: 1 },
  xDomain: { min: 0, max: 1 }
})

/** Scaled arithmetic keeps opposite-sign finite extremes from overflowing their span. */
export const lumenChartRatio = (value: number, domain: LumenChartDomain): number => {
  const scale = Math.max(Math.abs(domain.min), Math.abs(domain.max), 1)
  const span = domain.max / scale - domain.min / scale
  if (!Number.isFinite(value) || !Number.isFinite(span) || span <= 0) return 0
  return Math.max(0, Math.min(1, (value / scale - domain.min / scale) / span))
}

export const lumenChartDomain = (
  values: number[],
  zero = false,
  requested?: LumenChartDomain
): LumenChartDomain | undefined => {
  let min = zero ? 0 : Number.POSITIVE_INFINITY
  let max = zero ? 0 : Number.NEGATIVE_INFINITY
  for (const value of values) {
    if (!Number.isFinite(value)) return undefined
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  if (requested !== undefined) {
    return Number.isFinite(requested.min) &&
      Number.isFinite(requested.max) &&
      requested.min < requested.max &&
      requested.min <= min &&
      requested.max >= max
      ? requested
      : undefined
  }
  if (values.length === 0) {
    min = 0
    max = 1
  }
  if (zero && min === 0 && max === 0) return { min: 0, max: 1 }
  if (min === max) {
    const padding = Math.max(1, Math.abs(min) * 0.01)
    const lower = min - padding
    const upper = max + padding
    min = Number.isFinite(lower) ? lower : min
    max = Number.isFinite(upper) ? upper : max
  }
  return min < max ? { min, max } : undefined
}

export const lumenChartPath = (
  id: string,
  commands: string,
  tone: LumenChartTone,
  filled = false,
  opacity = 1,
  strokeWidth = 3
): LumenChartPath => ({ id, commands, tone, filled, opacity, strokeWidth })

export const lumenChartRect = (x: number, y: number, width: number, height: number): string =>
  `M${x} ${y}h${width}v${height}h${-width}Z`
export const lumenChartCircle = (x: number, y: number, radius: number): string =>
  `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`
const identity = (seriesId: string, kind: string, datumId: string): string =>
  `${seriesId.length}:${seriesId}${kind.length}:${kind}${datumId}`
const key = (x: string | number): string => `${typeof x}:${x}`
const numericX = (x: string | number, scale: LumenChartScale): number => {
  if (scale === LumenChartScale.Temporal) return new Date(x).getTime()
  return typeof x === 'number' ? x : Number.NaN
}

const validSeries = (series: LumenChartSeries[], scale: LumenChartScale): boolean => {
  const identities = new Set<string>()
  for (const item of series) {
    if (item.id.trim().length === 0 || item.label.trim().length === 0 || identities.has(item.id)) return false
    identities.add(item.id)
    const dataIds = new Set<string>()
    const positions = new Set<string>()
    for (const datum of item.data) {
      if (datum.id.trim().length === 0 || dataIds.has(datum.id) || positions.has(key(datum.x))) return false
      if (typeof datum.x === 'number' && !Number.isFinite(datum.x)) return false
      if (scale !== LumenChartScale.Categorical && !Number.isFinite(numericX(datum.x, scale))) return false
      if (datum.y !== null && !Number.isFinite(datum.y)) return false
      if (datum.size !== undefined && (!Number.isFinite(datum.size) || datum.size < 0)) return false
      dataIds.add(datum.id)
      positions.add(key(datum.x))
    }
  }
  return true
}

/** Line gaps remain gaps; every series shares categorical identities or a continuous x domain. */
export const lumenSeriesChart = (
  series: LumenChartSeries[],
  scale: LumenChartScale = LumenChartScale.Categorical,
  defaultMark: LumenChartMark = LumenChartMark.Line,
  stacked = false,
  scatter = false,
  requested?: LumenChartDomain,
  requestedX?: LumenChartDomain,
  labels: LumenChartLabels = new LumenChartLabels()
): LumenChartModel => {
  if (!validSeries(series, scale)) return lumenInvalidChart()
  const categories: (string | number)[] = []
  const categoryKeys = new Set<string>()
  const values: number[] = []
  const rows: LumenChartRow[] = []
  let zero = false
  for (const item of series) {
    const mark = item.mark ?? defaultMark
    if (mark !== LumenChartMark.Line) zero = true
    for (const datum of item.data) {
      if (!categoryKeys.has(key(datum.x))) {
        categories.push(datum.x)
        categoryKeys.add(key(datum.x))
      }
      if (datum.y !== null) values.push(datum.y)
      rows.push({
        id: identity(item.id, 'datum', datum.id),
        label: `${item.label} · ${datum.label ?? datum.x}`,
        values: datum.y === null ? labels.missing : labels.formatValue(datum.y)
      })
    }
  }
  if (scale !== LumenChartScale.Categorical) categories.sort((a, b) => numericX(a, scale) - numericX(b, scale))
  const categoryIndices = new Map<string, number>()
  categories.forEach((category, index) => {
    categoryIndices.set(key(category), index)
  })
  const seriesPoints = new Map<string, Map<string, LumenChartDatum>>()
  for (const item of series) {
    const points = new Map<string, LumenChartDatum>()
    for (const datum of item.data) points.set(key(datum.x), datum)
    seriesPoints.set(item.id, points)
  }
  const barSeries = series.filter(item => (item.mark ?? defaultMark) === LumenChartMark.Bar)
  const totals: number[] = []
  if (stacked) {
    for (const category of categories) {
      let positive = 0
      let negative = 0
      for (const item of barSeries) {
        const datum = seriesPoints.get(item.id)?.get(key(category))
        if (datum?.y !== null && datum?.y !== undefined) {
          if (datum.y >= 0) positive += datum.y
          else negative += datum.y
        }
      }
      totals.push(positive, negative)
    }
  }
  const domain = lumenChartDomain(values.concat(totals), zero, requested)
  const xValues =
    scale === LumenChartScale.Categorical
      ? categories.map((_item, index) => index)
      : categories.map(x => numericX(x, scale))
  const xDomain = lumenChartDomain(xValues, false, requestedX)
  if (domain === undefined || xDomain === undefined) return lumenInvalidChart()
  if (
    scale === LumenChartScale.Temporal &&
    (!Number.isFinite(new Date(xDomain.min).getTime()) || !Number.isFinite(new Date(xDomain.max).getTime()))
  )
    return lumenInvalidChart()
  const model: LumenChartModel = {
    valid: true,
    empty: values.length === 0,
    paths: [],
    rows,
    domain,
    xDomain,
    legend: series.map((item, index) => ({ id: item.id, label: item.label, tone: item.tone ?? lumenChartTone(index) }))
  }
  const x = (category: string | number): number => {
    if (scale === LumenChartScale.Categorical) {
      const index = categoryIndices.get(key(category)) ?? 0
      return 40 + (920 * (index + 0.5)) / Math.max(1, categories.length)
    }
    return 40 + 920 * lumenChartRatio(numericX(category, scale), xDomain)
  }
  const y = (value: number): number => 460 - 420 * lumenChartRatio(value, domain)
  model.yTicks = []
  for (let tick = 0; tick <= 4; tick++) {
    const fraction = tick / 4
    const value = domain.min * (1 - fraction) + domain.max * fraction
    model.yTicks.push({ id: `y:${tick}`, label: labels.formatValue(value), position: y(value) / 500 })
  }
  model.xTicks = []
  const tickCount = Math.min(5, categories.length)
  for (let tick = 0; tick < tickCount; tick++) {
    if (scale === LumenChartScale.Categorical) {
      const category = categories[Math.round((tick * (categories.length - 1)) / Math.max(1, tickCount - 1))]
      if (category !== undefined)
        model.xTicks.push({ id: `x:${tick}`, label: String(category), position: x(category) / 1000 })
    } else {
      const fraction = tick / Math.max(1, tickCount - 1)
      const value = xDomain.min * (1 - fraction) + xDomain.max * fraction
      const label =
        scale === LumenChartScale.Temporal ? new Date(value).toISOString().slice(0, 10) : labels.formatValue(value)
      model.xTicks.push({ id: `x:${tick}`, label, position: (40 + 920 * fraction) / 1000 })
    }
  }
  model.paths.push(lumenChartPath('baseline', `M40 ${y(0)}H960`, LumenChartTone.Neutral, false, 0.5, 1))
  const positive = new Map<string, number>()
  const negative = new Map<string, number>()
  for (let index = 0; index < series.length; index++) {
    const item = series[index]
    if (item === undefined) continue
    const tone = item.tone ?? lumenChartTone(index)
    const mark = item.mark ?? defaultMark
    const points = seriesPoints.get(item.id) ?? new Map<string, LumenChartDatum>()
    if (scatter) {
      for (const datum of item.data) {
        if (datum.y === null) continue
        const radius = datum.size === undefined ? 7 : Math.max(3, Math.min(24, Math.sqrt(datum.size)))
        model.paths.push(
          lumenChartPath(
            identity(item.id, 'datum', datum.id),
            lumenChartCircle(x(datum.x), y(datum.y), radius),
            tone,
            true,
            0.8,
            0
          )
        )
      }
    } else if (mark === LumenChartMark.Bar) {
      const barIndex = barSeries.findIndex(candidate => candidate.id === item.id)
      const band = 920 / Math.max(1, categories.length)
      const width = (band * 0.8) / (stacked ? 1 : Math.max(1, barSeries.length))
      for (const datum of item.data) {
        if (datum.y === null) continue
        const balances = datum.y >= 0 ? positive : negative
        const start = stacked ? (balances.get(key(datum.x)) ?? 0) : 0
        const end = start + datum.y
        if (!Number.isFinite(end)) return lumenInvalidChart()
        if (stacked) balances.set(key(datum.x), end)
        const left = x(datum.x) - band * 0.4 + (stacked ? 0 : width * barIndex)
        model.paths.push(
          lumenChartPath(
            identity(item.id, 'datum', datum.id),
            lumenChartRect(left, Math.min(y(start), y(end)), width * 0.96, Math.abs(y(end) - y(start))),
            tone,
            true,
            1,
            0
          )
        )
      }
    } else {
      const ownCategories =
        scale === LumenChartScale.Categorical
          ? categories
          : item.data.map(datum => datum.x).sort((a, b) => numericX(a, scale) - numericX(b, scale))
      let commands = ''
      let firstX = 0
      let lastX = 0
      let segment = 0
      for (let position = 0; position <= ownCategories.length; position++) {
        const category = ownCategories[position]
        const datum = category === undefined ? undefined : points.get(key(category))
        if (datum === undefined || datum.y === null) {
          if (commands.length > 0) {
            if (mark === LumenChartMark.Area)
              model.paths.push(
                lumenChartPath(
                  identity(item.id, 'area', String(segment)),
                  `${commands}L${lastX} ${y(0)}L${firstX} ${y(0)}Z`,
                  tone,
                  true,
                  0.18,
                  0
                )
              )
            model.paths.push(lumenChartPath(identity(item.id, 'line', String(segment)), commands, tone))
            commands = ''
            segment++
          }
        } else {
          const pointX = x(datum.x)
          if (commands.length === 0) {
            firstX = pointX
            commands = `M${pointX} ${y(datum.y)}`
          } else commands += `L${pointX} ${y(datum.y)}`
          lastX = pointX
          model.paths.push(
            lumenChartPath(
              identity(item.id, 'point', datum.id),
              lumenChartCircle(pointX, y(datum.y), 4),
              tone,
              true,
              1,
              0
            )
          )
        }
      }
    }
  }
  return model
}

export interface LumenPieDatum {
  id: string
  label: string
  value: number | null
  tone?: LumenChartTone
}
/** Divide by the largest slice before summing so finite extreme values remain representable. */
export const lumenPieChart = (
  data: LumenPieDatum[],
  innerRatio = 0,
  labels: LumenChartLabels = new LumenChartLabels()
): LumenChartModel => {
  const ids = new Set<string>()
  let maximum = 0
  for (const item of data) {
    if (
      item.id.trim().length === 0 ||
      item.label.trim().length === 0 ||
      ids.has(item.id) ||
      (item.value !== null && (!Number.isFinite(item.value) || item.value < 0))
    )
      return lumenInvalidChart()
    ids.add(item.id)
    maximum = Math.max(maximum, item.value ?? 0)
  }
  const model: LumenChartModel = {
    valid: true,
    empty: maximum === 0,
    paths: [],
    rows: [],
    domain: { min: 0, max: maximum || 1 },
    xDomain: { min: 0, max: 1 },
    legend: data.map((item, index) => ({ id: item.id, label: item.label, tone: item.tone ?? lumenChartTone(index) }))
  }
  let total = 0
  if (maximum > 0) for (const item of data) total += (item.value ?? 0) / maximum
  const hole = Number.isFinite(innerRatio) ? Math.max(0, Math.min(0.9, innerRatio)) : 0
  let angle = -Math.PI / 2
  for (let index = 0; index < data.length; index++) {
    const item = data[index]
    if (item === undefined) continue
    model.rows.push({
      id: item.id,
      label: item.label,
      values: item.value === null ? labels.missing : labels.formatValue(item.value)
    })
    if (item.value === null || item.value <= 0 || total <= 0) continue
    const span = (item.value / maximum / total) * Math.PI * 2
    const end = angle + Math.min(span, Math.PI * 2 - 0.000001)
    const outer = 210
    const inner = outer * hole
    const x1 = 500 + outer * Math.cos(angle)
    const y1 = 250 + outer * Math.sin(angle)
    const x2 = 500 + outer * Math.cos(end)
    const y2 = 250 + outer * Math.sin(end)
    const large = span > Math.PI ? 1 : 0
    let commands = `M${x1} ${y1}A${outer} ${outer} 0 ${large} 1 ${x2} ${y2}`
    if (inner > 0)
      commands += `L${500 + inner * Math.cos(end)} ${250 + inner * Math.sin(end)}A${inner} ${inner} 0 ${large} 0 ${500 + inner * Math.cos(angle)} ${250 + inner * Math.sin(angle)}Z`
    else commands += 'L500 250Z'
    model.paths.push(lumenChartPath(item.id, commands, item.tone ?? lumenChartTone(index), true, 1, 0))
    angle += span
  }
  return model
}
