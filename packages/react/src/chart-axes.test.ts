// @vitest-environment jsdom
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, it } from 'vitest'

import { BarChart, ComboChart, Heatmap, LineChart, RangeChart, ScatterChart } from './components.js'
import { Histogram, WaterfallChart } from './interval-charts.js'

const render = (element: ReactElement): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = renderToStaticMarkup(element)

  return host
}

const texts = (root: ParentNode | null | undefined, selector: string): string[] =>
  [...(root?.querySelectorAll(selector) ?? [])].map(element => element.textContent ?? '')

const attribute = (element: Element | null | undefined, name: string): number => Number(element?.getAttribute(name))

const revenue = [
  {
    id: 'revenue',
    label: 'Revenue',
    data: [
      { x: 'Jan', y: 1200 },
      { x: 'Feb', y: 4800 },
      { x: 'Mar', y: 9600 }
    ]
  }
]

describe('chart value axes', () => {
  it('groups default line ticks and frames the plot with per-side padding', () => {
    const host = render(createElement(LineChart, { series: revenue }))
    const gridLines = [...host.querySelectorAll('.ui-chart__grid line')]
    const firstLine = gridLines[0]
    const viewport = host.querySelector('svg[overflow="hidden"]')
    const points = [...host.querySelectorAll('.ui-line-chart__point')].map(point => attribute(point, 'cx'))

    expect(texts(host, '.ui-chart__grid text')).toEqual(['0', '2.5K', '5K', '7.5K', '10K'])
    expect(attribute(firstLine, 'x2')).toBe(616)
    expect(attribute(firstLine, 'y1')).toBe(196)
    expect(attribute(gridLines.at(-1), 'y1')).toBe(16)
    // The clip reaches past the top and bottom gridlines so markers drawn on them are not cut off.
    expect(attribute(viewport, 'x')).toBe(attribute(firstLine, 'x1'))
    expect(attribute(viewport, 'width')).toBe(attribute(firstLine, 'x2') - attribute(firstLine, 'x1'))
    expect(attribute(viewport, 'y')).toBe(10)
    expect(attribute(viewport, 'height')).toBe(192)
    expect(viewport?.getAttribute('viewBox')).toBe(
      ['x', 'y', 'width', 'height'].map(name => viewport?.getAttribute(name)).join(' ')
    )
    expect(points).toHaveLength(3)

    for (const point of points) {
      expect(point).toBeGreaterThanOrEqual(attribute(viewport, 'x'))
      expect(point).toBeLessThanOrEqual(attribute(viewport, 'x') + attribute(viewport, 'width'))
    }
  })

  it('keeps consumer line formatters, localizes automatic ticks, and makes room for x annotations', () => {
    const formatted = render(createElement(LineChart, { formatValue: value => `$${value}`, series: revenue }))
    const localized = render(
      createElement(LineChart, {
        lang: 'de',
        series: [
          {
            id: 'visits',
            label: 'Visits',
            data: [
              { x: 'Jan', y: 1200 },
              { x: 'Feb', y: 1500 }
            ]
          }
        ]
      })
    )
    const annotated = render(
      createElement(LineChart, {
        annotations: [{ axis: 'x', id: 'launch', label: 'Launch', value: 'Feb' }],
        series: revenue
      })
    )
    const annotation = annotated.querySelector('.ui-chart__annotation')

    expect(texts(formatted, '.ui-chart__grid text')).toEqual(['$0', '$2500', '$5000', '$7500', '$10000'])
    expect(texts(localized, '.ui-chart__grid text')).toEqual(['1.200', '1.300', '1.400', '1.500'])
    expect(attribute(annotation?.querySelector('line'), 'y1')).toBe(32)
    expect(attribute(annotation?.querySelector('line'), 'y2')).toBe(196)
    expect(attribute(annotation?.querySelector('text'), 'y')).toBe(24)
  })

  it('renders bar value ticks from the geometry in both orientations', () => {
    const series = [
      {
        id: 'orders',
        label: 'Orders',
        data: [
          { x: 'Jan', y: 1200 },
          { x: 'Feb', y: 27_000 }
        ]
      }
    ]
    const vertical = render(createElement(BarChart, { series }))
    const horizontal = render(createElement(BarChart, { orientation: 'horizontal', series }))
    const valueLabels = horizontal.querySelectorAll('.ui-chart__axis-labels')[1]

    expect(texts(vertical, '.ui-chart__grid text')).toEqual(['0', '10K', '20K', '30K'])
    expect(texts(valueLabels, 'text')).toEqual(['0', '10K', '20K', '30K'])
  })

  it('rounds the combo value axis to nice ticks shared by bars and lines', () => {
    const data = [
      { x: 'Q1', y: 128 },
      { x: 'Q2', y: 146 },
      { x: 'Q3', y: 274 },
      { x: 'Q4', y: 250 }
    ]
    const host = render(
      createElement(ComboChart, {
        series: [
          { data, id: 'bars', label: 'Bars', mark: 'bar' },
          { data, id: 'line', label: 'Line', mark: 'line' }
        ]
      })
    )

    expect(texts(host, '.ui-chart__grid text')).toEqual(['0', '100', '200', '300'])
    expect(
      [...host.querySelectorAll('.ui-chart__axis-labels text')].map(label => label.getAttribute('text-anchor'))
    ).toEqual(['middle', 'middle', 'middle', 'middle'])
  })

  it('frames range charts with the geometry plot and centres edge labels on inset intervals', () => {
    const host = render(
      createElement(RangeChart, {
        data: [
          { high: 24, low: 12, x: 'Mon' },
          { high: 31, low: 14, x: 'Tue' }
        ]
      })
    )
    const gridLines = [...host.querySelectorAll('.ui-chart__grid line')]
    const intervals = [...host.querySelectorAll('.ui-range-chart__interval')].map(line => attribute(line, 'x1'))
    const labels = [...host.querySelectorAll('.ui-chart__axis-labels text')]

    expect(texts(host, '.ui-chart__grid text')).toEqual(['10', '15', '20', '25', '30', '35'])
    expect(attribute(gridLines[0], 'x1')).toBe(44)
    expect(attribute(gridLines[0], 'x2')).toBe(616)
    expect(attribute(gridLines[0], 'y1')).toBe(276)
    expect(attribute(gridLines.at(-1), 'y1')).toBe(16)
    expect(attribute(host.querySelector('.ui-chart__grid text'), 'x')).toBe(36)
    expect(intervals).toEqual([52, 608])
    expect(labels.map(label => attribute(label, 'x'))).toEqual(intervals)
    expect(labels.map(label => label.getAttribute('text-anchor'))).toEqual(['middle', 'middle'])
  })

  it('clips scatter marks and hit targets to the geometry plot frame', () => {
    const series = [
      {
        id: 'latency',
        label: 'Latency',
        data: [
          { x: 1000, y: 4 },
          { x: 25_000, y: 8 }
        ]
      }
    ]
    const host = render(createElement(ScatterChart, { onDatumActivate: () => undefined, series }))
    const clip = host.querySelector('clipPath rect')

    expect(attribute(clip, 'x')).toBe(44)
    expect(attribute(clip, 'y')).toBe(16)
    expect(attribute(clip, 'width')).toBe(572)
    expect(attribute(clip, 'height')).toBe(260)
    expect(host.querySelectorAll('.ui-chart__datum-hit')).toHaveLength(2)
  })

  it('formats interval chart ticks and histogram boundaries with the shared tick formatter', () => {
    const histogram = render(
      createElement(Histogram, {
        bins: [
          { count: 3, end: 5000, start: 0 },
          { count: 1200, end: 10_000, start: 5000 }
        ]
      })
    )
    const customHistogram = render(
      createElement(Histogram, {
        bins: [{ count: 3, end: 5000, start: 0 }],
        formatBoundary: value => `${value} ms`
      })
    )
    const waterfall = render(
      createElement(WaterfallChart, {
        data: [
          { id: 'open', kind: 'total', label: 'Open', value: 12_000 },
          { id: 'spent', label: 'Spent', value: -3000 }
        ]
      })
    )

    expect(texts(histogram, '.ui-chart__grid text')).toEqual(['0', '250', '500', '750', '1,000', '1,250'])
    expect(texts(histogram, '.ui-chart__axis-labels text')).toEqual(['0', '5K', '10K'])
    expect(texts(histogram, 'tbody tr:last-child > *')).toEqual(['5K–10K', '5K', '10K', '1200'])
    expect(texts(customHistogram, 'tbody tr > *')).toEqual(['0 ms–5000 ms', '0 ms', '5000 ms', '3'])
    expect(texts(waterfall, '.ui-chart__grid text')).toEqual(['0', '2.5K', '5K', '7.5K', '10K', '12.5K'])
  })
})

