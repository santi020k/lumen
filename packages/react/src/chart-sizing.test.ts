// @vitest-environment jsdom
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { BarChart, ComboChart, LineChart, RangeChart } from './components.js'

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
const combo = series.map(item => ({ ...item, mark: 'bar' as const }))
const ranges = [
  { x: 'Jan', low: 5, high: 10 },
  { x: 'Feb', low: 15, high: 20 }
]

const render = (element: ReactElement): HTMLElement => {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(element)
  return host
}

test('default bar and line plots align while range and combo retain their frame', () => {
  for (const element of [createElement(BarChart, { series }), createElement(LineChart, { series })]) {
    expect(render(element).querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe('0 0 640 240')
  }
  for (const element of [createElement(RangeChart, { data: ranges }), createElement(ComboChart, { series: combo })]) {
    expect(render(element).querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe('0 0 640 320')
  }
})

test.each([
  { height: 360, width: 800, expected: '0 0 800 360' },
  { height: 0, width: -10, expected: '0 0 240 240' }
])('size props control geometry without leaking onto the figure: $expected', ({ height, width, expected }) => {
  const options = { height, width }
  const charts = [
    createElement(BarChart, { ...options, series }),
    createElement(LineChart, { ...options, series }),
    createElement(RangeChart, { ...options, data: ranges }),
    createElement(ComboChart, { ...options, series: combo })
  ]
  for (const element of charts) {
    const host = render(element)
    expect(host.querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe(expected)
    expect(host.querySelector('figure')?.hasAttribute('width')).toBe(false)
    expect(host.querySelector('figure')?.hasAttribute('height')).toBe(false)
    expect(host.querySelector('table')?.textContent).toContain('Jan')
    expect(host.innerHTML).not.toMatch(/NaN|Infinity/u)
  }
})

test('invalid dimensions fall back without losing bar data', () => {
  const host = render(createElement(BarChart, { height: Number.NaN, width: Number.POSITIVE_INFINITY, series }))
  expect(host.querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')).toBe('0 0 640 240')
  expect(host.querySelectorAll('.ui-bar-chart__marks > rect')).toHaveLength(2)
})
