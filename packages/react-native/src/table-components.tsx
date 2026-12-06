import type { ReactElement, ReactNode } from 'react'
import { Platform, Pressable, ScrollView, Text, type TextStyle, View, type ViewProps } from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import { LumenButton, LumenText } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenButtonOpacity, resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenCheckbox } from './selection-components.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronUpIconGraphic } from './static-icons/chevron-up.generated.js'
import { LumenChevronsUpDownIconGraphic } from './static-icons/chevrons-up-down.generated.js'
import {
  getLumenTableCell,
  type LumenTableColumn,
  type LumenTableRow,
  type LumenTableSort,
  type LumenTableSortIcon,
  type LumenTableSortMode,
  nextLumenTableSort,
  resolveLumenTableCellAlignment,
  resolveLumenTableCellColor,
  resolveLumenTableRecordColors,
  resolveLumenTableRowAppearance,
  resolveLumenTableSortIndicator,
  sortLumenTableRows,
  toggleLumenTableRow,
  toggleLumenTableVisibleRows,
  validateLumenTable
} from './table-recipes.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenTableProps extends Omit<ViewProps, 'children'> {
  label: string
  columns: readonly LumenTableColumn[]
  rows: readonly LumenTableRow[]
  layout?: 'records' | 'scroll' | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  missingLabel?: string | undefined
}
export interface LumenDataTableProps extends LumenTableProps {
  sort?: LumenTableSort | null | undefined
  sortMode?: LumenTableSortMode | undefined
  onSortChange?: ((sort: LumenTableSort | null) => void) | undefined
  selectedIds?: ReadonlySet<string> | undefined
  onSelectionChange?: ((selection: Set<string>) => void) | undefined
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  loadingLabel?: string | undefined
  error?: string | null | undefined
  onRetry?: (() => void) | undefined
  retryLabel?: string | undefined
  selectAllLabel?: string | undefined
  deselectAllLabel?: string | undefined
  locale?: string | undefined
  formatSort?: ((sort: LumenTableSort | null) => string) | undefined
}

interface TableContentProps extends LumenTableProps {
  header?: ((column: LumenTableColumn) => ReactNode) | undefined
  selection?: ((row: LumenTableRow) => ReactNode) | undefined
  isSelected?: ((row: LumenTableRow) => boolean) | undefined
}

const emptySelection: ReadonlySet<string> = new Set()

const isTableSelectionValid = (selection: unknown): boolean =>
  selection === undefined ||
  (selection instanceof Set && Array.from(selection).every((id: unknown) => typeof id === 'string'))

const formatTableSort = (sort: LumenTableSort | null): string => sort?.direction ?? ''

// Web table geometry (styles.css `.ui-table-wrap`): 40pt rows with 10x16 cell padding, 13pt column
// headers and 14pt cells on a 20pt line; phone records pad 16pt and stack 12pt labels over values.
const columnWidth = 180
const cellPaddingHorizontal = 16
const cellPaddingVertical = 10
const rowMinHeight = 40
const cellLineHeight = 20
const headerFontSize = 13
const recordPadding = 16
const recordFieldMinWidth = 144
const recordLabelLineHeight = 16
const sortIconSize = 14
const sortHitSlop = { bottom: 2, top: 2 }

const sortIcons: Record<LumenTableSortIcon, LumenIconGraphic> = {
  'chevron-down': LumenChevronDownIconGraphic,
  'chevron-up': LumenChevronUpIconGraphic,
  'chevrons-up-down': LumenChevronsUpDownIconGraphic
}

const tableWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

const headerTextStyle = (theme: LumenTheme, color: string): TextStyle => ({
  color,
  fontSize: headerFontSize,
  fontWeight: tableWeight(theme.fontWeights.medium),
  lineHeight: cellLineHeight,
  ...resolveLumenFontFamilyStyle(theme, Platform.OS)
})

/**
 * Body cell text. Stacked records keep the natural edge but still use the column's tabular digits, and
 * read every value in ink under a muted column name.
 */
const cellTextStyle = (
  theme: LumenTheme,
  column: LumenTableColumn,
  columnIndex: number,
  stacked: boolean
): TextStyle => {
  const { fontVariant, textAlign } = resolveLumenTableCellAlignment(column.align).text

  return {
    color: stacked ? resolveLumenTableRecordColors(theme).value : resolveLumenTableCellColor(theme, columnIndex),
    fontSize: theme.fontSizes.sm,
    lineHeight: cellLineHeight,
    ...(fontVariant ? { fontVariant } : {}),
    ...(textAlign && !stacked ? { textAlign } : {}),
    ...resolveLumenFontFamilyStyle(theme, Platform.OS)
  }
}

