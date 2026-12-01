// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import {
  DataTable,
  type DataTableColumn,
  type DataTableProps,
  type DataTableRow,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from './index.js'

let container: HTMLDivElement
let root: Root
const nativeShow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover')
const nativeHide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidePopover')

const columns: DataTableColumn[] = [
  { key: 'invoice', header: 'Invoice', sortable: true },
  { key: 'status', header: 'Status', sortable: true },
  { key: 'total', header: 'Total', sortable: true, sort: 'number' }
]
const rows: DataTableRow[] = [
  { id: '1042', invoice: 'Invoice 1042', status: 'open', total: 10 },
  { id: '1043', invoice: 'Invoice 1043', status: 'closed', total: 5 },
  { id: '1044', invoice: 'Invoice 1044', status: 'open', total: 3 }
]

const run = async (action: () => void) =>
  act(async () => {
    await Promise.resolve()
    action()
  })
const render = (props: DataTableProps = {}) =>
  run(() => {
    root.render(createElement(DataTable, { columns, rows, ...props }))
  })
const element = (selector: string): HTMLElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLElement)) throw new Error(`Missing ${selector}`)

  return value
}
const checkbox = (selector: string): HTMLInputElement => {
  const value = container.querySelector(selector)

  if (!(value instanceof HTMLInputElement)) throw new Error(`Missing ${selector}`)

  return value
}
const restorePopover = () => {
  if (nativeShow) Object.defineProperty(HTMLElement.prototype, 'showPopover', nativeShow)
  else Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')

  if (nativeHide) Object.defineProperty(HTMLElement.prototype, 'hidePopover', nativeHide)
  else Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
}
const order = () =>
  [...container.querySelectorAll<HTMLTableRowElement>('tbody tr[data-ui-datatable-row]')].map(row => row.dataset.value)
const header = (index: number) => element(`thead th[data-ui-datatable-sortable]:nth-of-type(${String(index)})`)
const sortButton = (index: number) =>
  element(`thead th[data-ui-datatable-sortable]:nth-of-type(${String(index)}) button`)
const click = (target: HTMLElement, init: MouseEventInit = {}) =>
  run(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))
  })
const press = (target: HTMLElement, init: KeyboardEventInit) =>
  run(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }))
  })

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})
afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  restorePopover()
})

