// @vitest-environment jsdom
import type { LumenChartLabels } from '@santi020k/lumen-core'
import { createElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'

import { BarChart, ComboChart, Heatmap, LineChart, RangeChart, ScatterChart } from './components.js'
import { CalendarHeatmap } from './expanded-charts.js'

interface PlotNameOptions {
  'aria-label'?: string
  heading?: ReactNode
  labels?: Partial<LumenChartLabels>
}

const series = [
  {
    id: 'sales',
    label: 'Sales',
    data: [
      { x: 'Jan', y: 10 },
      { x: 'Feb', y: 20 }
    ]
  }
]
const scatterSeries = series.map(item => ({
  ...item,
  data: item.data.map((datum, index) => ({ ...datum, x: index }))
}))
const heatmapData = [
  { x: 'Mon', y: 'AM', value: 3 },
  { x: 'Tue', y: 'AM', value: 8 }
]
const rangeData = [
  { x: 'Jan', low: 5, high: 10 },
  { x: 'Feb', low: 15, high: 20 }
]
const calendarData = [
  { date: '2026-01-05', value: 2 },
  { date: '2026-01-06', value: 4 }
]

const charts: readonly { name: string; render: (options: PlotNameOptions) => ReactElement }[] = [
  { name: 'BarChart', render: options => createElement(BarChart, { ...options, series }) },
  { name: 'LineChart', render: options => createElement(LineChart, { ...options, series }) },
  { name: 'ScatterChart', render: options => createElement(ScatterChart, { ...options, series: scatterSeries }) },
  { name: 'Heatmap', render: options => createElement(Heatmap, { ...options, data: heatmapData }) },
  { name: 'RangeChart', render: options => createElement(RangeChart, { ...options, data: rangeData }) },
  {
    name: 'ComboChart',
    render: options =>
      createElement(ComboChart, { ...options, series: series.map(item => ({ ...item, mark: 'bar' as const })) })
  },
  {
    name: 'CalendarHeatmap',
    render: options =>
      createElement(CalendarHeatmap, { ...options, data: calendarData, endDate: '2026-01-11', startDate: '2026-01-05' })
  }
]

const renderChart = (element: ReactElement): HTMLElement => {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(element)
  return host
}

// CalendarHeatmap's scrollable plot is a labelled group; the other plots are regions.
const plotName = (host: HTMLElement): string | null | undefined =>
  host
    .querySelector('.ui-chart__plot[role="region"], .ui-calendar-heatmap__plot[role="group"]')
    ?.getAttribute('aria-label')

describe.each(charts)('$name plot name', ({ render }) => {
  test('uses the chart aria-label before the heading', () => {
    const host = renderChart(render({ 'aria-label': 'Sales by month', heading: 'Sales' }))

    expect(plotName(host)).toBe('Sales by month')
    // The disclosure table keeps the generic data label; the plot region carries the chart's name.
    expect(host.querySelector('.ui-chart__data [role="group"]')?.getAttribute('aria-label')).toBe('Chart data')
  })

  test('uses a text heading before the chart data label', () => {
    expect(plotName(renderChart(render({ heading: 'Sales', labels: { chartData: 'Sales data' } })))).toBe('Sales')
  })

  test('falls back to the chart data label when the heading is not text', () => {
    const heading = createElement('span', null, 'Sales')

    expect(plotName(renderChart(render({ heading, labels: { chartData: 'Sales data' } })))).toBe('Sales data')
  })

  test('defaults to the generic chart data label', () => {
    expect(plotName(renderChart(render({})))).toBe('Chart data')
  })
})
