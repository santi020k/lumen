'use client'

import {
  type ColumnDef,
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  type ReactTable,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable
} from '@tanstack/react-table'
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'

import { Button, Checkbox, Field, Input, Label, NativeSelect } from './components.js'
import { DataTableLayoutControls } from './data-table-layout.js'
import {
  type DataTableLayoutOptions,
  type DataTableLayoutResult,
  useDataTableLayout
} from './data-table-layout-state.js'
import { DataTableRangeControls } from './data-table-range.js'
import { type DataTableViewRange, matchesDataTableRange } from './data-table-range-model.js'
import { DataTableSelectionControls } from './data-table-selection.js'
import {
  createDataTableSelection,
  type DataTableViewSelection,
  type DataTableViewSelectionResult
} from './data-table-selection-model.js'
import { assertViewState, isRecord } from './data-table-state.js'
import { DataTableViewTableContext, type DataTableViewTableDefaults } from './data-table-view-context.js'
import { TableStatusText } from './use-table-status.js'

export type { DataTableViewRange } from './data-table-range-model.js'
export type { DataTableViewSelection, DataTableViewSelectionResult } from './data-table-selection-model.js'

const createFeatures = () =>
  tableFeatures({
    columnFilteringFeature,
    globalFilteringFeature,
    columnVisibilityFeature,
    rowSortingFeature,
    rowPaginationFeature,
    filteredRowModel: createFilteredRowModel(),
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel()
  })

type ViewFeatures = ReturnType<typeof createFeatures>

export interface DataTableViewColumn<T> {
  key: string
  label: string
  value?: (row: T) => string | number | null
  canHide?: boolean
  sortable?: boolean
  filterOptions?: readonly { value: string; label: string }[]
  rangeFilter?: 'number' | 'date'
}

/** Serializable view state; record objects remain outside this state. */
export interface DataTableViewState {
  search: string
  filters: { id: string; value: string }[]
  ranges?: DataTableViewRange[]
  visibility: Record<string, boolean>
  pagination: { pageIndex: number; pageSize: number }
  sorting: { id: string; desc: boolean }[]
  density: 'comfortable' | 'compact'
}

export interface DataTableViewResult<T> {
  layout: DataTableLayoutResult | undefined
  rows: readonly T[]
  isColumnVisible: (key: string) => boolean
  visibleColumnCount: number
  filteredCount: number
  state: DataTableViewState
  toggleSort: (key: string, multiple?: boolean) => void
  selection: DataTableViewSelectionResult<T> | undefined
}

export interface DataTableViewLabels {
  search: string
  columns: string
  all: string
  density: string
  comfortable: string
  compact: string
  pageSize: string
  previous: string
  next: string
  empty: string
  rangeFrom: (column: string) => string
  rangeTo: (column: string) => string
  selectPage: string
  clearSelection: string
  selected: (count: number) => string
  /** Receives one-based page and at least one page, including empty results. */
  page: (page: number, pages: number, matchingRows: number) => string
}

const english: DataTableViewLabels = {
  search: 'Search records',
  columns: 'Columns',
  all: 'All',
  density: 'Density',
  comfortable: 'Comfortable',
  compact: 'Compact',
  pageSize: 'Rows per page',
  previous: 'Previous page',
  next: 'Next page',
  empty: 'No matching records',
  rangeFrom: column => `${column}: from`,
  rangeTo: column => `${column}: to`,
  selectPage: 'Select eligible records on this page',
  clearSelection: 'Clear selection',
  selected: count => `${count} selected records`,
  page: (page, pages, count) => `Page ${page} of ${pages} · ${count} records`
}

export interface DataTableViewProps<T> {
  /** Optional column sizing, ordering and logical pinning. Apply the result to headers and cells. */
  layout?: DataTableLayoutOptions
  rows: readonly T[]
  columns: readonly DataTableViewColumn<T>[]
  getRowId: (row: T) => string
  children: (view: DataTableViewResult<T>) => ReactNode
  labels?: Partial<DataTableViewLabels>
  label: string
  state?: DataTableViewState
  defaultState?: Partial<DataTableViewState>
  onStateChange?: (state: DataTableViewState) => void
  /** Server mode never filters, sorts or slices the supplied page. */
  mode?: 'client' | 'server'
  rowCount?: number
  /** Keep existing application/server ordering while filtering and paging locally. */
  manualSorting?: boolean
  disabled?: boolean
  toolbar?: ReactNode
  searchable?: boolean
  selection?: DataTableViewSelection<T>
}

const defaultView = (initial: Partial<DataTableViewState> = {}): DataTableViewState => ({
  search: '',
  filters: [],
  visibility: {},
  pagination: { pageIndex: 0, pageSize: 25 },
  sorting: [],
  density: 'comfortable',
  ...initial
})

