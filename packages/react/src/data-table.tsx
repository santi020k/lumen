'use client'

import {
  composeClassName,
  getLumenTableCellClasses,
  getLumenTableHeaderClasses,
  type LumenTableRecordSlot,
  lumenDataTableDefaults,
  lumenTableRecordSlots,
  resolveLumenTableDisclosureColumn,
  resolveLumenTableNumeric,
  resolveLumenTableRecordSlots
} from '@santi020k/lumen-core'
import { ArrowDown, ArrowUp, ChevronRight } from '@santi020k/lumen-core/component-icons'
import { type ComponentPropsWithoutRef, type ReactNode, use, useId, useMemo, useState } from 'react'

import { Button, Checkbox, Field, Label, type LumenGlassProp, NativeSelect } from './components.js'
import {
  type DataTableSort,
  nextDataTableSorting,
  sameDataTableSort,
  toggleDataTableId,
  toggleDataTableIds,
  validDataTableSort,
  validDataTableSorting
} from './data-table-model.js'
import { DataTableViewTableContext } from './data-table-view-context.js'
import { IconView } from './icon-view.js'
import { ListMotion } from './list-motion.js'
import { stickyTableRegionProps } from './table-region.js'
import { TableStatusText } from './use-table-status.js'

export type DataTableCell =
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

export interface DataTableColumn {
  header?: string
  key: string
  label?: string
  /** End-aligned tabular figures; defaults to sort === number and can be explicitly disabled. */
  numeric?: boolean
  sort?: 'number' | 'string'
  sortable?: boolean
  /**
   * The column's place in a stacked record card. Only the first `title` column is the title.
   * Without one, the first column without a slot of its own that isn't `secondary` is the title.
   */
  record?: LumenTableRecordSlot
  /** Rich display content does not change the underlying sortable value. */
  render?: (cell: DataTableCell, row: DataTableRow) => ReactNode
  /**
   * Hidden while a `records` or `condensed` table is under 48rem wide; its value repeats under the
   * title. Without a title column it stays visible.
   */
  secondary?: boolean
  /** Alias of `record: 'wide'`; `record` wins. */
  wide?: boolean
}

export type DataTableRow = Record<string, DataTableCell> & {
  id?: number | string
  rowValue?: number | string
  value?: number | string
}

const noColumns: DataTableColumn[] = []
const noRows: DataTableRow[] = []

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const primitive = (value: unknown): value is boolean | null | number | string | undefined =>
  value === null ||
  value === undefined ||
  typeof value === 'boolean' ||
  typeof value === 'number' ||
  typeof value === 'string'

const isCell = (value: unknown): value is DataTableCell =>
  primitive(value) || (isRecord(value) && [value.label, value.sortValue, value.value].every(primitive))

const isRow = (value: unknown): value is DataTableRow =>
  isRecord(value) &&
  [value.id, value.rowValue, value.value].every(
    id => id === undefined || typeof id === 'number' || typeof id === 'string'
  ) &&
  Object.values(value).every(isCell)

const optionalString = (value: unknown): boolean => value === undefined || typeof value === 'string'
const optionalBoolean = (value: unknown): boolean => value === undefined || typeof value === 'boolean'

const isColumn = (value: unknown): value is DataTableColumn =>
  isRecord(value) &&
  typeof value.key === 'string' &&
  value.key.length > 0 &&
  [value.header, value.label].every(optionalString) &&
  [value.numeric, value.secondary, value.sortable, value.wide].every(optionalBoolean) &&
  (value.record === undefined || lumenTableRecordSlots.some(slot => slot === value.record)) &&
  (value.sort === undefined || value.sort === 'number' || value.sort === 'string') &&
  (value.render === undefined || typeof value.render === 'function')

const validColumns = (value: unknown): DataTableColumn[] => {
  if (!Array.isArray(value)) return noColumns

  const columns: unknown[] = Array.from(value)

  if (!columns.every(isColumn)) return noColumns

  return new Set(columns.map(column => column.key)).size === columns.length ? columns : noColumns
}

const rowValue = (row: DataTableRow, index: number): string => String(row.rowValue ?? row.id ?? row.value ?? index)