/** One framed container: a line edge on the surface with the large radius, and no per-row cards. */
const TableFrame = ({ children }: { children: ReactNode }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.line,
        borderRadius: theme.radii.lg,
        borderWidth: resolveLumenBorderWidth(theme),
        overflow: 'hidden'
      }}
    >
      {children}
    </View>
  )
}

const HeaderLabel = ({ column }: { column: LumenTableColumn }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      style={{
        alignItems: resolveLumenTableCellAlignment(column.align).alignItems,
        justifyContent: 'center',
        minHeight: rowMinHeight,
        paddingHorizontal: cellPaddingHorizontal,
        paddingVertical: cellPaddingVertical
      }}
    >
      <Text style={headerTextStyle(theme, theme.colors.inkMuted)}>{column.label}</Text>
    </View>
  )
}

interface CellProps {
  column: LumenTableColumn
  columnIndex: number
  missingLabel: string
  row: LumenTableRow
}

const cellText = (row: LumenTableRow, column: LumenTableColumn, missingLabel: string): string =>
  getLumenTableCell(row, column.key)?.text ?? missingLabel

const GridCell = ({ column, columnIndex, missingLabel, row }: CellProps): ReactElement => {
  const theme = useLumenTheme()
  const text = cellText(row, column, missingLabel)

  return (
    <View
      accessible
      accessibilityLabel={`${column.label}, ${text}`}
      style={{
        alignItems: resolveLumenTableCellAlignment(column.align).alignItems,
        justifyContent: 'center',
        paddingHorizontal: cellPaddingHorizontal,
        paddingVertical: cellPaddingVertical,
        width: columnWidth
      }}
    >
      <Text style={cellTextStyle(theme, column, columnIndex, false)}>{text}</Text>
    </View>
  )
}

/** A phone record field: the column label above the value, announced together as one element. */
const RecordField = ({ column, columnIndex, missingLabel, row }: CellProps): ReactElement => {
  const theme = useLumenTheme()
  const text = cellText(row, column, missingLabel)

  return (
    <View
      accessible
      accessibilityLabel={`${column.label}, ${text}`}
      style={{ flexBasis: recordFieldMinWidth, flexGrow: 1, gap: theme.spacing.xs, minWidth: 0 }}
    >
      <Text
        style={{
          color: resolveLumenTableRecordColors(theme).label,
          fontSize: theme.fontSizes.xs,
          fontWeight: tableWeight(theme.fontWeights.medium),
          lineHeight: recordLabelLineHeight,
          ...resolveLumenFontFamilyStyle(theme, Platform.OS)
        }}
      >
        {column.label}
      </Text>
      <Text style={cellTextStyle(theme, column, columnIndex, true)}>{text}</Text>
    </View>
  )
}