const textValue = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : ''

// A new search can return the same empty message. Replace only its text, leaving
// the live region mounted and silent on unrelated updates such as density changes.
const emptyQueryKey = ({ search, filters, ranges }: DataTableViewState): string =>
  JSON.stringify([
    search,
    filters.map(({ id, value }) => [id, value]),
    (ranges ?? []).map(({ id, from, to }) => [id, from, to])
  ])

const stableRows = <T extends { id: string }>(rows: readonly T[], getRowId: (row: T) => string): T[] => {
  const data = Array.from(rows)

  if (
    !data.every((row: unknown) => typeof row === 'object' && row !== null && 'id' in row && typeof row.id === 'string')
  )
    throw new TypeError('DataTableView requires dense records with string IDs.')

  const ids = data.map(getRowId)

  if (ids.some(id => typeof id !== 'string' || id.length === 0) || new Set(ids).size !== ids.length)
    throw new TypeError('DataTableView requires unique, nonempty row IDs.')

  return data
}

const isFilterOptions = (options: unknown): boolean =>
  options === undefined ||
  (Array.isArray(options) &&
    Array.from(options).every(
      (option: unknown) => isRecord(option) && typeof option.value === 'string' && typeof option.label === 'string'
    ))

const isColumnFiltering = (column: Record<string, unknown>): boolean =>
  isFilterOptions(column.filterOptions) &&
  (column.rangeFilter === undefined || column.rangeFilter === 'number' || column.rangeFilter === 'date') &&
  !(column.rangeFilter && column.filterOptions)

const isColumnConfiguration = (column: Record<string, unknown>): boolean =>
  typeof column.label === 'string' &&
  (column.value === undefined || typeof column.value === 'function') &&
  (column.canHide === undefined || typeof column.canHide === 'boolean') &&
  (column.sortable === undefined || typeof column.sortable === 'boolean') &&
  isColumnFiltering(column)

const assertColumns = <T,>(columns: readonly DataTableViewColumn<T>[]): void => {
  if (!Array.isArray(columns)) throw new TypeError('DataTableView requires an array of columns.')

  const keys = Array.from(columns, (column: unknown) => {
    if (!isRecord(column) || typeof column.key !== 'string' || column.key.trim().length === 0)
      throw new TypeError('DataTableView requires unique, nonempty column keys.')

    if (!isColumnConfiguration(column))
      throw new TypeError('DataTableView requires valid column labels, accessors, flags and filter options.')

    return column.key
  })

  if (new Set(keys).size !== keys.length) throw new TypeError('DataTableView requires unique, nonempty column keys.')
}

const useViewState = (
  controlled: DataTableViewState | undefined,
  initial: Partial<DataTableViewState> | undefined,
  onChange: DataTableViewProps<{ id: string }>['onStateChange']
) => {
  if (initial !== undefined && !isRecord(initial))
    throw new TypeError('DataTableView requires an object for default state.')

  const initialView = defaultView(initial)

  assertViewState(initialView)

  if (controlled !== undefined) assertViewState(controlled)

  const [local, setLocal] = useState(() => initialView)
  const state = controlled ?? local

  const update = (patch: Partial<DataTableViewState>) => {
    const next = { ...state, ...patch }

    if (controlled === undefined) setLocal(next)

    onChange?.(next)
  }

  return { state, update }
}

const matchingCount = <T extends { id: string }>(
  table: ReactTable<ViewFeatures, T>,
  mode: DataTableViewProps<T>['mode'],
  total: number | undefined
): number => {
  if (mode !== 'server') return table.getFilteredRowModel().rows.length

  if (total === undefined || !Number.isSafeInteger(total) || total < 0)
    throw new RangeError('Server DataTableView requires a nonnegative integer matching rowCount.')

  return total
}

