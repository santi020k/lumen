// cspell:words sillas
import type { LumenSeatRow, LumenSeatStatus } from '@santi020k/lumen-core'
import { afterEach, expect, test, vi } from 'vitest'

import { LumenSeatMapElement, lumenSeatMapElementConfig } from './components/seat-map.js'
import { defineLumenElement } from './element-base.js'

defineLumenElement(lumenSeatMapElementConfig, LumenSeatMapElement)

const row = (label: string, ...statuses: LumenSeatStatus[]): LumenSeatRow => ({
  label,
  seats: statuses.map((status, index) => ({ id: `${label}${index + 1}`, status }))
})

const mount = (attributes = '', parent: Element | ShadowRoot = document.body): LumenSeatMapElement => {
  parent.innerHTML = `<form><lumen-seat-map label="Choose your seats" name="seats" ${attributes}></lumen-seat-map></form>`

  const map = parent.querySelector('lumen-seat-map')

  if (!(map instanceof LumenSeatMapElement)) throw new Error('Expected a registered map')

  return map
}

const part = (map: LumenSeatMapElement, selector: string): HTMLElement => {
  const element = map.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

const input = (map: LumenSeatMapElement, id: string): HTMLInputElement => {
  const seat = map.querySelector<HTMLInputElement>(`input[value="${id}"]`)

  if (!seat) throw new Error(`Expected seat ${id}`)

  return seat
}

const form = (map: LumenSeatMapElement): HTMLFormElement => {
  const owner = map.closest('form')

  if (!owner) throw new Error('Expected a form')

  return owner
}

const submitted = (map: LumenSeatMapElement): FormDataEntryValue[] => new FormData(form(map)).getAll('seats')

const recordChanges = (map: LumenSeatMapElement): unknown[] => {
  const changes: unknown[] = []

  map.addEventListener('ui:seat-map-change', event => {
    if (event instanceof CustomEvent) changes.push(event.detail)
  })

  return changes
}

/** Lets the controller see the markup that changed. */
const settle = (): Promise<void> => Promise.resolve()

afterEach(() => {
  vi.useRealTimers()

  document.body.replaceChildren()
})

test('renders a fieldset whose checkboxes belong to the form around it', () => {
  const map = mount(`default-value='["A1"]' max="2" plan="oxo&#10;ooo"`)
  const root = part(map, '.ui-seat-map')

  expect(root.localName).toBe('fieldset')
  expect(root.parentElement).toBe(map)
  expect(map.classList.contains('ui-seat-map')).toBe(false)
  expect(root.dataset).toMatchObject({ layout: 'rows', max: '2', size: 'md', slot: 'seat-map', uiSeatMap: '' })
  expect(part(map, 'legend').textContent).toBe('Choose your seats')
  expect(part(map, '.ui-seat-map__row').getAttribute('aria-label')).toBe('Row A, 2 of 3 free')
  expect(input(map, 'A2').disabled).toBe(true)
  expect(input(map, 'A1').form).toBe(form(map))
  expect(submitted(map)).toEqual(['A1'])
  expect(map.value).toEqual(['A1'])
  expect(map.querySelectorAll('input[tabindex="0"]')).toHaveLength(1)
})

test('reads sections, tiers and labels from JSON attributes and prefers the latest source', () => {
  const map = mount()

  map.setAttribute('labels', '{"selected":"{count} sillas: {seats}"}')

  map.setAttribute('tiers', '[{"id":"front","label":"Front row","price":"$24","tone":"accent"},{"label":"No id"}]')

  map.setAttribute(
    'sections',
    '[{"id":"stalls","rows":[{"label":1,"seats":[{"id":101,"label":1,"tier":"front"},null,{"id":"102"}]}]}]'
  )

  map.setAttribute('default-value', '[101]')

  expect(input(map, '101').getAttribute('aria-label')).toBe('Seat 1, Front row, $24')
  expect(part(map, '.ui-seat-map__key-item').textContent).toBe('Front row, $24')
  expect(part(map, 'output').textContent).toBe('1 sillas: 101')

  map.sections = [{ id: 'balcony', rows: [row('B', 'available')] }]

  expect(map.querySelectorAll('input')).toHaveLength(1)

  map.setAttribute('sections', 'not JSON')

  expect(map.querySelectorAll('input')).toHaveLength(0)

  map.setAttribute('plan', 'oo')

  expect(map.querySelectorAll('input')).toHaveLength(2)
})

test('keeps valid choices, the focus and the scroll position when seats change', async () => {
  const map = mount()

  map.rows = [row('A', 'available', 'available', 'available'), row('B', 'available')]

  await settle()

  const changes = recordChanges(map)
  const viewport = part(map, '.ui-seat-map__viewport')
  const seat = input(map, 'A2')

  input(map, 'A1').click()

  seat.click()

  seat.focus()

  viewport.scrollLeft = 40

  const blurred = vi.fn()

  seat.addEventListener('blur', blurred)

  // Someone else takes A1, and a new row opens in front.
  map.rows = [row('C', 'available'), row('A', 'taken', 'available', 'available'), row('B', 'available')]

  await settle()

  expect(input(map, 'A2')).toBe(seat)
  expect(map.value).toEqual(['A2'])
  expect(submitted(map)).toEqual(['A2'])
  expect(document.activeElement).toBe(seat)
  expect(blurred).not.toHaveBeenCalled()
  expect(part(map, '.ui-seat-map__viewport')).toBe(viewport)
  expect(viewport.scrollLeft).toBe(40)
  expect(part(map, 'output').textContent).toBe('1 selected: A2')
  expect(changes.at(-1)).toEqual({ selected: ['A2'] })
  expect([...map.querySelectorAll('input')].map(({ value }) => value)).toEqual(['C1', 'A1', 'A2', 'A3', 'B1'])

  // The seat moves to another row, so its control leaves the page for a moment.
  map.rows = [
    { label: 'D', seats: [{ id: 'A2' }] },
    { label: 'A', seats: [{ id: 'A3' }] }
  ]

  expect(input(map, 'A2')).toBe(seat)
  expect(document.activeElement).toBe(seat)
  expect(map.value).toEqual(['A2'])
})

test('moves the focus to a free seat, or to the plan, when the focused seat is taken', async () => {
  const map = mount()

  map.rows = [row('A', 'available', 'available', 'available', 'available')]

  await settle()

  input(map, 'A3').focus()

  // Taken in its place, where the controller sees it.
  map.rows = [row('A', 'available', 'available', 'taken', 'taken')]

  await settle()

  expect(document.activeElement).toBe(input(map, 'A2'))

  const firstRow = input(map, 'A2').closest('.ui-seat-map__row')

  // Taken and moved to another row at once, so its control left the page before the controller looked.
  map.rows = [row('B', 'available'), { label: 'A', seats: [{ id: 'A1' }, { id: 'A2', status: 'taken' }] }]

  await settle()

  expect(input(map, 'A2').disabled).toBe(true)
  expect(input(map, 'A2').closest('.ui-seat-map__row')).not.toBe(firstRow)
  expect(document.activeElement).toBe(input(map, 'A1'))
  expect(input(map, 'A1').tabIndex).toBe(0)

  // Removed.
  map.rows = [row('C', 'taken', 'available')]

  await settle()

  expect(document.activeElement).toBe(input(map, 'C2'))

  map.toggleAttribute('disabled', true)

  await settle()

  expect(document.activeElement).toBe(part(map, '.ui-seat-map__viewport'))
})

test('sets the selection without reporting a change, also before the seats arrive', async () => {
  const map = mount('required')
  const changes = recordChanges(map)

  map.value = ['A2', 'A3']

  expect(map.value).toEqual(['A2', 'A3'])

  map.rows = [row('A', 'available', 'available', 'held')]

  expect(map.value).toEqual(['A2'])

  await settle()

  changes.length = 0

  map.value = []

  await settle()

  expect(changes).toEqual([])
  expect(part(map, 'output').textContent).toBe('No seats selected')
  expect(form(map).checkValidity()).toBe(false)
  expect(input(map, 'A1').validationMessage).toBe('Choose a seat')

  map.value = ['A1']

  await settle()

  expect(changes).toEqual([])
  expect(input(map, 'A1').checked).toBe(true)
  expect(input(map, 'A1').tabIndex).toBe(0)
  expect(form(map).checkValidity()).toBe(true)
})

test('returns to the default seats after a form reset', () => {
  vi.useFakeTimers()

  const map = mount(`default-value='["A1"]' plan="ooo"`)

  input(map, 'A2').click()

  expect(map.value).toEqual(['A1', 'A2'])

  const changes = recordChanges(map)

  form(map).reset()

  vi.runAllTimers()

  expect(changes).toEqual([])

  expect(map.value).toEqual(['A1'])
  expect(part(map, 'output').textContent).toBe('1 selected: A1')

  map.setAttribute('default-value', '["A3"]')

  expect(map.value).toEqual(['A3'])
})

test('applies the maximum and follows a new one', () => {
  const map = mount('max="1" plan="ooo"')

  input(map, 'A1').click()

  input(map, 'A2').click()

  expect(map.value).toEqual(['A2'])

  map.setAttribute('max', '2')

  input(map, 'A1').click()

  input(map, 'A3').click()

  expect(map.value).toEqual(['A1', 'A2'])
  expect(part(map, 'output').textContent).toBe('You can choose up to 2')
})

test('turns the state attributes into the fieldset and its parts', () => {
  const map = mount('disabled layout="arc" plan="oo" show-key="false" show-summary="false" size="lg"')
  const root = part(map, '.ui-seat-map')

  expect(root.hasAttribute('disabled')).toBe(true)
  expect(submitted(map)).toEqual([])
  expect(root.dataset.size).toBe('lg')
  expect(part(map, '.ui-seat-map__stage').textContent).toBe('Stage')
  expect(map.querySelector('.ui-seat-map__key')).toBeNull()
  expect(part(map, 'output').className).toBe('ui-seat-map__summary ui-sr-only')

  map.removeAttribute('disabled')

  map.setAttribute('show-key', 'true')

  map.setAttribute('show-summary', 'true')

  map.setAttribute('stage', 'false')

  expect(root.hasAttribute('disabled')).toBe(false)
  expect(map.querySelector('.ui-seat-map__stage')).toBeNull()
  expect(root.lastElementChild?.previousElementSibling).toBe(part(map, '.ui-seat-map__key'))
  expect(part(map, 'output').className).toBe('ui-seat-map__summary')
})

test('becomes a figure while it is read-only and keeps the choice', () => {
  const map = mount('plan="oox"')

  input(map, 'A2').click()

  map.setAttribute('read-only', '')

  const root = part(map, '.ui-seat-map')

  expect(root.localName).toBe('figure')
  expect(map.childElementCount).toBe(1)
  expect(root.hasAttribute('data-ui-seat-map')).toBe(false)
  expect(map.querySelector('input')).toBeNull()
  expect(part(map, '.ui-seat-map__plan').getAttribute('role')).toBe('img')
  expect(part(map, '.ui-seat-map__plan').getAttribute('aria-label')).toBe('Choose your seats, 1 of 3 taken')
  expect(map.value).toEqual(['A2'])

  map.removeAttribute('read-only')

  expect(submitted(map)).toEqual(['A2'])
  expect(map.querySelectorAll('input[tabindex="0"]')).toHaveLength(1)
})

test('shows a capacity without controls', () => {
  const map = mount()

  map.capacity = { held: 8, taken: 52, total: 80 }

  expect(part(map, 'figure').hasAttribute('data-readonly')).toBe(true)
  expect(part(map, 'output').textContent).toBe('52 of 80 taken, 8 held')
  expect(map.querySelectorAll('.ui-seat-map__plan .ui-seat-map__seat')).toHaveLength(80)
})

test('works in a shadow root and after it moves', () => {
  vi.useFakeTimers()

  const host = document.createElement('div')

  document.body.append(host)

  const map = mount(`default-value='["A1"]' plan="ooo"`, host.attachShadow({ mode: 'open' }))
  const seat = input(map, 'A2')
  const scope = map.getRootNode()

  seat.focus()

  map.rows = [
    { label: 'B', seats: [{ id: 'A2' }] },
    { label: 'A', seats: [{ id: 'A1' }] }
  ]

  expect(scope instanceof ShadowRoot && scope.activeElement === seat).toBe(true)

  seat.click()

  expect(submitted(map)).toEqual(['A2', 'A1'])

  form(map).reset()

  vi.runAllTimers()

  expect(part(map, 'output').textContent).toBe('1 selected: A1')

  seat.click()

  document.body.append(map)

  expect(map.value).toEqual(['A2', 'A1'])
  expect(map.querySelectorAll('input[tabindex="0"]')).toHaveLength(1)
})
