import { type LumenChartLabels, resolveLumenChartLabels } from './charts.js'
import {
  getLumenSummaryToneColor as color,
  createColorScale,
  createLumenSlopeModel,
  createLumenWaffleModel,
  createRadarGeometry,
  createTreemapLayout,
  defaultSummaryFormat,
  filterLumenDataLegendItems,
  formatLumenSummaryPercent,
  type LumenColorScaleStop,
  type LumenDataLegendItem,
  type LumenSlopeDatum,
  type LumenSlopeOptions,
  type LumenSummaryDatum,
  type LumenWaffleDatum,
  type LumenWaffleOptions,
  type RadialProps,
  radialReading
} from './summary-chart-model.js'

/** A static tree shared by server-rendered React and DOM elements. Text is always a text node. */
export interface LumenSummaryNode {
  tag: string
  attrs: Record<string, string | number>
  children: (LumenSummaryNode | string)[]
}
type Child = LumenSummaryNode | string
function node(tag: string, attrs: LumenSummaryNode['attrs'], ...children: Child[]): LumenSummaryNode {
  return { tag, attrs, children }
}

interface Base {
  label: string
  formatValue?: (value: number) => string
  emptyLabel?: string
  labels?: Partial<LumenChartLabels>
  description?: string
}
interface Parts extends Base {
  showLegend?: boolean
}
interface Legend extends Base {
  data: readonly LumenDataLegendItem[]
  orientation?: 'vertical' | 'horizontal'
}
interface Slope extends Parts, LumenSlopeOptions {
  data: readonly LumenSlopeDatum[]
  beforeLabel?: string
  afterLabel?: string
}
interface Waffle extends Parts, LumenWaffleOptions {
  data: readonly LumenWaffleDatum[]
  remainderLabel?: string
}
interface Metric extends Base {
  previous: number
  previousLabel: string
  value: number
  better?: 'lower' | 'higher' | 'neutral'
}

const ink = 'hsl(var(--ink))'
const line = 'hsl(var(--line))'
const surface = 'hsl(var(--surface-strong))'
const plot = (viewBox: string, children: Child[]) =>
  node('svg', { viewBox, width: '100%', 'aria-hidden': 'true' }, ...children)
const figure = (props: Base, ...children: Child[]) =>
  node(
    'figure',
    { class: 'ui-summary' },
    node('figcaption', {}, props.label),
    ...(props.description ? [node('small', {}, props.description)] : []),
    ...children
  )
function unavailable(props: Base, valid = true) {
  const text = resolveLumenChartLabels(props.labels)
  return figure(props, node('span', { role: 'status' }, props.emptyLabel ?? (valid ? text.empty : text.invalidData)))
}

function legend(props: Legend) {
  const format = props.formatValue ?? String
  const text = resolveLumenChartLabels(props.labels)
  const entries = filterLumenDataLegendItems(props.data)
  return node(
    'ul',
    { class: 'ui-summary-key', 'aria-label': props.label, 'data-layout': props.orientation ?? 'vertical' },
    ...entries.map(({ label, value, tone, muted }, i) => {
      let reading = text.notAvailable
      if (typeof value === 'number' && Number.isFinite(value)) reading = format(value)
      if (typeof value === 'string' && value.trim()) reading = value
      return node(
        'li',
        {},
        plot('0 0 12 12', [
          node('rect', {
            x: 1,
            y: 1,
            width: 10,
            height: 10,
            rx: 2,
            fill: muted ? surface : color(tone, i),
            stroke: muted ? line : 'none'
          })
        ]),
        node('span', {}, label),
        node('strong', {}, reading)
      )
    })
  )
}

