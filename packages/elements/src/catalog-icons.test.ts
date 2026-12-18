// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenWorldMap } from './components/world-map.js'
import { defineLumenElements, enhanceLumenCalendars } from './define.js'

beforeAll(async () => {
  defineLumenElements()

  defineLumenWorldMap()

  await customElements.whenDefined('lumen-heatmap')
})

afterEach(() => {
  document.body.replaceChildren()
})

const mount = (name: string, attributes: Readonly<Record<string, string>> = {}, inner = ''): HTMLElement => {
  const element = document.createElement(name)

  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)

  element.innerHTML = inner

  document.body.append(element)

  return element
}

const required = <T extends Element>(element: T | null | undefined): T => {
  if (!element) throw new Error('Expected a rendered element')

  return element
}

const iconClasses = (scope: ParentNode, selector: string): (string | null)[] =>
  [...scope.querySelectorAll(selector)].map(icon => icon.getAttribute('class'))

describe('catalog icons in Lumen elements', () => {
  it('draws calendar month navigation with decorative chevrons', () => {
    document.body.innerHTML = '<lumen-calendar locale="en" month="2026-07"></lumen-calendar>'

    enhanceLumenCalendars(document)

    const previous = required(document.querySelector('[data-ui-calendar-prev]'))
    const next = required(document.querySelector('[data-ui-calendar-next]'))

    for (const [button, name] of [
      [previous, 'chevron-left'],
      [next, 'chevron-right']
    ] as const) {
      const wrapper = required(button.querySelector(':scope > span'))

      expect(wrapper.className).toBe('ui-icon')
      expect(wrapper.getAttribute('aria-hidden')).toBe('true')
      expect(wrapper.querySelector('svg')?.getAttribute('class')).toBe(`ui-icon__svg lucide-${name}`)
      expect(button.textContent).toBe('')
    }

    expect(previous.getAttribute('aria-label')).toBe('Previous month')
    expect(next.getAttribute('aria-label')).toBe('Next month')
  })

  it('draws world map zoom steps as icon buttons sized like the Astro and React Button', () => {
    const map = mount('lumen-world-map', { label: 'Destinations' })
    const zoomOut = required(map.querySelector('[data-ui-world-map-zoom="out"]'))
    const zoomIn = required(map.querySelector('[data-ui-world-map-zoom="in"]'))
    const fit = required(map.querySelector('[data-ui-world-map-zoom="fit"]'))

    expect(zoomOut.getAttribute('aria-label')).toBe('Zoom out')
    expect(zoomIn.getAttribute('aria-label')).toBe('Zoom in')
    expect(zoomOut.classList.contains('ui-button--icon')).toBe(true)
    expect(zoomIn.classList.contains('ui-button--icon')).toBe(true)
    expect(fit.classList.contains('ui-button--sm')).toBe(true)
    expect(fit.textContent).toBe('Fit highlighted countries')
    expect(iconClasses(map, '[data-ui-world-map-zoom] > .ui-icon[aria-hidden="true"] > svg')).toEqual([
      'ui-icon__svg lucide-minus',
      'ui-icon__svg lucide-plus'
    ])
    expect(zoomOut.textContent).toBe('')
  })

  it('draws heading anchor copy feedback with catalog icons', async () => {
    const anchor = mount('lumen-heading-anchor', {}, '<h2 id="install">Install</h2>')

    await new Promise(resolve => setTimeout(resolve, 0))

    const copy = required(anchor.querySelector('lumen-copy-button'))

    expect(iconClasses(copy, 'svg')).toEqual([
      'ui-icon__svg lucide-copy ui-heading-anchor__icon',
      'ui-icon__svg lucide-check ui-heading-anchor__icon',
      'ui-icon__svg lucide-x ui-heading-anchor__icon'
    ])
  })

  it('hides the multiplication sign in missing-data legend keys from assistive technology', () => {
    const heatmap = mount('lumen-heatmap', {
      data: JSON.stringify([
        { value: 3, x: 'Mon', y: 'AM' },
        { value: null, x: 'Tue', y: 'AM' }
      ])
    })

    const calendar = mount('lumen-calendar-heatmap', {
      data: JSON.stringify([{ date: '2024-01-02', value: 3 }]),
      'end-date': '2024-01-07',
      'start-date': '2024-01-01'
    })

    for (const legend of [
      required(heatmap.querySelector('.ui-heatmap__legend')),
      required(calendar.querySelector('.ui-calendar-heatmap__legend'))
    ]) {
      expect(legend.innerHTML).toContain('<span><span aria-hidden="true">×</span> Not available</span>')
    }
  })

  it('hides the arrow between the reference and value labels of a paired comparison legend', () => {
    const chart = mount('lumen-dumbbell-chart', {
      data: JSON.stringify([{ id: 'a', label: 'A', reference: 10, value: 20 }]),
      'value-label': 'After'
    })

    expect(required(chart.querySelector('.ui-comparison-chart__legend')).innerHTML).toBe(
      '<span>Category</span><span>Before <span aria-hidden="true">→</span> After</span>'
    )
  })
})
