// cspell:words Japón planeado Rutas
import { afterEach, expect, test, vi } from 'vitest'

import { defineLumenWorldMap, LumenWorldMapElement } from './components/world-map.js'

defineLumenWorldMap()

const countries = [
  { id: 'CO', labelX: 300, labelY: 220, name: 'Colombia', path: 'M0 0L10 0L10 10Z' },
  { id: 'JP', labelX: 820, labelY: 140, name: 'Japan', path: 'M20 0L30 0L30 10Z' }
]

const fixture = () => {
  const map = document.createElement('lumen-world-map')

  if (!(map instanceof LumenWorldMapElement)) throw new Error('Expected registered map')

  map.countries = countries
  map.highlightedCountries = ['co']
  map.setAttribute('label', 'Destinations')
  document.body.append(map)

  return map
}

afterEach(() => {
  document.body.replaceChildren()
})

test('renders explicit geometry with unique pattern ids and accessible country names', () => {
  const first = fixture()
  const second = fixture()

  expect(first.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Destinations')
  expect(first.querySelector('.ui-world-map__highlights')?.textContent).toBe('Colombia')
  expect(first.querySelector('pattern')?.id).not.toBe(second.querySelector('pattern')?.id)
  expect(first.dataset.slot).toBe('world-map')
  expect(first.querySelector('[data-slot="world-map-frame"]')).not.toBeNull()
  expect(first.querySelector('[data-slot="world-map-zoom-controls"]')).not.toBeNull()
})

test('country clicks and the keyboard chooser share the reflected selection event', () => {
  const map = fixture()
  const listener = vi.fn()

  map.addEventListener('ui:world-map-select', listener)
  map.querySelector('[data-country="CO"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(map.selectedCountry).toBe('CO')
  expect(map.querySelector('.ui-world-map__inspection')?.textContent).toBe('Colombia')
  const select = map.querySelector('select')

  if (!select) throw new Error('Expected country chooser')

  select.focus()
  select.value = 'JP'
  select.dispatchEvent(new Event('change'))
  expect(map.querySelector('.ui-world-map__selection')?.getAttribute('d')).toBe(
    map.querySelector('[data-country="JP"]')?.getAttribute('d')
  )
  expect(map.selectedCountry).toBe('JP')
  expect(document.activeElement).toBe(select)
  expect(listener).toHaveBeenCalledTimes(2)
  const event: unknown = listener.mock.calls[1]?.[0]

  if (!(event instanceof CustomEvent)) throw new Error('Expected select event')

  expect(event.detail).toEqual({ countryId: 'JP', highlighted: false, label: 'Japan' })
})

test('malformed JSON and invalid records degrade to an empty map without injecting HTML', () => {
  const map = fixture()

  map.setAttribute('countries', '{broken')
  expect(map.countries).toEqual([])
  map.setAttribute('countries', JSON.stringify([null, {}, countries[0], countries[0]]))
  expect(map.countries).toHaveLength(1)
  map.labels = { CO: '<img src=x onerror=alert(1)>' }
  expect(map.querySelector('img')).toBeNull()
  expect(map.querySelector('title')?.textContent).toContain('<img')
})

test('updates geometry, labels, markers and selection through properties and attributes', () => {
  const map = fixture()

  map.selectedCountry = ' jp '
  map.labels = { JP: '日本' }
  map.markers = [{ id: 'tokyo', label: 'Tokyo', latitude: 35.68, longitude: 139.69 }]
  expect(map.querySelector('select')?.value).toBe('JP')
  expect(map.querySelector('.ui-world-map__inspection')?.textContent).toBe('日本')
  expect(map.querySelector('[aria-label="Map markers"]')?.textContent).toBe('Tokyo')
  map.countries = countries.filter(country => country.id === 'CO')
  expect(map.selectedCountry).toBe('')
  expect(map.querySelector('.ui-world-map__country--selected')).toBeNull()
})

test('reconnects without duplicate listeners and aborts detached controls', () => {
  const map = fixture()
  const listener = vi.fn()
  const detached = map.querySelector('[data-country="JP"]')

  map.addEventListener('ui:world-map-select', listener)
  map.remove()
  document.body.append(map)
  detached?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(map.selectedCountry).toBe('')
  map.querySelector('[data-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(listener).toHaveBeenCalledOnce()
})

test('noninteractive solid maps retain highlights and suppress country selection', () => {
  const map = fixture()

  map.setAttribute('interactive', 'false')
  map.setAttribute('variant', 'solid')
  expect(map.querySelector('select')).toBeNull()
  expect(map.querySelector('pattern')).toBeNull()
  map.querySelector('[data-country="JP"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(map.selectedCountry).toBe('')
  expect(map.querySelector('.ui-world-map__highlights')?.textContent).toBe('Colombia')
})

test('zoom controls work independently of country selection and can be disabled', () => {
  const map = fixture()

  map.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')?.click()
  expect(map.querySelector('output')?.value).toBe('150%')
  map.selectedCountry = 'JP'
  expect(map.querySelector('output')?.value).toBe('150%')
  map.setAttribute('zoomable', 'false')
  expect(map.querySelector('[data-ui-world-map-zoom]')).toBeNull()
})

test('the fit control uses reflected highlighted countries without changing selection', () => {
  const map = fixture()
  const country = map.querySelector<SVGPathElement>('[data-country="CO"]')
  if (!country) throw new Error('Expected country geometry')
  country.getBBox = () => new DOMRect(100, 100, 10, 10)
  map.selectedCountry = 'JP'
  map.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="fit"]')?.click()
  expect(map.querySelector('output')?.textContent).toBe('800%')
  expect(map.selectedCountry).toBe('JP')
})

const routes = [
  { from: 'CO', to: 'JP' },
  { from: 'JP', id: 'home', label: 'Way home', status: 'done', to: 'CO' }
] as const

const layers = (map: HTMLElement): (string | null)[] =>
  Array.from(map.querySelector('.ui-world-map__plot')?.children ?? []).map(
    layer => layer.getAttribute('class') ?? layer.localName
  )

const routeNames = (map: HTMLElement, list = 'Routes'): (string | null)[] =>
  Array.from(map.querySelectorAll(`[aria-label="${list}"] > li`)).map(item => item.textContent)

test.each(['dotted', 'solid'])('draws routes between the land and the markers of a %s map', variant => {
  const map = fixture()

  map.setAttribute('variant', variant)
  expect(map.querySelector('mask, .ui-world-map__routes, [mask], [aria-label="Routes"]')).toBeNull()
  map.routes = routes
  const room = map.querySelector('mask')
  const lines = Array.from(map.querySelectorAll('.ui-world-map__route'))

  expect(layers(map)).toEqual([
    ...(variant === 'dotted' ? ['defs'] : []),
    'mask',
    'ui-world-map__countries',
    'ui-world-map__routes',
    'ui-world-map__markers',
    'ui-world-map__selection'
  ])
  expect(room?.id).toMatch(/-route-room$/u)
  expect(map.querySelector('.ui-world-map__countries')?.getAttribute('mask')).toBe(`url(#${room?.id})`)
  expect(lines.map(line => [line.getAttribute('data-ui-world-map-route'), line.getAttribute('data-status')])).toEqual([
    ['CO-JP', 'planned'],
    ['home', 'done']
  ])
  expect(Array.from(map.querySelectorAll('.ui-world-map__route-room')).map(path => path.getAttribute('d'))).toEqual(
    lines.map(line => line.getAttribute('d'))
  )
  expect(lines.flatMap(line => Array.from(line.children))).toEqual([])
  expect(routeNames(map)).toEqual(['Colombia to Japan, planned', 'Way home, done'])
  expect(map.querySelector('[aria-label="Map markers"]')?.nextElementSibling?.getAttribute('aria-label')).toBe('Routes')
  map.routes = []
  expect(map.querySelector('mask, .ui-world-map__routes, [mask], [aria-label="Routes"]')).toBeNull()
})

test('reads routes and their copy from JSON attributes and drops malformed ones', () => {
  const map = fixture()

  map.setAttribute('routes', JSON.stringify([null, { from: 'CO' }, { from: 'CO', to: 'ZZ' }, routes[0]]))
  map.setAttribute('route-labels', JSON.stringify({ list: 'Rutas', planned: 'planeado', route: 7 }))
  expect(map.routes).toEqual([{ from: 'CO', to: 'ZZ' }, routes[0]])
  expect(routeNames(map, 'Rutas')).toEqual(['Colombia to Japan, planeado'])
  map.labels = { JP: 'Japón' }
  expect(routeNames(map, 'Rutas')).toEqual(['Colombia to Japón, planeado'])
  map.setAttribute('routes', '{broken')
  expect(map.routes).toEqual([])
  expect(map.querySelector('mask, .ui-world-map__routes, [aria-label="Rutas"]')).toBeNull()
})

test('swaps routes, markers and countries without losing the zoom, the selection or focus', () => {
  const map = fixture()
  const select = map.querySelector('select')
  const chile = { id: 'CL', labelX: 303, labelY: 320, name: 'Chile', path: 'M40 0L50 0L50 10Z' }

  if (!select) throw new Error('Expected country chooser')

  map.selectedCountry = 'JP'
  map.routes = routes
  map.querySelector<HTMLButtonElement>('[data-ui-world-map-zoom="in"]')?.click()
  select.focus()
  map.routes = [routes[1]]
  map.markers = [{ id: 'tokyo', label: 'Tokyo', latitude: 35.68, longitude: 139.69 }]
  map.countries = [countries[1] ?? chile, chile]
  expect(routeNames(map)).toEqual([])
  map.countries = [...countries, chile]
  map.routes = [...routes, { from: 'CL', to: 'JP' }]
  expect(routeNames(map)).toEqual(['Colombia to Japan, planned', 'Way home, done', 'Chile to Japan, planned'])
  expect(map.querySelectorAll('mask, .ui-world-map__routes, [aria-label="Routes"]')).toHaveLength(3)
  expect(map.querySelector('[aria-label="Map markers"]')?.textContent).toBe('Tokyo')
  expect(map.querySelector('output')?.value).toBe('150%')
  expect(map.selectedCountry).toBe('JP')
  expect(map.querySelector('.ui-world-map__country--selected')?.getAttribute('data-country')).toBe('JP')
  expect(map.querySelector('.ui-world-map__highlights')?.textContent).toBe('Colombia')
  expect(map.querySelector('select')).toBe(select)
  expect(select.value).toBe('JP')
  expect(Array.from(select.options).map(({ value }) => value)).toEqual(['', 'CO', 'JP', 'CL'])
  expect(document.activeElement).toBe(select)
  const listener = vi.fn()

  map.addEventListener('ui:world-map-select', listener)
  map.querySelector('[data-country="CL"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(listener).toHaveBeenCalledOnce()
  expect(map.selectedCountry).toBe('CL')
})

test('fits the highlighted countries when the first countries arrive after the map is in the page', () => {
  const map = document.createElement('lumen-world-map')

  if (!(map instanceof LumenWorldMapElement)) throw new Error('Expected registered map')

  map.setAttribute('initial-view', 'highlighted')
  map.setAttribute('highlighted-countries', '["CO"]')
  document.body.append(map)
  const prototype: object = Reflect.getPrototypeOf(document.createElementNS('http://www.w3.org/2000/svg', 'path')) ?? {}

  // jsdom has no geometry, so every shape reports the same small box.
  Reflect.set(prototype, 'getBBox', () => new DOMRect(100, 100, 10, 10))
  map.countries = countries
  Reflect.deleteProperty(prototype, 'getBBox')
  expect(map.querySelector('output')?.value).toBe('800%')
})
