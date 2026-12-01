// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createPortal } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { BulletChart } from './bullet-chart.js'
import { LineChart } from './components.js'
import { Histogram, WaterfallChart } from './interval-charts.js'

let container: HTMLDivElement
let root: Root
const series = [
  {
    id: 'a',
    label: 'A',
    data: [
      { x: 0, y: 2 },
      { x: 10, y: 4 }
    ]
  }
]
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

test('keeps a controlled cursor until its owner accepts the requested identity', () => {
  const onCursorChange = vi.fn()
  const props = { interactive: true, showLegend: true, series, cursor: 0, onCursorChange }
  act(() => {
    root.render(createElement(LineChart, props))
  })
  const plot = container.querySelector<HTMLElement>('[data-ui-chart-interaction-plot]')
  if (!plot) throw new Error('Expected chart plot')
  const toggle = container.querySelector<HTMLButtonElement>('[data-ui-chart-toggle]')
  act(() => {
    toggle?.click()
  })
  act(() => {
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  })
  expect(onCursorChange).toHaveBeenCalledWith({ x: 10 })
  expect(container.querySelector('[data-ui-chart-point="0"]')?.hasAttribute('hidden')).toBe(false)
  expect(container.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(true)
  act(() => {
    root.render(createElement(LineChart, { ...props, cursor: 10 }))
  })
  expect(container.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(false)
  expect(toggle?.getAttribute('aria-pressed')).toBe('false')
})

test('forwards cursor requests from the chart owner realm and rejects malformed details', () => {
  const frame = document.createElement('iframe')

  container.append(frame)
  const owner = frame.contentDocument
  const view = owner?.defaultView

  if (!owner || !view) throw new Error('Missing iframe chart realm')

  const onCursorChange = vi.fn()
  const props = { interactive: true, series, cursor: 0, onCursorChange }

  act(() => {
    root.render(createPortal(createElement(LineChart, props), owner.body))
  })
  const plot = owner.querySelector<HTMLElement>('[data-ui-chart-interaction-plot]')
  const chart = owner.querySelector<HTMLElement>('.ui-chart__content')

  if (!plot || !chart) throw new Error('Missing interactive iframe chart')

  act(() => {
    plot.dispatchEvent(new view.KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  })
  expect(onCursorChange).toHaveBeenCalledWith({ x: 10 })
  expect(owner.querySelector('[data-ui-chart-point="0"]')?.hasAttribute('hidden')).toBe(false)
  onCursorChange.mockClear()
  act(() => {
    chart.dispatchEvent(new view.CustomEvent('ui:chart-cursor-change', { detail: { x: {} } }))
  })
  expect(onCursorChange).not.toHaveBeenCalled()
  act(() => {
    root.render(createPortal(createElement(LineChart, { ...props, cursor: 10 }), owner.body))
  })
  expect(owner.querySelector('[data-ui-chart-point="10"]')?.hasAttribute('hidden')).toBe(false)
})

test('renders histogram counts and waterfall balances in semantic tables', () => {
  act(() => {
    root.render(
      createElement(Histogram, {
        bins: [
          { start: 0, end: 10, count: 20 },
          { start: 10, end: 30, count: 20 }
        ],
        frequency: 'density'
      })
    )
  })
  expect(container.querySelector('table')?.textContent).toContain('Frequency density')
  expect([...container.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual([
    '0–10010220',
    '10–301030120'
  ])
  act(() => {
    root.render(
      createElement(WaterfallChart, {
        data: [
          { id: 'a', label: 'Opening', kind: 'total', value: 10 },
          { id: 'b', label: 'Spent', value: -15 }
        ]
      })
    )
  })
  expect(container.querySelector('tbody tr:last-child')?.textContent).toBe('Spent10-5-15')
})

test('waterfall and histogram marks render one formatted SVG title text without React diagnostics', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const formatValue = (value: number) => `$${value.toFixed(1)}`
  const waterfall = createElement(WaterfallChart, {
    data: [
      { id: 'a', label: 'Opening', kind: 'total', value: 10 },
      { id: 'b', label: 'Spent', value: -15 }
    ],
    formatValue
  })
  const histogram = createElement(Histogram, { bins: [{ start: 0, end: 10, count: 4 }] })
  const markup = renderToStaticMarkup(createElement('div', null, waterfall, histogram))
  const host = document.createElement('div')

  host.innerHTML = markup

  const titles = [...host.querySelectorAll('rect > title')].map(title => title.textContent)

  expect(titles).toEqual(['Opening: $10.0', 'Spent: $-15.0', '0–10: 4'])
  expect(titles.every(title => title.trim().length > 0)).toBe(true)
  expect(markup).not.toContain('<!-- -->')
  expect(errors).not.toHaveBeenCalled()
})

test('bullet charts keep localized actual and target values readable and update missing and invalid states', () => {
  const props = {
    target: 95,
    ranges: [
      { end: 70, label: 'Developing' },
      { end: 100, label: 'Excellent' }
    ],
    targetLabel: 'Meta',
    valueLabel: 'Actual',
    formatValue: (value: number) => `${value}%`,
    labels: { notAvailable: 'Sin datos' }
  }
  act(() => {
    root.render(createElement(BulletChart, { ...props, value: 86 }))
  })
  expect(container.querySelector('.ui-bullet-chart__values')?.textContent).toBe('Actual86%Meta95%')
  expect([...container.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual([
    'Actual86%',
    'Meta95%',
    'Developing0%–70%',
    'Excellent70%–100%'
  ])
  act(() => {
    root.render(createElement(BulletChart, { ...props, value: null }))
  })
  expect(container.querySelector('tbody tr')?.textContent).toBe('ActualSin datos')
  expect(container.querySelector('.ui-bullet-chart__bar')).toBeNull()
  expect(container.querySelector('.ui-bullet-chart__target')).not.toBeNull()
  act(() => {
    root.render(createElement(BulletChart, { ...props, value: 0, showTable: false }))
  })
  expect(container.querySelector('.ui-bullet-chart__values')?.textContent).toContain('0%')
  expect(container.querySelector('details')).toBeNull()
  act(() => {
    root.render(createElement(BulletChart, { ...props, value: 86, domain: { min: 50, max: 100 } }))
  })
  expect(container.querySelector('[role="status"]')?.textContent).toContain('invalid')
  expect(container.querySelector('.ui-bullet-chart__target')).toBeNull()
})

test('comparison charts retain exact data and distinguish absent points from zero', async () => {
  const { DumbbellChart, LollipopChart } = await import('./comparison-chart.js')
  const data = [
    { id: 'a', label: 'A', value: 0, reference: 80 },
    { id: 'b', label: 'B', value: null, reference: 60 }
  ]
  act(() => {
    root.render(
      createElement(DumbbellChart, {
        data,
        referenceLabel: 'Previous',
        valueLabel: 'Current',
        formatValue: value => `${value}%`
      })
    )
  })
  expect(container.querySelectorAll('.ui-comparison-chart__dot')).toHaveLength(1)
  expect(container.querySelectorAll('.ui-comparison-chart__reference')).toHaveLength(2)
  expect(container.querySelector('thead')?.textContent).toBe('CategoryPreviousCurrent')
  expect(container.querySelector('tbody')?.textContent).toBe('A80%0%B60%Not available')
  act(() => {
    root.render(createElement(LollipopChart, { data, showTable: false }))
  })
  expect(container.querySelector('.ui-comparison-chart__reference')).toBeNull()
  expect(container.querySelector('details')).toBeNull()
  act(() => {
    root.render(createElement(DumbbellChart, { data, domain: { min: 0, max: 50 } }))
  })
  expect(container.querySelector('[role="status"]')?.textContent).toContain('invalid')
})

test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
  'does not format invalid bullet measurements %#',
  value => {
    const formatValue = vi.fn(() => {
      throw new Error('Invalid measurements must not reach the application formatter')
    })
    act(() => {
      root.render(createElement(BulletChart, { value, target: 20, formatValue }))
    })
    expect(formatValue).not.toHaveBeenCalled()
    expect(container.querySelector('[role="status"]')?.textContent).toContain('invalid')
  }
)
