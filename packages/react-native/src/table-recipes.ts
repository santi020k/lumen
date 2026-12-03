import type { TextStyle } from 'react-native'

import { mixLumenColors, resolveLumenBorderWidth } from './recipes.js'
import type { LumenTheme } from './theme.js'

export type LumenTableSortValue = boolean | number | string | null
export interface LumenTableCell {
  text: string
  sortValue?: LumenTableSortValue
}
export interface LumenTableColumn {
  key: string
  label: string
  sortable?: boolean
  /** Cell alignment. `end` right-aligns the column (left in right-to-left layouts) with tabular digits. */
  align?: 'end' | 'start'
}
export interface LumenTableRow {
  id: string
  label: string
  cells: Readonly<Record<string, LumenTableCell>>
  disabled?: boolean
}
export interface LumenTableSort {
  key: string
  direction: 'ascending' | 'descending'
}
export type LumenTableSortMode = 'client' | 'manual'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const validSortValue = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean'

const validCell = (value: unknown): value is LumenTableCell =>
  isRecord(value) && typeof value.text === 'string' && validSortValue(value.sortValue)

const validColumnAlign = (value: unknown): boolean => value === undefined || value === 'start' || value === 'end'

const validColumn = (value: unknown): value is LumenTableColumn => {
  if (!isRecord(value) || typeof value.key !== 'string' || typeof value.label !== 'string') return false

  return (value.sortable === undefined || typeof value.sortable === 'boolean') && validColumnAlign(value.align)
}

const optionalBoolean = (value: unknown): boolean => value === undefined || typeof value === 'boolean'

const validRow = (value: unknown): value is LumenTableRow => {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.label !== 'string' || !isRecord(value.cells))
    return false

  if (!optionalBoolean(value.disabled)) return false

  return Object.values(value.cells).every(validCell)
}

const uniqueIdentity = (value: string, seen: ReadonlySet<string>): boolean => value.length > 0 && !seen.has(value)

export const validateLumenTable = (columns: readonly LumenTableColumn[], rows: readonly LumenTableRow[]): boolean => {
  if (!Array.isArray(columns) || !Array.isArray(rows)) return false

  const columnKeys = new Set<string>()
  const rowIds = new Set<string>()

  for (const column of columns as readonly unknown[]) {
    if (!validColumn(column) || !uniqueIdentity(column.key, columnKeys)) return false

    columnKeys.add(column.key)
  }

  for (const row of rows as readonly unknown[]) {
    if (!validRow(row) || !uniqueIdentity(row.id, rowIds)) return false

    rowIds.add(row.id)
  }

  return true
}

export const nextLumenTableSort = (sort: LumenTableSort | null, key: string): LumenTableSort | null => {
  if (sort?.key !== key) return { key, direction: 'ascending' }

  return sort.direction === 'ascending' ? { key, direction: 'descending' } : null
}

export const getLumenTableCell = (row: LumenTableRow, key: string): LumenTableCell | undefined => {
  if (!Object.hasOwn(row.cells, key)) return undefined

  return row.cells[key]
}

const sortValue = (row: LumenTableRow, key: string): LumenTableSortValue => {
  const cell = getLumenTableCell(row, key)

  if (!cell) return null

  const value = cell.sortValue === undefined ? cell.text : cell.sortValue

  return typeof value === 'number' && !Number.isFinite(value) ? null : value
}

const valueRank = (value: Exclude<LumenTableSortValue, null>): number => {
  if (typeof value === 'number') return 0

  return typeof value === 'boolean' ? 1 : 2
}

const compareValues = (
  a: Exclude<LumenTableSortValue, null>,
  b: Exclude<LumenTableSortValue, null>,
  collator: Intl.Collator
): number => {
  const rank = valueRank(a) - valueRank(b)

  if (rank !== 0) return rank

  if (typeof a === 'number' && typeof b === 'number') {
    if (a === b) return 0

    return a < b ? -1 : 1
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b)

  return collator.compare(String(a), String(b))
}

const tableCollator = (locale?: string): Intl.Collator => {
  try {
    return new Intl.Collator(locale, { sensitivity: 'base' })
  } catch (error) {
    if (!(error instanceof RangeError)) throw error

    return new Intl.Collator(undefined, { sensitivity: 'base' })
  }
}

