// cspell:words févr
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import {
  defineLumenChartElements,
  LumenBoxPlotElement,
  LumenBulletChartElement,
  LumenCalendarHeatmapElement,
  LumenFunnelChartElement
} from './chart-elements.js'
import { parseChartAnnotations } from './chart-html.js'

beforeAll(() => {
  defineLumenChartElements()
})
afterEach(() => {
  document.body.replaceChildren()
})

const chart = (name: string, attributes: Record<string, string>) => {
  const element = document.createElement(name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  document.body.append(element)
  return element
}

test('continuous coordinates agree across sparse series and keyboard requests survive reconnection', () => {
  const element = chart('lumen-line-chart', {
    interactive: '',
    'x-scale': 'linear',
    series: JSON.stringify([
      {
        id: 'a',
        label: 'A',
        data: [
          { x: 0, y: 2 },
          { x: 100, y: 9 }
        ]
      },
      { id: 'b', label: 'B', data: [{ x: 10, y: 5 }] }
    ])
  })
  const positions = [...element.querySelectorAll<HTMLElement>('[data-ui-chart-point]')].map(point =>
    Number(point.dataset.uiChartPosition)
  )
  expect(((positions[1] ?? 0) - (positions[0] ?? 0)) / ((positions[2] ?? 0) - (positions[0] ?? 0))).toBeCloseTo(0.1)
  const listener = vi.fn()
  element.addEventListener('ui:chart-cursor-change', listener)
  element.remove()
  document.body.append(element)
  element
    .querySelector('[data-ui-chart-interaction-plot]')
    ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  expect(listener).toHaveBeenCalledOnce()
})

test('new chart attributes fail safely and escape supplied labels', () => {
  const histogram = chart('lumen-histogram', { bins: '[{"start":0,"end":10,"count":-2}]' })
  expect(histogram.querySelector('[role="status"]')?.textContent).toContain('invalid')
  histogram.setAttribute(
    'bins',
    JSON.stringify([{ start: 0, end: 10, count: 2, label: '<img src=x onerror=alert(1)>' }])
  )
  expect(histogram.querySelector('img')).toBeNull()
  expect(histogram.querySelector('table')?.textContent).toContain('<img')
  const waterfall = chart('lumen-waterfall-chart', { data: '{broken' })
  expect(waterfall.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

test('bullet properties and attributes update exact data without interpreting supplied HTML', () => {
  const element = new LumenBulletChartElement()
  element.target = 95
  element.value = 86
  element.ranges = [{ end: 100, label: '<img src=x onerror=alert(1)>' }]
  element.valueFormatter = value => `${value}%`
  document.body.append(element)
  expect(element.querySelector('img')).toBeNull()
  expect(element.querySelector('tbody tr:last-child')?.textContent).toBe('<img src=x onerror=alert(1)>0%–100%')
  element.setAttribute('target-label', 'Meta')
  expect(element.querySelector('.ui-bullet-chart__values')?.textContent).toContain('Meta95%')
  element.value = null
  expect(element.querySelector('.ui-bullet-chart__bar')).toBeNull()
  expect(element.querySelector('tbody tr')?.textContent).toContain('Not available')
  element.value = 0
  expect(element.querySelector('tbody tr')?.textContent).toBe('Value0%')
  element.setAttribute('domain-min', '50')
  element.setAttribute('domain-max', '100')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
  expect(element.querySelector('.ui-bullet-chart__plot')).toBeNull()
})

test('bullet attributes reject invalid targets and malformed ranges instead of clipping or dropping them', () => {
  const element = chart('lumen-bullet-chart', { value: '86', target: '95', ranges: '[{"end":100,"label":"Strong"}]' })
  expect(element.querySelector('.ui-bullet-chart__target')).not.toBeNull()
  for (const invalid of [
    '{broken',
    '[null]',
    '[{"end":100,"label":"Strong","tone":"url(x)"}]',
    '[{"end":70,"label":"A"},{"end":70,"label":"B"}]'
  ]) {
    element.setAttribute('ranges', invalid)
    expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
  }
  element.setAttribute('ranges', '[]')
  element.setAttribute('target', '')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

test('comparison charts retain paired values, zero, missing observations and safe labels', () => {
  const element = chart('lumen-dumbbell-chart', {
    data: JSON.stringify([
      { id: 'a', label: '<img src=x>', value: 0, reference: 80 },
      { id: 'b', label: 'B', value: null, reference: 60 }
    ])
  })
  expect(element.querySelector('img')).toBeNull()
  expect(element.querySelectorAll('.ui-comparison-chart__dot')).toHaveLength(1)
  expect(element.querySelectorAll('.ui-comparison-chart__reference')).toHaveLength(2)
  expect(element.querySelector('tbody')?.textContent).toContain('Not available')
  element.setAttribute('reference-label', 'Previous')
  expect(element.querySelector('thead')?.textContent).toContain('Previous')
  element.setAttribute('data', 'invalid')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
  expect(element.querySelector('table')).toBeNull()
})

test.each(['lumen-lollipop-chart', 'lumen-dumbbell-chart'])(
  '%s honors escaped labels and summaries across updates',
  name => {
    const element = chart(name, { data: JSON.stringify([{ id: 'a', label: 'A', value: 20, reference: 10 }]) })
    expect(element.querySelector('.ui-comparison-chart__legend')?.textContent).toContain('Value')
    for (const label of ['Revenue', '<img src=x>']) {
      element.setAttribute('value-label', label)
      element.setAttribute('summary', `${label} interpretation`)
      expect(element.querySelector('.ui-comparison-chart__legend')?.textContent).toContain(label)
      expect(element.querySelector('thead th:last-child')?.textContent).toBe(label)
      expect(element.querySelector('[data-ui-chart-summary]')?.textContent).toBe(`${label} interpretation`)
      expect(element.querySelector('img')).toBeNull()
    }
    element.setAttribute('show-table', 'false')
    expect(element.querySelector('table')).toBeNull()
    expect(element.querySelector('[data-ui-chart-summary]')?.textContent).toBe('<img src=x> interpretation')
    element.removeAttribute('value-label')
    element.removeAttribute('summary')
    expect(element.querySelector('.ui-comparison-chart__legend')?.textContent).toContain('Value')
    expect(element.querySelector('[data-ui-chart-summary]')?.textContent).not.toContain('interpretation')
  }
)

test.each(['upgrade', 'template'])(
  'calendar renders once when connected through %s and keeps synchronous updates',
  mode => {
    const tagName = `lumen-calendar-heatmap-${mode}-test`
    class CalendarFixture extends LumenCalendarHeatmapElement {}

    if (mode === 'template') customElements.define(tagName, CalendarFixture)

    const template = document.createElement('template')
    template.innerHTML = `<${tagName} start-date="2026-01-04" end-date="2026-01-06" week-starts-on="1"
    heading="Daily activity" data='[{"date":"2026-01-04","value":0},{"date":"2026-01-06","value":4}]'></${tagName}>`
    const element = template.content.firstElementChild
    if (!(element instanceof HTMLElement)) throw new Error('Missing calendar fixture')

    // Observe whole-chart replacements, including work done during custom-element upgrade.
    const observer = new MutationObserver(() => undefined)
    observer.observe(element, { childList: true })
    try {
      document.body.append(template.content)
      if (mode === 'upgrade') customElements.define(tagName, CalendarFixture)
      if (!(element instanceof CalendarFixture)) throw new Error('Calendar was not upgraded')

      expect(observer.takeRecords()).toHaveLength(1)
      expect(element.querySelectorAll('tbody tr')).toHaveLength(3)
      expect(element.querySelector('tbody tr')?.textContent).toBe('2026-01-040')

      element.weekStartsOn = 0
      expect(observer.takeRecords()).toHaveLength(1)
      expect(element.querySelector('svg text')?.textContent).toBe('Sun')

      element.remove()
      element.data = [{ date: '2026-01-04', value: 8 }]
      element.setAttribute('heading', 'Updated activity')
      expect(observer.takeRecords()).toHaveLength(0)
      document.body.append(element)
      expect(observer.takeRecords()).toHaveLength(1)
      expect(element.querySelector('tbody tr')?.textContent).toBe('2026-01-048')
      expect(element.querySelector('.ui-chart__heading')?.textContent).toContain('Updated activity')
    } finally {
      observer.disconnect()
    }
  }
)

test('calendar custom element exposes UTC dates, zero, localized weekdays and missing measurements', () => {
  const element = chart('lumen-calendar-heatmap', {
    'start-date': '2026-01-04',
    'end-date': '2026-01-06',
    'week-starts-on': '1',
    'weekday-labels': JSON.stringify(['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa']),
    data: JSON.stringify([
      { date: '2026-01-04', value: 0 },
      { date: '2026-01-06', value: 4 }
    ])
  })
  expect(element.querySelector('svg text')?.textContent).toBe('Lu')
  expect(element.querySelector('rect')?.getAttribute('y')).toBe('112')
  expect(element.querySelectorAll('[data-missing]')).toHaveLength(1)
  expect(element.querySelector('tbody tr')?.textContent).toBe('2026-01-040')
  element.setAttribute('show-table', 'false')
  expect(element.querySelector('table')).toBeNull()
  expect(element.querySelector('ul.ui-sr-only')?.textContent).toContain('2026-01-04: 0')
  expect(element.querySelector('ul.ui-sr-only')?.textContent).toContain('2026-01-05: Not available')
  element.setAttribute('week-starts-on', '2')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
  element.setAttribute('week-starts-on', '0')
  element.setAttribute('data', '[{"date":"2026-02-30","value":2}]')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

test('calendar custom element names each month once in its lang and orders the legend like Astro', () => {
  const attributes = {
    'start-date': '2024-01-29',
    'end-date': '2024-03-05',
    data: JSON.stringify([{ date: '2024-02-26', value: 2 }])
  }
  const element = chart('lumen-calendar-heatmap', attributes)
  const months = [...element.querySelectorAll('.ui-calendar-heatmap__month')]
  expect(months.map(month => [month.textContent, month.getAttribute('x')])).toEqual([
    ['Feb', '36'],
    ['Mar', '108']
  ])
  expect(element.querySelectorAll('svg > text.ui-calendar-heatmap__weekday')).toHaveLength(7)
  expect(
    [...element.querySelectorAll('.ui-calendar-heatmap__legend > span')].map(span => span.className || span.textContent)
  ).toEqual(['Low: 1', 'ui-calendar-heatmap__scale', 'High: 3', '× Not available'])
  const french = chart('lumen-calendar-heatmap', { ...attributes, lang: 'fr' })
  expect([...french.querySelectorAll('.ui-calendar-heatmap__month')].map(month => month.textContent)).toEqual([
    'févr.',
    'mars'
  ])
})

test('funnel custom element keeps stage order and fails safely for negative and malformed observations', () => {
  const element = chart('lumen-funnel-chart', {
    data: JSON.stringify([
      { id: 'a', label: '<img src=x>', value: 0 },
      { id: 'b', label: 'B', value: 20 },
      { id: 'c', label: 'C', value: null }
    ])
  })
  expect(element.querySelector('img')).toBeNull()
  expect(element.querySelectorAll('.ui-funnel-chart__bar')).toHaveLength(2)
  expect(element.querySelector('tbody tr')?.textContent).toBe('<img src=x>0')
  expect(element.querySelector('tbody tr:last-child')?.textContent).toBe('CNot available')
  for (const source of [
    '{broken',
    '[null]',
    '[{"id":"a","label":"A","value":-1}]',
    '[{"id":"a","label":"A","value":2,"tone":"url(x)"}]'
  ]) {
    element.setAttribute('data', source)
    expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
    expect(element.querySelector('table')).toBeNull()
  }
})

test('box custom element presents exact statistics, nullable rows, localized outliers and validated domains', () => {
  const element = chart('lumen-box-plot', {
    'median-label': 'Middle',
    'outliers-label': 'Extremes',
    data: JSON.stringify([
      { id: 'a', label: 'A', min: -5, q1: 0, median: 0, q3: 5, max: 10, outliers: [-10, 20] },
      { id: 'b', label: 'B', min: null, q1: null, median: null, q3: null, max: null }
    ])
  })
  expect(element.querySelectorAll('.ui-box-plot__outlier')).toHaveLength(2)
  expect(element.querySelector('thead')?.textContent).toContain('Middle')
  expect(element.querySelector('tbody tr:last-child')?.textContent).toContain('Not available')
  element.setAttribute('show-table', 'false')
  expect(element.querySelector('table')).toBeNull()
  element.setAttribute('summary', 'Application interpretation')
  expect(element.querySelector('[data-ui-chart-summary]')?.textContent).toBe('Application interpretation')
  expect(element.querySelector('ul.ui-sr-only')?.textContent).toContain('Extremes: -10, 20')
  expect(element.querySelector('ul.ui-sr-only')?.textContent).toContain('First quartile: 0')
  element.setAttribute('domain-min', '-5')
  element.setAttribute('domain-max', '10')
  expect(element.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

test('expanded chart typed properties update connected hosts and survive reconnection', () => {
  const calendar = new LumenCalendarHeatmapElement()
  calendar.startDate = '2026-01-01'
  calendar.endDate = '2026-01-02'
  calendar.weekStartsOn = 1
  calendar.data = [{ date: '2026-01-01', value: 0 }]
  calendar.dateFormatter = date => `Day ${date}`
  calendar.valueFormatter = value => `${value}%`
  calendar.labels = { notAvailable: 'Missing' }
  document.body.append(calendar)
  expect(calendar.querySelector('tbody tr')?.textContent).toBe('Day 2026-01-010%')
  expect(calendar.querySelector('tbody tr:last-child')?.textContent).toContain('Missing')
  calendar.remove()
  document.body.append(calendar)
  expect(calendar.querySelectorAll('rect')).toHaveLength(2)
  const funnel = new LumenFunnelChartElement()
  funnel.data = [{ id: 'a', label: 'First', value: 50 }]
  document.body.append(funnel)
  funnel.data = [{ id: 'b', label: 'Updated', value: 0 }]
  expect(funnel.querySelector('tbody tr')?.textContent).toBe('Updated0')
  const box = new LumenBoxPlotElement()
  box.data = [{ id: 'a', label: 'A', min: 0, q1: 1, median: 2, q3: 3, max: 4 }]
  document.body.append(box)
  box.statisticLabels = { median: '<img src=x>' }
  expect(box.querySelector('img')).toBeNull()
  expect(box.querySelector('thead')?.textContent).toContain('<img src=x>')
})

test('rejects supplied invalid annotation axes before defaulting omitted axes', () => {
  const valid = { id: 'default', label: 'Default', value: 2 }
  const annotations = [
    valid,
    { ...valid, id: 'x', axis: 'x' },
    { ...valid, id: 'y', axis: 'y' },
    ...['z', null, 1, {}].map(axis => ({ ...valid, id: 'invalid', label: 'Malformed', axis }))
  ]
  expect(parseChartAnnotations(JSON.stringify(annotations)).map(annotation => annotation.axis)).toEqual(['y', 'x', 'y'])
  const element = chart('lumen-line-chart', {
    annotations: JSON.stringify(annotations),
    series: JSON.stringify([
      {
        id: 'series',
        label: 'Series',
        data: [
          { x: 'A', y: 0 },
          { x: 'B', y: 4 }
        ]
      }
    ])
  })
  expect(element.textContent).toContain('Default')
  expect(element.textContent).not.toContain('Malformed')
})

test.each([null, 1, {}, []])('rejects malformed supplied histogram labels and waterfall tones: %j', invalid => {
  const histogram = chart('lumen-histogram', {
    bins: JSON.stringify([{ start: 0, end: 10, count: 2, label: invalid }])
  })
  const waterfall = chart('lumen-waterfall-chart', {
    data: JSON.stringify([{ id: 'row', label: 'Row', value: 2, tone: invalid }])
  })

  expect(histogram.querySelector('[role="status"]')?.textContent).toContain('invalid')
  expect(waterfall.querySelector('[role="status"]')?.textContent).toContain('invalid')
  histogram.setAttribute('bins', JSON.stringify([{ start: 0, end: 10, count: 2 }]))
  waterfall.setAttribute('data', JSON.stringify([{ id: 'row', label: 'Row', value: 2 }]))
  expect(histogram.querySelector('[role="status"]')).toBeNull()
  expect(waterfall.querySelector('[role="status"]')).toBeNull()
})

test('rejects unsupported waterfall tone strings', () => {
  const waterfall = chart('lumen-waterfall-chart', {
    data: JSON.stringify([{ id: 'row', label: 'Row', value: 2, tone: 'unsupported' }])
  })

  expect(waterfall.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

const gridLabels = (element: Element) =>
  [...element.querySelectorAll('.ui-chart__grid text')].map(label => label.textContent)

const attributesOf = (element: Element | null | undefined, names: readonly string[]) =>
  names.map(name => element?.getAttribute(name) ?? null)

test('line ticks use grouped locale formatting until a consumer formatter is supplied', () => {
  const series = JSON.stringify([
    {
      id: 'a',
      label: 'A',
      data: [
        { x: 'Jan', y: 200 },
        { x: 'Feb', y: 1450 }
      ]
    }
  ])
  const element = chart('lumen-line-chart', { 'reference-value': '1000', series })

  expect(gridLabels(element)).toEqual(['0', '500', '1,000', '1,500'])
  expect(gridLabels(chart('lumen-line-chart', { lang: 'de', series }))).toEqual(['0', '500', '1.000', '1.500'])

  // The plot frame has per-side padding: 16 above, 24 right, and 44 below a 640 × 240 view box.
  const gridlines = element.querySelectorAll('.ui-chart__grid line')

  expect(attributesOf(gridlines[0], ['y1', 'x2'])).toEqual(['196', '616'])
  expect(gridlines[gridlines.length - 1]?.getAttribute('y1')).toBe('16')
  expect(element.querySelector('.ui-chart__reference')?.getAttribute('x2')).toBe('616')
  // The clip reaches 6 units past the top and bottom gridlines so edge markers stay whole.
  expect(attributesOf(element.querySelector('.ui-chart__plot > svg > svg'), ['x', 'y', 'width', 'height'])).toEqual([
    '86',
    '10',
    '530',
    '192'
  ])

  expect(Reflect.set(element, 'valueFormatter', (value: number) => `${value} u`)).toBe(true)
  expect(gridLabels(element)).toEqual(['0 u', '500 u', '1000 u', '1500 u'])
})

test('line annotations and crosshair follow the plot frame and compact large ticks', () => {
  const element = chart('lumen-line-chart', {
    annotations: JSON.stringify([{ id: 'launch', label: 'Launch', value: 'Feb', axis: 'x' }]),
    interactive: '',
    series: JSON.stringify([
      {
        id: 'a',
        label: 'A',
        data: [
          { x: 'Jan', y: 0 },
          { x: 'Feb', y: 18_000 }
        ]
      }
    ])
  })

  expect(gridLabels(element)).toEqual(['0', '5K', '10K', '15K', '20K'])
  // An x annotation reserves 16 more units above the plot for its label.
  expect(attributesOf(element.querySelector('.ui-chart__annotation line'), ['y1', 'y2'])).toEqual(['32', '196'])
  expect(element.querySelector('.ui-chart__annotation text')?.getAttribute('y')).toBe('24')
  expect(attributesOf(element.querySelector('[data-ui-chart-crosshair]'), ['y1', 'y2'])).toEqual(['32', '196'])
})

test('bar and combo value axes end on nice, compactly formatted ticks', () => {
  const bars = chart('lumen-bar-chart', {
    series: JSON.stringify([
      {
        id: 'money',
        label: 'Money',
        data: [
          { x: 'a', y: -3_000_000 },
          { x: 'b', y: 4_000_000 }
        ]
      }
    ])
  })

  expect(gridLabels(bars)).toEqual(['-4M', '-2M', '0', '2M', '4M'])

  const combo = chart('lumen-combo-chart', {
    series: JSON.stringify([
      {
        id: 'bars',
        label: 'Bars',
        mark: 'bar',
        data: [
          { x: 'Mon', y: 1200 },
          { x: 'Tue', y: 9800 }
        ]
      },
      {
        id: 'line',
        label: 'Line',
        mark: 'line',
        data: [
          { x: 'Mon', y: 3000 },
          { x: 'Tue', y: 6000 }
        ]
      }
    ])
  })
  const comboGridlines = combo.querySelectorAll('.ui-chart__grid line')

  expect(gridLabels(combo)).toEqual(['0', '2.5K', '5K', '7.5K', '10K'])
  expect(comboGridlines[comboGridlines.length - 1]?.getAttribute('y1')).toBe('16')
})

test('range and scatter plots share the per-side plot frame', () => {
  const range = chart('lumen-range-chart', {
    data: JSON.stringify([
      { x: 'Mon', low: 4, high: 12 },
      { x: 'Tue', low: 1200, high: 2400 }
    ])
  })
  const rangeGridlines = range.querySelectorAll('.ui-chart__grid line')

  expect(gridLabels(range)).toEqual(['0', '500', '1,000', '1,500', '2,000', '2,500'])
  // The left gutter fits '2,500' at the 22-unit maximum axis font, so it grows past the 44-unit minimum.
  expect(attributesOf(rangeGridlines[0], ['x1', 'x2', 'y1'])).toEqual(['86', '616', '276'])
  expect(rangeGridlines[rangeGridlines.length - 1]?.getAttribute('y1')).toBe('16')
  // Points sit 8 units inside the plot so the centred first and last labels stay whole.
  expect([...range.querySelectorAll('.ui-chart__axis-labels text')].map(label => label.getAttribute('x'))).toEqual([
    '94',
    '608'
  ])

  const scatter = chart('lumen-scatter-chart', {
    series: JSON.stringify([
      {
        id: 'relationship',
        label: 'Relationship',
        data: [
          { x: 1, y: 4 },
          { x: 2, y: 8 }
        ]
      }
    ])
  })

  expect(attributesOf(scatter.querySelector('clipPath rect'), ['x', 'y', 'width', 'height'])).toEqual([
    '44',
    '16',
    '572',
    '260'
  ])
})

test('interval charts format default ticks and boundaries until consumers supply formatters', () => {
  const histogram = chart('lumen-histogram', {
    bins: JSON.stringify([
      { start: 0, end: 1000, count: 2 },
      { start: 1000, end: 2000, count: 12_000 }
    ])
  })
  const boundaryCells = () => [...histogram.querySelectorAll('tbody td')].map(cell => cell.textContent)

  expect(gridLabels(histogram)).toEqual(['0', '2.5K', '5K', '7.5K', '10K', '12.5K'])
  expect(boundaryCells().slice(0, 3)).toEqual(['0', '1,000', '2'])

  expect(Reflect.set(histogram, 'boundaryFormatter', (value: number) => `${value} ms`)).toBe(true)
  expect(boundaryCells().slice(0, 3)).toEqual(['0 ms', '1000 ms', '2'])
  expect([...histogram.querySelectorAll('.ui-chart__axis-labels text')].map(label => label.textContent)).toEqual([
    '0 ms',
    '1000 ms',
    '2000 ms'
  ])

  const waterfall = chart('lumen-waterfall-chart', {
    data: JSON.stringify([
      { id: 'a', label: 'A', value: 12_000 },
      { id: 'b', label: 'B', value: -2500 }
    ])
  })

  expect(gridLabels(waterfall)).toEqual(['0', '2.5K', '5K', '7.5K', '10K', '12.5K'])
  expect(Reflect.set(waterfall, 'valueFormatter', (value: number) => `$${value}`)).toBe(true)
  expect(gridLabels(waterfall)).toEqual(['$0', '$2500', '$5000', '$7500', '$10000', '$12500'])
})

test.each([
  ['lumen-bar-chart', { series: '[{"id":"a","label":"A","data":[{"x":"Mon","y":4}]}]' }],
  ['lumen-line-chart', { series: '[{"id":"a","label":"A","data":[{"x":"Mon","y":4},{"x":"Tue","y":6}]}]' }],
  ['lumen-combo-chart', { series: '[{"id":"a","label":"A","mark":"bar","data":[{"x":"Mon","y":4}]}]' }],
  ['lumen-range-chart', { data: '[{"x":"Mon","low":4,"high":12}]' }],
  ['lumen-scatter-chart', { series: '[{"id":"a","label":"A","data":[{"x":1,"y":4}]}]' }],
  ['lumen-heatmap', { data: '[{"x":"Jan","y":"Monday","value":3}]' }],
  ['lumen-histogram', { bins: '[{"start":0,"end":10,"count":2}]' }],
  ['lumen-waterfall-chart', { data: '[{"id":"open","kind":"total","label":"Open","value":12}]' }]
])('%s exposes its plot viewBox width so labels keep a steady rendered size', (name, attributes) => {
  const svg = chart(name, attributes).querySelector('.ui-chart__plot > svg')
  const style = /--ui-chart-viewbox-width:\s*([\d.]+)/u.exec(svg?.getAttribute('style') ?? '')?.[1]
  const viewBox = Number(svg?.getAttribute('viewBox')?.split(' ')[2])

  expect(viewBox).toBeGreaterThan(0)
  expect(Number(style)).toBe(viewBox)
})

test('small chart tick labels use the numeric domain instead of three flex columns', () => {
  const element = chart('lumen-bullet-chart', { value: '67', target: '83' })
  const ticks = [...element.querySelectorAll<HTMLElement>('.ui-bullet-chart__ticks > span')]
  expect(ticks.map(tick => tick.textContent)).toEqual(['0', '25', '50', '75', '100'])
  expect(ticks.map(tick => tick.style.left)).toEqual(['0%', '25%', '50%', '75%', '100%'])
})

test.each(['solid', 'dashed', 'dotted'])(
  'line and combo paths draw the %s treatment without changing area fills',
  dash => {
    const series = [
      {
        id: 'a',
        label: 'A',
        dash,
        mark: 'area',
        data: [
          { x: 'Jan', y: 10 },
          { x: 'Feb', y: 20 }
        ]
      }
    ]
    for (const name of ['lumen-line-chart', 'lumen-combo-chart']) {
      const element = chart(name, { series: JSON.stringify(series), area: '' })
      expect(element.querySelector('.ui-line-chart__line')?.getAttribute('data-ui-chart-dash')).toBe(dash)
      expect(element.querySelectorAll('.ui-line-chart__area[data-ui-chart-dash]')).toHaveLength(0)
    }
  }
)

test('pie presentation changes preserve its accessible data', () => {
  const element = chart('lumen-pie-chart', {
    series: JSON.stringify([{ id: 'a', label: 'A', data: [{ x: 'One', y: 10 }] }]),
    presentation: 'bare'
  })
  expect(element.classList.contains('ui-chart--bare')).toBe(true)
  expect(element.querySelector('tbody')?.textContent).toContain('One')
  element.setAttribute('presentation', 'default')
  expect(element.classList.contains('ui-chart--bare')).toBe(false)
})
