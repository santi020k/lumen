// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import {
  createLumenDataTableSortingController,
  type LumenDataTableSortingController,
  parseLumenDataTableSorting
} from './data-table-sorting.js'

const controllers: LumenDataTableSortingController[] = []

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()
  document.body.replaceChildren()
})

const fixture = (attributes = '') => {
  document.body.innerHTML = `<div ${attributes}><table>
    <thead><tr>
      <th data-sortable data-ui-datatable-sort-key="team">Team</th>
      <th data-sortable data-ui-datatable-sort-key="score" data-ui-datatable-sort-type="number">Score</th>
      <th>Notes</th>
    </tr></thead>
    <tbody>
      <tr data-value="a"><td>Beta</td><td>10</td><td>A</td></tr>
      <tr data-ui-datatable-detail><td colspan="3">Detail A</td></tr>
      <tr data-value="b"><td>Alpha</td><td>20</td><td>B</td></tr>
      <tr data-ui-datatable-detail><td colspan="3">Detail B</td></tr>
      <tr data-value="c"><td>Alpha</td><td>10</td><td>C</td></tr>
      <tr data-value="d"><td>Alpha</td><td>10</td><td>D</td></tr>
    </tbody>
  </table></div>`
  const root = document.querySelector('div')
  const table = document.querySelector('table')

  if (!root || !table) throw new Error('Missing sorting fixture')

  const controller = createLumenDataTableSortingController(root, table)
  const events: unknown[] = []

  controllers.push(controller)
  root.addEventListener('ui:data-table-sort-change', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      events.push(detail)
    }
  })

  const header = (key: string) => {
    const value = table.querySelector<HTMLTableCellElement>(`th[data-ui-datatable-sort-key="${key}"]`)

    if (!value) throw new Error('Missing sorting header')

    return value
  }
  const button = (key: string) => {
    const value = header(key).querySelector('button')

    if (!value) throw new Error('Missing sorting button')

    return value
  }
  const click = (key: string, shiftKey = false) => {
    button(key).dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey }))
  }
  const rows = () =>
    [...table.querySelectorAll<HTMLTableRowElement>('tbody tr[data-value]')].map(row => row.dataset.value)

  return { root, table, controller, events, header, button, click, rows }
}

test('Shift pointer and Enter add and reverse stable criteria, with only the primary aria-sort', () => {
  const { click, button, header, rows, events } = fixture('data-ui-datatable-multi-sort="true"')

  click('team')
  click('score', true)
  expect(rows()).toEqual(['c', 'd', 'b', 'a'])
  expect(header('team').getAttribute('aria-sort')).toBe('ascending')
  expect(header('score').getAttribute('aria-sort')).toBe('none')
  expect(header('score').dataset.uiDatatableSortDirection).toBe('ascending')
  expect(button('score').querySelector('.ui-sr-only')?.textContent).toBe('Sort priority 2, ascending')
  expect(button('score').querySelector('.ui-data-table__sort-priority')?.getAttribute('aria-hidden')).toBe('true')

  const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, cancelable: true, bubbles: true })

  button('score').dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(events).toHaveLength(3)
  expect(events.at(-1)).toEqual({
    key: 'score',
    columnIndex: 1,
    direction: 'descending',
    sorting: [
      { key: 'team', direction: 'ascending' },
      { key: 'score', direction: 'descending' }
    ]
  })
  expect(rows()).toEqual(['b', 'c', 'd', 'a'])

  click('score')
  expect(rows()).toEqual(['a', 'c', 'd', 'b'])
  expect(header('team').getAttribute('aria-sort')).toBe('none')
  expect(header('team').hasAttribute('data-ui-datatable-sort-direction')).toBe(false)
  expect(button('score').querySelector('.ui-data-table__sort-priority')).toBeNull()
})

test('legacy single sorting ignores Shift and retains its unsorted third activation', () => {
  const { click, rows, controller, events } = fixture()

  click('team')
  click('score', true)
  expect(controller.sorting).toEqual([{ key: 'score', direction: 'ascending' }])
  click('score', true)
  expect(rows()).toEqual(['b', 'a', 'c', 'd'])
  click('score')
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
  expect(events.at(-1)).toEqual({ key: 'score', columnIndex: 1, direction: 'none', sorting: [] })
})

