// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { type LumenDataTableColumn, resolveLumenTableNumeric } from '@santi020k/lumen-core'
import { afterEach, expect, test } from 'vitest'

import { initDataTableSorting } from './runtime/controllers/data-table.js'

const dataTableSource = join(dirname(fileURLToPath(import.meta.url)), 'components/DataTable.astro')

const tableFixture = (markup: string) => {
  const root = document.createElement('div')

  root.innerHTML = markup
  document.body.append(root)
  const table = root.querySelector('table')

  if (!table) throw new Error('Missing table fixture')

  return { root, table }
}
const labels = (table: HTMLTableElement) => [...table.querySelectorAll('tbody tr')].map(row => row.textContent)
const control = (table: HTMLTableElement) => {
  const button = table.querySelector('th button')

  if (!(button instanceof HTMLButtonElement)) throw new Error('Missing sort control')

  return button
}

afterEach(() => {
  document.body.replaceChildren()
})

test('cycles numeric sorting, preserves equal records, and restores original order', () => {
  const { root, table } = tableFixture(`<table>
    <thead><tr><th data-sortable data-ui-datatable-sort-type="number">Balance</th></tr></thead>
    <tbody><tr><td data-sort-value="1,000">First</td></tr><tr><td data-sort-value="0">Zero</td></tr><tr><td data-sort-value="1,000">Second</td></tr></tbody>
  </table>`)

  initDataTableSorting(root, table)
  control(table).click()
  expect(labels(table)).toEqual(['Zero', 'First', 'Second'])
  control(table).click()
  expect(labels(table)).toEqual(['First', 'Second', 'Zero'])
  control(table).click()
  expect(labels(table)).toEqual(['First', 'Zero', 'Second'])
  expect(table.querySelector('th')?.getAttribute('aria-sort')).toBe('none')
})

test('gives every sortable header an aria-sort state and keeps the authored one', () => {
  const { root, table } = tableFixture(`<table>
    <thead><tr>
      <th data-sortable data-ui-datatable-sort-key="name">Name</th>
      <th aria-sort="descending" data-sortable data-ui-datatable-sort-key="total"
        data-ui-datatable-sort-type="number">Total</th>
      <th>Notes</th>
    </tr></thead>
    <tbody><tr><td>Alpha</td><td>5</td><td>A</td></tr><tr><td>Beta</td><td>20</td><td>B</td></tr></tbody>
  </table>`)

  initDataTableSorting(root, table)

  expect([...table.querySelectorAll('th')].map(header => header.getAttribute('aria-sort'))).toEqual([
    'none',
    'descending',
    null
  ])
  expect(labels(table)).toEqual(['Beta20B', 'Alpha5A'])
})

test('requests manual sorting from the authored header state without moving rows or rebinding', () => {
  const { root, table } = tableFixture(`<table>
    <thead><tr><th aria-sort="ascending" data-sortable data-ui-datatable-sort-key="name">Name</th></tr></thead>
    <tbody><tr><td>Beta</td></tr><tr><td>Alpha</td></tr></tbody>
  </table>`)

  root.dataset.uiDatatableSortMode = 'manual'
  root.dataset.uiDatatableSortColumn = 'other'
  const events: unknown[] = []

  root.addEventListener('ui:data-table-sort-change', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      events.push(detail)
    }
  })
  initDataTableSorting(root, table)
  initDataTableSorting(root, table)
  control(table).click()
  expect(events).toEqual([
    { key: 'name', columnIndex: 0, direction: 'descending', sorting: [{ key: 'name', direction: 'descending' }] }
  ])
  expect(labels(table)).toEqual(['Beta', 'Alpha'])
  expect(table.querySelector('th')?.getAttribute('aria-sort')).toBe('descending')
})