/** Composable TanStack controller: applications retain their semantic table and domain cells. */
const useViewModel = <T extends { id: string }>({
  rows,
  columns,
  getRowId,
  state: controlled,
  defaultState,
  onStateChange,
  mode = 'client',
  rowCount,
  manualSorting = false
}: DataTableViewProps<T>) => {
  assertColumns(columns)

  const { state, update } = useViewState(controlled, defaultState, onStateChange)
  const features = useMemo(() => createFeatures(), [])

  const definitions = useMemo<ColumnDef<ViewFeatures, T>[]>(
    () =>
      columns.map(column => ({
        id: column.key,
        accessorFn: row => column.value?.(row) ?? '',
        enableHiding: column.canHide !== false,
        enableSorting: column.sortable === true,
        enableGlobalFilter: Boolean(column.value),
        filterFn: (row, key, value: unknown) =>
          column.rangeFilter
            ? matchesDataTableRange(row.getValue(key), value, column.rangeFilter)
            : textValue(row.getValue(key)) === textValue(value),
        sortFn: (left, right, key) => {
          const a: unknown = left.getValue(key)
          const b: unknown = right.getValue(key)

          if (typeof a === 'number' && typeof b === 'number') return a - b

          return textValue(a).localeCompare(textValue(b), undefined, { numeric: true, sensitivity: 'base' })
        }
      })),
    [columns]
  )

  const data = useMemo(() => stableRows(rows, getRowId), [rows, getRowId])

  const table = useTable({
    features,
    data,
    columns: definitions,
    getRowId,
    state: {
      globalFilter: state.search,
      columnFilters: [
        ...state.filters.filter(filter => !columns.some(column => column.key === filter.id && column.rangeFilter)),
        ...(state.ranges ?? [])
          .filter(range => columns.some(column => column.key === range.id && column.rangeFilter))
          .map(range => ({ id: range.id, value: range }))
      ],
      columnVisibility: state.visibility,
      pagination: state.pagination,
      sorting: state.sorting
    },
    globalFilterFn: (row, key, value: unknown) =>
      textValue(row.getValue(key)).toLocaleLowerCase().includes(textValue(value).toLocaleLowerCase()),
    manualFiltering: mode === 'server',
    manualPagination: mode === 'server',
    manualSorting: mode === 'server' || manualSorting,
    ...(rowCount === undefined ? {} : { rowCount }),
    autoResetPageIndex: false
  })

  const count = matchingCount(table, mode, rowCount)
  const pages = Math.max(1, Math.ceil(count / state.pagination.pageSize))
  const pageIndex = Math.min(state.pagination.pageIndex, pages - 1)
  const lastPageRequestRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (mode !== 'server' || pageIndex === state.pagination.pageIndex) {
      lastPageRequestRef.current = undefined

      return
    }

    const request = `${state.pagination.pageIndex}:${pageIndex}:${state.pagination.pageSize}`

    if (lastPageRequestRef.current === request) return

    lastPageRequestRef.current = request

    update({ pagination: { ...state.pagination, pageIndex } })
  }, [mode, pageIndex, state.pagination, update])

  // Clamp the rendered client page after deletion/filter refresh without dispatching during render.
  const visibleRows =
    mode === 'server'
      ? data
      : table
          .getSortedRowModel()
          .rows.slice(pageIndex * state.pagination.pageSize, (pageIndex + 1) * state.pagination.pageSize)
          .map(row => row.original)

  const visible = (key: string) =>
    columns.some(column => column.key === key && (column.canHide === false || state.visibility[key] !== false))

  const matching = (key: string) => state.filters.find(filter => filter.id === key)?.value ?? ''

  const changeQuery = (patch: Partial<DataTableViewState>) => {
    update({ ...patch, pagination: { ...(patch.pagination ?? state.pagination), pageIndex: 0 } })
  }

  return { state, update, visibleRows, count, pages, pageIndex, visible, matching, changeQuery }
}

/** The Table or DataTable a view renders keeps its header in view; an explicit prop still wins. */
const viewTableDefaults: DataTableViewTableDefaults = { emptyRow: false, stickyHeader: true }

const OptionalTableLayout = ({
  columns,
  layout,
  options,
  disabled
}: {
  columns: readonly { key: string; label: string }[]
  layout: DataTableLayoutResult
  options: DataTableLayoutOptions | undefined
  disabled: boolean
}) =>
  options ? (
    <DataTableLayoutControls columns={columns} layout={layout} labels={options.labels} disabled={disabled} />
  ) : null

