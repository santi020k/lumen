import {
  type LumenColorScaleStop,
  type LumenSummaryDatum,
  type LumenSummaryName,
  type LumenSummaryNode,
  type LumenSummaryProps,
  lumenSummaryViews
} from '@santi020k/lumen-core/summary-charts'

export const lumenSummaryTags = {
  WaffleChart: 'lumen-waffle-chart',
  SlopeChart: 'lumen-slope-chart',
  DataLegend: 'lumen-data-legend',
  RadarChart: 'lumen-radar-chart',
  Treemap: 'lumen-treemap',
  ColorScale: 'lumen-color-scale',
  GaugeChart: 'lumen-gauge-chart',
  ProgressRing: 'lumen-progress-ring',
  MetricComparisonCard: 'lumen-metric-comparison-card'
} as const satisfies Record<LumenSummaryName, string>

type SummaryElement<Name extends LumenSummaryName> = HTMLElement & { options: LumenSummaryProps<Name> | undefined }
declare global {
  interface HTMLElementTagNameMap {
    'lumen-waffle-chart': SummaryElement<'WaffleChart'>
    'lumen-slope-chart': SummaryElement<'SlopeChart'>
    'lumen-data-legend': SummaryElement<'DataLegend'>
    'lumen-radar-chart': SummaryElement<'RadarChart'>
    'lumen-treemap': SummaryElement<'Treemap'>
    'lumen-color-scale': SummaryElement<'ColorScale'>
    'lumen-gauge-chart': SummaryElement<'GaugeChart'>
    'lumen-progress-ring': SummaryElement<'ProgressRing'>
    'lumen-metric-comparison-card': SummaryElement<'MetricComparisonCard'>
  }
}

const svgNames: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeDasharray: 'stroke-dasharray',
  fillOpacity: 'fill-opacity',
  textAnchor: 'text-anchor',
  fontSize: 'font-size'
}
function draw(doc: Document, tree: LumenSummaryNode, svg = false): Element {
  const graphic = svg || tree.tag === 'svg'
  const el = graphic ? doc.createElementNS('http://www.w3.org/2000/svg', tree.tag) : doc.createElement(tree.tag)
  for (const [key, value] of Object.entries(tree.attrs)) {
    if (key === 'data-gradient' && el instanceof HTMLElement) el.style.backgroundImage = String(value)
    el.setAttribute(svgNames[key] ?? key, String(value))
  }
  for (const child of tree.children) el.append(typeof child === 'string' ? child : draw(doc, child, graphic))
  return el
}

function readList(element: Element, key: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(element.getAttribute(key) ?? '[]')
    if (Array.isArray(parsed)) return parsed
  } catch {
    return []
  }
  return []
}

function point(entry: unknown): entry is LumenSummaryDatum {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    'label' in entry &&
    typeof entry.label === 'string' &&
    'value' in entry &&
    typeof entry.value === 'number'
  )
}

function stop(entry: unknown): entry is LumenColorScaleStop {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    'label' in entry &&
    typeof entry.label === 'string' &&
    'color' in entry &&
    typeof entry.color === 'string'
  )
}

const observed = [
  'label',
  'value',
  'max',
  'min',
  'previous',
  'previous-label',
  'better',
  'data',
  'stops',
  'total',
  'before-label',
  'after-label',
  'orientation',
  'remainder-label'
]

function register<Name extends LumenSummaryName>(
  name: Name,
  view: (options: LumenSummaryProps<Name>) => LumenSummaryNode,
  read: (el: HTMLElement, label: string) => LumenSummaryProps<Name>
) {
  const tag = lumenSummaryTags[name]
  if (customElements.get(tag)) return
  customElements.define(
    tag,
    class extends HTMLElement {
      static observedAttributes = observed
      private input?: LumenSummaryProps<Name> | undefined
      get options() {
        return this.input
      }
      set options(value: LumenSummaryProps<Name> | undefined) {
        this.input = value
        this.refresh()
      }
      connectedCallback() {
        // Reapply values assigned by a consumer before the custom element upgraded.
        if (Object.hasOwn(this, 'options')) {
          const options = this.options
          Reflect.deleteProperty(this, 'options')
          this.input = options
        }
        this.refresh()
      }
      attributeChangedCallback() {
        this.refresh()
      }
      private refresh() {
        if (!this.isConnected) return
        const props = this.input ?? read(this, this.getAttribute('label') ?? name)
        this.replaceChildren(draw(this.ownerDocument, view(props)))
      }
    }
  )
}