const expandableMarkup = (
  selectable = false
) => `<div data-ui-datatable data-layout="records" class="ui-data-table ui-table-wrap--records"${selectable ? ' data-ui-datatable-selectable="true"' : ''}>
  <table role="table">
    <thead role="rowgroup"><tr role="row"><th data-sortable data-ui-datatable-sort-key="invoice">Invoice</th><th>Total</th></tr></thead>
    <tbody role="rowgroup">
      <tr role="row" data-ui-datatable-row data-value="1043"><td role="cell"><span class="ui-table__label" aria-hidden="true">Invoice</span><div class="ui-table__value"><button type="button" data-ui-datatable-expand aria-expanded="false" aria-controls="d-1043" aria-label="Expand record: Invoice 1043" data-ui-datatable-expand-label="Expand record: Invoice 1043" data-ui-datatable-collapse-label="Collapse record: Invoice 1043" hidden>+</button>Invoice 1043</div></td><td role="cell">20</td></tr>
      <tr role="row" data-ui-datatable-detail><td role="cell" colspan="2" class="ui-table__cell--wide"><section id="d-1043" aria-label="Record details: Invoice 1043">Late</section></td></tr>
      <tr role="row" data-ui-datatable-row data-value="1042"><td role="cell"><span class="ui-table__label" aria-hidden="true">Invoice</span><div class="ui-table__value"><button type="button" data-ui-datatable-expand aria-expanded="true" aria-controls="d-1042" aria-label="Collapse record: Invoice 1042" data-ui-datatable-expand-label="Expand record: Invoice 1042" data-ui-datatable-collapse-label="Collapse record: Invoice 1042" hidden>+</button>Invoice 1042</div></td><td role="cell">10</td></tr>
      <tr role="row" data-ui-datatable-detail><td role="cell" colspan="2" class="ui-table__cell--wide"><section id="d-1042" aria-label="Record details: Invoice 1042">Paid</section></td></tr>
    </tbody>
  </table>
</div>`

const mountExpandable = async (selectable = false) => {
  document.body.innerHTML = expandableMarkup(selectable)
  const { initDataTables } = await import('./runtime/features/data-table.js')

  initDataTables(document)
  const table = document.querySelector('table')

  if (!table) throw new Error('Missing table')

  return table
}
const bodyRows = (table: HTMLTableElement) =>
  [...(table.tBodies[0]?.rows ?? [])].map(row => row.dataset.value ?? `detail:${row.textContent.trim()}`)

test('server-rendered details stay readable until the runtime collapses them behind named disclosures', async () => {
  document.body.innerHTML = expandableMarkup()
  expect(
    [...document.querySelectorAll<HTMLTableRowElement>('[data-ui-datatable-detail]')].map(row => row.hidden)
  ).toEqual([false, false])

  const table = await mountExpandable()
  const closed = table.querySelector<HTMLButtonElement>('[data-value="1043"] button')
  const open = table.querySelector<HTMLButtonElement>('[data-value="1042"] button')

  expect(closed?.hidden).toBe(false)
  expect(closed?.getAttribute('aria-expanded')).toBe('false')
  expect(open?.getAttribute('aria-expanded')).toBe('true')
  expect([...table.querySelectorAll<HTMLTableRowElement>('[data-ui-datatable-detail]')].map(row => row.hidden)).toEqual(
    [true, false]
  )
  closed?.click()
  expect(closed?.getAttribute('aria-label')).toBe('Collapse record: Invoice 1043')
  expect(document.getElementById(closed?.getAttribute('aria-controls') ?? '')?.closest('tr')?.hidden).toBe(false)
})

test('client sorting keeps each detail row directly after its record', async () => {
  const table = await mountExpandable()

  control(table).click()
  expect(bodyRows(table)).toEqual(['1042', 'detail:Paid', '1043', 'detail:Late'])
  control(table).click()
  expect(bodyRows(table)).toEqual(['1043', 'detail:Late', '1042', 'detail:Paid'])
})

test('selection skips detail rows and widens them for the inserted checkbox column', async () => {
  const table = await mountExpandable(true)
  const checkboxes = table.querySelectorAll('[data-ui-datatable-row-select]')

  expect(checkboxes).toHaveLength(2)
  expect(
    [...table.querySelectorAll<HTMLTableRowElement>('[data-ui-datatable-detail]')].map(row => row.cells[0]?.colSpan)
  ).toEqual([3, 3])
  table.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]')?.click()
  expect([...table.querySelectorAll('tr[aria-selected]')]).toHaveLength(0)
  expect([...table.querySelectorAll('[data-ui-datatable-row][data-state="selected"]')]).toHaveLength(2)
  expect(table.querySelector<HTMLInputElement>('[data-ui-datatable-select-all]')?.checked).toBe(true)
})

test('names row checkboxes after the rendered record label, falling back to the position', async () => {
  document.body.innerHTML = expandableMarkup(true).replace(
    'data-value="1043"',
    'data-value="1043" data-ui-datatable-row-label="Invoice 1043"'
  )
  const { initDataTables } = await import('./runtime/features/data-table.js')

  initDataTables(document)
  const labels = [...document.querySelectorAll('[data-ui-datatable-row-select]')].map(checkbox =>
    checkbox.getAttribute('aria-label')
  )

  expect(labels).toEqual(['Select row: Invoice 1043', 'Select row 2'])
})

