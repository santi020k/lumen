import { createLumenDataTableSortingController } from '@santi020k/lumen-core'

export const initDataTableSorting = (root: HTMLElement, table: HTMLTableElement): void => {
  createLumenDataTableSortingController(root, table)
}