describe('multi-column sorting', () => {
  it('Shift adds secondary criteria from pointer and keyboard with named priorities', async () => {
    const onSortingChange = vi.fn()
    const onSortChange = vi.fn()

    await render({ multiSort: true, onSortingChange, onSortChange })
    await click(sortButton(2))
    await click(sortButton(3), { shiftKey: true })
    expect(order()).toEqual(['1043', '1044', '1042'])
    expect(header(2).getAttribute('aria-sort')).toBe('ascending')
    expect(header(3).getAttribute('aria-sort')).toBe('none')
    expect(header(3).dataset.uiDatatableSortDirection).toBe('ascending')
    expect(header(3).dataset.uiDatatableSortPriority).toBe('2')
    expect(sortButton(3).querySelector('.ui-sr-only')?.textContent).toBe('Sort priority 2, ascending')
    expect(sortButton(3).querySelector('.ui-data-table__sort-priority')?.getAttribute('aria-hidden')).toBe('true')

    await press(sortButton(3), { key: 'Enter', shiftKey: true })
    expect(order()).toEqual(['1043', '1042', '1044'])
    expect(onSortingChange).toHaveBeenLastCalledWith([
      { key: 'status', direction: 'ascending' },
      { key: 'total', direction: 'descending' }
    ])
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ key: 'status', direction: 'ascending' })

    await click(sortButton(3))
    expect(order()).toEqual(['1044', '1043', '1042'])
    expect(header(3).getAttribute('aria-sort')).toBe('ascending')
    expect(header(2).getAttribute('aria-sort')).toBe('none')
    expect(container.querySelector('[data-ui-datatable-sort-priority]')).toBeNull()
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'total', direction: 'ascending' })
  })

  it('Shift activation replaces the sort unless multiSort is enabled', async () => {
    await render({ defaultSort: { key: 'status', direction: 'ascending' } })
    await click(sortButton(3), { shiftKey: true })
    expect(header(3).getAttribute('aria-sort')).toBe('ascending')
    expect(header(2).getAttribute('aria-sort')).toBe('none')
    await press(sortButton(3), { key: 'Enter', shiftKey: true })
    expect(header(3).getAttribute('aria-sort')).toBe('ascending')
  })

  it('controlled criteria wait for the application and localize priority names', async () => {
    const onSortingChange = vi.fn()
    const sorting = [
      { key: 'status', direction: 'descending' as const },
      { key: 'total', direction: 'ascending' as const }
    ]

    await render({
      sorting,
      onSortingChange,
      multiSort: true,
      sortPriorityLabel: (priority, direction) => `Priority ${String(priority)} (${direction})`
    })
    expect(order()).toEqual(['1044', '1042', '1043'])
    expect(sortButton(2).querySelector('.ui-sr-only')?.textContent).toBe('Priority 1 (descending)')
    await click(sortButton(1), { shiftKey: true })
    expect(onSortingChange).toHaveBeenCalledExactlyOnceWith([...sorting, { key: 'invoice', direction: 'ascending' }])
    expect(order()).toEqual(['1044', '1042', '1043'])
  })

  it('manual mode reports criteria without reordering the supplied page', async () => {
    const onSortingChange = vi.fn()

    await render({ sortMode: 'manual', multiSort: true, onSortingChange })
    await click(sortButton(3))
    await click(sortButton(2), { shiftKey: true })
    expect(order()).toEqual(['1042', '1043', '1044'])
    expect(onSortingChange).toHaveBeenLastCalledWith([
      { key: 'total', direction: 'ascending' },
      { key: 'status', direction: 'ascending' }
    ])
  })
})

describe('selection column', () => {
  it('uncontrolled selection names rows after the record and shows a mixed select-all state', async () => {
    const onSelectedRowIdsChange = vi.fn()

    await render({ selectable: true, name: 'invoices', defaultSelectedRowIds: ['1043'], onSelectedRowIdsChange })
    const selectAll = checkbox('thead [data-ui-datatable-select-all]')
    const row = checkbox('[data-value="1042"] [data-ui-datatable-row-select]')

    expect(element('[data-ui-datatable]').dataset.uiDatatableSelectionBound).toBe('true')
    expect(selectAll.getAttribute('aria-label')).toBe('Select all rows')
    expect(selectAll.indeterminate).toBe(true)
    expect(row.getAttribute('aria-label')).toBe('Select row: Invoice 1042')
    expect(row.name).toBe('invoices')
    expect(row.value).toBe('1042')
    expect(element('[data-value="1043"]').hasAttribute('aria-selected')).toBe(false)
    expect(element('[data-value="1043"]').dataset.state).toBe('selected')

    await click(row)
    expect(onSelectedRowIdsChange).toHaveBeenLastCalledWith(['1043', '1042'])
    await click(selectAll)
    expect(onSelectedRowIdsChange).toHaveBeenLastCalledWith(['1043', '1042', '1044'])
    expect(selectAll.checked).toBe(true)
    expect(selectAll.indeterminate).toBe(false)
    await click(selectAll)
    expect(onSelectedRowIdsChange).toHaveBeenLastCalledWith([])
    expect(container.querySelectorAll('[data-state="selected"]')).toHaveLength(0)
  })

  it('controlled selection waits for the application and keeps IDs from other pages', async () => {
    const onSelectedRowIdsChange = vi.fn()

    await render({
      selectable: true,
      selectedRowIds: ['elsewhere'],
      onSelectedRowIdsChange,
      selectAllLabel: 'Seleccionar todo',
      selectRowLabel: 'Seleccionar'
    })
    await click(element('thead [data-ui-datatable-select-all]'))
    expect(onSelectedRowIdsChange).toHaveBeenCalledExactlyOnceWith(['elsewhere', '1042', '1043', '1044'])
    expect(container.querySelectorAll('[data-state="selected"]')).toHaveLength(0)
    expect(element('[data-value="1044"] input').getAttribute('aria-label')).toBe('Seleccionar: Invoice 1044')
  })

  it('selection, expansion and records labels share one record and stay independent', async () => {
    await render({
      selectable: true,
      layout: 'records',
      getRowLabel: row => `Record ${String(row.id)}`,
      renderDetails: row => `Notes for ${String(row.id)}`
    })
    await click(element('[data-value="1042"] input'))
    expect(container.querySelector('[data-ui-datatable-detail]')).toBeNull()

    const toggle = element('[data-value="1042"] .ui-data-table__expand')

    expect(toggle.getAttribute('aria-label')).toBe('Expand record: Record 1042')
    expect(element('[data-value="1042"] input').getAttribute('aria-label')).toBe('Select row: Record 1042')
    await click(toggle)
    expect(element('[data-value="1042"]').dataset.expanded).toBe('true')
    expect(element('[data-ui-datatable-detail] td').getAttribute('colspan')).toBe('4')
    expect(element('[data-ui-datatable-detail] section').getAttribute('aria-label')).toBe('Record details: Record 1042')
    expect(element('[data-value="1042"]').dataset.state).toBe('selected')
    expect(container.querySelectorAll('[data-value="1042"] .ui-table__label')).toHaveLength(3)
    expect(element('.ui-data-table').classList.contains('ui-table-wrap--records')).toBe(true)
  })
})

