import { appendLumenDataTableRecords, getLumenDataTableRecordRows } from './data-table-expansion.js'
import { createLumenMotionGroupController, type LumenMotionGroupController } from './motion-workflows.js'

/** A sort glides rows into their new places for tables up to this many visible records. */
export const lumenDataTableSortMotionLimit = 100

export interface LumenDataTableSort {
  key: string
  direction: 'ascending' | 'descending'
}

export interface LumenDataTableSortChangeDetail {
  /** The activated column, retained for single-column consumers. */
  key: string
  columnIndex: number
  direction: LumenDataTableSort['direction'] | 'none'
  /** All active criteria, with the primary sort first. */
  sorting: LumenDataTableSort[]
}

export interface LumenDataTableSortingController {
  readonly sorting: LumenDataTableSort[]
  /** Replace criteria without emitting an event. Manual mode never reorders rows. */
  setSorting: (sorting: readonly LumenDataTableSort[]) => void
  refresh: () => void
  destroy: () => void
}

const isSort = (value: unknown): value is LumenDataTableSort =>
  typeof value === 'object' &&
  value !== null &&
  'key' in value &&
  typeof value.key === 'string' &&
  'direction' in value &&
  (value.direction === 'ascending' || value.direction === 'descending')

/** Accept serialized or property-based criteria; drop invalid and duplicate entries in one pass. */
export const parseLumenDataTableSorting = (value: unknown): LumenDataTableSort[] => {
  let input: unknown = value

  if (typeof input === 'string') {
    try {
      input = JSON.parse(input)
    } catch {
      return []
    }
  }

  if (!Array.isArray(input)) return []

  const seen = new Set<string>()
  const result: LumenDataTableSort[] = []

  const items: unknown[] = Array.from(input)

  for (const item of items) {
    if (!isSort(item) || seen.has(item.key)) continue

    seen.add(item.key)
    result.push({ key: item.key, direction: item.direction })
  }

  return result
}

const option = (root: HTMLElement, name: string): string | null =>
  root.getAttribute(name) ?? root.getAttribute(`data-ui-datatable-${name}`)

const hasMultiSort = (root: HTMLElement): boolean => {
  const value = option(root, 'multi-sort')

  return value !== null && value !== 'false'
}

const isManual = (root: HTMLElement): boolean =>
  root.getAttribute('sort-mode') === 'manual' || root.dataset.uiDatatableSortMode === 'manual'

const keyFor = (header: HTMLTableCellElement): string => header.dataset.uiDatatableSortKey ?? String(header.cellIndex)
const directionFor = (value: string | null | undefined): LumenDataTableSort['direction'] | undefined =>
  value === 'ascending' || value === 'descending' ? value : undefined
const sortValue = (cell: HTMLTableCellElement | undefined): string =>
  cell?.dataset.sortValue ?? cell?.textContent.trim() ?? ''

const compare = (left: string, right: string, type: string | undefined): number => {
  const a = Number(left.replaceAll(',', ''))
  const b = Number(right.replaceAll(',', ''))
  const numeric =
    type === 'number' ||
    (type !== 'string' && left.trim() !== '' && right.trim() !== '' && Number.isFinite(a) && Number.isFinite(b))

  return numeric ? a - b : left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' })
}

const sortRows = (
  table: HTMLTableElement,
  headers: readonly HTMLTableCellElement[],
  sorting: readonly LumenDataTableSort[]
): void => {
  const body = table.tBodies[0]

  if (!body) return

  const columns = new Map(headers.map(header => [keyFor(header), header] as const))
  const rows = getLumenDataTableRecordRows(table)

  rows.sort((left, right) => {
    for (const sort of sorting) {
      const header = columns.get(sort.key)

      if (!header) continue

      const result = compare(
        sortValue(left.cells[header.cellIndex]),
        sortValue(right.cells[header.cellIndex]),
        header.dataset.uiDatatableSortType
      )

      if (Number.isFinite(result) && result !== 0) return sort.direction === 'ascending' ? result : -result
    }

    return Number(left.dataset.uiDatatableIndex ?? '0') - Number(right.dataset.uiDatatableIndex ?? '0')
  })

  appendLumenDataTableRecords(body, rows)
}

