import {
  alignLumenChartSeries,
  createLumenChartTickFormatter,
  createLumenHeatmapGeometry,
  createLumenLineGeometry,
  estimateLumenChartLabelWidth,
  formatLumenChartTicks,
  getLumenChartAxisPadding,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenChartDomain,
  getLumenChartNumericX,
  getLumenChartTicks,
  type LumenChartAnnotation,
  type LumenChartDatum,
  type LumenChartDomain,
  type LumenChartScaleType,
  type LumenChartSeries,
  type LumenChartTone,
  lumenChartTones,
  normalizeLumenHeatmapData,
  resolveLumenChartAxisDomain,
  scaleLumenChartValue
} from './charts.js'

export interface LumenLineChartOptions {
  annotations?: readonly LumenChartAnnotation[]
  /** Finite bounds are kept exactly; omitted bounds round outward to the next tick. */
  domain?: Partial<LumenChartDomain>
  formatCategory?: (value: number | string) => string
  /** Formats value ticks; when omitted ticks use grouped, locale-aware numbers. */
  formatValue?: (value: number) => string
  height?: number
  /** Locale for automatically formatted value ticks. Defaults to `en-US`. */
  locale?: string | readonly string[]
  referenceValue?: number
  width?: number
  xDomain?: Partial<LumenChartDomain>
  xScale?: LumenChartScaleType
}

/** A rectangle in SVG user units. */
export interface LumenChartRect {
  height: number
  width: number
  x: number
  y: number
}

/** Room above the top gridline for its centred tick label. */
const linePaddingTop = 16
/** Extra room above the plot for x-axis annotation labels. */
const lineAnnotationLabelSpace = 16
/** Room right of the plot for the final category label, centred on its inset point. */
const linePaddingRight = 24
/** Room below the plot for category labels, including the larger compact-width label size. */
const linePaddingBottom = 44
/** Keeps the first and last points (and their centred labels) clear of the plot edges. */
const linePlotInset = 8
/** Lets markers and strokes on the top and bottom gridlines draw outside the plot clip. */
const lineMarkerAllowance = 6
/** Web line, range, and interval charts draw axis text at 1.375rem in compact containers. */
const compactAxisLabelSize = 22

const chartSize = (value: number | undefined, fallback: number): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback

  return Math.max(240, value)
}

const chartKey = (value: number | string): string => `${typeof value}:${String(value)}`

const isAnnotationRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isAnnotationValue = (value: unknown): value is number | string =>
  typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))

const isAnnotationAxis = (value: unknown): boolean => value === undefined || value === 'x' || value === 'y'

const isAnnotationTone = (value: unknown): boolean =>
  value === undefined || lumenChartTones.some(tone => tone === value)

const isChartAnnotation = (value: unknown): value is LumenChartAnnotation =>
  isAnnotationRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.label === 'string' &&
  isAnnotationValue(value.value) &&
  isAnnotationAxis(value.axis) &&
  isAnnotationTone(value.tone)

const resolveDomain = (automatic: LumenChartDomain, requested?: Partial<LumenChartDomain>): LumenChartDomain => {
  const min = requested?.min !== undefined && Number.isFinite(requested.min) ? requested.min : automatic.min
  const max = requested?.max !== undefined && Number.isFinite(requested.max) ? requested.max : automatic.max

  return min < max ? { max, min } : automatic
}

const isOptionalChartText = (value: unknown): boolean => value === undefined || typeof value === 'string'
const isNullableChartNumber = (value: unknown): boolean =>
  value === null || (typeof value === 'number' && Number.isFinite(value))

const isLineDatum = (value: unknown): value is LumenChartDatum =>
  isAnnotationRecord(value) &&
  isAnnotationValue(value.x) &&
  (value.y === null || typeof value.y === 'number') &&
  ['id', 'label', 'toneLabel', 'xLabel'].every(key => isOptionalChartText(value[key])) &&
  isAnnotationTone(value.tone) &&
  (value.size === undefined || isNullableChartNumber(value.size))

const isLineSeries = (value: unknown): value is LumenChartSeries =>
  isAnnotationRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.label === 'string' &&
  Array.isArray(value.data) &&
  Array.from(value.data).every((datum: unknown) => isLineDatum(datum)) &&
  isAnnotationTone(value.tone) &&
  (value.dash === undefined || ['dashed', 'dotted', 'solid'].some(dash => dash === value.dash))

