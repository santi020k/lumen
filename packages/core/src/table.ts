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
  /** The column's place in a stacked record card. Only the first `title` column is the title. */
  record?: LumenTableRecordSlot
  /**
   * Hidden while the table is narrow; DataTable repeats its value under the title. A table without
   * a title column keeps it visible.
   */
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
 * Each column's record slot. Only the first `record: 'title'` column is the title; later ones
 * resolve as if they set no `record`. Without an explicit title, the first column that has no slot of
 * its own and is not secondary becomes the title, so every stacked card gets a heading line.
 */
export const resolveLumenTableRecordSlots = (
  columns: readonly LumenTableRecordColumn[]
): (LumenTableRecordSlot | undefined)[] => {
  const explicitTitle = columns.findIndex(column => column.record === 'title')
  const slots = columns.map((column, index) => {
    const record = column.record === 'title' && index !== explicitTitle ? undefined : column.record

    return record ?? (column.wide ? 'wide' : undefined)
  })
  if (explicitTitle !== -1) return slots
  const index = slots.findIndex((slot, current) => slot === undefined && columns[current]?.secondary !== true)
  return index === -1 ? slots : slots.map((slot, current) => (current === index ? 'title' : slot))
}

/**
 * The column that holds a row's expand toggle: the title, else the first column that isn't
 * secondary, else the first column. A hidden secondary column would take the toggle with it.
 */
export const resolveLumenTableDisclosureColumn = (
  columns: readonly LumenTableRecordColumn[],
  slots: readonly (LumenTableRecordSlot | undefined)[]
): number => {
  const title = slots.indexOf('title')
  if (title !== -1) return title
  const visible = columns.findIndex(column => column.secondary !== true)
  return visible === -1 ? 0 : visible
}

/**
 * Whether a secondary column hides while narrow: only when a title cell repeats its value. Without
 * a title nothing repeats it, so it stays visible. A title is never hidden.
 */
const hidesSecondary = (slot: LumenTableRecordSlot | undefined, secondary: boolean, hasTitle: boolean): boolean =>
  secondary && hasTitle && slot !== 'title'

/**
 * Body cell classes for a column's record slot and secondary flag. Pass `hasTitle: false` when no
 * column resolved to the title, so secondary cells stay visible.
 */
export const getLumenTableCellClasses = (
  slot: LumenTableRecordSlot | undefined,
  secondary = false,
  hasTitle = true
): string[] => [
  ...(slot ? [`ui-table__cell--${slot}`] : []),
  ...(hidesSecondary(slot, secondary, hasTitle) ? ['ui-table__cell--secondary'] : [])
]

/** Header cell classes: only the title and secondary markers apply to `th`. */
export const getLumenTableHeaderClasses = (
  slot: LumenTableRecordSlot | undefined,
  secondary = false,
  hasTitle = true
): string[] => [
  ...(slot === 'title' ? ['ui-table__cell--title'] : []),
  ...(hidesSecondary(slot, secondary, hasTitle) ? ['ui-table__cell--secondary'] : [])
]

/** What a `TableCell` part marks on its `td` or `th`. */
export interface LumenTableCellOptions {
  /** A `th` header cell rather than a `td`. */
  header?: boolean | undefined
  /** The cell's place in a stacked records card. */
  record?: LumenTableRecordSlot | undefined
  /** The header cell's `scope`. A `row` or `rowgroup` header is a body cell of its row. */
  scope?: string | undefined
  /** A value a title cell repeats, hidden in a condensed table and in a records card. */
  secondary?: boolean | undefined
}

const isLumenTableRecordSlot = (value: unknown): value is LumenTableRecordSlot =>
  typeof value === 'string' && lumenTableRecordSlots.some(slot => slot === value)

/**
 * The classes of a `TableCell` part. A column header carries only the title and secondary markers,
 * like `getLumenTableHeaderClasses`, while a row header takes every body cell class. An unknown
 * `record` is ignored.
 */
export const resolveLumenTableCellClasses = ({
  header,
  record,
  scope,
  secondary
}: LumenTableCellOptions = {}): string[] => {
  const slot = isLumenTableRecordSlot(record) ? record : undefined
  const columnHeader = header === true && scope !== 'row' && scope !== 'rowgroup'

  return columnHeader
    ? getLumenTableHeaderClasses(slot, secondary === true)
    : getLumenTableCellClasses(slot, secondary === true)
}
