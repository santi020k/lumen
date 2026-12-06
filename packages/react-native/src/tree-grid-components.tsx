import { type ReactElement, type ReactNode, useState } from 'react'
import {
  FlatList,
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenBadge, type LumenBadgeProps, LumenText } from './primitives.js'
import { mixLumenColors, resolveLumenBorderWidth, resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { getLumenTableCell, type LumenTableCell } from './table-recipes.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'
import {
  type LumenTreeGridColumn,
  type LumenTreeGridLayout,
  LumenTreeGridModel,
  type LumenTreeGridRecord,
  type LumenTreeGridRow,
  lumenTreeGridMetrics,
  resolveLumenTreeGridLabelInset,
  resolveLumenTreeGridLayout
} from './tree-grid-recipes.js'

export interface LumenTreeGridProps extends Pick<ViewProps, 'style' | 'testID' | 'nativeID'> {
  label: string
  columns: readonly LumenTreeGridColumn[]
  records: readonly LumenTreeGridRecord[]
  expandedIds: ReadonlySet<string>
  onExpandedChange: (ids: Set<string>) => void
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  error?: string | null | undefined
  loadingLabel?: string | undefined
  emptyLabel?: string | undefined
  invalidLabel?: string | undefined
  missingCellLabel?: string | undefined
  /** Header label for the leading hierarchy column. Omitted, that header cell stays empty. */
  treeColumnLabel?: string | undefined
  formatDisclosure?: ((label: string, expanded: boolean) => string) | undefined
  formatLevel?: ((depth: number) => string) | undefined
  /** Shows a data cell as a badge of the returned tone, such as a status; return `undefined` for text. */
  badgeTone?: ((column: LumenTreeGridColumn, cell: LumenTableCell) => LumenBadgeProps['tone']) | undefined
  /** Replaces every data cell with host content; takes precedence over `badgeTone`. */
  renderCell?:
    | ((
        record: LumenTreeGridRecord,
        column: LumenTreeGridColumn,
        cell: LumenTableCell | undefined,
        context: { disabled: boolean; readOnly: boolean }
      ) => ReactNode)
    | undefined
}

const gridWeight = (weight: number): TextStyle['fontWeight'] => {
  const rounded = Math.round(weight / 100) * 100
  if (
    rounded === 100 ||
    rounded === 200 ||
    rounded === 300 ||
    rounded === 400 ||
    rounded === 500 ||
    rounded === 600 ||
    rounded === 700 ||
    rounded === 800 ||
    rounded === 900
  )
    return rounded
  return 'normal'
}

// Web body rows divide with the line at 72%; the header keeps the full-strength rule.
const rowDividerWeight = 0.72
const disabledRowOpacity = 0.55
const disclosureHitSlop = { bottom: 11, left: 11, right: 11, top: 11 }

const cellFrame = (width: number): ViewStyle => ({
  justifyContent: 'center',
  paddingHorizontal: lumenTreeGridMetrics.cellPaddingHorizontal,
  paddingVertical: lumenTreeGridMetrics.cellPaddingVertical,
  width
})

const headerText = (theme: LumenTheme): TextStyle => ({
  color: theme.colors.inkMuted,
  fontSize: theme.fontSizes.xs,
  fontWeight: gridWeight(theme.fontWeights.medium),
  letterSpacing: theme.fontSizes.xs * 0.01,
  ...resolveLumenFontFamilyStyle(theme, Platform.OS)
})

/** The hierarchy label reads in medium ink; data cells use the soft ink with tabular digits. */
const bodyText = (theme: LumenTheme, leading: boolean): TextStyle => ({
  color: leading ? theme.colors.ink : theme.colors.inkSoft,
  fontSize: theme.fontSizes.sm,
  fontVariant: ['tabular-nums'],
  ...(leading ? { fontWeight: gridWeight(theme.fontWeights.medium) } : {}),
  ...resolveLumenFontFamilyStyle(theme, Platform.OS)
})

const HeaderRow = ({
  columns,
  layout,
  treeColumnLabel
}: {
  columns: readonly LumenTreeGridColumn[]
  layout: LumenTreeGridLayout
  treeColumnLabel: string | undefined
}): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.line,
        borderBottomWidth: resolveLumenBorderWidth(theme),
        flexDirection: 'row',
        minHeight: lumenTreeGridMetrics.headerMinHeight
      }}
    >
      <View
        importantForAccessibility={treeColumnLabel ? 'auto' : 'no-hide-descendants'}
        style={{ ...cellFrame(layout.hierarchyWidth), paddingStart: resolveLumenTreeGridLabelInset(0) }}
      >
        <Text numberOfLines={1} style={headerText(theme)}>
          {treeColumnLabel ?? ''}
        </Text>
      </View>
      {columns.map(column => (
        <View key={column.key} style={cellFrame(layout.cellWidth)}>
          <Text numberOfLines={1} style={headerText(theme)}>
            {column.label}
          </Text>
        </View>
      ))}
    </View>
  )
}

