import {
  createLumenDataTableExpansionController,
  getLumenDataTableRecordRows,
  widenLumenDataTableDetailRows
} from '@santi020k/lumen-core'

import { initDataTableSorting, widenDataTablePlaceholderRows } from '../controllers/data-table'
import { queryScope } from '../scope.js'

const getDataTableRows = (table: HTMLTableElement): HTMLTableRowElement[] => getLumenDataTableRecordRows(table)
const getDataTableRowValue = (row: HTMLTableRowElement): string => row.dataset.value ?? row.id

/** Names the checkbox after the record, matching React, when the row carries a record label. */
const getDataTableRowSelectLabel = (row: HTMLTableRowElement, index: number): string => {
  const label = row.dataset.uiDatatableRowLabel?.trim()

  return label ? `Select row: ${label}` : `Select row ${String(index + 1)}`
}

const syncDataTableSelection = (
  root: HTMLElement,
  table: HTMLTableElement,
  selectAll: HTMLInputElement,
  dispatch = false
): void => {
  const rows = getDataTableRows(table)
  const selectedValues: string[] = []

  rows.forEach(row => {
    const checkbox = row.querySelector<HTMLInputElement>('[data-ui-datatable-row-select]')
    const selected = checkbox?.checked === true

    // aria-selected is only valid on grid rows; this is a static table, so data-state carries selection.
    row.removeAttribute('aria-selected')

    if (selected) {
      row.dataset.state = 'selected'

      selectedValues.push(getDataTableRowValue(row))
    } else {
      delete row.dataset.state
    }
  })

  // Loading and empty tables have nothing to select, matching React's disabled select-all control.
  selectAll.disabled = rows.length === 0

  selectAll.checked = rows.length > 0 && selectedValues.length === rows.length

  selectAll.indeterminate = selectedValues.length > 0 && selectedValues.length < rows.length

  const name = root.dataset.uiDatatableName
  let inputs = root.querySelector<HTMLElement>('[data-ui-datatable-inputs]')

  if (name) {
    if (!inputs) {
      inputs = document.createElement('div')

      inputs.hidden = true

      inputs.dataset.uiDatatableInputs = ''

      root.append(inputs)
    }

    inputs.replaceChildren(
      ...selectedValues.map(value => {
        const input = document.createElement('input')

        input.type = 'hidden'

        input.name = name

        input.value = value

        return input
      })
    )
  } else {
    inputs?.replaceChildren()
  }

  if (dispatch) {
    const detail = { values: selectedValues }

    root.dispatchEvent(new CustomEvent('ui:data-table-selection-change', { bubbles: true, detail }))
  }
}

const initDataTableSelection = (root: HTMLElement, table: HTMLTableElement): void => {
  if (root.dataset.uiDatatableSelectable !== 'true' || root.dataset.uiDatatableSelectionBound === 'true') return

  const headRow = table.tHead?.rows[0]
  const body = table.tBodies[0]

  if (!headRow || !body) return

  root.dataset.uiDatatableSelectionBound = 'true'

  const headerCell = document.createElement('th')
  const selectAll = document.createElement('input')

  headerCell.className = 'ui-data-table__selection'

  headerCell.scope = 'col'

  // Records layouts change table display, so the inserted header keeps its role explicitly.
  headerCell.setAttribute('role', 'columnheader')

  selectAll.type = 'checkbox'

  selectAll.className = 'ui-data-table__checkbox'

  selectAll.dataset.uiDatatableSelectAll = ''

  selectAll.setAttribute('aria-label', 'Select all rows')

  headerCell.append(selectAll)

  headRow.prepend(headerCell)

  widenLumenDataTableDetailRows(table)

  widenDataTablePlaceholderRows(table)

  getDataTableRows(table).forEach((row, index) => {
    row.dataset.uiDatatableRow = ''

    row.dataset.value = getDataTableRowValue(row)

    const cell = document.createElement('td')
    const checkbox = document.createElement('input')
    // Authored aria-selected is still read as a legacy seed, then removed by the first sync.
    const selected = row.dataset.state === 'selected' || row.getAttribute('aria-selected') === 'true'

    cell.className = 'ui-data-table__selection'

    cell.setAttribute('role', 'cell')

    checkbox.type = 'checkbox'

    checkbox.className = 'ui-data-table__checkbox'

    checkbox.dataset.uiDatatableRowSelect = ''

    checkbox.checked = selected

    checkbox.defaultChecked = selected

    checkbox.setAttribute('aria-label', getDataTableRowSelectLabel(row, index))

    checkbox.addEventListener('change', () => {
      syncDataTableSelection(root, table, selectAll, true)
    })

    cell.append(checkbox)

    row.prepend(cell)
  })

  selectAll.addEventListener('change', () => {
    for (const checkbox of table.querySelectorAll<HTMLInputElement>('[data-ui-datatable-row-select]')) {
      checkbox.checked = selectAll.checked
    }

    syncDataTableSelection(root, table, selectAll, true)
  })

  root.closest('form')?.addEventListener('reset', () => {
    window.setTimeout(() => {
      syncDataTableSelection(root, table, selectAll, true)
    })
  })

  syncDataTableSelection(root, table, selectAll)
}

const bindDataTables = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  const table = root.querySelector<HTMLTableElement>('table')

  if (!table) return

  root.dataset.uiBound = 'true'

  initDataTableSelection(root, table)

  initDataTableSorting(root, table)

  createLumenDataTableExpansionController(root, table)
}

export const initDataTables = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[data-ui-datatable]')) bindDataTables(root)
}