const isRows = (value: unknown): value is DataTableRow[] => {
  if (!Array.isArray(value) || !Array.from(value).every(isRow)) return false

  const ids = value.map(rowValue)

  return !ids.includes('') && new Set(ids).size === ids.length
}

const classes = (
  glass: LumenGlassProp,
  layout: DataTableProps['layout'],
  stickyHeader: boolean,
  className?: string
): string =>
  composeClassName(
    'ui-data-table',
    glass && 'ui-data-table--glass',
    glass === 'subtle' && 'ui-glass-subtle',
    glass === 'strong' && 'ui-glass-strong',
    layout === 'records' && 'ui-table-wrap--records',
    layout === 'condensed' && 'ui-table-wrap--condensed',
    stickyHeader && 'ui-table-wrap--sticky-header',
    className
  )

const isObject = (cell: DataTableCell): cell is Exclude<DataTableCell, boolean | null | number | string | undefined> =>
  typeof cell === 'object' && cell !== null

const formatCell = (cell: DataTableCell): string => {
  const value = isObject(cell) ? (cell.label ?? cell.value) : cell

  return String(value ?? '')
}

const sortValue = (cell: DataTableCell): string | undefined =>
  isObject(cell) && cell.sortValue !== undefined && cell.sortValue !== null ? String(cell.sortValue) : undefined

const compare = (left: DataTableCell, right: DataTableCell, sortType: DataTableColumn['sort']): number => {
  const leftValue = sortValue(left) ?? formatCell(left)
  const rightValue = sortValue(right) ?? formatCell(right)

  if (sortType === 'number') {
    return Number(leftValue.replaceAll(',', '')) - Number(rightValue.replaceAll(',', ''))
  }

  return leftValue.localeCompare(rightValue, undefined, {
    numeric: true,
    sensitivity: 'base'
  })
}

export type { DataTableSort } from './data-table-model.js'

export interface DataTableProps extends ComponentPropsWithoutRef<'div'> {
  columns?: DataTableColumn[]
  defaultSort?: DataTableSort | null
  glass?: LumenGlassProp
  /** Names the selection checkboxes so selected row values submit with a form. */
  name?: string
  onSortChange?: (sort: DataTableSort | null) => void
  rows?: DataTableRow[]
  sort?: DataTableSort | null
  sortMode?: 'client' | 'manual'
  /** Ordered criteria; the first entry is the primary sort. Takes precedence over `sort`. */
  sorting?: readonly DataTableSort[]
  defaultSorting?: readonly DataTableSort[]
  onSortingChange?: (sorting: DataTableSort[]) => void
  /**
   * Shift+click or Shift+Enter on a header adds or reverses a secondary criterion. Use it with
   * `sorting` or `defaultSorting`: a controlled `sort` holds one criterion, so additions collapse to it.
   */
  multiSort?: boolean
  sortPriorityLabel?: (priority: number, direction: DataTableSort['direction']) => string
  /** Renders a leading checkbox column. */
  selectable?: boolean
  selectedRowIds?: readonly string[]
  defaultSelectedRowIds?: readonly string[]
  onSelectedRowIdsChange?: (ids: string[]) => void
  selectAllLabel?: string
  selectRowLabel?: string
  /** Names a record in disclosure, selection and details labels. Defaults to the first column. */
  getRowLabel?: (row: DataTableRow) => string
  /**
   * While the table is narrower than 48rem, `records` stacks rows into cards and `condensed` hides
   * secondary columns.
   */
  layout?: 'condensed' | 'records' | 'scroll'
  /**
   * Keeps the header row visible while rows scroll inside the table; cap the height with
   * `--ui-table-max-height`. The scrolling frame becomes a focusable region named "Table" unless
   * you pass `role`, `tabIndex`, `aria-label` or `aria-labelledby`. Defaults to `true` inside a
   * DataTableView.
   */
  stickyHeader?: boolean
  /** Marks the table busy. With no rows, `loadingRows` placeholder rows stand in for them. */
  loading?: boolean
  /** Visually hidden status announced while `loading`. */
  loadingLabel?: string
  /** Placeholder rows shown while loading with no rows, up to 100. */
  loadingRows?: number
  /**
   * Content of the single row shown when there are no rows and the table isn't loading; `null`
   * renders no row. Inside a DataTableView the view's status reports empty results instead.
   */
  empty?: ReactNode
  renderDetails?: (row: DataTableRow) => ReactNode
  expandedRowIds?: readonly string[]
  defaultExpandedRowIds?: readonly string[]
  onExpandedRowIdsChange?: (ids: string[]) => void
  expandLabel?: string
  collapseLabel?: string
  detailsLabel?: string
}

