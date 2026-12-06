// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { defineLumenElements, LumenDataTableElement } from './index.js'

defineLumenElements()
afterEach(() => {
  document.body.replaceChildren()
})

const fixture = (manual = false) => {
  const element = new LumenDataTableElement()

  element.setAttribute('multi-sort', '')
  element.setAttribute('selectable', '')
  element.setAttribute('sort-priority-label', 'Orden {priority}, {direction}')
  element.setAttribute('sort-ascending-label', 'ascendente')
  element.setAttribute('sort-descending-label', 'descendente')
  if (manual) element.setAttribute('sort-mode', 'manual')
  element.innerHTML = `<table><thead><tr>
    <th data-sortable data-ui-datatable-sort-key="team">Team</th>
    <th data-sortable data-ui-datatable-sort-key="score" data-ui-datatable-sort-type="number">Score</th>
  </tr></thead><tbody>
    <tr data-value="a"><td>Alpha</td><td>20</td></tr>
    <tr data-ui-datatable-detail><td colspan="2">Detail A</td></tr>
    <tr data-value="b"><td>Beta</td><td>5</td></tr>
    <tr data-value="c"><td>Alpha</td><td>10</td></tr>
  </tbody></table>`
  document.body.append(element)
  const events: unknown[] = []

  element.addEventListener('ui:data-table-sort-change', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      events.push(detail)
    }
  })
  const button = (key: string) => {
    const value = element.querySelector<HTMLButtonElement>(`[data-ui-datatable-sort-key="${key}"] button`)

    if (!value) throw new Error('Missing sorting button')

    return value
  }
  const rows = () =>
    [...element.querySelectorAll<HTMLTableRowElement>('tbody tr')].map(row => row.dataset.value ?? row.textContent)

  return { element, events, button, rows }
}

test('Elements supports secondary mouse and keyboard sorting with selection, details and localized priorities', () => {
  const { element, events, button, rows } = fixture()

  element.querySelector<HTMLInputElement>('[data-value="a"] input')?.click()
  button('team').click()
  button('score').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }))
  expect(rows()).toEqual(['c', 'a', 'Detail A', 'b'])
  expect(button('score').querySelector('.ui-sr-only')?.textContent).toBe('Orden 2, ascendente')
  expect(element.querySelector<HTMLInputElement>('[data-value="a"] input')?.checked).toBe(true)
  expect(element.querySelector<HTMLTableCellElement>('[data-ui-datatable-detail] td')?.colSpan).toBe(3)
  button('score').dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true, cancelable: true })
  )
  expect(rows()).toEqual(['a', 'Detail A', 'c', 'b'])
  expect(button('score').querySelector('.ui-sr-only')?.textContent).toBe('Orden 2, descendente')
  expect(events.at(-1)).toEqual({
    key: 'score',
    columnIndex: 2,
    direction: 'descending',
    sorting: [
      { key: 'team', direction: 'ascending' },
      { key: 'score', direction: 'descending' }
    ]
  })
  expect(element.sorting).toEqual([
    { key: 'team', direction: 'ascending' },
    { key: 'score', direction: 'descending' }
  ])
})

test('property and attribute changes synchronize sorting silently and empty criteria restore initial order', () => {
  const { element, rows, events } = fixture()

  element.sorting = [{ key: 'score', direction: 'ascending' }]
  expect(rows()).toEqual(['b', 'c', 'a', 'Detail A'])
  expect(element.sorting).toEqual([{ key: 'score', direction: 'ascending' }])
  element.setAttribute('sorting', '[{"key":"team","direction":"ascending"},{"key":"score","direction":"ascending"}]')
  expect(rows()).toEqual(['c', 'a', 'Detail A', 'b'])
  const snapshot = element.sorting

  snapshot.length = 0
  expect(element.sorting).toHaveLength(2)
  element.setAttribute('sorting', '[]')
  expect(rows()).toEqual(['a', 'Detail A', 'b', 'c'])
  expect(element.sorting).toEqual([])
  expect(events).toEqual([])
})

test('manual mode preserves supplied row order, and reconnecting retains criteria with one listener', () => {
  const { element, button, rows, events } = fixture(true)

  button('team').click()
  button('score').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }))
  expect(rows()).toEqual(['a', 'Detail A', 'b', 'c'])
  expect(element.sorting).toHaveLength(2)
  element.remove()
  button('score').click()
  expect(events).toHaveLength(2)
  document.body.append(element)
  button('score').dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }))
  expect(events).toHaveLength(3)
  expect(element.sorting).toEqual([
    { key: 'team', direction: 'ascending' },
    { key: 'score', direction: 'descending' }
  ])
  expect(rows()).toEqual(['a', 'Detail A', 'b', 'c'])
  expect(element.querySelectorAll('[data-ui-datatable-row-select]')).toHaveLength(3)
  expect(element.querySelectorAll('th button')).toHaveLength(2)
  element.sorting = []
  expect(events).toHaveLength(3)
})

test('a property assigned before connection supplies initial sorting', () => {
  const element = new LumenDataTableElement()

  element.innerHTML =
    '<table><thead><tr><th data-sortable data-ui-datatable-sort-key="name">Name</th></tr></thead><tbody><tr><td>Beta</td></tr><tr><td>Alpha</td></tr></tbody></table>'
  element.sorting = [{ key: 'name', direction: 'ascending' }]
  document.body.append(element)
  expect([...element.querySelectorAll('tbody td')].map(cell => cell.textContent)).toEqual(['Alpha', 'Beta'])
})

test('Elements renders authored columns and rows on upgrade and reports each selection once', () => {
  document.body.innerHTML = `<lumen-data-table selectable
    columns='[{"key":"name","header":"Project"}]'
    rows='[{"id":"lumen","name":"Lumen"},{"id":"pawl","name":"Pawl"}]'></lumen-data-table>`

  const events: unknown[] = []

  document.querySelector('lumen-data-table')?.addEventListener('ui:data-table-selection-change', event => {
    if (event instanceof CustomEvent) events.push(event.detail)
  })

  const input = document.querySelector<HTMLInputElement>('tbody tr[data-value="lumen"] input[type="checkbox"]')

  if (!input) throw new Error('Missing row selection input')

  input.click()

  expect(events).toEqual([{ values: ['lumen'] }])
  expect(document.querySelector<HTMLTableRowElement>('tbody tr[data-value="lumen"]')?.dataset.state).toBe('selected')
})