const normalizeLineSeries = (input: unknown): readonly LumenChartSeries[] => {
  if (!Array.isArray(input)) return []

  const rows: unknown[] = Array.from(input)

  return rows.every(isLineSeries) ? rows : []
}

/**
 * Preserves category identity; continuous axes align every series against the same domain.
 *
 * The automatic value domain ends on nice ticks. Points sit `inset` units inside the plot so end
 * markers and centred category labels are never clipped, and `clip` extends the plot vertically by
 * a marker's reach. `paddingTop`, `paddingRight`, and `paddingBottom` describe the plot frame;
 * `padding` is the bottom padding, kept for renderers written before per-side padding existed.
 */
export const createLumenLineChartModel = (input: readonly LumenChartSeries[], options: LumenLineChartOptions = {}) => {
  const { annotations = [], formatCategory, formatValue, locale, xScale = 'categorical' } = options
  const width = chartSize(options.width, 640)
  const height = chartSize(options.height, 240)
  const validInput = normalizeLineSeries(input)
  const categories = getLumenChartCategories(validInput).filter(
    value => xScale === 'categorical' || getLumenChartNumericX(value, xScale) !== null
  )

  if (xScale !== 'categorical')
    categories.sort((a, b) => (getLumenChartNumericX(a, xScale) ?? 0) - (getLumenChartNumericX(b, xScale) ?? 0))

  const series = validInput.map(item => alignLumenChartSeries(item, categories))

  const annotationIds = new Set<string>()

  const validAnnotations = Array.isArray(annotations)
    ? annotations.filter((annotation: unknown): annotation is LumenChartAnnotation => {
        if (!isChartAnnotation(annotation) || annotationIds.has(annotation.id)) return false

        annotationIds.add(annotation.id)

        return true
      })
    : []

  const values = [...series.flatMap(item => item.data.map(datum => datum.y)), options.referenceValue ?? null]
  const domain = resolveDomain(
    resolveLumenChartAxisDomain(values, undefined, false),
    resolveLumenChartAxisDomain(values, options.domain, false)
  )
  const ticks = getLumenChartTicks(domain)
  const tickLabels = formatLumenChartTicks(ticks, { formatValue, locale })
  const paddingTop =
    linePaddingTop + (validAnnotations.some(annotation => annotation.axis === 'x') ? lineAnnotationLabelSpace : 0)
  const categoryLabels = categories.map(value => getLumenChartCategoryLabel(series, value, formatCategory))

  // Edge category labels stay centred on their points even at the compact label size, so the
  // outer padding grows (within a fifth of the chart) instead of the labels shifting inward.
  const edgeLabelReach = (label: string | undefined): number =>
    Math.min(width / 5, estimateLumenChartLabelWidth(label ?? '', compactAxisLabelSize) / 2 - linePlotInset)

  const paddingRight = Math.max(linePaddingRight, edgeLabelReach(categoryLabels.at(-1)))
  const paddingBottom = linePaddingBottom
  // Compact containers draw tick labels at twice the regular size, so reserve that width plus
  // the 8-unit label offset instead of doubling a fixed minimum gutter.
  const paddingLeft = Math.min(
    width - paddingRight - 40,
    Math.max(40, getLumenChartAxisPadding(tickLabels, 0) * 2 - 16, edgeLabelReach(categoryLabels[0]))
  )
  const plotRight = width - paddingRight
  const plotBottom = height - paddingBottom
  const inset = Math.min(linePlotInset, Math.max(0, plotRight - paddingLeft) / 4)
  const pointStart = paddingLeft + inset
  const pointEnd = plotRight - inset

  const numericCategories = categories.flatMap(value => {
    if (xScale === 'categorical') return []

    const number = getLumenChartNumericX(value, xScale)

    return number === null ? [] : [number]
  })

  const xDomain = resolveDomain(getLumenChartDomain(numericCategories, false), options.xDomain)
  const categoryIndexes = new Map(categories.map((category, index) => [category, index]))

  const positionFor = (value: number | string): number | null => {
    if (xScale !== 'categorical') {
      const number = getLumenChartNumericX(value, xScale)

      return number === null ? null : scaleLumenChartValue(number, xDomain, pointStart, pointEnd)
    }

    const index = categoryIndexes.get(value)

    if (index === undefined) return null

    const ratio = categories.length === 1 ? 0.5 : index / Math.max(1, categories.length - 1)

    return pointStart + ratio * (pointEnd - pointStart)
  }

  const positions = categories.map(value => positionFor(value) ?? pointStart)

  const geometries = series.map(item =>
    createLumenLineGeometry(item.data, {
      domain,
      height,
      includeZero: false,
      inset,
      paddingBottom,
      paddingLeft,
      paddingRight,
      paddingTop,
      width,
      xDomain,
      xScale
    })
  )

  // Categories outside an explicit x viewport keep their data but get no axis label.
  const visibleCategories = categories.flatMap((value, index) => {
    const position = positions[index]

    return position !== undefined && position >= paddingLeft && position <= plotRight
      ? [{ index, label: categoryLabels[index] ?? String(value), position }]
      : []
  })

  const categoryTicks = getLumenChartCategoryTicks(
    visibleCategories.map(category => category.label),
    {
      bounds: { end: width, start: 0 },
      end: plotRight,
      maximumFontSize: compactAxisLabelSize,
      positions: visibleCategories.map(category => category.position),
      start: paddingLeft
    }
  ).map(tick => ({ ...tick, index: visibleCategories[tick.index]?.index ?? tick.index }))

  const annotationMarks = validAnnotations.flatMap(annotation => {
    const axis = annotation.axis ?? 'y'
    let value: number | null = null

    if (axis === 'x') value = positionFor(annotation.value)
    else if (typeof annotation.value === 'number' && Number.isFinite(annotation.value)) {
      value = scaleLumenChartValue(annotation.value, domain, plotBottom, paddingTop)
    }

    if (value === null) return []

    const inBounds =
      axis === 'x' ? value >= paddingLeft && value <= plotRight : value >= paddingTop && value <= plotBottom

    if (!inBounds) return []

    return [{ ...annotation, axis, coordinate: value }]
  })

  const markerAllowance = Math.min(lineMarkerAllowance, paddingTop)

  const clip: LumenChartRect = {
    height: Math.max(0, plotBottom - paddingTop) + markerAllowance * 2,
    width: Math.max(0, plotRight - paddingLeft),
    x: paddingLeft,
    y: paddingTop - markerAllowance
  }

  return {
    annotationMarks,
    categories,
    categoryTicks,
    clip,
    domain,
    geometries,
    height,
    inset,
    padding: paddingBottom,
    paddingBottom,
    paddingLeft,
    paddingRight,
    paddingTop,
    positions,
    series,
    tickLabels,
    ticks,
    width,
    xDomain
  }
}

