// @vitest-environment jsdom

import type { LumenComboSeries } from '@santi020k/lumen-core'
import { loadLumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'
import { beforeAll, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

beforeAll(async () => {
  defineLumenElements(customElements)
  // Chart and phone elements register once their modules load, and phone elements resolve numbers
  // synchronously once the phone engine has loaded.
  await Promise.all([
    customElements.whenDefined('lumen-bar-chart'),
    customElements.whenDefined('lumen-phone-input'),
    loadLumenPhoneEngine()
  ])
})

beforeEach(() => {
  document.body.innerHTML = ''
})

const connect = (tagName: string, attributes: Record<string, string> = {}): HTMLElement => {
  const element = document.createElement(tagName)

  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }

  document.body.append(element)

  return element
}

const classesOf = (element: HTMLElement): string[] => [...element.classList].sort()
const requiredElement = <ElementType extends Element>(element: ElementType | null): ElementType => {
  if (!element) throw new Error('Expected the rendered element to exist.')

  return element
}

describe('@santi020k/lumen-elements primitives', () => {
  it('applies base classes for presentational primitives', () => {
    expect(classesOf(connect('lumen-avatar'))).toEqual(['ui-avatar'])
    expect(classesOf(connect('lumen-skeleton'))).toEqual(['ui-skeleton'])
    expect(classesOf(connect('lumen-kbd'))).toEqual(['ui-kbd'])
    expect(classesOf(connect('lumen-label'))).toEqual(['ui-label'])
    expect(classesOf(connect('lumen-button-group'))).toEqual(['ui-button-group'])
    expect(classesOf(connect('lumen-spinner'))).toEqual(['ui-spinner'])
    expect(classesOf(connect('lumen-accordion'))).toEqual(['ui-accordion'])
  })

  it('maps badge variants to modifier classes', () => {
    expect(classesOf(connect('lumen-badge'))).toEqual(['ui-badge', 'ui-badge--default'].sort())
    expect(classesOf(connect('lumen-badge', { variant: 'secondary' }))).toEqual(
      ['ui-badge', 'ui-badge--secondary'].sort()
    )
    expect(classesOf(connect('lumen-badge', { variant: 'success' }))).toEqual(['ui-badge', 'ui-badge--success'].sort())
  })

  it('opts monochrome images into dark-theme inversion', () => {
    expect(classesOf(connect('lumen-image'))).toEqual(['ui-image', 'ui-image--fit-cover', 'ui-image--radius-lg'].sort())
    expect(classesOf(connect('lumen-image', { 'invert-on-dark': '' }))).toEqual(
      ['ui-image', 'ui-image--fit-cover', 'ui-image--invert-dark', 'ui-image--radius-lg'].sort()
    )
  })

  it('pins a floating badge only when it has a placement', () => {
    expect(classesOf(connect('lumen-floating-badge'))).toEqual(['ui-floating-badge'])
    expect(classesOf(connect('lumen-floating-badge', { placement: 'top-end' }))).toEqual(
      ['ui-floating-badge', 'ui-floating-badge--top-end'].sort()
    )
  })

  it('omits marker modifier for the default variant', () => {
    expect(classesOf(connect('lumen-marker'))).toEqual(['ui-marker'])
    expect(classesOf(connect('lumen-marker', { variant: 'success' }))).toEqual(
      ['ui-marker', 'ui-marker--success'].sort()
    )
  })

  it('maps pill variants to semantic modifier classes', () => {
    expect(classesOf(connect('lumen-pill'))).toEqual(['ui-pill'])
    expect(classesOf(connect('lumen-pill', { variant: 'brand' }))).toEqual(['ui-pill', 'ui-pill--brand'].sort())
    expect(classesOf(connect('lumen-pill', { variant: 'outline' }))).toEqual(['ui-pill', 'ui-pill--outline'].sort())
  })

  it('marks separator orientation with class and aria attribute defaults', () => {
    const horizontal = connect('lumen-separator')
    const vertical = connect('lumen-separator', { orientation: 'vertical' })

    expect(classesOf(horizontal)).toEqual(['ui-separator', 'ui-separator--horizontal'].sort())
    expect(horizontal.getAttribute('orientation')).toBe('horizontal')
    expect(classesOf(vertical)).toEqual(['ui-separator', 'ui-separator--vertical'].sort())
  })

  it('labels conversation primitives by author', () => {
    expect(classesOf(connect('lumen-message'))).toEqual(['ui-message', 'ui-message--assistant'].sort())
    expect(classesOf(connect('lumen-message', { from: 'user' }))).toEqual(['ui-message', 'ui-message--user'].sort())
    expect(classesOf(connect('lumen-bubble'))).toEqual(['ui-bubble'])
    expect(classesOf(connect('lumen-bubble', { from: 'user' }))).toEqual(['ui-bubble', 'ui-bubble--user'].sort())
  })

  it('sets default attributes on native form primitives', () => {
    const checkbox = connect('lumen-checkbox')
    const toggle = connect('lumen-switch')
    const slider = connect('lumen-slider')
    const textarea = connect('lumen-textarea')

    expect(checkbox.getAttribute('type')).toBe('checkbox')
    expect(classesOf(checkbox)).toEqual(['ui-checkbox'])
    expect(toggle.getAttribute('type')).toBe('checkbox')
    expect(toggle.getAttribute('role')).toBe('switch')
    expect(slider.getAttribute('type')).toBe('range')
    expect(textarea.getAttribute('rows')).toBe('4')
  })

  it('builds and validates an international phone control from country metadata', () => {
    const phone = connect('lumen-phone-input', {
      country: 'CO',
      locale: 'en-US',
      value: '6015550123'
    })
    const country = phone.querySelector<HTMLSelectElement>('.ui-phone-input__country')
    const number = phone.querySelector<HTMLInputElement>('.ui-phone-input__number')

    expect(country?.options.length).toBeGreaterThan(200)
    expect(country?.value).toBe('CO')
    expect(number?.value.replaceAll(/\D/g, '')).toBe('6015550123')
    expect(phone.dataset.e164).toBe('+576015550123')
    expect(phone.dataset.valid).toBe('true')

    if (!number) throw new Error('Expected generated phone input')

    number.value = '+1 212 555 0123'
    number.dispatchEvent(new Event('input', { bubbles: true }))

    expect(country?.value).toBe('US')
    expect(phone.dataset.e164).toBe('+12125550123')
  })

  it('sets landmark and role defaults', () => {
    expect(connect('lumen-breadcrumb').getAttribute('aria-label')).toBe('Breadcrumb')
    expect(connect('lumen-pagination').getAttribute('aria-label')).toBe('Pagination')
    expect(connect('lumen-tag-group').getAttribute('role')).toBe('list')
    expect(connect('lumen-progress').getAttribute('role')).toBe('progressbar')
    const scrollProgress = connect('lumen-scroll-progress')

    expect(scrollProgress.getAttribute('aria-label')).toBe('Reading progress')
    expect(scrollProgress.getAttribute('aria-valuenow')).toBe('0')
    expect(scrollProgress.getAttribute('role')).toBe('progressbar')
    expect(scrollProgress.querySelector('.ui-scroll-progress__bar')).not.toBeNull()
    expect(connect('lumen-radio-group').hasAttribute('data-ui-radio-group')).toBe(true)
    expect(connect('lumen-collapsible').hasAttribute('data-ui-collapsible')).toBe(true)
  })

  it('synchronizes progress attributes and the stable indicator part', () => {
    const progress = connect('lumen-progress', { max: '80', value: '40' })
    const indicator = progress.querySelector<HTMLElement>('[data-slot="progress-indicator"]')

    expect(progress.getAttribute('aria-valuemax')).toBe('80')
    expect(progress.getAttribute('aria-valuenow')).toBe('40')
    expect(indicator?.style.width).toBe('50%')

    progress.setAttribute('value', '80')

    expect(progress.getAttribute('aria-valuenow')).toBe('80')
    expect(indicator?.style.width).toBe('100%')
  })

  it('copies arbitrary values and exposes success state', async () => {
    const writeText = vi.fn(() => Promise.resolve())

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    })

    const copyButton = document.createElement('lumen-copy-button')

    copyButton.setAttribute('value', 'Invite link')
    copyButton.textContent = 'Copy invite'
    document.body.append(copyButton)

    copyButton.click()

    await Promise.resolve()

    expect(writeText).toHaveBeenCalledWith('Invite link')
    expect(copyButton.dataset.state).toBe('copied')
    expect(copyButton.getAttribute('aria-label')).toBe('Copied to clipboard')
    expect(copyButton.dataset.slot).toBe('copy-button')
    expect(copyButton.querySelector('[data-slot="copy-idle"]')?.textContent).toBe('Copy invite')
    expect(copyButton.querySelector('[data-slot="copy-idle"]')?.hasAttribute('hidden')).toBe(true)
    expect(copyButton.querySelector('[data-slot="copy-copied"]')?.textContent).toBe('Copied to clipboard')
    expect(copyButton.querySelector('[data-slot="copy-copied"]')?.hasAttribute('hidden')).toBe(false)
    expect(copyButton.querySelector('[data-slot="copy-error"]')?.textContent).toBe('Could not copy to clipboard')
    expect(copyButton.querySelector('[data-slot="copy-error"]')?.hasAttribute('hidden')).toBe(true)
    expect(classesOf(connect('lumen-copy-button', { size: 'sm', variant: 'default' }))).toEqual(
      ['ui-button', 'ui-button--default', 'ui-button--sm', 'ui-copy-button'].sort()
    )
  })

  it('resolves glass intensity classes on structural surfaces', () => {
    expect(classesOf(connect('lumen-item', { glass: '' }))).toEqual(['ui-item', 'ui-item--glass'].sort())
    expect(classesOf(connect('lumen-item', { glass: 'strong' }))).toEqual(
      ['ui-item', 'ui-item--glass', 'ui-glass-strong'].sort()
    )
    expect(classesOf(connect('lumen-scroll-area', { glass: 'subtle' }))).toEqual(
      ['ui-scroll-area', 'ui-scroll-area--glass', 'ui-glass-subtle'].sort()
    )
    expect(classesOf(connect('lumen-date-picker', { glass: 'strong' }))).toEqual(
      ['ui-date-picker-field', 'ui-date-picker-field--glass', 'ui-glass-strong'].sort()
    )
    expect(classesOf(connect('lumen-select', { glass: 'subtle' }))).toEqual(
      ['ui-glass-subtle', 'ui-select-field', 'ui-select-field--glass'].sort()
    )
  })

  it('maps visual size independently from native size', () => {
    expect(classesOf(connect('lumen-native-select'))).toEqual(['ui-select'])
    expect(classesOf(connect('lumen-native-select', { size: 'sm' }))).toEqual(['ui-select'])
    expect(classesOf(connect('lumen-native-select', { 'visual-size': 'lg' }))).toEqual(
      ['ui-select', 'ui-select--lg'].sort()
    )
    expect(classesOf(connect('lumen-input', { 'visual-size': 'sm' }))).toEqual(['ui-input', 'ui-input--sm'].sort())
    const select = connect('lumen-select', { 'visual-size': 'lg' })

    expect(classesOf(select)).toEqual(['ui-select-field'])
    expect(select.querySelector('[data-ui-select-trigger]')?.classList.contains('ui-select--lg')).toBe(true)
  })

  it('reapplies modifier classes when attributes change', () => {
    const badge = connect('lumen-badge', { variant: 'secondary' })

    expect(badge.classList.contains('ui-badge--secondary')).toBe(true)

    badge.setAttribute('variant', 'destructive')

    expect(badge.classList.contains('ui-badge--secondary')).toBe(false)
    expect(badge.classList.contains('ui-badge--destructive')).toBe(true)
  })

  it('maps stat variants and preserves the default surface', () => {
    const defaultStat = connect('lumen-stat')
    const stat = connect('lumen-stat', { variant: 'accent' })

    expect(defaultStat.getAttribute('variant')).toBe('default')
    expect(classesOf(defaultStat)).toEqual(['ui-stat'])
    expect(classesOf(stat)).toEqual(['ui-stat', 'ui-stat--accent'].sort())

    stat.setAttribute('variant', 'glass')

    expect(classesOf(stat)).toEqual(['ui-stat', 'ui-stat--glass'].sort())

    stat.setAttribute('tone', 'danger')

    expect(classesOf(stat)).toEqual(['ui-stat', 'ui-stat--glass', 'ui-stat--tone-danger'].sort())

    stat.setAttribute('tone', 'default')

    expect(classesOf(stat)).toEqual(['ui-stat', 'ui-stat--glass'].sort())
  })

  it('positions sparkline endpoints outside the stretched SVG and honors visibility', () => {
    const sparkline = connect('lumen-sparkline', { values: '4,8' })
    const endpoint = sparkline.querySelector('.ui-sparkline__endpoint')
    expect(endpoint?.tagName).toBe('SPAN')
    expect(endpoint?.getAttribute('style')).toBe('left:97.5%;top:7.5%')
    expect(endpoint?.closest('svg')).toBeNull()
    sparkline.setAttribute('show-endpoint', 'false')
    expect(sparkline.querySelector('.ui-sparkline__endpoint')).toBeNull()
    sparkline.setAttribute('values', '[]')
    expect(sparkline.querySelector('.ui-sparkline__endpoint')).toBeNull()
  })

  it('renders chart elements from serializable data with accessible tables', () => {
    const series = JSON.stringify([
      {
        data: [
          { x: 'Mon', y: 4 },
          { label: '8 downloads', x: 'Tue', y: 8 }
        ],
        id: 'downloads',
        label: 'Downloads'
      }
    ])
    const bars = connect('lumen-bar-chart', {
      heading: 'Package downloads',
      orientation: 'horizontal',
      series,
      'show-legend': ''
    })
    const line = connect('lumen-line-chart', {
      'reference-value': '6',
      area: '',
      series
    })
    const pie = connect('lumen-pie-chart', {
      'center-label': 'Total',
      'center-value': '12',
      series: JSON.stringify([
        {
          data: [
            { label: 'Astro', tone: 'brand', x: 'astro', y: 8 },
            { label: 'React', x: 'react', y: 4 },
            { label: 'Unavailable', x: 'unavailable', y: -2 }
          ],
          id: 'share',
          label: 'Downloads'
        }
      ])
    })
    const sparkline = connect('lumen-sparkline', {
      label: 'Downloads increased from 4 to 8',
      values: '4,8'
    })
    const scatter = connect('lumen-scatter-chart', {
      series: JSON.stringify([
        {
          data: [
            { size: 12, x: 1, y: 4 },
            { size: 20, x: 2, y: 8 }
          ],
          id: 'relationship',
          label: 'Relationship'
        }
      ])
    })
    const heatmap = connect('lumen-heatmap', {
      data: JSON.stringify([{ value: 8, x: 'Mon', y: 'Morning' }])
    })
    const range = connect('lumen-range-chart', {
      data: JSON.stringify([{ high: 12, low: 4, x: 'Mon' }])
    })
    const combo = connect('lumen-combo-chart', {
      series: JSON.stringify([
        {
          data: [
            { x: 'Mon', y: 4 },
            { x: 'Tue', y: 8 }
          ],
          id: 'bars',
          label: 'Bars',
          mark: 'bar'
        },
        {
          data: [
            { x: 'Mon', y: 6 },
            { x: 'Tue', y: 10 }
          ],
          id: 'line',
          label: 'Line',
          mark: 'line'
        }
      ])
    })

    expect(bars.getAttribute('role')).toBe('figure')
    expect(bars.querySelectorAll('rect')).toHaveLength(2)
    expect(bars.querySelector('h3')?.textContent).toBe('Package downloads')
    expect(bars.querySelector('details table')?.textContent).toContain('8 downloads')
    expect(bars.querySelector('[data-ui-chart-summary]')?.textContent).toContain('1 series, 2 points')
    expect(line.querySelector('.ui-line-chart__line')).not.toBeNull()
    expect(line.querySelector('.ui-chart__reference')).not.toBeNull()
    expect(pie.querySelectorAll('.ui-pie-chart__slices path')).toHaveLength(2)
    expect(pie.querySelector('[data-ui-chart-summary]')?.textContent).toContain('1 series, 2 points')
    expect(pie.querySelector('.ui-pie-chart__center')?.textContent).toBe('12Total')
    expect(pie.querySelector('details table')?.textContent).toContain('67%')
    expect(sparkline.getAttribute('role')).toBe('img')
    expect(sparkline.getAttribute('aria-label')).toBe('Downloads increased from 4 to 8')
    expect(sparkline.querySelector('.ui-sparkline__line')).not.toBeNull()

    expect(scatter.querySelectorAll('.ui-scatter-chart__marks circle')).toHaveLength(2)
    expect(scatter.querySelector('details table')?.textContent).toContain('Size')
    expect(scatter.querySelector('details table')?.textContent).toContain('20')
    expect(heatmap.querySelectorAll('.ui-heatmap__cells rect')).toHaveLength(1)
    expect(heatmap.querySelectorAll('.ui-heatmap__missing')).toHaveLength(0)
    expect(range.querySelector('.ui-range-chart__area')).not.toBeNull()
    expect(combo.querySelector('.ui-bar-chart__marks rect')).not.toBeNull()
    expect(combo.querySelector('.ui-line-chart__line')).not.toBeNull()

    bars.setAttribute('legend-label', 'Localized legend')
    bars.setAttribute('category-label', 'Localized category')
    bars.setAttribute('view-data-label', 'Localized data action')

    expect(requiredElement(bars.querySelector('.ui-chart__legend')).getAttribute('aria-label')).toBe('Localized legend')
    expect(requiredElement(bars.querySelector('details summary')).textContent).toBe('Localized data action')
    expect(requiredElement(bars.querySelector('details thead th')).textContent).toBe('Localized category')
  })

  it('renders the empty state when chart series contain no usable data', () => {
    const series = JSON.stringify([
      {
        data: [],
        id: 'downloads',
        label: 'Downloads'
      }
    ])

    for (const tagName of ['lumen-bar-chart', 'lumen-line-chart', 'lumen-pie-chart']) {
      const chart = connect(tagName, { series })

      expect(chart.querySelector('.ui-chart__empty')?.textContent).toBe('No chart data available.')
      expect(chart.querySelector('.ui-chart__plot')).toBeNull()
      expect(chart.querySelector('.ui-chart__data')).toBeNull()
      expect(chart.querySelector('[data-ui-chart-summary]')?.textContent).toBe('No chart data available.')
    }
  })

  it('centers singleton labels and separates concise dates from full chart details', () => {
    const chart = connect('lumen-line-chart', {
      series: JSON.stringify([{ data: [{ x: '2026-09-01', xLabel: 'Sep 1', y: 4 }], id: 'daily', label: 'Daily' }])
    })

    expect(Reflect.set(chart, 'categoryFormatter', () => 'September 1, 2026')).toBe(true)

    const label = requiredElement(chart.querySelector('.ui-chart__axis-labels text'))
    const mark = requiredElement(chart.querySelector('circle'))

    expect(label.textContent).toBe('Sep 1')
    expect(label.getAttribute('x')).toBe(mark.getAttribute('cx'))
    expect(mark.querySelector('title')?.textContent).toBe('September 1, 2026 · Daily: 4')
    expect(chart.querySelector('tbody th')?.textContent).toBe('September 1, 2026')
    expect(chart.querySelector('.ui-chart__plot')?.getAttribute('tabindex')).toBe('0')
  })

  it('keeps duplicate category marks and fallback values consistent', () => {
    for (const tag of ['lumen-line-chart', 'lumen-bar-chart']) {
      const chart = connect(tag, {
        series: JSON.stringify([
          {
            data: [
              { x: 'A', y: 100 },
              { x: 'A', y: 160 },
              { x: 'B', y: 220 }
            ],
            id: 'daily',
            label: 'Daily'
          }
        ])
      })

      expect(chart.querySelector('[data-ui-chart-summary]')?.textContent).toBe(
        '1 series, 2 points. Values range from 160 to 220.'
      )
      expect(chart.querySelector('tbody td')?.textContent).toBe('160')
      expect(chart.querySelector('svg title')?.textContent).toBe('A · Daily: 160')
    }
  })

  it('adapts category label density without dropping bars or accessible rows', () => {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const chart = connect('lumen-bar-chart', {
      series: JSON.stringify([{ id: 'monthly', label: 'Monthly', data: labels.map((x, index) => ({ x, y: index })) }])
    })

    expect(chart.querySelectorAll('.ui-chart__category-labels--compact text').length).toBeLessThan(
      chart.querySelectorAll('.ui-chart__category-labels--regular text').length
    )
    expect(chart.querySelectorAll('rect')).toHaveLength(12)
    expect(chart.querySelectorAll('tbody tr')).toHaveLength(12)
  })

  it('formats bar axes and retains repeated display labels with distinct keys', () => {
    const chart = connect('lumen-bar-chart', {
      series: JSON.stringify([
        {
          data: [
            { x: 'a', y: -3_000_000 },
            { x: 'b', y: 4_000_000 }
          ],
          id: 'money',
          label: 'Money'
        }
      ])
    })

    expect(Reflect.set(chart, 'categoryFormatter', (value: string | number) => `Category ${value}`)).toBe(true)
    expect(Reflect.set(chart, 'valueFormatter', (value: number) => `$ ${value}`)).toBe(true)
    expect(chart.querySelector('.ui-chart__axis-labels text')?.textContent).toBe('Category a')
    expect(chart.querySelector('.ui-chart__grid text')?.textContent).toContain('$ ')
    expect(chart.querySelector('svg title')?.textContent).toBe('Category a · Money: $ -3000000')

    expect(
      Reflect.set(chart, 'series', [
        {
          data: [
            { x: 'a', xLabel: 'Same', y: 4 },
            { x: 'b', xLabel: 'Same', y: 8 }
          ],
          id: 'daily',
          label: 'Daily'
        }
      ])
    ).toBe(true)
    expect(
      [...chart.querySelectorAll('.ui-chart__category-labels--regular text')].map(label => label.textContent)
    ).toEqual(['Same', 'Same'])
    expect(chart.querySelectorAll('rect')).toHaveLength(2)
  })

  it.each([[0, 5, 10], [-10, -5, 0], [-5, 0, 5], [7]].map(values => ({ values })))(
    'aligns combo line marks with bar centers and value endpoints for $values',
    ({ values }) => {
      const data = values.map((y, x) => ({ x, y }))

      const series: readonly LumenComboSeries[] = [
        { data, id: 'bars', label: 'Bars', mark: 'bar' },
        { data, id: 'line', label: 'Line', mark: 'line' }
      ]

      const combo = connect('lumen-combo-chart')

      expect(Reflect.set(combo, 'series', series)).toBe(true)

      const rectangles = [...combo.querySelectorAll('.ui-bar-chart__marks rect')]
      const categoryCenters = rectangles.map(rectangle =>
        Number((Number(rectangle.getAttribute('x')) + Number(rectangle.getAttribute('width')) / 2).toFixed(3))
      )
      const valueEndpoints = rectangles.map((rectangle, index) =>
        Number(
          (
            Number(rectangle.getAttribute('y')) +
            ((values[index] ?? 0) < 0 ? Number(rectangle.getAttribute('height')) : 0)
          ).toFixed(3)
        )
      )

      const linePath = combo.querySelector('.ui-line-chart__line')?.getAttribute('d') ?? ''

      const lineXCoordinates = [...linePath.matchAll(/[LM]\s+(-?\d+(?:\.\d+)?)/gu)].map(match => Number(match[1]))
      const lineYCoordinates = [...linePath.matchAll(/[LM]\s+-?\d+(?:\.\d+)?\s+(-?\d+(?:\.\d+)?)/gu)].map(match =>
        Number(match[1])
      )

      expect(categoryCenters).toHaveLength(values.length)
      expect(lineXCoordinates).toEqual(categoryCenters)
      expect(lineYCoordinates).toEqual(valueEndpoints)
    }
  )

  it('keeps programmatic chart disclosures aligned with finite rendered values', () => {
    const valueFormatter = vi.fn((value: number) => `${value} units`)
    const bars = connect('lumen-bar-chart')

    expect(
      Reflect.set(bars, 'series', [
        {
          data: [
            { x: 'Mon', y: 4 },
            { x: 'Tue', y: Number.NaN }
          ],
          id: 'downloads',
          label: 'Downloads'
        }
      ])
    ).toBe(true)
    expect(Reflect.set(bars, 'valueFormatter', valueFormatter)).toBe(true)

    expect(bars.querySelector('details table')?.textContent).toContain('Not available')
    expect(valueFormatter).toHaveBeenCalledWith(4)
    expect(valueFormatter).not.toHaveBeenCalledWith(Number.NaN)

    valueFormatter.mockClear()

    const scatter = connect('lumen-scatter-chart')

    expect(
      Reflect.set(scatter, 'series', [
        {
          data: [
            { size: 12, x: 1, y: 4 },
            { size: Number.POSITIVE_INFINITY, x: 2, y: 8 },
            { x: Number.NaN, y: 100 }
          ],
          id: 'relationship',
          label: 'Relationship'
        }
      ])
    ).toBe(true)
    expect(Reflect.set(scatter, 'valueFormatter', valueFormatter)).toBe(true)

    expect(scatter.querySelectorAll('.ui-scatter-chart__marks circle')).toHaveLength(2)
    expect(scatter.querySelector('[data-ui-chart-summary]')?.textContent).toContain(
      '1 series, 2 points. Values range from 4 to 8.'
    )
    expect(scatter.querySelector('details table')?.textContent).toContain('Not available')
    expect(valueFormatter).not.toHaveBeenCalledWith(Number.POSITIVE_INFINITY)
    expect(valueFormatter).not.toHaveBeenCalledWith(100)
  })

  it('keeps serialized combo marks attached after malformed series', () => {
    const combo = connect('lumen-combo-chart', {
      series: JSON.stringify([
        {},
        {
          data: [{ x: 'Mon', y: 4 }],
          id: 'bars',
          label: 'Bars',
          mark: 'bar'
        }
      ])
    })

    expect(combo.querySelectorAll('.ui-bar-chart__marks rect')).toHaveLength(1)
    expect(combo.querySelector('.ui-line-chart__line')).toBeNull()
  })

  it.each([
    null,
    {},
    { x: 'Bad', y: 'Morning', value: '8' },
    { x: 'Bad', y: 'Morning', value: 2, label: 4 },
    { x: 'Bad', y: 'Morning', value: 2, tone: 'invalid' }
  ])('rejects a corrupted heatmap collection atomically: %j', malformed => {
    const heatmap = connect('lumen-heatmap', {
      data: JSON.stringify([{ value: 8, x: 'Mon', y: 'Morning' }, malformed])
    })

    expect(heatmap.querySelectorAll('.ui-heatmap__cells rect')).toHaveLength(0)
    expect(heatmap.querySelector('details table tbody tr')).toBeNull()
    expect(heatmap.querySelector('.ui-chart__empty')?.textContent).toBe('No chart data available.')

    heatmap.setAttribute('data', JSON.stringify([{ value: 8, x: 'Mon', y: 'Morning', tone: 'brand' }]))
    expect(heatmap.querySelectorAll('.ui-heatmap__cells rect')).toHaveLength(1)
  })

  it('retains nonfinite JSON heatmap measurements as missing cells alongside finite zero', () => {
    const heatmap = connect('lumen-heatmap', {
      data: '[{"x":"A","y":"Row","value":1e309},{"x":"B","y":"Row","value":0}]'
    })

    expect(heatmap.querySelectorAll('.ui-heatmap__cells rect')).toHaveLength(2)
    expect(heatmap.querySelectorAll('.ui-heatmap__missing')).toHaveLength(1)
    expect(heatmap.querySelector('details table')?.textContent).toContain('Not available')
    expect(heatmap.querySelectorAll('details table tbody tr')[1]?.textContent).toContain('0')
  })

  it('marks unavailable heatmap cells while preserving semantic table gaps', () => {
    const data = JSON.stringify([
      { value: 8, x: 'Mon', y: 'Morning' },
      { value: null, x: 'Tue', y: 'Morning' }
    ])

    const heatmap = connect('lumen-heatmap', { data })

    expect(heatmap.querySelectorAll('.ui-heatmap__cells rect')).toHaveLength(2)
    expect(heatmap.querySelectorAll('.ui-heatmap__missing')).toHaveLength(1)
    expect(heatmap.querySelector('details table')?.textContent).toContain('Not available')

    heatmap.setAttribute('show-table', 'false')

    expect(heatmap.querySelector('.ui-chart__data')).toBeNull()

    const missingHeatmap = connect('lumen-heatmap', {
      data: JSON.stringify([{ value: null, x: 'Mon', y: 'Morning' }])
    })

    expect(missingHeatmap.querySelector('.ui-chart__empty')?.textContent).toBe('No chart data available.')
    expect(missingHeatmap.querySelector('details table')?.textContent).toContain('Not available')
  })

  it('renders range values in the default semantic table', () => {
    const range = connect('lumen-range-chart', {
      data: JSON.stringify([
        { high: 12, low: 4, x: 'Mon' },
        { high: null, low: null, x: 'Tue' }
      ])
    })

    const table = range.querySelector('details table')

    expect(table?.textContent).toContain('Mon')
    expect(table?.textContent).toContain('4')
    expect(table?.textContent).toContain('12')
    expect(table?.textContent).toContain('Not available')

    range.setAttribute('show-table', 'false')

    expect(range.querySelector('.ui-chart__data')).toBeNull()
  })
})

test('bar and area motion identities follow stable data across rerenders', () => {
  for (const tag of ['lumen-bar-chart', 'lumen-line-chart']) {
    const chart = connect(tag, {
      area: '',
      series: JSON.stringify([{ id: 'tasks', label: 'Tasks', data: [{ id: 'stable', x: 'Monday', y: 10 }] }])
    })
    const selector = tag === 'lumen-bar-chart' ? '.ui-bar-chart__marks rect' : '.ui-line-chart__area'
    const key = requiredElement(chart.querySelector(selector)).getAttribute('data-ui-chart-motion-key')

    expect(key).toBeTruthy()
    chart.setAttribute(
      'series',
      JSON.stringify([{ id: 'tasks', label: 'Tasks', data: [{ id: 'stable', x: 'Tuesday', y: 30 }] }])
    )
    expect(requiredElement(chart.querySelector(selector)).getAttribute('data-ui-chart-motion-key')).toBe(key)
    expect(chart.textContent).toContain('30')
  }
})