const emptyIds: readonly string[] = []

const validIds = (value: unknown): readonly string[] =>
  Array.isArray(value) && Array.from(value).every(id => typeof id === 'string') ? value : emptyIds

/** Controlled or uncontrolled row ID state shared by expansion and selection. */
const useRowIds = (
  controlled: readonly string[] | undefined,
  initial: readonly string[] | undefined,
  onChange: ((ids: string[]) => void) | undefined
) => {
  const [uncontrolled, setUncontrolled] = useState(() => validIds(initial))
  const ids = controlled === undefined ? uncontrolled : validIds(controlled)

  const change = (next: string[]) => {
    if (controlled === undefined) setUncontrolled(next)

    onChange?.(next)
  }

  return { ids, change }
}

const listOf = (sort: DataTableSort | null): DataTableSort[] => (sort ? [sort] : [])

type DataTableSortingKey = 'defaultSort' | 'defaultSorting' | 'onSortChange' | 'onSortingChange' | 'sort' | 'sorting'

type DataTableSortingInput = { [Key in DataTableSortingKey]: DataTableProps[Key] | undefined }

const useSorting = ({
  sort,
  defaultSort,
  sorting,
  defaultSorting,
  onSortChange,
  onSortingChange
}: DataTableSortingInput) => {
  const [uncontrolled, setUncontrolled] = useState<DataTableSort[]>(() =>
    defaultSorting === undefined ? listOf(validDataTableSort(defaultSort)) : validDataTableSorting(defaultSorting)
  )

  const controlled = sorting !== undefined || sort !== undefined
  const controlledCriteria = sort === undefined ? undefined : listOf(validDataTableSort(sort))
  const criteria = sorting === undefined ? (controlledCriteria ?? uncontrolled) : validDataTableSorting(sorting)

  const change = (next: DataTableSort[]) => {
    if (!controlled) setUncontrolled(next)

    onSortingChange?.(next)

    if (!sameDataTableSort(criteria[0], next[0])) onSortChange?.(next[0] ?? null)
  }

  return { criteria, change }
}

interface DataTableRecordContext {
  layout: DataTableProps['layout']
  /** Record slot of each column, by column index. */
  slots: readonly (LumenTableRecordSlot | undefined)[]
  /** Whether a column is the title; without one, secondary columns stay visible. */
  hasTitle: boolean
  /** The column whose cells hold the expand toggle, so a hidden secondary column never takes it. */
  disclosureColumn: number
  /** Columns whose values the title cell repeats while the table is narrow. */
  secondaryColumns: readonly DataTableColumn[]
  renderDetails: DataTableProps['renderDetails']
  expandLabel: DataTableProps['expandLabel']
  collapseLabel: DataTableProps['collapseLabel']
  detailsLabel: DataTableProps['detailsLabel']
  getRowLabel: DataTableProps['getRowLabel']
  name: DataTableProps['name']
  selectable: boolean
  selected: readonly string[]
  selectRowLabel: DataTableProps['selectRowLabel']
  toggleSelected: (id: string) => void
  row: DataTableRow
  index: number
  columns: DataTableColumn[]
  expanded: readonly string[]
  detailsId: string
  toggleDetails: (id: string) => void
}

const columnTitle = (column: DataTableColumn): string => column.header ?? column.label ?? column.key

const recordLabel = (ctx: DataTableRecordContext, rowId: string): string => {
  const first = ctx.columns[0]

  return ctx.getRowLabel?.(ctx.row) || (first ? formatCell(ctx.row[first.key]) : '') || rowId
}

const renderToggle = (ctx: DataTableRecordContext, rowId: string, open: boolean, id: string) => {
  const { toggleDetails, expandLabel, collapseLabel } = ctx
  const label = open ? (collapseLabel ?? 'Collapse record') : (expandLabel ?? 'Expand record')

  return (
    <Button
      variant="ghost"
      size="icon"
      className="ui-data-table__expand"
      aria-label={`${label}: ${recordLabel(ctx, rowId)}`}
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      onClick={() => {
        toggleDetails(rowId)
      }}
    >
      <IconView icon={ChevronRight} />
    </Button>
  )
}