export interface LumenWaterfallDatum {
  id: string
  label: string
  /** A total resets the running balance to this explicit value. */
  kind?: 'delta' | 'total'
  tone?: LumenChartTone
  value: number
}

export interface LumenHistogramBin {
  count: number
  end: number
  label?: string
  start: number
}

export interface LumenIntervalChartOptions {
  /** Axis text size in geometry coordinates; native renderers use their unscaled font size. */
  axisFontSize?: number
  /** Formats value ticks; when omitted ticks use grouped, locale-aware numbers. */
  formatValue?: (value: number) => string
  height?: number
  /** Locale for automatically formatted ticks. Defaults to `en-US`. */
  locale?: string | readonly string[]
  width?: number
}

export interface LumenIntervalChartMark {
  end: number
  height: number
  key: string
  label: string
  start: number
  tone: LumenChartTone
  value: number
  width: number
  x: number
  y: number
}

/** Room above the top gridline for its centred tick label at the larger compact label size. */
const intervalPaddingTop = 16

/**
 * `trailingLabel` is an axis label centred on the plot's right edge; the frame widens its right
 * padding (within a fifth of the chart) so that label stays centred at the axis font size.
 */
const intervalFrame = (values: readonly number[], options: LumenIntervalChartOptions, trailingLabel = '') => {
  const width = chartSize(options.width, 640)
  const height = chartSize(options.height, 320)
  const domain = resolveLumenChartAxisDomain(values, undefined)
  const ticks = getLumenChartTicks(domain)
  const tickLabels = formatLumenChartTicks(ticks, { formatValue: options.formatValue, locale: options.locale })
  const requestedFontSize = options.axisFontSize

  const fontSize =
    requestedFontSize !== undefined && Number.isFinite(requestedFontSize) && requestedFontSize > 0
      ? requestedFontSize
      : 24

  const left = Math.min(width - 64, (getLumenChartAxisPadding(tickLabels) * fontSize) / 12)
  const top = intervalPaddingTop
  const right = width - Math.max(24, Math.min(width / 5, estimateLumenChartLabelWidth(trailingLabel, fontSize) / 2 + 2))
  const bottom = height - 48
  const y = (value: number) => scaleLumenChartValue(value, domain, bottom, top)

  return { axisFontSize: fontSize, bottom, domain, height, left, right, tickLabels, ticks, top, width, y }
}