function waffle(props: Waffle) {
  const model = createLumenWaffleModel(props.data, props)
  if (!model.valid || model.empty) return unavailable(props, model.valid)
  const cells: Child[] = []
  const add = (fill: string, count: number) => {
    for (let i = 0; i < count; i++) {
      cells.push(
        node('rect', {
          x: (cells.length % 10) * 10,
          y: Math.floor(cells.length / 10) * 10,
          width: 9,
          height: 9,
          rx: 1,
          fill
        })
      )
    }
  }
  const describe = (n: number, share: number) =>
    `${(props.formatValue ?? String)(n)} (${formatLumenSummaryPercent(share)})`
  const data: LumenDataLegendItem[] = model.rows.map(row => {
    add(color(row.tone), row.cells)
    return { label: row.label, value: describe(row.value, row.share), tone: row.tone }
  })
  add(surface, model.unfilled)
  const rest = model.total - model.rows.reduce((sum, row) => sum + row.value, 0)
  if (rest > 0)
    data.push({ label: props.remainderLabel ?? 'Remaining', value: describe(rest, rest / model.total), muted: true })
  return figure(props, plot('0 0 99 99', cells), keyFor(props, data))
}

function keyFor(props: Parts, data: LumenDataLegendItem[]) {
  const key = legend({ label: props.label, data })
  if (props.showLegend === false) key.attrs.class = 'ui-sr-only'
  return key
}

function slope(props: Slope) {
  const model = createLumenSlopeModel(props.data, props)
  if (!model.valid || model.empty) return unavailable(props, model.valid)
  const before = props.beforeLabel ?? 'Before'
  const after = props.afterLabel ?? 'After'
  const text = resolveLumenChartLabels(props.labels)
  const format = (n: number | null) => (n === null ? text.notAvailable : (props.formatValue ?? String)(n))
  const marks: Child[] = [8, 292].map(x => node('line', { x1: x, x2: x, y1: 6, y2: 154, stroke: line }))
  const data = model.rows.map(row => {
    const stroke = color(row.tone)
    const y1 = row.beforePosition === null ? null : 6 + 148 * row.beforePosition
    const y2 = row.afterPosition === null ? null : 6 + 148 * row.afterPosition
    if (y1 !== null && y2 !== null) marks.push(node('line', { x1: 8, x2: 292, y1, y2, stroke, strokeWidth: 2 }))
    if (y1 !== null) marks.push(node('circle', { cx: 8, cy: y1, r: 4, fill: stroke }))
    if (y2 !== null) marks.push(node('circle', { cx: 292, cy: y2, r: 4, fill: stroke }))
    return { label: row.label, value: `${format(row.before)} → ${format(row.after)}`, tone: row.tone }
  })
  return figure(
    props,
    node('div', { class: 'ui-summary-ends' }, node('span', {}, before), node('span', {}, after)),
    plot('0 0 300 160', marks),
    keyFor(props, data)
  )
}

function radar(props: Base & { data: readonly LumenSummaryDatum[]; max?: number }) {
  const model = createRadarGeometry(props.data, props.max)
  if (!model.valid) return unavailable(props)
  const format = props.formatValue ?? defaultSummaryFormat
  const marks: Child[] = model.rings.map(points => node('polygon', { points, stroke: line, fill: 'none' }))
  for (const axis of model.axes)
    marks.push(node('line', { x1: 100, y1: 100, x2: axis.axisX, y2: axis.axisY, stroke: line }))
  marks.push(
    node('polygon', {
      points: model.points,
      stroke: color(undefined),
      fill: color(undefined),
      fillOpacity: 0.2,
      strokeWidth: 2
    })
  )
  const rows = model.axes.map((axis, i) => {
    marks.push(
      node('circle', { cx: axis.x, cy: axis.y, r: 3, fill: color(undefined) }),
      node('text', { x: axis.labelX, y: axis.labelY + 3, textAnchor: 'middle', fontSize: 9, fill: ink }, String(i + 1))
    )
    return node(
      'li',
      {},
      node('span', {}, `${i + 1}. ${axis.label}`),
      node('strong', {}, `${format(axis.value)} / ${format(model.max)}`)
    )
  })
  return figure(props, plot('0 0 200 200', marks), node('ol', { class: 'ui-summary-values' }, ...rows))
}

