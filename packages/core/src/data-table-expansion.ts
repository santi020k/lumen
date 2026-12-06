/* cspell:ignore datatable */
/** Authored detail rows follow their record and span the full table width. */
export const lumenDataTableDetailSelector = '[data-ui-datatable-detail]'

/** Disclosure buttons (a native button or a button-like Lumen element) that reveal a record's detail row. */
export const lumenDataTableExpandSelector = '[data-ui-datatable-expand]'

export interface LumenDataTableExpansionChangeDetail {
  /** Row value of the record that changed. */
  value: string
  expanded: boolean
  /** Every expanded row value, in current table order. */
  values: string[]
}

export interface LumenDataTableExpansionController {
  /** Expanded row values, in current table order. */
  readonly expanded: string[]
  /** Replace the expanded set without dispatching a change event. */
  setExpanded: (values: readonly string[]) => void
  destroy: () => void
}

const isDetailRow = (element: Element | null): element is HTMLTableRowElement =>
  element?.tagName === 'TR' && element.hasAttribute('data-ui-datatable-detail')

/** Loading skeleton rows and the empty-state row hold no record. */
export const isLumenDataTablePlaceholderRow = (row: HTMLTableRowElement): boolean =>
  row.classList.contains('ui-table__skeleton-row') || row.querySelector(':scope > .ui-table__empty') !== null

/** Body record rows, excluding the detail rows that belong to them and placeholder rows. */
export const getLumenDataTableRecordRows = (table: HTMLTableElement): HTMLTableRowElement[] =>
  [...(table.tBodies[0]?.rows ?? [])].filter(row => !isDetailRow(row) && !isLumenDataTablePlaceholderRow(row))

/** The record's row value: a nonempty `data-value`, then `id`, then its record position. */
export const getLumenDataTableRowValue = (row: HTMLTableRowElement, index: number): string =>
  row.dataset.value || row.id || String(index)

const controlledDetail = (toggle: HTMLElement): HTMLTableRowElement | null => {
  const id = toggle.getAttribute('aria-controls')

  if (!id) return null

  const target = toggle.ownerDocument.getElementById(id)
  const row = target?.closest('tr') ?? null

  return isDetailRow(row) ? row : null
}

/** The detail row named by the record's disclosure, or the detail row authored directly after it. */
export const getLumenDataTableDetailRow = (row: HTMLTableRowElement): HTMLTableRowElement | null => {
  const toggle = row.querySelector<HTMLElement>(lumenDataTableExpandSelector)
  const controlled = toggle ? controlledDetail(toggle) : null

  if (controlled) return controlled

  const next = row.nextElementSibling

  return isDetailRow(next) ? next : null
}

/** Append records in order, moving each detail row with its record. */
export const appendLumenDataTableRecords = (
  body: HTMLTableSectionElement,
  rows: readonly HTMLTableRowElement[]
): void => {
  const pairs = rows.map(row => [row, getLumenDataTableDetailRow(row)] as const)

  for (const [row, detail] of pairs) {
    body.append(row)

    if (detail) body.append(detail)
  }
}

let generatedIds = 0

const ensureId = (element: HTMLElement): string => {
  if (!element.id) {
    generatedIds += 1

    element.id = `ui-datatable-detail-${String(generatedIds)}`
  }

  return element.id
}

interface ExpansionEntry {
  row: HTMLTableRowElement
  toggle: HTMLElement
  detail: HTMLTableRowElement
}

const applyEntry = ({ row, toggle, detail }: ExpansionEntry, open: boolean): void => {
  toggle.hidden = false

  toggle.setAttribute('aria-expanded', String(open))

  const label = toggle.getAttribute(open ? 'data-ui-datatable-collapse-label' : 'data-ui-datatable-expand-label')

  if (label) toggle.setAttribute('aria-label', label)

  detail.hidden = !open

  if (open) {
    row.dataset.expanded = 'true'
  } else {
    delete row.dataset.expanded
  }
}

const toEntry = (row: HTMLTableRowElement): ExpansionEntry[] => {
  const toggle = row.querySelector<HTMLElement>(lumenDataTableExpandSelector)
  const detail = getLumenDataTableDetailRow(row)

  if (!toggle || !detail) return []

  if (toggle instanceof HTMLButtonElement) toggle.type = 'button'

  if (!controlledDetail(toggle)) toggle.setAttribute('aria-controls', ensureId(detail))

  return [{ row, toggle, detail }]
}

const collectEntries = (table: HTMLTableElement): ExpansionEntry[] =>
  getLumenDataTableRecordRows(table).flatMap(toEntry)

/**
 * Enhance authored disclosure buttons and detail rows. Without this controller every detail row
 * stays visible, so server-rendered details remain readable without JavaScript.
 */
export const createLumenDataTableExpansionController = (
  root: HTMLElement,
  table: HTMLTableElement
): LumenDataTableExpansionController => {
  const entries = collectEntries(table)
  const abort = new AbortController()

  const entryValue = (entry: ExpansionEntry): string =>
    getLumenDataTableRowValue(entry.row, getLumenDataTableRecordRows(table).indexOf(entry.row))

  const expandedValues = (): string[] =>
    getLumenDataTableRecordRows(table).flatMap((row, index) =>
      row.dataset.expanded === 'true' ? [getLumenDataTableRowValue(row, index)] : []
    )

  for (const entry of entries) {
    applyEntry(entry, entry.toggle.getAttribute('aria-expanded') === 'true')

    entry.toggle.addEventListener(
      'click',
      () => {
        const open = entry.toggle.getAttribute('aria-expanded') !== 'true'

        applyEntry(entry, open)

        const detail: LumenDataTableExpansionChangeDetail = {
          value: entryValue(entry),
          expanded: open,
          values: expandedValues()
        }

        root.dispatchEvent(new CustomEvent('ui:data-table-expansion-change', { bubbles: true, detail }))
      },
      { signal: abort.signal }
    )
  }

  return {
    get expanded() {
      return expandedValues()
    },
    setExpanded: values => {
      const wanted = new Set(values)

      for (const entry of entries) applyEntry(entry, wanted.has(entryValue(entry)))
    },
    destroy: () => {
      abort.abort()
    }
  }
}

/** Widen authored detail rows once when a selection column is inserted before the record cells. */
export const widenLumenDataTableDetailRows = (table: HTMLTableElement): void => {
  for (const detail of table.querySelectorAll<HTMLTableRowElement>(`tbody > tr${lumenDataTableDetailSelector}`)) {
    const cell = detail.cells[0]

    if (!cell || detail.dataset.uiDatatableSelectionSpan === 'true') continue

    detail.dataset.uiDatatableSelectionSpan = 'true'

    cell.colSpan += 1
  }
}