export const DataTableView = <T extends { id: string }>(props: DataTableViewProps<T>) => {
  const { children, columns, label, labels, toolbar, disabled = false, searchable = true } = props
  const { state, update, visibleRows, count, pages, pageIndex, visible, matching, changeQuery } = useViewModel(props)
  const id = useId()
  const text = { ...english, ...labels }
  const selection = createDataTableSelection(props.rows, visibleRows, props.getRowId, props.selection, disabled)
  const layoutKeys = columns.filter(column => visible(column.key)).map(column => column.key)
  const layout = useDataTableLayout(layoutKeys, props.layout, disabled)

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group around the whole table view, not a form fieldset.
    <section
      role="group"
      className="ui-data-table-view"
      data-density={state.density}
      // Compact density reaches every Table and DataTable inside the view through the shared tokens.
      data-ui-density={state.density === 'compact' ? 'compact' : undefined}
      aria-label={label}
    >
      <div className="ui-data-table-view__toolbar">
        {searchable && (
          <Field controlId={`${id}-search`}>
            <Label htmlFor={`${id}-search`}>{text.search}</Label>
            <Input
              id={`${id}-search`}
              type="search"
              value={state.search}
              disabled={disabled}
              onChange={event => {
                changeQuery({ search: event.currentTarget.value })
              }}
            />
          </Field>
        )}
        {columns
          .filter(column => column.filterOptions)
          .map((column, index) => (
            <Field key={column.key} controlId={`${id}-column-${index}`}>
              <Label htmlFor={`${id}-column-${index}`}>{column.label}</Label>
              <NativeSelect
                id={`${id}-column-${index}`}
                value={matching(column.key)}
                disabled={disabled}
                onChange={event => {
                  const value = event.currentTarget.value
                  const filters = state.filters.filter(filter => filter.id !== column.key)

                  changeQuery({ filters: value ? [...filters, { id: column.key, value }] : filters })
                }}
              >
                <option value="">{text.all}</option>
                {column.filterOptions?.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ))}
        <DataTableRangeControls
          columns={columns}
          ranges={state.ranges ?? []}
          id={id}
          disabled={disabled}
          fromLabel={text.rangeFrom}
          toLabel={text.rangeTo}
          onChange={ranges => {
            changeQuery({ ranges })
          }}
        />
        <Field controlId={`${id}-density`}>
          <Label htmlFor={`${id}-density`}>{text.density}</Label>
          <NativeSelect
            id={`${id}-density`}
            value={state.density}
            disabled={disabled}
            onChange={event => {
              update({ density: event.currentTarget.value === 'compact' ? 'compact' : 'comfortable' })
            }}
          >
            <option value="comfortable">{text.comfortable}</option>
            <option value="compact">{text.compact}</option>
          </NativeSelect>
        </Field>
        {toolbar}
      </div>
      <fieldset className="ui-data-table-view__columns" disabled={disabled}>
        <legend>{text.columns}</legend>
        {columns
          .filter(column => column.canHide !== false)
          .map(column => (
            <Label key={column.key}>
              <Checkbox
                checked={visible(column.key)}
                disabled={visible(column.key) && columns.filter(item => visible(item.key)).length <= 1}
                onChange={event => {
                  update({ visibility: { ...state.visibility, [column.key]: event.currentTarget.checked } })
                }}
              />
              {column.label}
            </Label>
          ))}
      </fieldset>
      <DataTableSelectionControls
        selection={selection}
        disabled={disabled}
        selectPageLabel={text.selectPage}
        clearLabel={text.clearSelection}
        countLabel={text.selected}
        actions={props.selection?.actions}
      />
      <OptionalTableLayout columns={columns} layout={layout} options={props.layout} disabled={disabled} />
      <DataTableViewTableContext value={viewTableDefaults}>
        {children({
          layout: props.layout ? layout : undefined,
          selection,
          rows: visibleRows,
          isColumnVisible: visible,
          visibleColumnCount: columns.filter(column => visible(column.key)).length,
          filteredCount: count,
          state,
          toggleSort: (key, multiple = false) => {
            if (disabled || !columns.some(column => column.key === key && column.sortable)) return

            const active = state.sorting.find(sort => sort.id === key)
            const sorting = multiple ? state.sorting.filter(sort => sort.id !== key) : []

            changeQuery({ sorting: [...sorting, { id: key, desc: active ? !active.desc : false }] })
          }
        })}
      </DataTableViewTableContext>
      <p className={count === 0 ? undefined : 'ui-sr-only'} role="status">
        {count === 0 && <TableStatusText key={emptyQueryKey(state)} text={text.empty} />}
      </p>
      <div className="ui-data-table-view__pagination">
        <Field controlId={`${id}-size`}>
          <Label htmlFor={`${id}-size`}>{text.pageSize}</Label>
          <NativeSelect
            id={`${id}-size`}
            value={state.pagination.pageSize}
            disabled={disabled}
            onChange={event => {
              changeQuery({ pagination: { pageIndex: 0, pageSize: Number(event.currentTarget.value) } })
            }}
          >
            {[...new Set([10, 25, 50, 100, state.pagination.pageSize])]
              .sort((a, b) => a - b)
              .map(size => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
          </NativeSelect>
        </Field>
        <span role="status" aria-live="polite">
          {text.page(pageIndex + 1, pages, count)}
        </span>
        <Button
          variant="outline"
          disabled={disabled || pageIndex === 0}
          onClick={() => {
            update({ pagination: { ...state.pagination, pageIndex: pageIndex - 1 } })
          }}
        >
          {text.previous}
        </Button>
        <Button
          variant="outline"
          disabled={disabled || pageIndex >= pages - 1}
          onClick={() => {
            update({ pagination: { ...state.pagination, pageIndex: pageIndex + 1 } })
          }}
        >
          {text.next}
        </Button>
      </div>
    </section>
  )
}
