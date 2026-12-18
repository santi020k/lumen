import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenChartElements } from './chart-elements.js'

beforeAll(() => {
  defineLumenChartElements()
})
afterEach(() => {
  document.body.replaceChildren()
})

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
const ranges = [
  { x: 'Jan', low: 5, high: 10 },
  { x: 'Feb', low: 15, high: 20 }
]

test.each([
  ['bar', 240],
  ['line', 240],
  ['range', 320],
  ['combo', 320]
])('%s chart sizes react to attributes and recover from invalid values', (family, defaultHeight) => {
  const element = document.createElement(`lumen-${family}-chart`)
  element.setAttribute(family === 'range' ? 'data' : 'series', JSON.stringify(family === 'range' ? ranges : series))
  document.body.append(element)
  const viewBox = (): string | null | undefined =>
    element.querySelector('.ui-chart__plot > svg')?.getAttribute('viewBox')
  expect(viewBox()).toBe(`0 0 640 ${defaultHeight}`)
  element.setAttribute('width', '800')
  element.setAttribute('height', '360')
  expect(viewBox()).toBe('0 0 800 360')
  element.setAttribute('width', '-10')
  element.setAttribute('height', '0')
  expect(viewBox()).toBe('0 0 240 240')
  for (const invalid of ['NaN', 'Infinity', '', 'invalid']) {
    element.setAttribute('width', invalid)
    element.setAttribute('height', invalid)
    expect(viewBox()).toBe(`0 0 640 ${defaultHeight}`)
  }
  element.setAttribute('width', '800')
  element.removeAttribute('width')
  element.removeAttribute('height')
  expect(viewBox()).toBe(`0 0 640 ${defaultHeight}`)
  expect(element.querySelector('table')?.textContent).toContain('Jan')
  expect(element.innerHTML).not.toMatch(/NaN|Infinity/u)
})
