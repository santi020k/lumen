// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { defineLumenSummaryCharts, lumenSummaryTags } from './summary-charts.js'

afterEach(() => {
  document.body.replaceChildren()
})

test('registers all nine once and updates a reading from attributes or options', () => {
  defineLumenSummaryCharts()
  defineLumenSummaryCharts()
  for (const tag of Object.values(lumenSummaryTags)) expect(customElements.get(tag)).toBeDefined()
  const ring = document.createElement('lumen-progress-ring')
  ring.setAttribute('label', 'Reviews')
  ring.setAttribute('value', '4')
  ring.setAttribute('max', '8')
  document.body.append(ring)
  expect(ring.textContent).toContain('50%')
  ring.setAttribute('value', '8')
  expect(ring.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('8')
  ring.options = { label: 'Reviews', value: 1, max: 4 }
  expect(ring.textContent).toContain('25%')
  ring.options = undefined
  expect(ring.textContent).toContain('100%')
})

test('renders exact values as text and clears stale marks on malformed input', () => {
  defineLumenSummaryCharts()
  const waffle = document.createElement('lumen-waffle-chart')
  waffle.setAttribute(
    'data',
    JSON.stringify([
      { label: '<script>', value: 3 },
      { label: 'B', value: 1 }
    ])
  )
  document.body.append(waffle)
  expect(waffle.querySelectorAll('figure > svg > rect')).toHaveLength(100)
  expect(waffle.textContent).toContain('3 (75%)')
  expect(waffle.querySelector('script')).toBeNull()
  waffle.setAttribute('data', '{')
  expect(waffle.querySelector('svg')).toBeNull()
  expect(waffle.querySelector('[role="status"]')).toBeTruthy()
})
