import { type LumenTableCell, type LumenTableColumn, validateLumenTable } from './table-recipes.js'
import { LumenTreeModel, type LumenTreeNode, type LumenTreeRow } from './tree-recipes.js'

export type LumenTreeGridColumn = Pick<LumenTableColumn, 'key' | 'label'>
export interface LumenTreeGridRecord {
  node: LumenTreeNode
  cells: Readonly<Record<string, LumenTableCell>>
}
export interface LumenTreeGridRow {
  tree: LumenTreeRow
  record: LumenTreeGridRecord
}

const hasText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0

const validCells = (cells: unknown): boolean => {
  if (typeof cells !== 'object' || cells === null || Array.isArray(cells)) return false

  return Object.values(cells).every(
    (cell: unknown) =>
      typeof cell === 'object' &&
      cell !== null &&
      'text' in cell &&
      Object.hasOwn(cell, 'text') &&
      typeof cell.text === 'string'
  )
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const validColumn = (value: unknown): value is LumenTreeGridColumn =>
  isRecord(value) && hasText(value.key) && hasText(value.label)

const validRecord = (value: unknown): value is LumenTreeGridRecord => {
  if (!isRecord(value) || !isRecord(value.node)) return false

  return hasText(value.node.id) && hasText(value.node.label) && validCells(value.cells)
}

const validColumns = (value: unknown): value is readonly LumenTreeGridColumn[] => {
  if (!Array.isArray(value)) return false

  for (const column of value as readonly unknown[]) if (!validColumn(column)) return false

  return true
}

const validRecords = (value: unknown): value is readonly LumenTreeGridRecord[] => {
  if (!Array.isArray(value)) return false

  for (const record of value as readonly unknown[]) if (!validRecord(record)) return false

  return true
}

/** Joins host cells to the existing validated flat tree without changing host state. */
export class LumenTreeGridModel {
  readonly valid: boolean
  readonly #tree: LumenTreeModel
  readonly #records: ReadonlyMap<string, LumenTreeGridRecord>

  constructor(columns: readonly LumenTreeGridColumn[], records: readonly LumenTreeGridRecord[]) {
    this.#tree = new LumenTreeModel([])

    this.#records = new Map()

    this.valid = false

    if (!validColumns(columns) || !validRecords(records)) return

    this.#tree = new LumenTreeModel(records.map(record => record.node))

    this.#records = new Map(records.map(record => [record.node.id, record]))

    const rows = records.map(record => ({ ...record.node, cells: record.cells }))

    this.valid = this.#tree.valid && columns.length > 0 && validateLumenTable(columns, rows)
  }

  visibleRows(expandedIds: ReadonlySet<string>): readonly LumenTreeGridRow[] {
    if (!this.valid) return []

    return this.#tree.visibleRows(expandedIds).flatMap(tree => {
      const record = this.#records.get(tree.node.id)

      return record ? [{ tree, record }] : []
    })
  }

  togglingExpansion(id: string, expandedIds: ReadonlySet<string>): Set<string> {
    return this.valid ? this.#tree.togglingExpansion(id, expandedIds) : new Set(expandedIds)
  }
}

/**
 * Web `.ui-tree-grid` geometry: 0.75rem cell insets, a 1rem indent per level, a 1.375rem disclosure
 * slot before every hierarchy label, 2.25rem header and 2.5rem body rows.
 */
export const lumenTreeGridMetrics = {
  cellPaddingHorizontal: 12,
  cellPaddingVertical: 8,
  chevronSize: 14,
  chevronSlot: 22,
  dataMinWidth: 88,
  headerMinHeight: 36,
  hierarchyMinWidth: 144,
  indent: 16,
  maxBodyHeight: 480,
  maxIndentLevels: 6,
  rowMinHeight: 40
} as const

export interface LumenTreeGridLayout {
  /** Width of each data column. */
  cellWidth: number
  /** Width of the leading hierarchy column. */
  hierarchyWidth: number
  /** True when the columns cannot fit, so the table scrolls horizontally at its minimum width. */
  scrolls: boolean
  tableWidth: number
}

/**
 * Column tracks for the measured table width. Like web, the hierarchy column takes two shares and each
 * data column one. The hierarchy minimum preserves its root-level label space after the deepest
 * visible indent. Data columns never drop below their minimum; the table scrolls when these tracks
 * cannot fit instead of squeezing the labels.
 */
export const resolveLumenTreeGridLayout = (
  availableWidth: number,
  dataColumnCount: number,
  deepestVisibleDepth = 0
): LumenTreeGridLayout => {
  const { dataMinWidth, hierarchyMinWidth } = lumenTreeGridMetrics
  const columns = Number.isFinite(dataColumnCount) ? Math.max(0, Math.floor(dataColumnCount)) : 0
  const hierarchyMinimum =
    hierarchyMinWidth + resolveLumenTreeGridLabelInset(deepestVisibleDepth) - resolveLumenTreeGridLabelInset(0)
  const minimum = hierarchyMinimum + columns * dataMinWidth

  if (!Number.isFinite(availableWidth) || availableWidth < minimum) {
    return { cellWidth: dataMinWidth, hierarchyWidth: hierarchyMinimum, scrolls: true, tableWidth: minimum }
  }

  const preferredCellWidth = Math.max(dataMinWidth, availableWidth / (2 + columns))
  const cellWidth =
    columns > 0 ? Math.min(preferredCellWidth, (availableWidth - hierarchyMinimum) / columns) : dataMinWidth

  return { cellWidth, hierarchyWidth: availableWidth - columns * cellWidth, scrolls: false, tableWidth: availableWidth }
}

/** Leading inset of a hierarchy label: the cell inset, one indent per level (capped) and the disclosure slot. */
export const resolveLumenTreeGridLabelInset = (depth: number): number => {
  const { cellPaddingHorizontal, chevronSlot, indent, maxIndentLevels } = lumenTreeGridMetrics
  const level = Number.isFinite(depth) ? Math.min(Math.max(0, Math.floor(depth)), maxIndentLevels) : 0

  return cellPaddingHorizontal + level * indent + chevronSlot
}