const displayValue = (column: DataTableColumn, row: DataTableRow): ReactNode =>
  column.render ? column.render(row[column.key], row) : formatCell(row[column.key])

const classNameOf = (classNames: readonly string[]): string | undefined =>
  classNames.length > 0 ? classNames.join(' ') : undefined

/** React renders nothing for these, so they would leave an empty value in the fold. */
const isEmptyValue = (value: ReactNode): boolean =>
  value === undefined || value === null || typeof value === 'boolean' || value === ''

interface FoldedValue {
  key: string
  value: ReactNode
}

/**
 * Secondary values stay reachable while narrow: the title cell repeats them on a muted line. The
 * CSS draws separators between the values, so empty values are left out.
 */
const foldedValues = (ctx: DataTableRecordContext): FoldedValue[] =>
  ctx.secondaryColumns.flatMap(column => {
    const value = displayValue(column, ctx.row)

    return isEmptyValue(value) ? [] : [{ key: column.key, value }]
  })

const renderFoldedValues = (values: readonly FoldedValue[]) =>
  values.length > 0 && (
    <span className="ui-table__meta ui-table__narrow">
      {values.map(({ key, value }) => (
        <span key={key}>{value}</span>
      ))}
    </span>
  )

const renderCell = (
  ctx: DataTableRecordContext,
  column: DataTableColumn,
  columnIndex: number,
  rowId: string,
  open: boolean,
  id: string
) => {
  const { row, layout, renderDetails } = ctx
  const disclosure = columnIndex === ctx.disclosureColumn && Boolean(renderDetails)
  const slot = ctx.slots[columnIndex]
  const folded = slot === 'title' ? foldedValues(ctx) : []

  return (
    <td
      className={classNameOf(getLumenTableCellClasses(slot, column.secondary === true, ctx.hasTitle))}
      data-numeric={String(resolveLumenTableNumeric(column.numeric, column.sort))}
      // A folded title cell also holds secondary values, so it carries its own value for DOM sorting.
      data-sort-value={sortValue(row[column.key]) ?? (folded.length > 0 ? formatCell(row[column.key]) : undefined)}
      key={column.key}
      // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
      role="cell"
    >
      {layout === 'records' && (
        <span className="ui-table__label" aria-hidden="true">
          {columnTitle(column)}
        </span>
      )}
      <div className="ui-table__value">
        {disclosure && renderToggle(ctx, rowId, open, id)}
        {displayValue(column, row)}
      </div>
      {renderFoldedValues(folded)}
    </td>
  )
}

const renderSelectionCell = (ctx: DataTableRecordContext, rowId: string, selected: boolean) => (
  // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
  <td className="ui-data-table__selection" key="ui-data-table-selection" role="cell">
    <Checkbox
      aria-label={`${ctx.selectRowLabel ?? 'Select row'}: ${recordLabel(ctx, rowId)}`}
      checked={selected}
      data-ui-datatable-row-select=""
      name={ctx.name}
      value={rowId}
      onChange={() => {
        ctx.toggleSelected(rowId)
      }}
    />
  </td>
)

const detailRegionId = (detailsId: string, rowId: string): string =>
  `${detailsId}-${Array.from(rowId, character => character.codePointAt(0)?.toString(16)).join('-')}`

// aria-selected is only valid on grid and treegrid rows; this is a static table, so data-state carries selection.
const recordState = (selected: boolean, open: boolean) => ({
  'data-expanded': open ? 'true' : undefined,
  'data-state': selected ? 'selected' : undefined
})

const renderDetailRow = (ctx: DataTableRecordContext, rowId: string, id: string) => (
  // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
  <tr key={`detail:${rowId}`} role="row" data-ui-datatable-detail>
    {/* biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics. */}
    <td colSpan={ctx.columns.length + Number(ctx.selectable)} role="cell" className="ui-table__cell--wide">
      <section id={id} aria-label={`${ctx.detailsLabel ?? 'Record details'}: ${recordLabel(ctx, rowId)}`}>
        {ctx.renderDetails?.(ctx.row)}
      </section>
    </td>
  </tr>
)

