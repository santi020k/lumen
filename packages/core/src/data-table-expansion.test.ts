// @vitest-environment jsdom
/* cspell:ignore datatable */
import { afterEach, expect, test } from 'vitest'

import {
  appendLumenDataTableRecords,
  createLumenDataTableExpansionController,
  getLumenDataTableDetailRow,
  getLumenDataTableRecordRows,
  isLumenDataTablePlaceholderRow,
  type LumenDataTableExpansionChangeDetail,
  widenLumenDataTableDetailRows
} from './data-table-expansion.js'

afterEach(() => {
  document.body.replaceChildren()
})

const record = (value: string, label: string, open = false) => `
  <tr data-value="${value}">
    <td><button data-ui-datatable-expand hidden aria-expanded="${String(open)}" aria-controls="${value}-details"
      aria-label="Expand record: ${label}" data-ui-datatable-expand-label="Expand record: ${label}"
      data-ui-datatable-collapse-label="Collapse record: ${label}">+</button>${label}</td>
    <td>${value}</td>
  </tr>
  <tr data-ui-datatable-detail><td colspan="2"><section id="${value}-details">Notes for ${label}</section></td></tr>`

const fixture = (body: string) => {
  const root = document.createElement('div')

  root.innerHTML = `<table><thead><tr><th>Invoice</th><th>ID</th></tr></thead><tbody>${body}</tbody></table>`
  document.body.append(root)
  const table = root.querySelector('table')

  if (!table) throw new Error('Missing table')

  return { root, table }
}

const element = <T extends Element>(selector: string, type: new () => T): T => {
  const value = document.querySelector(selector)

  if (!(value instanceof type)) throw new Error(`Missing ${selector}`)

  return value
}

const detailOf = (value: string): HTMLTableRowElement => {
  const row = element(`tr[data-value="${value}"]`, HTMLTableRowElement)
  const detail = getLumenDataTableDetailRow(row)

  if (!detail) throw new Error(`Missing detail for ${value}`)

  return detail
}

test('keeps every server-rendered detail visible until the controller enhances it', () => {
  fixture(record('1042', 'Invoice 1042') + record('1043', 'Invoice 1043', true))

  expect(detailOf('1042').hidden).toBe(false)
  expect(element('[data-value="1042"] button', HTMLButtonElement).hidden).toBe(true)
})

test('reveals native disclosure buttons and hides only collapsed details', () => {
  const { root, table } = fixture(record('1042', 'Invoice 1042') + record('1043', 'Invoice 1043', true))
  const controller = createLumenDataTableExpansionController(root, table)
  const toggle = element('[data-value="1042"] button', HTMLButtonElement)

  expect(toggle.hidden).toBe(false)
  expect(toggle.type).toBe('button')
  expect(detailOf('1042').hidden).toBe(true)
  expect(detailOf('1043').hidden).toBe(false)
  expect(element('[data-value="1043"] button', HTMLButtonElement).getAttribute('aria-label')).toBe(
    'Collapse record: Invoice 1043'
  )
  expect(controller.expanded).toEqual(['1043'])
  expect(getLumenDataTableRecordRows(table).map(row => row.dataset.value)).toEqual(['1042', '1043'])
})

test('toggles aria-expanded, the accessible name and the detail row, then reports the change', () => {
  const { root, table } = fixture(record('1042', 'Invoice 1042') + record('1043', 'Invoice 1043'))
  const events: unknown[] = []

  root.addEventListener('ui:data-table-expansion-change', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      events.push(detail)
    }
  })
  createLumenDataTableExpansionController(root, table)
  const toggle = element('[data-value="1043"] button', HTMLButtonElement)

  toggle.focus()
  toggle.click()
  expect(document.activeElement).toBe(toggle)
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  expect(toggle.getAttribute('aria-label')).toBe('Collapse record: Invoice 1043')
  expect(toggle.getAttribute('aria-controls')).toBe('1043-details')
  expect(detailOf('1043').hidden).toBe(false)
  expect(element('[data-value="1043"]', HTMLTableRowElement).dataset.expanded).toBe('true')
  toggle.click()
  expect(detailOf('1043').hidden).toBe(true)
  const expected: LumenDataTableExpansionChangeDetail[] = [
    { value: '1043', expanded: true, values: ['1043'] },
    { value: '1043', expanded: false, values: [] }
  ]

  expect(events).toEqual(expected)
})

test('links an unlabelled authored detail row and supports programmatic state without events', () => {
  const { root, table } =
    fixture(`<tr data-value="a"><td><button data-ui-datatable-expand aria-expanded="false">+</button>A</td><td>1</td></tr>
    <tr data-ui-datatable-detail><td colspan="2">Notes</td></tr>`)
  let events = 0

  root.addEventListener('ui:data-table-expansion-change', () => {
    events += 1
  })
  const controller = createLumenDataTableExpansionController(root, table)
  const toggle = element('[data-value="a"] button', HTMLButtonElement)
  const detail = element('tr[data-ui-datatable-detail]', HTMLTableRowElement)

  expect(toggle.getAttribute('aria-controls')).toBe(detail.id)
  controller.setExpanded(['a'])
  expect(detail.hidden).toBe(false)
  expect(events).toBe(0)
  controller.destroy()
  toggle.click()
  expect(detail.hidden).toBe(false)
  expect(events).toBe(0)
})

test('ignores records without a disclosure and leaves rows without details untouched', () => {
  const { root, table } = fixture('<tr data-value="plain"><td>Plain</td><td>1</td></tr>')

  expect(createLumenDataTableExpansionController(root, table).expanded).toEqual([])
  expect(getLumenDataTableRecordRows(table)).toHaveLength(1)
})

test('moves each detail row with its record when records are reordered', () => {
  const { table } = fixture(record('1', 'One') + record('2', 'Two') + record('3', 'Three'))
  const body = table.tBodies[0]

  if (!body) throw new Error('Missing body')

  appendLumenDataTableRecords(body, getLumenDataTableRecordRows(table).reverse())
  expect([...body.rows].map(row => row.dataset.value ?? row.textContent.trim())).toEqual([
    '3',
    'Notes for Three',
    '2',
    'Notes for Two',
    '1',
    'Notes for One'
  ])
})

test('widens authored detail rows once for an inserted selection column', () => {
  const { table } = fixture(record('1', 'One'))

  widenLumenDataTableDetailRows(table)
  widenLumenDataTableDetailRows(table)
  expect(detailOf('1').cells[0]?.colSpan).toBe(3)
})

test('placeholder rows are not records', () => {
  const root = document.createElement('div')

  root.innerHTML = `<table><tbody>
    <tr class="ui-table__skeleton-row" aria-hidden="true"><td><span class="ui-skeleton ui-skeleton--text"></span></td></tr>
    <tr><td class="ui-table__empty" colspan="2">No records</td></tr>
    <tr data-value="a"><td>Alpha</td></tr>
  </tbody></table>`
  document.body.append(root)
  const body = root.querySelector('table')?.tBodies.item(0)

  if (!body) throw new Error('missing table body')

  const table = body.closest('table')

  if (!table) throw new Error('missing table')

  const rows = [...body.rows]

  expect(rows.map(isLumenDataTablePlaceholderRow)).toEqual([true, true, false])
  expect(getLumenDataTableRecordRows(table).map(row => row.dataset.value)).toEqual(['a'])
})
