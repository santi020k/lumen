import type { LumenChartSeries } from '@santi020k/lumen-core'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { LumenBarChartElement } from './chart-elements.js'
import { defineLumenElements } from './define.js'

const series: LumenChartSeries[] = [
  {
    data: [
      { x: 'Mon', y: 2 },
      { x: 'Tue', y: 5 }
    ],
    id: 'visits',
    label: 'Visits'
  }
]

const createRegistry = () => {
  const constructors = new Map<string, CustomElementConstructor>()

  return {
    define: (name: string, elementConstructor: CustomElementConstructor) => {
      constructors.set(name, elementConstructor)
    },
    get: (name: string) => constructors.get(name)
  }
}

afterEach(() => {
  document.body.replaceChildren()

  vi.doUnmock('./chart-elements.js')

  vi.resetModules()

  vi.unstubAllGlobals()
})

describe('deferred element families', () => {
  it('registers catalog elements at once and chart elements once their module loads', async () => {
    defineLumenElements(['Button', 'BarChart'])

    expect(customElements.get('lumen-button')).toBeDefined()
    expect(customElements.get('lumen-bar-chart')).toBeUndefined()

    await customElements.whenDefined('lumen-bar-chart')

    expect(customElements.get('lumen-bar-chart')).toBe(LumenBarChartElement)
  })

  it('passes data set before registration to the chart', async () => {
    const chart = document.createElement('lumen-line-chart')

    chart.setAttribute('aria-label', 'Visits')

    Reflect.set(chart, 'series', series)

    document.body.append(chart)

    defineLumenElements(['LineChart'])

    await customElements.whenDefined('lumen-line-chart')

    expect(Object.hasOwn(chart, 'series')).toBe(false)
    expect(Reflect.get(chart, 'series')).toEqual(series)
    expect(chart.querySelector('svg')).not.toBeNull()
  })

  it('registers a phone input with the flag and number elements it renders', async () => {
    defineLumenElements(['PhoneInput'])

    expect(customElements.get('lumen-phone-input')).toBeUndefined()

    await customElements.whenDefined('lumen-phone-input')

    // Earlier tests reset the module registry, so compare with the module the registration loaded.
    const phone = await import('./phone-elements.js')

    expect(customElements.get('lumen-phone-input')).toBe(phone.LumenPhoneInputElement)
    expect(customElements.get('lumen-country-flag')).toBe(phone.LumenCountryFlagElement)
    expect(customElements.get('lumen-phone-number')).toBe(phone.LumenPhoneNumberElement)
  })

  it('reports a chart module that fails to load and loads it on the next registration', async () => {
    let failing = true

    vi.doMock('./chart-elements.js', async importOriginal => {
      if (failing) throw new Error('The chart module is unavailable.')

      return importOriginal()
    })

    vi.resetModules()

    const reportError = vi.fn()

    vi.stubGlobal('reportError', reportError)

    const { defineLumenElements: defineFreshElements } = await import('./define.js')
    const registry = createRegistry()

    defineFreshElements(['Sparkline'], registry)

    await vi.waitFor(() => {
      expect(reportError).toHaveBeenCalledOnce()
    })

    expect(registry.get('lumen-sparkline')).toBeUndefined()

    failing = false

    defineFreshElements(['Sparkline'], registry)

    await vi.waitFor(() => {
      expect(registry.get('lumen-sparkline')).toBeDefined()
    })
  })
})
