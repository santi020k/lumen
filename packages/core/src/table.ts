/** Numeric presentation is independent of sorting; explicit false overrides its legacy default. */
export const resolveLumenTableNumeric = (numeric: unknown, sort?: unknown): boolean =>
  typeof numeric === 'boolean' ? numeric : sort === 'number'

/** Text-only cells shared by the data-driven Astro and Elements table APIs. */
export type LumenDataTableCell =
  | boolean
  | null
  | number
  | string
  | undefined
  | {
      label?: boolean | null | number | string
      sortValue?: boolean | null | number | string
      value?: boolean | null | number | string
    }

/** Where a column's cells go when a `records` table stacks into cards below 48rem of table width. */
export type LumenTableRecordSlot = 'actions' | 'meta' | 'title' | 'trailing' | 'wide'

export const lumenTableRecordSlots: readonly LumenTableRecordSlot[] = ['actions', 'meta', 'title', 'trailing', 'wide']

/** Defaults shared by every DataTable adapter. */
export const lumenDataTableDefaults = {
  emptyLabel: 'No records',
  loadingLabel: 'Loading rows',
  loadingRows: 3,
  /** Every adapter caps placeholder rows here, since `loadingRows` is uncontrolled input. */
  maxLoadingRows: 100,
  scrollCueLabel: 'Scroll horizontally to compare'
} as const

export interface LumenDataTableColumn {
  header?: string
  key: string
  label?: string
  /** End-aligned tabular figures, independent of sorting. */
  numeric?: boolean
  /** The column's place in a stacked record card. */
  record?: LumenTableRecordSlot
  /** Hidden while the table is narrow; DataTable repeats its value under the title. */
  secondary?: boolean
  sort?: 'number' | 'string'
  sortable?: boolean
}

export type LumenDataTableRow = Record<string, LumenDataTableCell> & {
  id?: number | string
  rowValue?: number | string
  value?: number | string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isRecordSlot = (value: unknown): value is LumenTableRecordSlot =>
  typeof value === 'string' && lumenTableRecordSlots.some(slot => slot === value)

const isScalar = (value: unknown): value is boolean | null | number | string | undefined =>
  value === undefined ||
  value === null ||
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  (typeof value === 'number' && Number.isFinite(value))

const isCell = (value: unknown): value is LumenDataTableCell =>
  isScalar(value) || (isRecord(value) && ['label', 'sortValue', 'value'].every(key => isScalar(value[key])))

const isColumn = (value: unknown): value is LumenDataTableColumn =>
  isRecord(value) &&
  typeof value.key === 'string' &&
  value.key.length > 0 &&
  ['header', 'label'].every(key => value[key] === undefined || typeof value[key] === 'string') &&
  ['numeric', 'secondary', 'sortable'].every(key => value[key] === undefined || typeof value[key] === 'boolean') &&
  (value.record === undefined || isRecordSlot(value.record)) &&
  (value.sort === undefined || value.sort === 'number' || value.sort === 'string')

const isRow = (value: unknown): value is LumenDataTableRow =>
  isRecord(value) &&
  Object.values(value).every(isCell) &&
  ['id', 'rowValue', 'value'].every(
    key =>
      value[key] === undefined ||
      typeof value[key] === 'string' ||
      (typeof value[key] === 'number' && Number.isFinite(value[key]))
  )

const decode = (value: unknown): unknown => {
  if (typeof value !== 'string') return value
  try {
    const decoded: unknown = JSON.parse(value)
    return decoded
  } catch {
    return undefined
  }
}

/** Invalid arrays fail closed; duplicate column keys cannot identify sorting reliably. */
export const parseLumenDataTableColumns = (value: unknown): LumenDataTableColumn[] => {
  const decoded = decode(value)
  if (!Array.isArray(decoded)) return []
  const columns: unknown[] = Array.from(decoded)
  if (!columns.every(isColumn)) return []
  return new Set(columns.map(column => column.key)).size === columns.length ? columns : []
}

export const parseLumenDataTableRows = (value: unknown): LumenDataTableRow[] => {
  const decoded = decode(value)
  if (!Array.isArray(decoded)) return []
  const rows: unknown[] = Array.from(decoded)
  return rows.every(isRow) ? rows : []
}

export const formatLumenDataTableCell = (cell: LumenDataTableCell): string => {
  const value = isRecord(cell) ? (cell.label ?? cell.value) : cell
  return value === undefined || value === null ? '' : String(value)
}

export const getLumenDataTableCellSortValue = (cell: LumenDataTableCell): string | undefined => {
  if (!isRecord(cell) || cell.sortValue === undefined || cell.sortValue === null) return undefined
  return String(cell.sortValue)
}

export const resolveLumenDataTableRecordValue = (row: LumenDataTableRow, index: number): string =>
  String(row.rowValue ?? row.value ?? row.id ?? index)

export const getLumenDataTableColumnTitle = (column: LumenDataTableColumn): string =>
  column.header ?? column.label ?? column.key

interface LumenTableRecordColumn {
  record?: LumenTableRecordSlot
  /** A secondary column hides while the table is narrow, so it never becomes the default title. */
  secondary?: boolean
  /** React and Dioxus alias of `record: 'wide'`; `record` wins. */
  wide?: boolean
}

/**
 * Each column's record slot. Without an explicit `record: 'title'`, the first column that has no
 * slot of its own and is not secondary becomes the title, so every stacked card gets a heading line.
 */
export const resolveLumenTableRecordSlots = (
  columns: readonly LumenTableRecordColumn[]
): (LumenTableRecordSlot | undefined)[] => {
  const slots = columns.map(column => column.record ?? (column.wide ? 'wide' : undefined))
  if (slots.includes('title')) return slots
  const index = slots.findIndex((slot, current) => slot === undefined && columns[current]?.secondary !== true)
  return index === -1 ? slots : slots.map((slot, current) => (current === index ? 'title' : slot))
}

/** Body cell classes for a column's record slot and secondary flag; a title is never hidden. */
export const getLumenTableCellClasses = (slot: LumenTableRecordSlot | undefined, secondary = false): string[] => [
  ...(slot ? [`ui-table__cell--${slot}`] : []),
  ...(secondary && slot !== 'title' ? ['ui-table__cell--secondary'] : [])
]

/** Header cell classes: only the title and secondary markers apply to `th`. */
export const getLumenTableHeaderClasses = (slot: LumenTableRecordSlot | undefined, secondary = false): string[] => [
  ...(slot === 'title' ? ['ui-table__cell--title'] : []),
  ...(secondary && slot !== 'title' ? ['ui-table__cell--secondary'] : [])
]