function treemap(props: Base & { data: readonly LumenSummaryDatum[] }) {
  const model = createTreemapLayout(props.data)
  if (!model.tiles.length) return unavailable(props, model.valid)
  const marks: Child[] = []
  const format = props.formatValue ?? defaultSummaryFormat
  const data = model.tiles.map(tile => {
    const x = tile.x * 3.2
    const y = tile.y * 2
    marks.push(
      node('rect', {
        x,
        y,
        width: tile.width * 3.2,
        height: tile.height * 2,
        fill: color(undefined, tile.key - 1),
        fillOpacity: 0.34,
        stroke: 'hsl(var(--surface))',
        strokeWidth: 2
      })
    )
    if (tile.width > 12 && tile.height > 11)
      marks.push(node('text', { x: x + 6, y: y + 16, fontSize: 12, fill: ink }, String(tile.key)))
    return {
      label: `${tile.key}. ${tile.label}`,
      value: `${format(tile.value)} (${formatLumenSummaryPercent(tile.share)})`
    }
  })
  return figure(props, plot('0 0 320 200', marks), keyFor(props, data))
}

function scale(props: Base & { stops: readonly LumenColorScaleStop[] }) {
  const model = createColorScale(props.stops)
  if (!model.valid) return unavailable(props, false)
  return figure(
    props,
    node('div', { 'data-gradient': model.gradient, 'aria-hidden': 'true' }),
    node('ol', { class: 'ui-summary-ends' }, ...model.stops.map(stop => node('li', {}, stop.label)))
  )
}

function radial(props: RadialProps, gauge: boolean) {
  const reading = radialReading(props)
  if (!reading) return unavailable(props, false)
  const d = gauge ? 'M8 54 A46 46 0 0 1 100 54' : 'M54 8 a46 46 0 1 1 0 92 a46 46 0 1 1 0 -92'
  const attrs = { d, fill: 'none', strokeWidth: 9, strokeLinecap: 'round', pathLength: 100 }
  const marks = [node('path', { ...attrs, stroke: surface })]
  if (reading.percent > 0)
    marks.push(node('path', { ...attrs, stroke: color(props.tone), strokeDasharray: `${reading.percent} 100` }))
  return figure(
    props,
    node(
      'div',
      {
        class: 'ui-summary-dial',
        role: gauge ? 'meter' : 'progressbar',
        'aria-label': props.label,
        'aria-valuenow': reading.current,
        'aria-valuemin': reading.min,
        'aria-valuemax': reading.max,
        'aria-valuetext': reading.text
      },
      plot(gauge ? '0 0 108 60' : '0 0 108 108', marks),
      node('strong', {}, reading.text)
    )
  )
}

function metric(props: Metric) {
  const change = props.value - props.previous
  const format = (n: number) => (Number.isFinite(n) ? (props.formatValue ?? String)(n) : '—')
  const direction = change > 0 === (props.better === 'higher') ? 'success' : 'danger'
  const tone = change && props.better && props.better !== 'neutral' ? direction : 'neutral'
  return figure(
    props,
    node('strong', { class: 'ui-summary-value' }, format(props.value)),
    node(
      'span',
      { 'data-change': tone },
      Number.isFinite(change) && change > 0 ? `+${format(change)}` : format(change)
    ),
    node('small', {}, `${props.previousLabel} ${format(props.previous)}`)
  )
}

export const lumenSummaryViews = {
  WaffleChart: waffle,
  SlopeChart: slope,
  DataLegend: legend,
  RadarChart: radar,
  Treemap: treemap,
  ColorScale: scale,
  GaugeChart: (props: RadialProps) => radial(props, true),
  ProgressRing: (props: RadialProps) => radial(props, false),
  MetricComparisonCard: metric
}
export type LumenSummaryName = keyof typeof lumenSummaryViews
export type LumenSummaryProps<Name extends LumenSummaryName> = Parameters<(typeof lumenSummaryViews)[Name]>[0]