const renderRow = (ctx: DataTableRecordContext) => {
  const { row, index, columns, selectable } = ctx
  const rowId = rowValue(row, index)
  const open = Boolean(ctx.renderDetails) && ctx.expanded.includes(rowId)
  const selected = selectable && ctx.selected.includes(rowId)
  const id = detailRegionId(ctx.detailsId, rowId)

  const record = (
    // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
    <tr key={`record:${rowId}`} {...recordState(selected, open)} data-ui-datatable-row data-value={rowId} role="row">
      {selectable && renderSelectionCell(ctx, rowId, selected)}
      {columns.map((column, columnIndex) => renderCell(ctx, column, columnIndex, rowId, open, id))}
    </tr>
  )

  return open ? [record, renderDetailRow(ctx, rowId, id)] : [record]
}

const attrs = (
  name: string | undefined,
  sortMode: 'client' | 'manual',
  selectable: boolean,
  glass: LumenGlassProp,
  busyWrapper: boolean
) => ({
  'aria-busy': busyWrapper ? true : undefined,
  'data-ui-datatable': true,
  'data-ui-datatable-name': name,
  'data-ui-datatable-sort-mode': sortMode,
  'data-ui-datatable-selectable': selectable ? 'true' : undefined,
  // React owns the checkbox column; the Astro runtime must not insert a second one.
  'data-ui-datatable-selection-bound': selectable ? 'true' : undefined,
  'data-ui-glass-track': glass ? true : undefined
})

const sortRows = (
  rows: DataTableRow[],
  columns: DataTableColumn[],
  criteria: readonly DataTableSort[],
  sortMode: 'client' | 'manual'
) => {
  const entries = rows.map((row, index) => ({ row, index }))

  if (sortMode === 'manual') return entries

  const active = criteria.flatMap(sort => {
    const column = columns.find(candidate => candidate.sortable && candidate.key === sort.key)

    return column ? [{ column, direction: sort.direction === 'ascending' ? 1 : -1 }] : []
  })

  if (active.length === 0) return entries

  return entries.sort((left, right) => {
    for (const { column, direction } of active) {
      const result = compare(left.row[column.key], right.row[column.key], column.sort) * direction

      if (result !== 0) return result
    }

    return left.index - right.index
  })
}

const defaultPriorityLabel = (priority: number, direction: DataTableSort['direction']): string =>
  `Sort priority ${String(priority)}, ${direction}`

interface DataTableHeaderOptions {
  criteria: readonly DataTableSort[]
  hasTitle: boolean
  multiSort: boolean
  sortPriorityLabel: DataTableProps['sortPriorityLabel']
  toggleSort: (column: DataTableColumn, additive: boolean) => void
}

const renderSortPriority = (
  options: DataTableHeaderOptions,
  priority: number,
  direction: DataTableSort['direction']
) => (
  <>
    <span className="ui-data-table__sort-priority" aria-hidden="true">
      {priority}
    </span>
    <span className="ui-sr-only">{(options.sortPriorityLabel ?? defaultPriorityLabel)(priority, direction)}</span>
  </>
)

const headerSort = (column: DataTableColumn, criteria: readonly DataTableSort[]) => {
  const priority = criteria.findIndex(sort => sort.key === column.key)
  const active = criteria[priority]
  const ranked = criteria.length > 1 && active !== undefined

  if (priority === 0 && active) return { active, ariaSort: active.direction, priority: ranked ? 1 : undefined }

  const ariaSort = column.sortable ? ('none' as const) : undefined

  return { active, ariaSort, priority: ranked ? priority + 1 : undefined }
}

const renderSortButton = (
  column: DataTableColumn,
  options: DataTableHeaderOptions,
  active: DataTableSort | undefined,
  priority: number | undefined
) => (
  <button
    className="ui-data-table__sort"
    data-ui-datatable-sort
    onClick={event => {
      options.toggleSort(column, options.multiSort && event.shiftKey)
    }}
    onKeyDown={event => {
      if (!options.multiSort || !event.shiftKey || event.key !== 'Enter') return

      event.preventDefault()

      options.toggleSort(column, true)
    }}
    type="button"
  >
    {columnTitle(column)}
    {active && priority !== undefined && renderSortPriority(options, priority, active.direction)}
  </button>
)