test('a row actions menu is named by record and does not toggle selection or details', async () => {
  Object.defineProperty(HTMLElement.prototype, 'showPopover', {
    configurable: true,
    value: function (this: HTMLElement) {
      this.dataset.nativeOpen = 'true'
    }
  })
  Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
    configurable: true,
    value: function (this: HTMLElement) {
      delete this.dataset.nativeOpen
    }
  })
  const nativeMatches = (target: HTMLElement, selector: string) => Element.prototype.matches.call(target, selector)

  vi.spyOn(HTMLElement.prototype, 'matches').mockImplementation(function (this: HTMLElement, selector: string) {
    return selector === ':popover-open' ? this.dataset.nativeOpen === 'true' : nativeMatches(this, selector)
  })
  const open = vi.fn()
  const label = (row: DataTableRow) => (typeof row.invoice === 'string' ? row.invoice : '')

  const actions: DataTableColumn = {
    key: 'actions',
    header: 'Actions',
    render: (_cell, row) =>
      createElement(
        DropdownMenu,
        {},
        createElement(DropdownMenuTrigger, { 'aria-label': `Actions for ${label(row)}` }, 'Actions'),
        createElement(
          DropdownMenuContent,
          {},
          createElement(
            DropdownMenuItem,
            {
              onClick: () => {
                open(row.id)
              }
            },
            'Open'
          )
        )
      )
  }

  const onSelectedRowIdsChange = vi.fn()
  const onExpandedRowIdsChange = vi.fn()

  await render({
    columns: [...columns, actions],
    selectable: true,
    getRowLabel: label,
    onSelectedRowIdsChange,
    onExpandedRowIdsChange,
    renderDetails: () => 'Notes'
  })
  const trigger = element('[aria-label="Actions for Invoice 1042"]')

  await click(trigger)
  await click(element('[data-value="1042"] [role="menuitem"]'))
  expect(open).toHaveBeenCalledExactlyOnceWith('1042')
  expect(onSelectedRowIdsChange).not.toHaveBeenCalled()
  expect(onExpandedRowIdsChange).not.toHaveBeenCalled()
  expect(element('[data-value="1042"] .ui-data-table__expand').getAttribute('aria-expanded')).toBe('false')
})