const isChartRecord = (value: unknown): value is Record<string, unknown> => {
  if (Array.isArray(value)) return false

  return typeof value === 'object' && value !== null
}

const isWaterfallKind = (kind: unknown): boolean => kind === undefined || kind === 'delta' || kind === 'total'

const isOptionalChartTone = (tone: unknown): boolean => {
  if (tone === undefined) return true

  return lumenChartTones.some(candidate => candidate === tone)
}

const isWaterfallDatum = (datum: unknown): datum is LumenWaterfallDatum => {
  if (!isChartRecord(datum)) return false

  return (
    typeof datum.id === 'string' &&
    typeof datum.label === 'string' &&
    typeof datum.value === 'number' &&
    Number.isFinite(datum.value) &&
    isWaterfallKind(datum.kind) &&
    isOptionalChartTone(datum.tone)
  )
}

/** Invalid steps fail closed: silently dropping a change would misstate every later balance. */
export const createLumenWaterfallGeometry = (data: readonly unknown[], options: LumenIntervalChartOptions = {}) => {
  const ids = new Set<string>()
  let balance = 0
  const entries = Array.isArray(data) ? Array.from(data) : null
  const rows = entries?.every(isWaterfallDatum) ? entries : null

  const steps = (rows ?? []).map(datum => {
    const start = datum.kind === 'total' ? 0 : balance
    const end = datum.kind === 'total' ? datum.value : balance + datum.value

    balance = end

    return { ...datum, end, start }
  })

  const valid =
    rows !== null &&
    steps.every(step => {
      if (!Number.isFinite(step.value) || !Number.isFinite(step.end) || ids.has(step.id)) return false

      ids.add(step.id)

      return true
    })

  const toneFor = (step: LumenWaterfallDatum): LumenChartTone => {
    if (step.tone) return step.tone

    if (step.kind === 'total') return 'series-1'

    return step.value < 0 ? 'series-3' : 'series-2'
  }

  const frame = intervalFrame(valid ? steps.flatMap(step => [step.start, step.end]) : [], options)
  const band = (frame.right - frame.left) / Math.max(1, steps.length)

  const marks: LumenIntervalChartMark[] = valid
    ? steps.map((step, index) => ({
        end: step.end,
        height: Math.abs(frame.y(step.end) - frame.y(step.start)),
        key: step.id,
        label: step.label,
        start: step.start,
        tone: toneFor(step),
        value: step.value,
        width: band * 0.7,
        x: frame.left + band * (index + 0.15),
        y: Math.min(frame.y(step.start), frame.y(step.end))
      }))
    : []

  const categoryTicks = getLumenChartCategoryTicks(
    marks.map(mark => mark.label),
    {
      bounds: { end: frame.width, start: 0 },
      end: frame.right,
      maximumFontSize: frame.axisFontSize,
      positions: marks.map(mark => mark.x + mark.width / 2),
      start: frame.left
    }
  )

  const connectors = marks.slice(0, -1).flatMap((mark, index) => {
    const next = marks[index + 1]

    return next ? [{ x1: mark.x + mark.width, x2: next.x, y: frame.y(mark.end) }] : []
  })

  return { ...frame, categoryTicks, connectors, marks, valid }
}

export interface LumenHistogramOptions extends LumenIntervalChartOptions {
  /** Density is count divided by bin width; required for unequal-width bins. */
  frequency?: 'count' | 'density'
  /** Formats bin boundaries; when omitted they use the same grouped tick formatting as values. */
  formatBoundary?: (value: number) => string
  tone?: LumenChartTone
}

const validHistogramBins = (bins: readonly LumenHistogramBin[], frequency: 'count' | 'density'): boolean => {
  const first = bins[0]
  const binWidth = first ? first.end - first.start : 0

  return bins.every((bin, index) => {
    const previous = bins[index - 1]
    const width = bin.end - bin.start

    if (![bin.start, bin.end, bin.count, width].every(Number.isFinite)) return false

    if (width <= 0 || bin.count < 0) return false

    if (previous && bin.start < previous.end) return false

    return frequency === 'density' || Math.abs(width - binWidth) <= Math.abs(binWidth) * 1e-9
  })
}

