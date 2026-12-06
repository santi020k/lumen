// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it, test } from 'vitest'

import { BoxPlot, CalendarHeatmap, FunnelChart } from './expanded-charts.js'

const render = (markup: string): HTMLElement => {
  const host = document.createElement('div')
  host.innerHTML = markup
  return host
}
describe('expanded React charts', () => {
  it('calendar distinguishes missing dates from zero and retains Sunday-index weekday labels for Monday weeks', () => {
    const host = render(
      renderToStaticMarkup(
        createElement(CalendarHeatmap, {
          startDate: '2026-01-04',
          endDate: '2026-01-06',
          weekStartsOn: 1,
          data: [
            { date: '2026-01-04', value: 0 },
            { date: '2026-01-06', value: 4 }
          ],
          weekdayLabels: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'],
          formatDate: date => `Date ${date}`,
          formatValue: value => `${value} visits`
        })
      )
    )
    expect(host.querySelector('svg text')?.textContent).toBe('Lu')
    expect(host.querySelectorAll('[data-missing]')).toHaveLength(1)
    expect(host.querySelector('tbody tr')?.textContent).toBe('Date 2026-01-040 visits')
    expect(host.querySelectorAll('tbody tr')[1]?.textContent).toContain('Not available')
    expect(host.querySelector('rect')?.getAttribute('y')).toBe('112')
  })
  it('calendar names each month once at its first column, localized by lang, beside an ordered legend', () => {
    const calendar = (lang?: string) =>
      render(
        renderToStaticMarkup(
          createElement(CalendarHeatmap, {
            startDate: '2024-01-29',
            endDate: '2024-03-05',
            data: [{ date: '2024-02-26', value: 2 }],
            ...(lang === undefined ? {} : { lang })
          })
        )
      )
    const host = calendar()
    const months = [...host.querySelectorAll('.ui-calendar-heatmap__month')]
    expect(months.map(month => [month.textContent, month.getAttribute('x')])).toEqual([
      ['Feb', '36'],
      ['Mar', '108']
    ])
    expect(host.querySelectorAll('svg > text.ui-calendar-heatmap__weekday')).toHaveLength(7)
    expect(
      [...host.querySelectorAll('.ui-calendar-heatmap__legend > span')].map(span => span.className || span.textContent)
    ).toEqual(['Low: 1', 'ui-calendar-heatmap__scale', 'High: 3', '× Not available'])
    expect([...calendar('es').querySelectorAll('.ui-calendar-heatmap__month')].map(month => month.textContent)).toEqual(
      ['feb', 'mar']
    )
  })
  it('calendar retains exact dates for assistive technology when its table is hidden', () => {
    const host = render(
      renderToStaticMarkup(
        createElement(CalendarHeatmap, {
          startDate: '2026-01-01',
          endDate: '2026-01-02',
          showTable: false,
          data: [{ date: '2026-01-01', value: 0 }]
        })
      )
    )
    expect(host.querySelector('table')).toBeNull()
    expect(host.querySelector('ul.ui-sr-only')?.textContent).toContain('2026-01-01: 0')
    expect(host.querySelector('ul.ui-sr-only')?.textContent).toContain('2026-01-02: Not available')
    expect(host.querySelector('svg')?.getAttribute('width')).toBe('54')
  })
  it('funnel preserves ordered increasing stages, exact zero and unavailable values without unsafe labels', () => {
    const host = render(
      renderToStaticMarkup(
        createElement(FunnelChart, {
          data: [
            { id: 'a', label: '<img src=x>', value: 0 },
            { id: 'b', label: 'B', value: 20 },
            { id: 'c', label: 'C', value: null }
          ]
        })
      )
    )
    expect(host.querySelector('img')).toBeNull()
    expect(host.querySelectorAll('.ui-funnel-chart__bar')).toHaveLength(2)
    expect(host.querySelector('.ui-funnel-chart__bar')?.getAttribute('style')).toBe('width:0%')
    expect(host.querySelector('tbody tr')?.textContent).toBe('<img src=x>0')
    expect(host.querySelector('tbody tr:last-child')?.textContent).toBe('CNot available')
  })
  it('box plot exposes precomputed statistics and outliers even when its table is hidden', () => {
    const host = render(
      renderToStaticMarkup(
        createElement(BoxPlot, {
          data: [{ id: 'a', label: 'Group', min: -5, q1: 0, median: 0, q3: 5, max: 10, outliers: [-10, 20] }],
          showTable: false,
          summary: 'Application interpretation',
          statisticLabels: { median: 'Middle', outliers: 'Extremes' },
          formatValue: value => `${value}%`
        })
      )
    )
    expect(host.querySelector('table')).toBeNull()
    expect(host.querySelectorAll('.ui-box-plot__outlier')).toHaveLength(2)
    expect(host.querySelector('[data-ui-chart-summary]')?.textContent).toBe('Application interpretation')
    expect(host.querySelector('ul.ui-sr-only')?.textContent).toContain('Middle: 0%')
    expect(host.querySelector('ul.ui-sr-only')?.textContent).toContain('Extremes: -10%, 20%')
  })
  it('invalid datasets fail closed before invoking finite-only formatters', () => {
    const formatValue = (value: number) => {
      if (!Number.isFinite(value)) throw new Error('Non-finite formatter input')
      return String(value)
    }
    const funnel = render(
      renderToStaticMarkup(createElement(FunnelChart, { data: [{ id: 'a', label: 'A', value: -1 }], formatValue }))
    )
    const box = render(
      renderToStaticMarkup(
        createElement(BoxPlot, {
          data: [{ id: 'a', label: 'A', min: 0, q1: 10, median: 5, q3: 15, max: 20 }],
          formatValue
        })
      )
    )
    const calendar = render(
      renderToStaticMarkup(
        createElement(CalendarHeatmap, { startDate: '2026-02-30', endDate: '2026-03-01', data: [], formatValue })
      )
    )
    for (const host of [funnel, box, calendar]) {
      expect(host.querySelector('[role="status"]')?.textContent).toContain('invalid')
      expect(host.querySelector('table')).toBeNull()
    }
  })
})

test('positions nice box-plot ticks and preserves exact data on explicit axes', () => {
  const host = render(
    renderToStaticMarkup(
      createElement(BoxPlot, {
        data: [{ id: 'a', label: 'A', min: 43, q1: 76, median: 112, q3: 155, max: 187 }],
        domain: { min: 41, max: 189 }
      })
    )
  )
  const ticks = [...host.querySelectorAll<HTMLElement>('.ui-bullet-chart__ticks > span')]
  expect(ticks.length).toBeGreaterThan(3)
  for (const tick of ticks) {
    expect(Number.parseFloat(tick.style.left)).toBeCloseTo(((Number(tick.textContent) - 41) / 148) * 100)
  }
  expect(host.textContent).toContain('187')
})