const renderHeader = (
  column: DataTableColumn,
  slot: LumenTableRecordSlot | undefined,
  options: DataTableHeaderOptions
) => {
  const { active, ariaSort, priority } = headerSort(column, options.criteria)

  return (
    <th
      aria-sort={ariaSort}
      className={classNameOf(getLumenTableHeaderClasses(slot, column.secondary === true, options.hasTitle))}
      data-numeric={String(resolveLumenTableNumeric(column.numeric, column.sort))}
      data-ui-datatable-sort-bound="true"
      data-ui-datatable-sort-direction={active?.direction}
      data-ui-datatable-sort-priority={priority}
      data-ui-datatable-sort-type={column.sort}
      data-ui-datatable-sortable={column.sortable ? 'true' : undefined}
      key={column.key}
      // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
      role="columnheader"
      scope="col"
    >
      {column.sortable ? renderSortButton(column, options, active, priority) : columnTitle(column)}
    </th>
  )
}

const renderSelectAll = (
  label: string | undefined,
  rendered: readonly string[],
  selected: readonly string[],
  toggleAll: () => void
) => {
  const count = rendered.filter(id => selected.includes(id)).length
  const all = rendered.length > 0 && count === rendered.length

  return (
    // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
    <th className="ui-data-table__selection" key="ui-data-table-selection" role="columnheader" scope="col">
      <Checkbox
        aria-label={label ?? 'Select all rows'}
        checked={all}
        data-ui-datatable-select-all=""
        disabled={rendered.length === 0}
        ref={input => {
          if (input) input.indeterminate = count > 0 && !all
        }}
        onChange={toggleAll}
      />
    </th>
  )
}

/** Placeholder row count: a whole number from 0, capped so untrusted input can't stall rendering. */
const resolveLoadingRows = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(0, Math.trunc(value)), lumenDataTableDefaults.maxLoadingRows)
    : lumenDataTableDefaults.loadingRows

/**
 * Placeholder rows hold no record: they are hidden from assistive technology and never selectable,
 * sortable or counted. Each has one cell per column, plus the selection column, with the column's
 * classes so hidden secondary columns stay aligned.
 */
const renderSkeletonRows = (count: number, base: Omit<DataTableRecordContext, 'index' | 'row'>) => {
  const cells = [
    ...(base.selectable ? [{ key: 'ui-data-table-selection', className: 'ui-data-table__selection' }] : []),
    ...base.columns.map((column, index) => ({
      key: column.key,
      className: classNameOf(getLumenTableCellClasses(base.slots[index], column.secondary === true, base.hasTitle))
    }))
  ]
  const rowKeys = Array.from({ length: count }, (_, index) => `skeleton:${String(index)}`)

  // The body around placeholder rows is hidden from assistive technology, so they need no table roles.
  return rowKeys.map(rowKey => (
    <tr className="ui-table__skeleton-row" key={rowKey}>
      {cells.map(cell => (
        <td className={cell.className} key={cell.key}>
          <span className="ui-skeleton ui-skeleton--text" />
        </td>
      ))}
    </tr>
  ))
}

const resolveEmptyContent = (empty: ReactNode | undefined, viewHidesEmptyRow: boolean): ReactNode => {
  if (empty !== undefined) return empty

  return viewHidesEmptyRow ? null : lumenDataTableDefaults.emptyLabel
}

const renderEmptyRow = (empty: ReactNode, columnCount: number) => (
  <tr
    key="empty"
    // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
    role="row"
  >
    <td
      className="ui-table__empty"
      colSpan={columnCount}
      // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
      role="cell"
    >
      {empty}
    </td>
  </tr>
)

interface DataTableBodyState {
  empty: ReactNode
  loading: boolean
  loadingRows: number
}

/** Records first; with none, loading placeholders or the empty-state row. */
const renderBody = (
  records: readonly { row: DataTableRow; index: number }[],
  base: Omit<DataTableRecordContext, 'index' | 'row'>,
  state: DataTableBodyState
) => {
  if (records.length > 0) return records.flatMap(({ row, index }) => renderRow({ ...base, row, index }))

  if (state.loading) return renderSkeletonRows(state.loadingRows, base)

  if (state.empty === null) return null

  return renderEmptyRow(state.empty, base.columns.length + Number(base.selectable))
}

