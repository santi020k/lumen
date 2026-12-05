import { createLumenDataTableSortingController, isLumenDataTablePlaceholderRow } from '@santi020k/lumen-core'

/**
 * Placeholder rows follow an inserted checkbox column: loading rows gain a matching placeholder
 * cell and the empty-state cell spans one more column.
 */
export const widenDataTablePlaceholderRows = (table: HTMLTableElement): void => {
  for (const row of table.tBodies[0]?.rows ?? []) {
    if (!isLumenDataTablePlaceholderRow(row) || row.dataset.uiDatatableSelectionSpan === 'true') continue

    row.dataset.uiDatatableSelectionSpan = 'true'

    if (row.classList.contains('ui-table__skeleton-row')) {
      const cell = row.ownerDocument.createElement('td')
      const skeleton = row.ownerDocument.createElement('span')

      cell.className = 'ui-data-table__selection'

      skeleton.className = 'ui-skeleton ui-skeleton--text'

      cell.append(skeleton)

      row.prepend(cell)
    } else {
      for (const cell of row.cells) {
        if (cell.classList.contains('ui-table__empty')) cell.colSpan += 1
      }
    }
  }
}

export const initDataTableSorting = (root: HTMLElement, table: HTMLTableElement): void => {
  createLumenDataTableSortingController(root, table)
}