const histogramDomain = (bins: readonly LumenHistogramBin[]): LumenChartDomain => ({
  min: bins[0]?.start ?? 0,
  max: bins.at(-1)?.end ?? 1
})

const isHistogramBin = (bin: unknown): bin is LumenHistogramBin => {
  if (!isChartRecord(bin)) return false

  return (
    typeof bin.start === 'number' &&
    Number.isFinite(bin.start) &&
    typeof bin.end === 'number' &&
    Number.isFinite(bin.end) &&
    typeof bin.count === 'number' &&
    Number.isFinite(bin.count) &&
    (bin.label === undefined || typeof bin.label === 'string')
  )
}

const normalizeHistogramBins = (data: readonly unknown[], frequency: 'count' | 'density') => {
  if (!Array.isArray(data)) return { bins: [], valid: false }

  const entries = Array.from(data)

  if (!entries.every(isHistogramBin)) return { bins: [], valid: false }

  const bins = entries.sort((a, b) => a.start - b.start)

  return { bins, valid: validHistogramBins(bins, frequency) }
}

/** Bins are supplied by the application. Their numeric widths remain visible. */
export const createLumenHistogramGeometry = (data: readonly unknown[], options: LumenHistogramOptions = {}) => {
  const frequency = options.frequency ?? 'count'
  const { bins, valid } = normalizeHistogramBins(data, frequency)
  const valueFor = (bin: LumenHistogramBin): number =>
    frequency === 'density' ? bin.count / (bin.end - bin.start) : bin.count
  const finite = valid && bins.every(bin => Number.isFinite(valueFor(bin)))
  const boundaries = finite ? [...new Set(bins.flatMap(bin => [bin.start, bin.end]))].sort((a, b) => a - b) : []
  const format = createLumenChartTickFormatter(boundaries, {
    formatValue: options.formatBoundary,
    locale: options.locale
  })
  const lastBoundary = boundaries.at(-1)
  const frame = intervalFrame(
    finite ? bins.map(valueFor) : [],
    options,
    lastBoundary === undefined ? '' : format(lastBoundary)
  )
  const xDomain = histogramDomain(bins)
  const x = (value: number) => scaleLumenChartValue(value, xDomain, frame.left, frame.right)

  const marks: LumenIntervalChartMark[] = finite
    ? bins.map(bin => ({
        end: bin.end,
        height: frame.y(0) - frame.y(valueFor(bin)),
        key: chartKey(bin.start),
        label: bin.label ?? `${format(bin.start)}–${format(bin.end)}`,
        start: bin.start,
        tone: options.tone ?? 'series-1',
        value: valueFor(bin),
        width: Math.max(0, x(bin.end) - x(bin.start) - 1),
        x: x(bin.start),
        y: frame.y(valueFor(bin))
      }))
    : []

  const categoryTicks = getLumenChartCategoryTicks(boundaries.map(format), {
    bounds: { end: frame.width, start: 0 },
    end: frame.right,
    maximumFontSize: frame.axisFontSize,
    positions: boundaries.map(x),
    start: frame.left
  })

  return {
    ...frame,
    bins: finite ? bins : [],
    categoryTicks,
    formatBoundary: format,
    frequency,
    marks,
    valid: finite,
    xDomain
  }
}

export interface LumenHeatmapOptions {
  colorScale?: 'diverging' | 'sequential'
  domain?: Partial<LumenChartDomain>
  midpoint?: number
}

const heatmapScale = (automatic: LumenChartDomain, options: LumenHeatmapOptions) => {
  const midpoint = Number.isFinite(options.midpoint) ? (options.midpoint ?? 0) : 0

  if (options.colorScale !== 'diverging') return { domain: resolveDomain(automatic, options.domain), midpoint }

  const radius = Math.max(Math.abs(automatic.min - midpoint), Math.abs(automatic.max - midpoint), 1)
  const symmetric = { min: midpoint - radius, max: midpoint + radius }
  const requested = resolveDomain(symmetric, options.domain)
  const finite = (domain: LumenChartDomain) => Number.isFinite(domain.min) && Number.isFinite(domain.max)

  if (finite(requested) && requested.min < midpoint && requested.max > midpoint) return { domain: requested, midpoint }

  if (finite(symmetric)) return { domain: symmetric, midpoint }

  // No finite symmetric extent exists around the requested midpoint; use a neutral zero.
  const fallbackRadius = Math.max(Math.abs(automatic.min), Math.abs(automatic.max), 1)

  return { domain: { min: -fallbackRadius, max: fallbackRadius }, midpoint: 0 }
}

