import { composeClassName, type LumenTableRecordSlot, resolveLumenTableCellClasses } from '@santi020k/lumen-core'
import type { ComponentPropsWithRef } from 'react'

/** Keep the native table structure and forward standard attributes and refs. */
export type TableHeaderProps = ComponentPropsWithRef<'thead'>
export const TableHeader = (props: TableHeaderProps) => <thead {...props} />

export type TableBodyProps = ComponentPropsWithRef<'tbody'>
export const TableBody = (props: TableBodyProps) => <tbody {...props} />

export type TableRowProps = ComponentPropsWithRef<'tr'>
export const TableRow = (props: TableRowProps) => <tr {...props} />

export interface TableCellProps extends ComponentPropsWithRef<'th'> {
  /** Renders a `th` header cell. `scope` defaults to `col`. */
  header?: boolean | undefined
  /**
   * Column name shown above the value in a stacked `records` card. A records `Table` labels cells
   * from their column header after it mounts, so pass it only for server-rendered output.
   */
  label?: string | undefined
  /** End-aligned tabular figures. Mark the column's header cell too. */
  numeric?: boolean | undefined
  /**
   * The cell's place in a stacked `records` card: `title` names the record, `trailing` ends the
   * title line with a value, `actions` holds row controls, `meta` adds a muted line under the
   * title, and `wide` takes a full line with its label. Column headers keep only `title`.
   */
  record?: LumenTableRecordSlot | undefined
  /** A value a title cell repeats: hidden in a `condensed` table and in a `records` card. */
  secondary?: boolean | undefined
}

/** A `td`, or with `header` a `th`, marked for the `Table` records and condensed layouts. */
export const TableCell = ({
  children,
  className,
  header = false,
  label,
  numeric = false,
  record,
  scope,
  secondary = false,
  ...props
}: TableCellProps) => {
  const Cell = header ? 'th' : 'td'

  return (
    <Cell
      // A header without a slot class gets no class attribute rather than an empty one.
      className={
        composeClassName(...resolveLumenTableCellClasses({ header, record, scope, secondary }), className) || undefined
      }
      data-numeric={numeric ? 'true' : undefined}
      data-slot="table-cell"
      scope={header ? (scope ?? 'col') : scope}
      {...props}
    >
      {label && !header ? (
        <span aria-hidden="true" className="ui-table__label">
          {label}
        </span>
      ) : null}
      {children}
    </Cell>
  )
}