const TableContent = ({
  columns,
  rows,
  layout = 'records',
  missingLabel = '',
  header,
  selection,
  isSelected
}: TableContentProps): ReactElement => {
  const theme = useLumenTheme()
  const divider = resolveLumenBorderWidth(theme)

  if (layout === 'scroll') {
    return (
      <TableFrame>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={{ borderBottomColor: theme.colors.line, borderBottomWidth: divider, flexDirection: 'row' }}>
              {selection ? <View style={{ width: columnWidth }} /> : null}
              {columns.map(column => (
                <View key={column.key} style={{ justifyContent: 'center', width: columnWidth }}>
                  {header ? header(column) : <HeaderLabel column={column} />}
                </View>
              ))}
            </View>
            {rows.map((row, rowIndex) => (
              <View
                key={row.id}
                accessibilityLabel={row.label}
                style={{
                  alignItems: 'stretch',
                  flexDirection: 'row',
                  minHeight: rowMinHeight,
                  ...resolveLumenTableRowAppearance(theme, {
                    last: rowIndex === rows.length - 1,
                    selected: isSelected?.(row) ?? false
                  })
                }}
              >
                {selection ? (
                  <View style={{ justifyContent: 'center', paddingHorizontal: theme.spacing.md, width: columnWidth }}>
                    {selection(row)}
                  </View>
                ) : null}
                {columns.map((column, columnIndex) => (
                  <GridCell
                    key={column.key}
                    column={column}
                    columnIndex={columnIndex}
                    missingLabel={missingLabel}
                    row={row}
                  />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </TableFrame>
    )
  }

  return (
    <TableFrame>
      {rows.map((row, rowIndex) => (
        <View
          key={row.id}
          accessibilityLabel={row.label}
          style={{
            gap: theme.spacing.md,
            padding: recordPadding,
            ...resolveLumenTableRowAppearance(theme, {
              last: rowIndex === rows.length - 1,
              selected: isSelected?.(row) ?? false
            })
          }}
        >
          {selection?.(row)}
          <View
            style={{ columnGap: theme.spacing.lg, flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.spacing.md }}
          >
            {columns.map((column, columnIndex) => (
              <RecordField
                key={column.key}
                column={column}
                columnIndex={columnIndex}
                missingLabel={missingLabel}
                row={row}
              />
            ))}
          </View>
        </View>
      ))}
    </TableFrame>
  )
}

const TableBody = ({
  label,
  columns,
  rows,
  layout,
  emptyLabel = 'No records',
  invalidLabel = 'Invalid table data',
  missingLabel
}: LumenTableProps): ReactElement => {
  if (!validateLumenTable(columns, rows)) return <LumenText>{invalidLabel}</LumenText>

  if (rows.length === 0 || columns.length === 0) return <LumenText>{emptyLabel}</LumenText>

  return <TableContent label={label} columns={columns} rows={rows} layout={layout} missingLabel={missingLabel} />
}

export const LumenTable = ({
  label,
  columns,
  rows,
  layout,
  emptyLabel,
  invalidLabel,
  missingLabel,
  style,
  ...props
}: LumenTableProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View {...props} accessibilityLabel={label} style={[{ gap: theme.spacing.sm }, style]}>
      <LumenText>{label}</LumenText>
      <TableBody
        label={label}
        columns={columns}
        rows={rows}
        layout={layout}
        emptyLabel={emptyLabel}
        invalidLabel={invalidLabel}
        missingLabel={missingLabel}
      />
    </View>
  )
}

const tableOptions = ({
  label,
  columns,
  rows,
  layout = 'records',
  sort = null,
  sortMode = 'manual',
  onSortChange,
  disabled = false,
  readOnly = false,
  missingLabel,
  locale,
  formatSort = formatTableSort
}: LumenDataTableProps) => ({
  label,
  columns,
  rows,
  layout,
  sort,
  sortMode,
  onSortChange,
  missingLabel,
  locale,
  formatSort,
  locked: disabled || readOnly
})

const selectionOptions = ({
  selectedIds = emptySelection,
  onSelectionChange,
  selectAllLabel = 'Select visible',
  deselectAllLabel = 'Deselect visible'
}: LumenDataTableProps) => ({
  selectedIds,
  onSelectionChange,
  selectAllLabel,
  deselectAllLabel
})

interface SortHeaderProps {
  column: LumenTableColumn
  formatSort: (sort: LumenTableSort | null) => string
  locked: boolean
  onSortChange: (sort: LumenTableSort | null) => void
  sort: LumenTableSort | null
}

/** An inline header button: the direction shows as a chevron and is announced through the label. */
const SortHeader = ({ column, formatSort, locked, onSortChange, sort }: SortHeaderProps): ReactElement => {
  const theme = useLumenTheme()
  const direction = sort?.key === column.key ? sort.direction : null
  const indicator = resolveLumenTableSortIndicator(theme, direction)

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={column.label + (direction === null ? '' : `, ${formatSort(sort)}`)}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      // A 40pt header row plus the slop keeps the 44pt touch target.
      hitSlop={sortHitSlop}
      onPress={() => {
        if (!locked) onSortChange(nextLumenTableSort(sort, column.key))
      }}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
        flexDirection: 'row',
        gap: 6,
        justifyContent: column.align === 'end' ? 'flex-end' : 'flex-start',
        minHeight: rowMinHeight,
        opacity: resolveLumenButtonOpacity(locked, false),
        paddingHorizontal: cellPaddingHorizontal,
        paddingVertical: cellPaddingVertical
      })}
    >
      <Text style={headerTextStyle(theme, indicator.labelColor)}>{column.label}</Text>
      <LumenGlyphIcon color={indicator.iconColor} icon={sortIcons[indicator.icon]} size={sortIconSize} />
    </Pressable>
  )
}

const TableInteractive = (props: LumenDataTableProps): ReactElement => {
  const theme = useLumenTheme()

  const { label, columns, rows, layout, sort, sortMode, onSortChange, missingLabel, locale, formatSort, locked } =
    tableOptions(props)

  const { selectedIds, onSelectionChange, selectAllLabel, deselectAllLabel } = selectionOptions(props)
  const visibleRows = sortLumenTableRows(rows, columns, sort, sortMode, locale)
  const available = rows.filter(row => !row.disabled)
  const allSelected = available.length > 0 && available.every(row => selectedIds.has(row.id))

  const header = (column: LumenTableColumn): ReactNode =>
    column.sortable && onSortChange ? (
      <SortHeader column={column} formatSort={formatSort} locked={locked} onSortChange={onSortChange} sort={sort} />
    ) : (
      <HeaderLabel column={column} />
    )

  const selection = onSelectionChange
    ? (row: LumenTableRow): ReactNode => (
        <LumenCheckbox
          accessibilityLabel={row.label}
          label={row.label}
          checked={selectedIds.has(row.id)}
          disabled={locked || Boolean(row.disabled)}
          onCheckedChange={() => {
            if (!locked && !row.disabled) onSelectionChange(toggleLumenTableRow(selectedIds, row))
          }}
        />
      )
    : undefined

  return (
    <>
      {layout === 'records' && onSortChange ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {columns
            .filter(column => column.sortable)
            .map(column => (
              <View key={column.key}>{header(column)}</View>
            ))}
        </View>
      ) : null}
      {onSelectionChange ? (
        <LumenButton
          accessibilityLabel={allSelected ? deselectAllLabel : selectAllLabel}
          disabled={locked || available.length === 0}
          intent="secondary"
          onPress={() => {
            if (!locked) onSelectionChange(toggleLumenTableVisibleRows(selectedIds, rows))
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          {allSelected ? deselectAllLabel : selectAllLabel}
        </LumenButton>
      ) : null}
      <TableContent
        label={label}
        columns={columns}
        rows={visibleRows}
        layout={layout}
        missingLabel={missingLabel}
        header={header}
        selection={selection}
        isSelected={row => selectedIds.has(row.id)}
      />
    </>
  )
}

const TableLoading = ({ label }: { label?: string | undefined }): ReactElement => (
  <LumenText accessibilityRole="progressbar">{label ?? 'Loading'}</LumenText>
)

const TableError = ({
  message,
  onRetry,
  disabled,
  retryLabel
}: {
  message: string
  onRetry?: (() => void) | undefined
  disabled?: boolean | undefined
  retryLabel?: string | undefined
}): ReactElement => (
  <View>
    <LumenText accessibilityRole="alert">{message}</LumenText>
    {onRetry ? (
      <LumenButton accessibilityLabel={retryLabel ?? 'Retry'} disabled={Boolean(disabled)} onPress={onRetry}>
        {retryLabel ?? 'Retry'}
      </LumenButton>
    ) : null}
  </View>
)

const DataTableBody = (props: LumenDataTableProps): ReactElement => {
  if (props.loading) return <TableLoading label={props.loadingLabel} />

  if (props.error != null)
    return (
      <TableError
        message={props.error}
        onRetry={props.onRetry}
        disabled={props.disabled}
        retryLabel={props.retryLabel}
      />
    )

  if (!validateLumenTable(props.columns, props.rows) || !isTableSelectionValid(props.selectedIds))
    return <LumenText accessibilityRole="alert">{props.invalidLabel ?? 'Invalid table data'}</LumenText>

  if (props.rows.length === 0 || props.columns.length === 0)
    return <LumenText>{props.emptyLabel ?? 'No records'}</LumenText>

  return <TableInteractive {...props} />
}

export const LumenDataTable = ({
  label,
  columns,
  rows,
  layout,
  sort,
  sortMode,
  onSortChange,
  selectedIds,
  onSelectionChange,
  disabled,
  readOnly,
  loading,
  loadingLabel,
  error,
  onRetry,
  retryLabel,
  emptyLabel,
  invalidLabel,
  missingLabel,
  selectAllLabel,
  deselectAllLabel,
  locale,
  formatSort,
  style,
  ...props
}: LumenDataTableProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View {...props} accessibilityLabel={label} style={[{ gap: theme.spacing.md }, style]}>
      <LumenText>{label}</LumenText>
      <DataTableBody
        label={label}
        columns={columns}
        rows={rows}
        layout={layout}
        sort={sort}
        sortMode={sortMode}
        onSortChange={onSortChange}
        selectedIds={selectedIds}
        onSelectionChange={onSelectionChange}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
        loadingLabel={loadingLabel}
        error={error}
        onRetry={onRetry}
        retryLabel={retryLabel}
        emptyLabel={emptyLabel}
        invalidLabel={invalidLabel}
        missingLabel={missingLabel}
        selectAllLabel={selectAllLabel}
        deselectAllLabel={deselectAllLabel}
        locale={locale}
        formatSort={formatSort}
      />
    </View>
  )
}