const heatmapLegendBackground = (colorScale: LumenHeatmapOptions['colorScale'], midpointPercent: number): string => {
  if (colorScale === 'diverging')
    return `linear-gradient(to right, hsl(var(--chart-diverging-negative)), hsl(var(--chart-diverging-mid)) ${midpointPercent}%, hsl(var(--chart-diverging-positive)))`

  return 'linear-gradient(to right, hsl(var(--chart-sequential-low)), hsl(var(--chart-sequential-high)))'
}

/** One cell per coordinate, including explicit missing measurements. */
export const createLumenHeatmapModel = (data: readonly unknown[], options: LumenHeatmapOptions = {}) => {
  const seen = new Set<string>()

  const cells = normalizeLumenHeatmapData(data).filter(cell => {
    const key = JSON.stringify([cell.x, cell.y])

    if (seen.has(key)) return false

    seen.add(key)

    return true
  })

  const base = createLumenHeatmapGeometry(cells, 496, 248)
  const values = cells.flatMap(cell => (cell.value !== null && Number.isFinite(cell.value) ? [cell.value] : []))
  const automatic = getLumenChartDomain(values, false)
  const { domain, midpoint } = heatmapScale(automatic, options)
  const midpointPercent = scaleLumenChartValue(midpoint, domain, 0, 100)
  const labelFor = (axis: 'x' | 'y', value: number | string) =>
    cells.find(cell => cell[axis] === value)?.[axis === 'x' ? 'xLabel' : 'yLabel'] ?? String(value)

  const xTicks = getLumenChartCategoryTicks(
    base.xCategories.map(value => labelFor('x', value)),
    {
      bounds: { end: 640, start: 0 },
      end: 616,
      positions: base.xCategories.map((_, index) => 120 + ((index + 0.5) * 496) / base.xCategories.length),
      start: 120
    }
  )

  const yTicks = base.yCategories.map((value, index) => ({
    label: getLumenChartCategoryTicks([labelFor('y', value)], { end: 104, start: 0 })[0]?.label ?? '',
    position: 24 + ((index + 0.5) * 248) / base.yCategories.length,
    value
  }))

  return {
    cells: base.cells.map(cell => ({
      ...cell,
      xCoordinate: cell.xCoordinate + 120,
      yCoordinate: cell.yCoordinate + 24
    })),
    domain,
    height: 320,
    legendBackground: heatmapLegendBackground(options.colorScale, midpointPercent),
    midpoint,
    midpointPercent,
    width: 640,
    xTicks,
    yTicks
  }
}

export interface LumenHeatmapColorMix {
  base: 'divergingMid' | 'sequentialLow'
  overlay: 'divergingNegative' | 'divergingPositive' | 'sequentialHigh'
  ratio: number
}

/** Platform-neutral color weights; missing measurements have no color weight. */
export const getLumenHeatmapColorMix = (
  value: number | null,
  domain: LumenChartDomain,
  colorScale: 'diverging' | 'sequential' = 'sequential',
  midpoint = 0
): LumenHeatmapColorMix | null => {
  if (value === null || !Number.isFinite(value)) return null

  const ratio = (start: number, end: number) => {
    if (end === start) return 0.5

    return Math.max(0, Math.min(1, scaleLumenChartValue(value, { min: start, max: end }, 0, 1)))
  }

  if (colorScale === 'diverging') {
    const negative = value < midpoint
    const amount = negative ? 1 - ratio(domain.min, midpoint) : ratio(midpoint, domain.max)

    return { base: 'divergingMid', overlay: negative ? 'divergingNegative' : 'divergingPositive', ratio: amount }
  }

  return { base: 'sequentialLow', overlay: 'sequentialHigh', ratio: ratio(domain.min, domain.max) }
}

export const getLumenHeatmapColor = (
  value: number | null,
  domain: LumenChartDomain,
  colorScale: 'diverging' | 'sequential' = 'sequential',
  midpoint = 0
): string => {
  const mix = getLumenHeatmapColorMix(value, domain, colorScale, midpoint)

  if (!mix) return 'hsl(var(--surface-muted))'

  const token = (name: string) => name.replace(/[A-Z]/gu, letter => `-${letter.toLowerCase()}`)

  return `color-mix(in srgb, hsl(var(--chart-${token(mix.overlay)})) ${mix.ratio * 100}%, hsl(var(--chart-${token(mix.base)})))`
}