export const sortLumenTableRows = (
  rows: readonly LumenTableRow[],
  columns: readonly LumenTableColumn[],
  sort: LumenTableSort | null,
  mode: LumenTableSortMode,
  locale?: string
): readonly LumenTableRow[] => {
  if (mode === 'manual' || !sort || !columns.some(column => column.key === sort.key && column.sortable)) return rows

  const collator = tableCollator(locale)

  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const a = sortValue(left.row, sort.key)
      const b = sortValue(right.row, sort.key)

      if (a === null) return b === null ? left.index - right.index : 1

      if (b === null) return -1

      const compared = compareValues(a, b, collator)

      if (compared === 0) return left.index - right.index

      return sort.direction === 'ascending' ? compared : -compared
    })
    .map(({ row }) => row)
}

export const toggleLumenTableRow = (selection: ReadonlySet<string>, row: LumenTableRow): Set<string> => {
  const next = new Set(selection)

  if (row.disabled) return next

  if (next.has(row.id)) next.delete(row.id)
  else next.add(row.id)

  return next
}

export const toggleLumenTableVisibleRows = (
  selection: ReadonlySet<string>,
  rows: readonly LumenTableRow[]
): Set<string> => {
  const next = new Set(selection)
  const available = rows.filter(row => !row.disabled)
  const allSelected = available.every(row => selection.has(row.id))

  for (const row of available) {
    if (allSelected) next.delete(row.id)
    else next.add(row.id)
  }

  return next
}

export interface LumenTableCellAlignment {
  alignItems: 'flex-end' | 'flex-start'
  text: Pick<TextStyle, 'fontVariant' | 'textAlign'>
}

/**
 * Cell alignment for a column. End-aligned columns, such as amounts, right-align with tabular digits so
 * figures line up; `right` follows React Native's right-to-left swap. Other columns keep the natural edge.
 */
export const resolveLumenTableCellAlignment = (align: LumenTableColumn['align']): LumenTableCellAlignment =>
  align === 'end'
    ? { alignItems: 'flex-end', text: { fontVariant: ['tabular-nums'], textAlign: 'right' } }
    : { alignItems: 'flex-start', text: {} }

// Web body rows divide with the line at 72% (styles.css `.ui-table-wrap td`); native mixes it into the surface.
const rowDividerWeight = 0.72

export interface LumenTableRowAppearance {
  backgroundColor: string
  borderBottomColor: string
  borderBottomWidth: number
}

/** Body rows divide with a soft hairline, none after the last row; selected rows fill with the soft brand. */
export const resolveLumenTableRowAppearance = (
  theme: LumenTheme,
  state: { last: boolean; selected: boolean }
): LumenTableRowAppearance => ({
  backgroundColor: state.selected ? theme.colors.brandSoft : 'transparent',
  borderBottomColor: mixLumenColors(theme.colors.line, theme.colors.surface, rowDividerWeight),
  borderBottomWidth: state.last ? 0 : resolveLumenBorderWidth(theme)
})

/** The leading column reads in ink; the remaining body cells use the soft ink. */
export const resolveLumenTableCellColor = (theme: LumenTheme, columnIndex: number): string =>
  columnIndex === 0 ? theme.colors.ink : theme.colors.inkSoft

export interface LumenTableRecordColors {
  /** The column name above each value, like the web header cells. */
  label: string
  value: string
}

/**
 * Stacked phone records: each column name reads as a quiet muted caption and every value reads in ink,
 * so the data, not its labels, carries the emphasis (web header cells are muted, values ink).
 */
export const resolveLumenTableRecordColors = (theme: LumenTheme): LumenTableRecordColors => ({
  label: theme.colors.inkMuted,
  value: theme.colors.ink
})

export type LumenTableSortIcon = 'chevron-down' | 'chevron-up' | 'chevrons-up-down'

export interface LumenTableSortIndicator {
  icon: LumenTableSortIcon
  iconColor: string
  labelColor: string
}

/**
 * The inline sort header: an unsorted column shows a muted up-down chevron, and the sorted column
 * reads in ink beside a brand chevron for its direction (styles.css `.ui-data-table__sort`).
 */
export const resolveLumenTableSortIndicator = (
  theme: LumenTheme,
  direction: LumenTableSort['direction'] | null
): LumenTableSortIndicator => {
  if (direction === null) {
    return { icon: 'chevrons-up-down', iconColor: theme.colors.inkMuted, labelColor: theme.colors.inkMuted }
  }

  return {
    icon: direction === 'ascending' ? 'chevron-up' : 'chevron-down',
    iconColor: theme.colors.brandSolid,
    labelColor: theme.colors.ink
  }
}