describe('chart plot label scaling', () => {
  const plotStyleWidth = (host: HTMLElement): { style: number; viewBox: number } => {
    const svg = host.querySelector('.ui-chart__plot > svg')
    const style = /--ui-chart-viewbox-width:\s*([\d.]+)/u.exec(svg?.getAttribute('style') ?? '')?.[1]

    return { style: Number(style), viewBox: Number(svg?.getAttribute('viewBox')?.split(' ')[2]) }
  }

  it.each([
    ['bar', () => createElement(BarChart, { series: revenue })],
    ['horizontal bar', () => createElement(BarChart, { orientation: 'horizontal', series: revenue })],
    ['line', () => createElement(LineChart, { series: revenue })],
    [
      'scatter',
      () =>
        createElement(ScatterChart, {
          series: [{ data: [{ x: 1, y: 2 }], id: 'points', label: 'Points' }]
        })
    ],
    ['heatmap', () => createElement(Heatmap, { data: [{ value: 3, x: 'Jan', y: 'Monday' }] })],
    ['range', () => createElement(RangeChart, { data: [{ high: 24, low: 12, x: 'Mon' }] })],
    [
      'combo',
      () =>
        createElement(ComboChart, {
          series: [{ data: revenue[0]?.data ?? [], id: 'bars', label: 'Bars', mark: 'bar' }]
        })
    ],
    ['histogram', () => createElement(Histogram, { bins: [{ count: 3, end: 5000, start: 0 }] })],
    [
      'waterfall',
      () => createElement(WaterfallChart, { data: [{ id: 'open', kind: 'total', label: 'Open', value: 12_000 }] })
    ]
  ])('exposes the %s plot viewBox width so labels keep a steady rendered size', (_name, element) => {
    const { style, viewBox } = plotStyleWidth(render(element()))

    expect(viewBox).toBeGreaterThan(0)
    expect(style).toBe(viewBox)
  })
})