/** Columns the title cell repeats while narrow; the title column never repeats itself. */
const resolveSecondaryColumns = (
  columns: readonly DataTableColumn[],
  slots: readonly (LumenTableRecordSlot | undefined)[]
): DataTableColumn[] => {
  if (!slots.includes('title')) return []

  return columns.filter((column, index) => column.secondary === true && slots[index] !== 'title')
}

export const DataTable = ({
  children,
  className,
  columns: rawColumns = noColumns,
  defaultSort,
  defaultSorting,
  defaultExpandedRowIds,
  defaultSelectedRowIds,
  expandedRowIds,
  expandLabel,
  collapseLabel,
  detailsLabel,
  empty: emptyProp,
  getRowLabel,
  glass = false,
  layout = 'scroll',
  loading: loadingProp,
  loadingLabel = lumenDataTableDefaults.loadingLabel,
  loadingRows: loadingRowsProp,
  multiSort,
  name,
  onExpandedRowIdsChange,
  onSelectedRowIdsChange,
  onSortChange,
  onSortingChange,
  renderDetails,
  rows: rawRows = noRows,
  selectAllLabel,
  selectedRowIds,
  selectRowLabel,
  sort: controlledSort,
  sorting,
  sortMode = 'client',
  sortPriorityLabel,
  selectable: selectableProp,
  stickyHeader: stickyHeaderProp,
  ...props
}: DataTableProps) => {
  const viewDefaults = use(DataTableViewTableContext)
  const selectable = selectableProp === true
  const loading = loadingProp === true
  const stickyHeader = (stickyHeaderProp ?? viewDefaults?.stickyHeader) === true
  // An authored `empty`, null included, wins; inside a DataTableView the view's status reports empty results.
  const empty = resolveEmptyContent(emptyProp, viewDefaults?.emptyRow === false)
  const columns = validColumns(rawColumns)
  const rows = isRows(rawRows) ? rawRows : noRows
  const { criteria, change: changeSorting } = useSorting({
    sort: controlledSort,
    defaultSort,
    sorting,
    defaultSorting,
    onSortChange,
    onSortingChange
  })

  const expansion = useRowIds(expandedRowIds, defaultExpandedRowIds, onExpandedRowIdsChange)
  const selection = useRowIds(selectedRowIds, defaultSelectedRowIds, onSelectedRowIdsChange)
  const expanded = expansion.ids
  const selected = selection.ids
  const detailsId = useId()
  const sortedRows = useMemo(() => sortRows(rows, columns, criteria, sortMode), [columns, rows, criteria, sortMode])
  const slots = resolveLumenTableRecordSlots(columns)
  const hasTitle = slots.includes('title')
  const rendered = sortedRows.map(({ row, index }) => rowValue(row, index))

  const headerOptions: DataTableHeaderOptions = {
    criteria,
    hasTitle,
    multiSort: multiSort === true,
    sortPriorityLabel,
    toggleSort: (column, additive) => {
      changeSorting(nextDataTableSorting(criteria, column.key, additive, multiSort === true))
    }
  }

  return (
    <div
      className={classes(glass, layout, stickyHeader, className)}
      {...attrs(name, sortMode, selectable, glass, loading && columns.length === 0)}
      {...props}
      {...(stickyHeader ? stickyTableRegionProps(props) : undefined)}
    >
      {/* Mounted even when idle: assistive technology may skip a live region inserted with its text. */}
      <span className="ui-sr-only" role="status">
        {loading && <TableStatusText text={loadingLabel} />}
      </span>
      {/* The view's defaults are this table's; a table nested in a cell or details row starts fresh. */}
      <DataTableViewTableContext value={undefined}>
        {columns.length > 0 ? (
          // biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics.
          <table role="table" aria-busy={loading || undefined}>
            {/* biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics. */}
            <thead role="rowgroup">
              {/* biome-ignore lint/a11y/noRedundantRoles: the records layout changes table display, which drops native table semantics. */}
              <tr role="row">
                {selectable &&
                  renderSelectAll(selectAllLabel, rendered, selected, () => {
                    selection.change(toggleDataTableIds(selected, rendered))
                  })}
                {columns.map((column, index) => renderHeader(column, slots[index], headerOptions))}
              </tr>
            </thead>
            <ListMotion
              as="tbody"
              aria-hidden={loading && sortedRows.length === 0 ? 'true' : undefined}
              role="rowgroup"
              sorting={sortMode === 'client' ? criteria : null}
            >
              {renderBody(
                sortedRows,
                {
                  columns,
                  slots,
                  hasTitle,
                  disclosureColumn: resolveLumenTableDisclosureColumn(columns, slots),
                  secondaryColumns: resolveSecondaryColumns(columns, slots),
                  layout,
                  renderDetails,
                  expanded,
                  detailsId,
                  toggleDetails: id => {
                    expansion.change(toggleDataTableId(expanded, id))
                  },
                  expandLabel,
                  collapseLabel,
                  detailsLabel,
                  getRowLabel,
                  name,
                  selectable,
                  selected,
                  selectRowLabel,
                  toggleSelected: id => {
                    selection.change(toggleDataTableId(selected, id))
                  }
                },
                { empty, loading, loadingRows: resolveLoadingRows(loadingRowsProp) }
              )}
            </ListMotion>
          </table>
        ) : (
          children
        )}
      </DataTableViewTableContext>
    </div>
  )
}