function numberAttr(el: Element, name: string, fallback = Number.NaN) {
  const raw = el.getAttribute(name)?.trim()
  return raw ? Number(raw) : fallback
}
function points(el: Element, label: string) {
  const data = readList(el, 'data')
  return { label, data: data.every(point) ? data : [] }
}
function reading(el: Element, label: string) {
  return { label, value: numberAttr(el, 'value'), min: numberAttr(el, 'min', 0), max: numberAttr(el, 'max', 100) }
}

export function defineLumenSummaryCharts(names: readonly LumenSummaryName[] = []) {
  if (typeof customElements === 'undefined') return
  const include = (name: LumenSummaryName) => !names.length || names.includes(name)
  if (include('GaugeChart')) register('GaugeChart', lumenSummaryViews.GaugeChart, reading)
  if (include('ProgressRing')) register('ProgressRing', lumenSummaryViews.ProgressRing, reading)
  if (include('RadarChart'))
    register('RadarChart', lumenSummaryViews.RadarChart, (el, label) => ({
      ...points(el, label),
      max: numberAttr(el, 'max', 100)
    }))
  if (include('Treemap')) register('Treemap', lumenSummaryViews.Treemap, points)
  if (include('WaffleChart'))
    register('WaffleChart', lumenSummaryViews.WaffleChart, (el, label) => ({
      ...points(el, label),
      ...(el.hasAttribute('total') ? { total: numberAttr(el, 'total') } : {}),
      remainderLabel: el.getAttribute('remainder-label') ?? 'Remaining'
    }))
  if (include('DataLegend'))
    register('DataLegend', lumenSummaryViews.DataLegend, (el, label) => ({
      label,
      data: readList(el, 'data').filter(
        (row): row is LumenSummaryProps<'DataLegend'>['data'][number] =>
          typeof row === 'object' &&
          row !== null &&
          'label' in row &&
          typeof row.label === 'string' &&
          'value' in row &&
          (row.value === null || typeof row.value === 'number' || typeof row.value === 'string')
      ),
      orientation: el.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical'
    }))
  if (include('SlopeChart'))
    register('SlopeChart', lumenSummaryViews.SlopeChart, (el, label) => {
      const rows = readList(el, 'data')
      const valid = rows.every(
        (row): row is LumenSummaryProps<'SlopeChart'>['data'][number] =>
          typeof row === 'object' &&
          row !== null &&
          'label' in row &&
          typeof row.label === 'string' &&
          'before' in row &&
          (row.before === null || typeof row.before === 'number') &&
          'after' in row &&
          (row.after === null || typeof row.after === 'number')
      )
      return {
        label,
        data: valid ? rows : [],
        beforeLabel: el.getAttribute('before-label') ?? 'Before',
        afterLabel: el.getAttribute('after-label') ?? 'After'
      }
    })
  if (include('ColorScale'))
    register('ColorScale', lumenSummaryViews.ColorScale, (el, label) => {
      const stops = readList(el, 'stops')
      return { label, stops: stops.every(stop) ? stops : [] }
    })
  if (include('MetricComparisonCard'))
    register('MetricComparisonCard', lumenSummaryViews.MetricComparisonCard, (el, label) => {
      const better = el.getAttribute('better')
      return {
        label,
        value: numberAttr(el, 'value'),
        previous: numberAttr(el, 'previous'),
        previousLabel: el.getAttribute('previous-label') ?? 'Previous',
        better: better === 'higher' || better === 'lower' ? better : 'neutral'
      }
    })
}
