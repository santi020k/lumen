// @vitest-environment jsdom
// cspell:words Japón planeado Rutas
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { WorldMap } from './world-map.js'

let container: HTMLDivElement
let root: Root

const countries = [
  { id: 'CO', labelX: 300, labelY: 220, name: 'Colombia', path: 'M0 0L10 0L10 10Z' },
  { id: 'JP', labelX: 820, labelY: 140, name: 'Japan', path: 'M20 20L30 20L30 30Z' }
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
})

const path = (id: string): SVGPathElement => {
  const expectedPath = countries.find(country => country.id === id)?.path
  const match = Array.from(container.querySelectorAll<SVGPathElement>('.ui-world-map__country')).find(
    candidate => candidate.getAttribute('d') === expectedPath
  )

  if (!match) throw new Error(`Expected a rendered path for country ${id}`)

  return match
}

test('fit controls follow asynchronously updated highlights without resetting zoom', () => {
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', highlightedCountries: [] }))
  })
  const fit = container.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="fit"]')
  expect(fit?.disabled).toBe(true)
  act(() => container.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')?.click())
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', highlightedCountries: ['CO'] }))
  })
  expect(fit?.disabled).toBe(false)
  expect(container.querySelector('output')?.value).toBe('150%')
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', highlightedCountries: [] }))
  })
  expect(fit?.disabled).toBe(true)
  expect(container.querySelector('output')?.value).toBe('150%')
})

test('clicking an uncontrolled map selects the country and fires a typed callback', () => {
  const onCountrySelect = vi.fn()

  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', onCountrySelect }))
  })

  act(() => {
    path('CO').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })

  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(container.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe(path('CO').getAttribute('d'))
  expect(onCountrySelect).toHaveBeenCalledWith({ countryId: 'CO', highlighted: false, label: 'Colombia' })
  expect(container.querySelector('.ui-world-map__inspection')?.textContent).toBe('Colombia')
})