/** The ghost chevron before a branch label: right when collapsed (left in RTL), down when expanded. */
const Disclosure = ({
  disabled,
  expanded,
  label,
  onToggle
}: {
  disabled: boolean
  expanded: boolean
  label: string
  onToggle: () => void
}): ReactElement => {
  const theme = useLumenTheme()
  const collapsedIcon = I18nManager.isRTL ? LumenChevronLeftIconGraphic : LumenChevronRightIconGraphic

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, expanded }}
      disabled={disabled}
      // The 22pt slot widens to the 44pt touch target.
      hitSlop={disclosureHitSlop}
      onPress={() => {
        if (!disabled) onToggle()
      }}
      style={{
        alignItems: 'center',
        height: lumenTreeGridMetrics.chevronSlot,
        justifyContent: 'center',
        marginStart: -lumenTreeGridMetrics.chevronSlot,
        width: lumenTreeGridMetrics.chevronSlot
      }}
    >
      <LumenGlyphIcon
        color={theme.colors.inkMuted}
        icon={expanded ? LumenChevronDownIconGraphic : collapsedIcon}
        size={lumenTreeGridMetrics.chevronSize}
      />
    </Pressable>
  )
}

interface CellProps {
  column: LumenTreeGridColumn
  disabled: boolean
  props: LumenTreeGridProps
  row: LumenTreeGridRow
}

const DataCell = ({ column, disabled, props, row }: CellProps): ReactNode => {
  const theme = useLumenTheme()
  const cell = getLumenTableCell({ ...row.record.node, cells: row.record.cells }, column.key)

  if (props.renderCell)
    return props.renderCell(row.record, column, cell, { disabled, readOnly: Boolean(props.readOnly) })

  const tone = cell ? props.badgeTone?.(column, cell) : undefined

  if (cell && tone) {
    return (
      <LumenBadge accessible accessibilityLabel={`${column.label}, ${cell.text}`} tone={tone}>
        {cell.text}
      </LumenBadge>
    )
  }

  const value = cell?.text ?? props.missingCellLabel ?? '—'

  return (
    <Text accessibilityLabel={`${column.label}, ${value}`} style={bodyText(theme, false)}>
      {value}
    </Text>
  )
}

interface GridRecordProps {
  last: boolean
  layout: LumenTreeGridLayout
  model: LumenTreeGridModel
  props: LumenTreeGridProps
  row: LumenTreeGridRow
}

const GridRecord = ({ last, layout, model, props, row }: GridRecordProps): ReactElement => {
  const theme = useLumenTheme()
  const expanded = props.expandedIds.has(row.tree.node.id)
  const disabled = Boolean(props.disabled) || row.tree.disabled
  const level = props.formatLevel?.(row.tree.depth) ?? `Level ${row.tree.depth + 1}`

  const disclosure =
    props.formatDisclosure?.(row.tree.node.label, expanded) ??
    `${expanded ? 'Collapse' : 'Expand'} ${row.tree.node.label}`

  return (
    <View
      accessibilityLabel={row.tree.node.label}
      style={{
        borderBottomColor: mixLumenColors(theme.colors.line, theme.colors.surface, rowDividerWeight),
        borderBottomWidth: last ? 0 : resolveLumenBorderWidth(theme),
        flexDirection: 'row',
        minHeight: lumenTreeGridMetrics.rowMinHeight,
        opacity: row.tree.disabled ? disabledRowOpacity : 1
      }}
    >
      <View
        style={{
          ...cellFrame(layout.hierarchyWidth),
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'flex-start',
          paddingStart: resolveLumenTreeGridLabelInset(row.tree.depth)
        }}
      >
        {row.tree.hasChildren ? (
          <Disclosure
            disabled={disabled}
            expanded={expanded}
            label={disclosure}
            onToggle={() => {
              props.onExpandedChange(model.togglingExpansion(row.tree.node.id, props.expandedIds))
            }}
          />
        ) : null}
        <Text
          accessibilityLabel={`${row.tree.node.label}, ${level}`}
          style={[bodyText(theme, true), { flexShrink: 1 }]}
        >
          {row.tree.node.label}
        </Text>
      </View>
      {props.columns.map(column => (
        <View key={column.key} style={{ ...cellFrame(layout.cellWidth), alignItems: 'flex-start' }}>
          <DataCell column={column} disabled={disabled} props={props} row={row} />
        </View>
      ))}
    </View>
  )
}