export interface DataTableSortControlsProps extends ComponentPropsWithoutRef<'div'> {
  columns: readonly DataTableColumn[]
  sort: DataTableSort | null
  onSortChange: (sort: DataTableSort | null) => void
  disabled?: boolean
  label?: string
  directionLabel?: string
  ascendingLabel?: string
  descendingLabel?: string
  placeholder?: string
}

const sortLabels = (labels: {
  label: DataTableSortControlsProps['label']
  directionLabel: DataTableSortControlsProps['directionLabel']
  ascendingLabel: DataTableSortControlsProps['ascendingLabel']
  descendingLabel: DataTableSortControlsProps['descendingLabel']
  placeholder: DataTableSortControlsProps['placeholder']
}) => ({
  label: labels.label ?? 'Sort by',
  directionLabel: labels.directionLabel ?? 'Sort direction',
  ascendingLabel: labels.ascendingLabel ?? 'Ascending',
  descendingLabel: labels.descendingLabel ?? 'Descending',
  placeholder: labels.placeholder ?? 'Default order'
})

/** A named mobile/toolbar path to the same controlled server sort as table headers. */
export const DataTableSortControls = ({
  columns: rawColumns,
  sort,
  onSortChange,
  disabled = false,
  label,
  directionLabel,
  ascendingLabel,
  descendingLabel,
  placeholder,
  className,
  ...props
}: DataTableSortControlsProps) => {
  const columns = validColumns(rawColumns)
  const text = sortLabels({ label, directionLabel, ascendingLabel, descendingLabel, placeholder })
  const id = useId()
  const sortable = columns.filter(column => column.sortable)
  const selected = sortable.find(column => column.key === sort?.key)
  const descending = sort?.direction === 'descending'
  const directionText = descending ? text.descendingLabel : text.ascendingLabel

  return (
    <div {...props} className={composeClassName('ui-data-table__sort-controls', className)}>
      <Field controlId={id}>
        <Label htmlFor={id}>{text.label}</Label>
        <NativeSelect
          id={id}
          disabled={disabled}
          value={selected?.key ?? ''}
          onChange={event => {
            const column = sortable.find(item => item.key === event.currentTarget.value)

            onSortChange(column ? { key: column.key, direction: 'ascending' } : null)
          }}
        >
          <option value="">{text.placeholder}</option>
          {sortable.map(column => (
            <option value={column.key} key={column.key}>
              {columnTitle(column)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Button
        variant="outline"
        disabled={disabled || !selected}
        aria-label={`${text.directionLabel}: ${directionText}`}
        aria-pressed={descending}
        onClick={() => {
          if (selected)
            onSortChange({ key: selected.key, direction: sort?.direction === 'ascending' ? 'descending' : 'ascending' })
        }}
      >
        <IconView icon={descending ? ArrowDown : ArrowUp} />
        {directionText}
      </Button>
    </div>
  )
}