test('a controlled selection persists through re-render and source updates', () => {
  const onCountrySelect = vi.fn()

  act(() => {
    root.render(
      createElement(WorldMap, {
        countries,
        label: 'World map',
        onCountrySelect,
        selectedCountry: 'CO'
      })
    )
  })
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(true)

  act(() => {
    path('JP').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })

  expect(onCountrySelect).toHaveBeenCalledWith({ countryId: 'JP', highlighted: false, label: 'Japan' })
  expect(path('JP').classList.contains('ui-world-map__country--selected')).toBe(false)
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(true)

  act(() => {
    root.render(
      createElement(WorldMap, {
        countries,
        label: 'World map',
        onCountrySelect,
        selectedCountry: 'JP'
      })
    )
  })
  expect(path('JP').classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(false)
})

test('controlled country clearing requests an empty value and waits for the host', () => {
  const onCountrySelect = vi.fn()
  const onSelectedCountryChange = vi.fn<(countryId: string) => void>()
  const props = { countries, label: 'World map', onCountrySelect, onSelectedCountryChange }

  act(() => {
    root.render(createElement(WorldMap, { ...props, selectedCountry: 'CO' }))
  })
  const select = container.querySelector('select')
  if (!select) throw new Error('Expected a select control')

  act(() => {
    select.value = ''
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(onSelectedCountryChange).toHaveBeenCalledExactlyOnceWith('')
  expect(onCountrySelect).not.toHaveBeenCalled()
  expect(select.value).toBe('CO')
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(true)

  act(() => {
    root.render(createElement(WorldMap, { ...props, selectedCountry: '' }))
  })
  expect(select.value).toBe('')
  expect(container.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe('')
  expect(container.querySelector('.ui-world-map__country--selected')).toBeNull()

  act(() => {
    path('JP').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  expect(onSelectedCountryChange).toHaveBeenLastCalledWith('JP')
  expect(onCountrySelect).toHaveBeenCalledExactlyOnceWith({ countryId: 'JP', highlighted: false, label: 'Japan' })
  expect(select.value).toBe('')
})

test('uncontrolled clearing notifies the host and removes the selected country', () => {
  const onSelectedCountryChange = vi.fn<(countryId: string) => void>()

  act(() => {
    root.render(
      createElement(WorldMap, { countries, label: 'Map', defaultSelectedCountry: 'CO', onSelectedCountryChange })
    )
  })
  const select = container.querySelector('select')
  if (!select) throw new Error('Expected a select control')

  act(() => {
    select.value = ''
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(onSelectedCountryChange).toHaveBeenCalledExactlyOnceWith('')
  expect(select.value).toBe('')
  expect(container.querySelector('.ui-world-map__country--selected')).toBeNull()
})

test('marks highlighted countries, separate from selection, and lists their names', () => {
  act(() => {
    root.render(createElement(WorldMap, { countries, highlightedCountries: ['co'], label: 'World map' }))
  })
  expect(path('CO').classList.contains('ui-world-map__country--highlighted')).toBe(true)
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(false)
  expect(container.querySelector('.ui-world-map__highlights')?.textContent).toContain('Colombia')
})

test('renders markers at projected coordinates', () => {
  act(() => {
    root.render(
      createElement(WorldMap, {
        countries,
        label: 'World map',
        markers: [{ id: 'bogota', label: 'Bogotá', latitude: 4.711, longitude: -74.072 }]
      })
    )
  })
  const marker = container.querySelector('.ui-world-map__marker')

  expect(marker?.querySelector('title')?.textContent).toBe('Bogotá')
})

test('non-interactive maps omit the select control and ignore clicks', () => {
  const onCountrySelect = vi.fn()

  act(() => {
    root.render(createElement(WorldMap, { countries, interactive: false, label: 'World map', onCountrySelect }))
  })
  expect(container.querySelector('select')).toBeNull()

  act(() => {
    path('CO').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  expect(onCountrySelect).not.toHaveBeenCalled()
})

test('the accessible select control performs the same selection as a click', () => {
  const onCountrySelect = vi.fn()

  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', onCountrySelect }))
  })
  const select = container.querySelector('select')

  if (!select) throw new Error('Expected a select control')

  act(() => {
    select.value = 'JP'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(onCountrySelect).toHaveBeenCalledWith({ countryId: 'JP', highlighted: false, label: 'Japan' })
  expect(path('JP').classList.contains('ui-world-map__country--selected')).toBe(true)
})

test('normalizes selected country codes and clears stale selection after geometry changes', () => {
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'World map', defaultSelectedCountry: ' jp ' }))
  })
  expect(path('JP').classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(container.querySelector('select')?.value).toBe('JP')
  act(() => {
    root.render(
      createElement(WorldMap, { countries: countries.filter(country => country.id === 'CO'), label: 'World map' })
    )
  })
  expect(container.querySelector('.ui-world-map__country--selected')).toBeNull()
  expect(container.querySelector('select')?.value).toBe('')
})

test('enhances zoom controls and keeps zoom through country selection', () => {
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'Map' }))
  })
  const zoomIn = container.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')

  if (!zoomIn) throw new Error('Expected zoom control')

  act(() => {
    zoomIn.click()
  })
  expect(container.querySelector('output')?.value).toBe('150%')
  act(() => {
    path('CO').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  expect(container.querySelector('output')?.value).toBe('150%')
  act(() => {
    root.render(createElement(WorldMap, { countries, label: 'Map', zoomable: false }))
  })
  expect(container.querySelector('[data-ui-world-map-zoom]')).toBeNull()
  expect(
    container.querySelector<HTMLElement>('[data-ui-world-map-viewport]')?.style.getPropertyValue('--ui-world-map-zoom')
  ).toBe('1')
})

test('regional initial view fits highlighted geometry when navigation is enabled', () => {
  act(() => {
    root.render(
      createElement(WorldMap, {
        countries,
        label: 'Region',
        highlightedCountries: ['CO'],
        initialView: 'highlighted',
        zoomable: false
      })
    )
  })
  path('CO').getBBox = () => new DOMRect(100, 100, 10, 10)
  act(() => {
    root.render(
      createElement(WorldMap, { countries, label: 'Region', highlightedCountries: ['CO'], initialView: 'highlighted' })
    )
  })
  expect(container.querySelector('output')?.textContent).toBe('800%')
  const reset = container.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="reset"]')
  act(() => {
    reset?.click()
  })
  expect(container.querySelector('output')?.textContent).toBe('100%')
})

const routeProps = {
  countries,
  label: 'World map',
  markers: [{ id: 'bogota', label: 'Bogotá', latitude: 4.711, longitude: -74.072 }]
}

const listLabels = (): (string | null)[] =>
  Array.from(container.querySelectorAll('ul.ui-sr-only')).map(list => list.getAttribute('aria-label'))

test.each(['dotted', 'solid'] as const)('draws routes between the land and the markers of a %s map', variant => {
  act(() => {
    root.render(
      createElement(WorldMap, {
        ...routeProps,
        routes: [
          { from: 'CO', to: 'JP' },
          { from: 'JP', id: 'home', label: 'Way home', status: 'done', to: 'CO' },
          { from: 'CO', to: 'ZZ' }
        ],
        variant
      })
    )
  })
  const plot = container.querySelector('.ui-world-map__plot')
  const room = container.querySelector('mask')
  const lines = Array.from(container.querySelectorAll('.ui-world-map__route'))
  const roomLines = Array.from(container.querySelectorAll('.ui-world-map__route-room'))
  const layers = Array.from(plot?.children ?? []).map(layer => layer.getAttribute('class') ?? layer.localName)

  expect(layers).toEqual([
    ...(variant === 'dotted' ? ['defs'] : []),
    'mask',
    'ui-world-map__countries',
    'ui-world-map__routes',
    'ui-world-map__markers',
    'ui-world-map__selection'
  ])
  expect(room?.id).toMatch(/-route-room$/u)
  expect(container.querySelector('.ui-world-map__countries')?.getAttribute('mask')).toBe(`url(#${room?.id})`)
  expect(room?.querySelector('rect')?.outerHTML).toContain('fill="white" height="400" width="1000"')
  expect(lines.map(line => [line.getAttribute('data-ui-world-map-route'), line.getAttribute('data-status')])).toEqual([
    ['CO-JP', 'planned'],
    ['home', 'done']
  ])
  expect(roomLines.map(line => line.getAttribute('d'))).toEqual(lines.map(line => line.getAttribute('d')))
  expect(container.querySelector('.ui-world-map__routes')?.getAttribute('aria-hidden')).toBe('true')
  expect(lines.flatMap(line => Array.from(line.children))).toEqual([])
  expect(listLabels()).toEqual(['Map markers', 'Routes'])
  expect(Array.from(container.querySelectorAll('[aria-label="Routes"] > li')).map(item => item.textContent)).toEqual([
    'Colombia to Japan, planned',
    'Way home, done'
  ])
})

test.each([[[]], [[{ from: 'CO', to: 'ZZ' }]]])('adds no route markup without a route to draw: %j', routes => {
  act(() => {
    root.render(createElement(WorldMap, { ...routeProps, routes }))
  })
  expect(container.querySelector('mask, .ui-world-map__routes, [mask]')).toBeNull()
  expect(listLabels()).toEqual(['Map markers'])
})

test('translates routes and updates them without losing the zoom, the selection or focus', () => {
  const props = {
    ...routeProps,
    defaultSelectedCountry: 'CO',
    labels: { JP: 'Japón' },
    routeLabels: { list: 'Rutas', planned: 'planeado', route: '{from} a {to}, {status}' }
  }

  act(() => {
    root.render(createElement(WorldMap, { ...props, routes: [{ from: 'CO', to: 'JP' }] }))
  })
  expect(container.querySelector('[aria-label="Rutas"]')?.textContent).toBe('Colombia a Japón, planeado')
  const viewport = container.querySelector<HTMLElement>('[data-ui-world-map-viewport]')

  viewport?.focus()
  act(() => container.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')?.click())
  act(() => {
    root.render(createElement(WorldMap, { ...props, routes: [{ from: 'JP', status: 'done', to: 'CO' }] }))
  })
  expect(container.querySelector('[aria-label="Rutas"]')?.textContent).toBe('Japón a Colombia, done')
  expect(container.querySelector('output')?.value).toBe('150%')
  expect(path('CO').classList.contains('ui-world-map__country--selected')).toBe(true)
  expect(document.activeElement).toBe(viewport)
})