const invalidGridRows = (
  props: LumenTreeGridProps,
  model: LumenTreeGridModel,
  rows: readonly LumenTreeGridRow[]
): boolean => !model.valid || props.label.trim().length === 0 || (props.records.length > 0 && rows.length === 0)

/** One framed table like LumenTable; it scrolls horizontally only when the columns cannot fit. */
const GridTable = ({
  model,
  props,
  rows
}: {
  model: LumenTreeGridModel
  props: LumenTreeGridProps
  rows: readonly LumenTreeGridRow[]
}): ReactElement => {
  const theme = useLumenTheme()
  const border = resolveLumenBorderWidth(theme)
  const [width, setWidth] = useState(0)
  const deepestVisibleDepth = rows.reduce((depth, row) => Math.max(depth, row.tree.depth), 0)
  const layout = resolveLumenTreeGridLayout(width, props.columns.length, deepestVisibleDepth)

  const table = (
    <View style={{ width: layout.tableWidth }}>
      <HeaderRow columns={props.columns} layout={layout} treeColumnLabel={props.treeColumnLabel} />
      <FlatList
        data={rows}
        keyExtractor={row => row.tree.node.id}
        style={{ maxHeight: lumenTreeGridMetrics.maxBodyHeight }}
        renderItem={({ index, item }) => (
          <GridRecord last={index === rows.length - 1} layout={layout} model={model} props={props} row={item} />
        )}
      />
    </View>
  )

  return (
    <View
      onLayout={event => {
        setWidth(Math.max(0, event.nativeEvent.layout.width - border * 2))
      }}
      style={{
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.line,
        borderRadius: theme.radii.lg,
        borderWidth: border,
        overflow: 'hidden'
      }}
    >
      <ScrollView
        horizontal
        scrollEnabled={layout.scrolls}
        showsHorizontalScrollIndicator={layout.scrolls}
        // Keep the table mounted across expansion and size the viewport to its content height.
        style={{ flexGrow: 0 }}
      >
        {table}
      </ScrollView>
    </View>
  )
}

const GridContent = (props: LumenTreeGridProps): ReactElement => {
  const model = new LumenTreeGridModel(props.columns, props.records)

  if (props.loading) {
    return (
      <LumenText accessibilityRole="progressbar" tone="muted">
        {props.loadingLabel ?? 'Loading'}
      </LumenText>
    )
  }

  if (props.error != null) return <LumenText accessibilityRole="alert">{props.error}</LumenText>

  const rows = model.visibleRows(props.expandedIds)

  if (invalidGridRows(props, model, rows)) {
    return (
      <LumenText accessibilityRole="alert" tone="muted">
        {props.invalidLabel ?? 'Invalid tree grid data'}
      </LumenText>
    )
  }

  if (props.records.length === 0) return <LumenText tone="muted">{props.emptyLabel ?? 'No records'}</LumenText>

  return <GridTable model={model} props={props} rows={rows} />
}

/**
 * A hierarchical table from web `.ui-tree-grid`: a framed surface with a header row, a hierarchy
 * column that indents each level behind a ghost disclosure chevron, and data cells divided by soft
 * hairlines.
 */
export const LumenTreeGrid = (props: LumenTreeGridProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      accessibilityLabel={props.label}
      nativeID={props.nativeID}
      style={[{ gap: theme.spacing.md }, props.style]}
      testID={props.testID}
    >
      <LumenText accessibilityRole="header" variant="label">
        {props.label}
      </LumenText>
      <GridContent {...props} />
    </View>
  )
}