test('initial criteria and silent resets keep detail rows attached and restore original order', async () => {
  const { root, table, rows, controller, events } = fixture(`data-ui-datatable-sorting='[
    {"key":"team","direction":"ascending"},{"key":"score","direction":"descending"}]'`)

  // As in React, explicit criteria may be ordered even when Shift additions are disabled.
  expect(rows()).toEqual(['b', 'c', 'd', 'a'])
  expect([...table.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual([
    'Alpha20B',
    'Detail B',
    'Alpha10C',
    'Alpha10D',
    'Beta10A',
    'Detail A'
  ])
  root.setAttribute('data-ui-datatable-sorting', '[]')
  await Promise.resolve()
  expect(controller.sorting).toEqual([])
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
  expect([...table.querySelectorAll('tbody tr')].map(row => row.textContent)).toEqual([
    'Beta10A',
    'Detail A',
    'Alpha20B',
    'Detail B',
    'Alpha10C',
    'Alpha10D'
  ])
  expect(events).toEqual([])
})

test('manual mode reports every criterion without reordering records, including explicit updates', () => {
  const { controller, click, rows, events } = fixture(
    'data-ui-datatable-multi-sort="true" data-ui-datatable-sort-mode="manual"'
  )

  click('team')
  click('score', true)
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
  expect(events.at(-1)).toEqual({
    key: 'score',
    columnIndex: 1,
    direction: 'ascending',
    sorting: [
      { key: 'team', direction: 'ascending' },
      { key: 'score', direction: 'ascending' }
    ]
  })
  controller.setSorting([{ key: 'score', direction: 'descending' }])
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
  expect(events).toHaveLength(2)
})

test('priority copy is localizable and all label content remains text', async () => {
  const { root, click, button } = fixture('data-ui-datatable-multi-sort="true"')

  root.setAttribute('data-ui-datatable-sort-priority-label', 'Orden {priority}: {direction} / {priority}')
  root.setAttribute('data-ui-datatable-sort-ascending-label', '<em>ascendente</em> {priority}')
  click('team')
  click('score', true)
  expect(button('score').querySelector('.ui-sr-only')?.textContent).toBe('Orden 2: <em>ascendente</em> {priority} / 2')
  expect(button('score').querySelector('em')).toBeNull()
  root.setAttribute('data-ui-datatable-sort-priority-label', '{direction} ({priority})')
  await Promise.resolve()
  expect(button('score').querySelector('.ui-sr-only')?.textContent).toBe('<em>ascendente</em> {priority} (2)')
})

test('invalid, missing, duplicate and non-sortable criteria cannot target unrelated cells', async () => {
  const { controller, root, rows } = fixture()

  root.setAttribute(
    'data-ui-datatable-sorting',
    JSON.stringify([
      null,
      { key: 'score', direction: 'ascending' },
      { key: 'score', direction: 'descending' },
      { key: 'missing', direction: 'ascending' },
      { key: '2', direction: 'ascending' },
      { key: 'team', direction: 'other' }
    ])
  )
  await Promise.resolve()
  expect(controller.sorting).toEqual([{ key: 'score', direction: 'ascending' }])
  expect(rows()).toEqual(['a', 'c', 'd', 'b'])
  root.setAttribute('data-ui-datatable-sorting', '{broken')
  await Promise.resolve()
  expect(controller.sorting).toEqual([])
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
})

test('repeated initialization is idempotent and destroy releases listeners and attribute observation', async () => {
  const { controller, root, table, click, events, rows } = fixture('data-ui-datatable-multi-sort="true"')

  expect(createLumenDataTableSortingController(root, table)).toBe(controller)
  click('team')
  expect(events).toHaveLength(1)
  controller.destroy()
  click('team')
  root.setAttribute('data-ui-datatable-sorting', '[]')
  await Promise.resolve()
  expect(events).toHaveLength(1)
  expect(rows()).toEqual(['b', 'c', 'd', 'a'])
  const next = createLumenDataTableSortingController(root, table)

  controllers.push(next)
  expect(rows()).toEqual(['a', 'b', 'c', 'd'])
  click('score')
  expect(events).toHaveLength(2)
  expect(table.querySelectorAll('th button')).toHaveLength(2)
})

test('untrusted criteria parsing stays bounded for long malformed input and repeated keys', () => {
  expect(parseLumenDataTableSorting('['.repeat(50_000))).toEqual([])
  expect(
    parseLumenDataTableSorting(Array.from({ length: 20_000 }, () => ({ key: 'score', direction: 'ascending' })))
  ).toEqual([{ key: 'score', direction: 'ascending' }])
  expect(parseLumenDataTableSorting({ key: 'score', direction: 'ascending' })).toEqual([])
})

test('a user sort keys the records for row motion while detail rows follow their records', () => {
  const { click, rows, table } = fixture()
  const records = () => [...table.querySelectorAll<HTMLTableRowElement>('tbody tr[data-value]')]

  expect(records().every(row => row.dataset.uiMotionKey === undefined)).toBe(true)

  click('team')

  expect(rows()).toEqual(['b', 'c', 'd', 'a'])
  expect(records().map(row => row.dataset.uiMotionKey)).toEqual([
    'ui-datatable-row-1',
    'ui-datatable-row-2',
    'ui-datatable-row-3',
    'ui-datatable-row-0'
  ])
  expect(table.querySelector('tbody tr[data-value="b"]')?.nextElementSibling?.textContent).toBe('Detail B')
})