const ensureButton = (header: HTMLTableCellElement): HTMLButtonElement => {
  const existing = header.querySelector<HTMLButtonElement>('[data-ui-datatable-sort]')

  if (existing) return existing

  const button = header.ownerDocument.createElement('button')

  button.type = 'button'
  button.className = 'ui-data-table__sort'
  button.dataset.uiDatatableSort = ''

  while (header.firstChild) button.append(header.firstChild)

  header.append(button)

  return button
}

const priorityLabel = (root: HTMLElement, priority: number, direction: LumenDataTableSort['direction']): string => {
  const label = option(root, `sort-${direction}-label`) ?? direction
  const template = option(root, 'sort-priority-label') ?? 'Sort priority {priority}, {direction}'

  // Replace only authored placeholders; localized replacement text remains literal.
  return template
    .split('{priority}')
    .map(part => part.split('{direction}').join(label))
    .join(String(priority))
}

const renderPriority = (
  root: HTMLElement,
  button: HTMLButtonElement,
  priority: number,
  direction: LumenDataTableSort['direction']
): void => {
  const badge = button.ownerDocument.createElement('span')
  const label = button.ownerDocument.createElement('span')

  badge.className = 'ui-data-table__sort-priority'
  badge.setAttribute('aria-hidden', 'true')
  badge.dataset.uiDatatablePriority = ''
  badge.textContent = String(priority)
  label.className = 'ui-sr-only'
  label.dataset.uiDatatablePriority = ''
  label.textContent = priorityLabel(root, priority, direction)
  button.append(badge, label)
}

const authoredSorting = (headers: readonly HTMLTableCellElement[]): LumenDataTableSort[] =>
  [...headers]
    .sort(
      (left, right) =>
        Number(left.dataset.uiDatatableSortPriority ?? '1') - Number(right.dataset.uiDatatableSortPriority ?? '1')
    )
    .flatMap(header => {
      const direction = directionFor(header.dataset.uiDatatableSortDirection ?? header.getAttribute('aria-sort'))

      return direction ? [{ key: keyFor(header), direction }] : []
    })

const controllers = new WeakMap<HTMLTableElement, LumenDataTableSortingController>()

