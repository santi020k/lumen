import { describe, expect, test as it, test } from 'vitest'

import { mixLumenColors } from './recipes.js'
import {
  getLumenTableCell,
  type LumenTableColumn,
  type LumenTableRow,
  type LumenTableSortValue,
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
import { createLumenTheme } from './theme.js'

const columns: readonly LumenTableColumn[] = [{ key: 'amount', label: 'Amount', sortable: true }]
const row = (id: string, value: LumenTableSortValue): LumenTableRow => ({
  id,
  label: id,
  cells: { amount: { text: String(value), sortValue: value } }
})

describe('native table models', () => {
  it('manual sorting retains server order and client sorting is stable with missing values last', () => {
    const rows = [row('large', 20), row('small', 2), row('equal', 2), row('missing', null), row('nan', Number.NaN)]
    expect(sortLumenTableRows(rows, columns, { key: 'amount', direction: 'ascending' }, 'manual')).toBe(rows)
    expect(
      sortLumenTableRows(rows, columns, { key: 'amount', direction: 'ascending' }, 'client').map(item => item.id)
    ).toEqual(['small', 'equal', 'large', 'missing', 'nan'])
    expect(
      sortLumenTableRows(rows, columns, { key: 'amount', direction: 'descending' }, 'client').map(item => item.id)
    ).toEqual(['large', 'small', 'equal', 'missing', 'nan'])
    expect(rows.map(item => item.id)).toEqual(['large', 'small', 'equal', 'missing', 'nan'])
    expect(sortLumenTableRows(rows, columns, { key: 'unknown', direction: 'ascending' }, 'client')).toBe(rows)
    expect(
      sortLumenTableRows(
        rows,
        [{ key: 'amount', label: 'Amount' }],
        { key: 'amount', direction: 'ascending' },
        'client'
      )
    ).toBe(rows)
  })
  it('cycles ascending, descending and unsorted and resets new columns', () => {
    expect(nextLumenTableSort(null, 'amount')).toEqual({ key: 'amount', direction: 'ascending' })
    expect(nextLumenTableSort({ key: 'amount', direction: 'ascending' }, 'amount')).toEqual({
      key: 'amount',
      direction: 'descending'
    })
    expect(nextLumenTableSort({ key: 'amount', direction: 'descending' }, 'amount')).toBeNull()
    expect(nextLumenTableSort({ key: 'other', direction: 'descending' }, 'amount')).toEqual({
      key: 'amount',
      direction: 'ascending'
    })
  })
  it('selection preserves hidden IDs, rejects disabled rows and toggles only available visible rows', () => {
    const selection = new Set(['hidden', 'locked'])
    const rows = [row('one', 1), { ...row('locked', 2), disabled: true }]
    expect(toggleLumenTableVisibleRows(selection, rows)).toEqual(new Set(['hidden', 'locked', 'one']))
    expect(toggleLumenTableVisibleRows(new Set(['hidden', 'locked', 'one']), rows)).toEqual(selection)
    expect(toggleLumenTableRow(selection, rows[1] ?? row('fallback', 0))).toEqual(selection)
    expect(toggleLumenTableVisibleRows(selection, [])).toEqual(selection)
    expect(selection).toEqual(new Set(['hidden', 'locked']))
  })
  it('rejects duplicate identities and inherited cells without truncating source rows', () => {
    expect(validateLumenTable(columns, [row('same', 1), row('same', 2)])).toBe(false)
    expect(validateLumenTable([...columns, ...columns], [row('one', 1)])).toBe(false)
    expect(validateLumenTable(columns, [row('', 1)])).toBe(false)
    expect(validateLumenTable([], [])).toBe(true)
    expect(getLumenTableCell({ id: 'one', label: 'One', cells: {} }, 'toString')).toBeUndefined()
  })
  it('mixed values have transitive type ordering and invalid locales fall back safely', () => {
    const rows = [row('text', '2'), row('ten', 10), row('three', 3), row('false', false), row('true', true)]
    expect(
      sortLumenTableRows(rows, columns, { key: 'amount', direction: 'ascending' }, 'client', 'invalid_locale').map(
        item => item.id
      )
    ).toEqual(['three', 'ten', 'false', 'true', 'text'])
  })
})

test('rejects decoded table collections, identities and nested cells before rendering', () => {
  const validRow = row('a', 1)
  const malformed: unknown[] = [
    null,
    42,
    [],
    {},
    { ...validRow, id: 1 },
    { ...validRow, label: null },
    { ...validRow, cells: null },
    { ...validRow, cells: [] },
    { ...validRow, cells: { amount: null } },
    { ...validRow, cells: { amount: { text: 42 } } },
    { ...validRow, cells: { amount: { text: '', sortValue: {} } } }
  ]

  for (const input of [...malformed.map(item => [item]), null, {}, 'rows', new Array<unknown>(1)]) {
    expect(Reflect.apply(validateLumenTable, undefined, [columns, input])).toBe(false)
  }
  for (const input of [
    null,
    {},
    'columns',
    [null],
    [42],
    [{ key: 42, label: '' }],
    [{ key: 'a', label: null }],
    [{ key: 'a', label: '', sortable: 'false' }],
    [{ key: 'a', label: '', align: 'center' }],
    [{ key: 'a', label: '', align: null }],
    new Array<unknown>(1)
  ]) {
    expect(Reflect.apply(validateLumenTable, undefined, [input, [validRow]])).toBe(false)
  }
})

describe('table appearance', () => {
  const theme = createLumenTheme('light')

  it('accepts start and end column alignment', () => {
    const aligned: readonly LumenTableColumn[] = [
      { key: 'name', label: 'Name', align: 'start' },
      { key: 'amount', label: 'Amount', align: 'end' }
    ]

    expect(validateLumenTable(aligned, [])).toBe(true)
  })

  it('right-aligns end columns with tabular digits and keeps start columns natural', () => {
    expect(resolveLumenTableCellAlignment('end')).toEqual({
      alignItems: 'flex-end',
      text: { fontVariant: ['tabular-nums'], textAlign: 'right' }
    })
    expect(resolveLumenTableCellAlignment('start')).toEqual({ alignItems: 'flex-start', text: {} })
    expect(resolveLumenTableCellAlignment(undefined)).toEqual(resolveLumenTableCellAlignment('start'))
  })

  it('divides body rows with a soft hairline, none after the last, and fills selected rows', () => {
    const divider = mixLumenColors(theme.colors.line, theme.colors.surface, 0.72)

    expect(resolveLumenTableRowAppearance(theme, { last: false, selected: false })).toEqual({
      backgroundColor: 'transparent',
      borderBottomColor: divider,
      borderBottomWidth: 1
    })
    expect(resolveLumenTableRowAppearance(theme, { last: true, selected: true })).toEqual({
      backgroundColor: theme.colors.brandSoft,
      borderBottomColor: divider,
      borderBottomWidth: 0
    })
  })

  it('leads with an ink column and reads the remaining cells in soft ink', () => {
    expect(resolveLumenTableCellColor(theme, 0)).toBe(theme.colors.ink)
    expect(resolveLumenTableCellColor(theme, 1)).toBe(theme.colors.inkSoft)
    expect(resolveLumenTableCellColor(theme, 4)).toBe(theme.colors.inkSoft)
  })

  it('reads stacked record values in ink under muted column names', () => {
    expect(resolveLumenTableRecordColors(theme)).toEqual({ label: theme.colors.inkMuted, value: theme.colors.ink })
    const dark = createLumenTheme('dark')

    expect(resolveLumenTableRecordColors(dark)).toEqual({ label: dark.colors.inkMuted, value: dark.colors.ink })
  })

  it('shows a muted up-down chevron until sorted, then a brand direction chevron beside ink text', () => {
    expect(resolveLumenTableSortIndicator(theme, null)).toEqual({
      icon: 'chevrons-up-down',
      iconColor: theme.colors.inkMuted,
      labelColor: theme.colors.inkMuted
    })
    expect(resolveLumenTableSortIndicator(theme, 'ascending')).toEqual({
      icon: 'chevron-up',
      iconColor: theme.colors.brandSolid,
      labelColor: theme.colors.ink
    })
    expect(resolveLumenTableSortIndicator(theme, 'descending')).toMatchObject({ icon: 'chevron-down' })
  })
})