test('the component renders record labels and render-scoped detail ids instead of random ones', async () => {
  const source = await readFile(dataTableSource, 'utf8')

  expect(source).toContain('data-ui-datatable-row-label={record.label}')
  expect(source).toContain("createLumenAstroRenderId(Astro.request, 'ui-datatable')")
  expect(source).not.toContain('randomUUID')
})

test('data-driven headers and cells expose numeric presentation independently of sort behavior', async () => {
  const source = await readFile(dataTableSource, 'utf8')
  // The component's column contract is the shared core type, which declares `numeric?: boolean`.
  const text: LumenDataTableColumn = { key: 'invoice', numeric: true, sort: 'string' }
  const code: LumenDataTableColumn = { key: 'code', numeric: false, sort: 'number' }

  expect(source).toContain('type LumenDataTableColumn as DataTableColumn')
  expect(source).toContain('columns?: DataTableColumn[]')
  expect(resolveLumenTableNumeric(text.numeric, text.sort)).toBe(true)
  expect(resolveLumenTableNumeric(code.numeric, code.sort)).toBe(false)
  expect(
    source.match(/data-numeric=\{String\(resolveLumenTableNumeric\(column.numeric, column.sort\)\)\}/gu)
  ).toHaveLength(2)
  expect(source).toContain("data-ui-datatable-sortable={column.sortable ? 'true' : undefined}")
})

test('multi-sort stays aligned after selection insertion and moves expanded records with their details', async () => {
  document.body.innerHTML = `<div data-ui-datatable data-ui-datatable-selectable="true" data-ui-datatable-multi-sort="true"
    data-ui-datatable-sort-priority-label="Orden {priority}: {direction}"
    data-ui-datatable-sort-ascending-label="ascendente">
    <table><thead><tr>
      <th data-sortable data-ui-datatable-sort-key="team">Team</th>
      <th data-sortable data-ui-datatable-sort-key="amount" data-ui-datatable-sort-type="number">Amount</th>
    </tr></thead><tbody>
      <tr data-value="a"><td>Alpha</td><td>20</td></tr>
      <tr data-ui-datatable-detail><td colspan="2">Detail A</td></tr>
      <tr data-value="b"><td>Beta</td><td>5</td></tr>
      <tr data-value="c"><td>Alpha</td><td>10</td></tr>
    </tbody></table>
  </div>`
  const { initDataTables } = await import('./runtime/features/data-table.js')

  initDataTables(document)
  const table = document.querySelector('table')
  const root = document.querySelector<HTMLElement>('[data-ui-datatable]')
  const team = document.querySelector<HTMLButtonElement>('[data-ui-datatable-sort-key="team"] button')
  const amount = document.querySelector<HTMLButtonElement>('[data-ui-datatable-sort-key="amount"] button')

  if (!table || !root || !team || !amount) throw new Error('Missing multi-sort fixture')

  const events: unknown[] = []

  root.addEventListener('ui:data-table-sort-change', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      events.push(detail)
    }
  })
  table.querySelector<HTMLInputElement>('[data-value="a"] input')?.click()
  team.click()
  amount.dispatchEvent(new MouseEvent('click', { shiftKey: true, bubbles: true }))
  expect(bodyRows(table)).toEqual(['c', 'a', 'detail:Detail A', 'b'])
  expect(table.querySelector<HTMLInputElement>('[data-value="a"] input')?.checked).toBe(true)
  expect(table.querySelector<HTMLTableCellElement>('[data-ui-datatable-detail] td')?.colSpan).toBe(3)
  expect(amount.querySelector('.ui-sr-only')?.textContent).toBe('Orden 2: ascendente')
  expect(events.at(-1)).toEqual({
    key: 'amount',
    columnIndex: 2,
    direction: 'ascending',
    sorting: [
      { key: 'team', direction: 'ascending' },
      { key: 'amount', direction: 'ascending' }
    ]
  })

  root.dataset.uiDatatableSorting = '[]'
  await Promise.resolve()
  expect(bodyRows(table)).toEqual(['a', 'detail:Detail A', 'b', 'c'])
  expect(events).toHaveLength(2)
})