/** Shared progressive enhancement for Astro tables and the Elements table host. */
export const createLumenDataTableSortingController = (
  root: HTMLElement,
  table: HTMLTableElement,
  sortingAttribute = 'data-ui-datatable-sorting'
): LumenDataTableSortingController => {
  const existing = controllers.get(table)

  if (existing) return existing

  const abort = new AbortController()
  const headers = [...table.querySelectorAll<HTMLTableCellElement>('thead th')].filter(
    header =>
      header.closest('table') === table &&
      header.dataset.uiDatatableSortBound !== 'true' &&
      (header.dataset.uiDatatableSortable === 'true' ||
        header.dataset.sortable === 'true' ||
        header.hasAttribute('data-sortable'))
  )
  const keys = new Set(headers.map(keyFor))
  const normalize = (value: unknown): LumenDataTableSort[] =>
    parseLumenDataTableSorting(value).filter(sort => keys.has(sort.key))
  let sorting = normalize(root.getAttribute(sortingAttribute) ?? authoredSorting(headers))
  let serialized: string | undefined
  let destroyed = false
  // The first sort restores the authored order at load, which never animates.
  let settled = false
  let motion: LumenMotionGroupController | undefined
  // Rows indexed by an earlier controller may still be in its sorted order.
  let previouslyIndexed = false

  for (const [index, row] of getLumenDataTableRecordRows(table).entries()) {
    if (row.dataset.uiDatatableIndex === undefined) row.dataset.uiDatatableIndex = String(index)
    else previouslyIndexed = true
  }

  const refresh = (): void => {
    for (const header of headers) {
      const index = sorting.findIndex(sort => sort.key === keyFor(header))
      const active = sorting[index]
      const button = ensureButton(header)

      header.setAttribute('aria-sort', index === 0 && active ? active.direction : 'none')
      header.dataset.sort = active?.direction ?? 'none'
      header.dataset.uiDatatableColumn = String(header.cellIndex)

      for (const label of button.querySelectorAll('[data-ui-datatable-priority]')) label.remove()

      if (active) {
        header.dataset.uiDatatableSortDirection = active.direction
        if (sorting.length > 1) {
          header.dataset.uiDatatableSortPriority = String(index + 1)
          renderPriority(root, button, index + 1, active.direction)
        } else delete header.dataset.uiDatatableSortPriority
      } else {
        delete header.dataset.uiDatatableSortDirection
        delete header.dataset.uiDatatableSortPriority
      }
    }

    const primary = sorting[0]
    const header = primary ? headers.find(candidate => keyFor(candidate) === primary.key) : undefined

    root.dataset.uiDatatableSortDirection = primary?.direction ?? 'none'
    if (header) root.dataset.uiDatatableSortColumn = String(header.cellIndex)
    else delete root.dataset.uiDatatableSortColumn
  }

  const reorderRows = (): void => {
    const body = table.tBodies[0]
    const records = getLumenDataTableRecordRows(table)

    if (!settled || !body || records.filter(row => !row.hidden).length > lumenDataTableSortMotionLimit) {
      sortRows(table, headers, sorting)

      return
    }

    for (const row of records) {
      if (row.dataset.uiMotionKey === undefined && row.dataset.uiDatatableIndex !== undefined)
        row.dataset.uiMotionKey = `ui-datatable-row-${row.dataset.uiDatatableIndex}`
    }

    motion ??= createLumenMotionGroupController(body, { enterExit: false })

    motion.update(() => {
      sortRows(table, headers, sorting)
    })
  }

  const apply = (next: readonly LumenDataTableSort[], reorder = true): void => {
    sorting = normalize(next)
    serialized = JSON.stringify(sorting)
    if (root.getAttribute(sortingAttribute) !== serialized) root.setAttribute(sortingAttribute, serialized)
    refresh()
    if (reorder && headers.length > 0 && !isManual(root)) reorderRows()
  }

  const activate = (header: HTMLTableCellElement, additive: boolean): void => {
    const key = keyFor(header)
    const current = sorting.find(sort => sort.key === key)
    let next: LumenDataTableSort[]

    if (hasMultiSort(root)) {
      const reverse: LumenDataTableSort = {
        key,
        direction: current?.direction === 'ascending' ? 'descending' : 'ascending'
      }

      if (additive) next = current ? sorting.map(sort => (sort.key === key ? reverse : sort)) : [...sorting, reverse]
      else next = [{ key, direction: sorting[0]?.key === key ? reverse.direction : 'ascending' }]
    } else {
      // Preserve the original ascending → descending → unsorted cycle when multi-sort is off.
      const direction = directionFor(header.getAttribute('aria-sort'))

      next =
        direction === 'descending' ? [] : [{ key, direction: direction === 'ascending' ? 'descending' : 'ascending' }]
    }

    apply(next)
    const detail: LumenDataTableSortChangeDetail = {
      key,
      columnIndex: header.cellIndex,
      direction: sorting.find(sort => sort.key === key)?.direction ?? 'none',
      sorting: sorting.map(sort => ({ ...sort }))
    }

    root.dispatchEvent(new CustomEvent('ui:data-table-sort-change', { bubbles: true, detail }))
  }

  for (const header of headers) {
    header.dataset.uiDatatableSortBound = 'true'
    const button = ensureButton(header)

    button.addEventListener(
      'click',
      event => {
        activate(header, event.shiftKey)
      },
      { signal: abort.signal }
    )
    button.addEventListener(
      'keydown',
      event => {
        if (!hasMultiSort(root) || !event.shiftKey || event.key !== 'Enter') return
        event.preventDefault()
        activate(header, true)
      },
      { signal: abort.signal }
    )
  }

  const observer = new MutationObserver(records => {
    const value = root.getAttribute(sortingAttribute)

    if (records.some(record => record.attributeName === sortingAttribute) && value !== serialized) {
      apply(parseLumenDataTableSorting(value))
    } else if (records.some(record => record.attributeName !== sortingAttribute)) refresh()
  })

  const optionNames = [
    'multi-sort',
    'sort-mode',
    'sort-priority-label',
    'sort-ascending-label',
    'sort-descending-label'
  ]

  observer.observe(root, {
    attributes: true,
    attributeFilter: [sortingAttribute, ...optionNames, ...optionNames.map(name => `data-ui-datatable-${name}`)]
  })

  const controller: LumenDataTableSortingController = {
    get sorting() {
      return sorting.map(sort => ({ ...sort }))
    },
    setSorting: apply,
    refresh,
    destroy: () => {
      if (destroyed) return
      destroyed = true
      abort.abort()
      observer.disconnect()
      motion?.destroy()
      for (const header of headers) delete header.dataset.uiDatatableSortBound
      controllers.delete(table)
    }
  }

  controllers.set(table, controller)
  apply(sorting, sorting.length > 0 || previouslyIndexed)
  settled = true

  return controller
}
