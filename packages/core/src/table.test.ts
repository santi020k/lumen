import { describe, expect, test as it } from 'vitest'

import {
  formatLumenDataTableCell,
  getLumenDataTableCellSortValue,
  getLumenTableCellClasses,
  getLumenTableHeaderClasses,
  parseLumenDataTableColumns,
  parseLumenDataTableRows,
  resolveLumenTableDisclosureColumn,
  resolveLumenTableNumeric,
  resolveLumenTableRecordSlots
} from './table.js'

describe('numeric table presentation', () => {
  it('can be chosen independently of the sorting contract', () => {
    expect(resolveLumenTableNumeric(true)).toBe(true)
    expect(resolveLumenTableNumeric(true, 'string')).toBe(true)
    expect(resolveLumenTableNumeric(false, 'number')).toBe(false)
  })

  it('retains the numeric-sort default and ignores invalid runtime flags', () => {
    expect(resolveLumenTableNumeric(undefined, 'number')).toBe(true)
    expect(resolveLumenTableNumeric(undefined, 'string')).toBe(false)
    expect(resolveLumenTableNumeric('true')).toBe(false)
    expect(resolveLumenTableNumeric({}, 'number')).toBe(true)
  })
})

describe('data-driven table input', () => {
  it('accepts the shared column and text-only cell contract from properties or JSON', () => {
    const columns = [{ key: 'total', header: 'Total', numeric: true, sortable: true, sort: 'number' }]
    const rows = [{ id: 'a', total: { label: '$20', value: 20, sortValue: 20 } }]
    expect(parseLumenDataTableColumns(JSON.stringify(columns))).toEqual(columns)
    expect(parseLumenDataTableRows(rows)).toEqual(rows)
    expect(formatLumenDataTableCell(rows[0]?.total)).toBe('$20')
    expect(getLumenDataTableCellSortValue(rows[0]?.total)).toBe('20')
    expect(formatLumenDataTableCell(false)).toBe('false')
    expect(formatLumenDataTableCell(null)).toBe('')
  })

  it('rejects malformed data, ambiguous column keys, non-finite values and sparse arrays', () => {
    for (const input of [
      null,
      '{broken',
      [null],
      new Array<unknown>(1),
      [{ key: 'x', numeric: 'true' }],
      [{ key: 'x' }, { key: 'x' }]
    ]) {
      expect(parseLumenDataTableColumns(input)).toEqual([])
    }
    for (const input of [
      null,
      '{}',
      [null],
      new Array<unknown>(1),
      [{ x: Number.NaN }],
      [{ x: { label: [] } }],
      [{ id: false }]
    ]) {
      expect(parseLumenDataTableRows(input)).toEqual([])
    }
  })
})

describe('stacked record slots', () => {
  it('makes the first unassigned column the title when none is set', () => {
    expect(resolveLumenTableRecordSlots([{}, {}, { record: 'actions' }])).toEqual(['title', undefined, 'actions'])
    expect(resolveLumenTableRecordSlots([{ record: 'trailing' }, {}, {}])).toEqual(['trailing', 'title', undefined])
  })

  it('never picks a secondary column as the default title, since narrow tables hide it', () => {
    expect(resolveLumenTableRecordSlots([{ secondary: true }, {}])).toEqual([undefined, 'title'])
    expect(resolveLumenTableRecordSlots([{ secondary: true }, { secondary: true }])).toEqual([undefined, undefined])
  })

  it('keeps an explicit title and lets record win over the wide alias', () => {
    expect(resolveLumenTableRecordSlots([{}, { record: 'title' }, { wide: true }])).toEqual([
      undefined,
      'title',
      'wide'
    ])
    expect(resolveLumenTableRecordSlots([{ record: 'meta', wide: true }])).toEqual(['meta'])
  })

  it('keeps only the first explicit title; later title columns resolve as if they set no record', () => {
    expect(resolveLumenTableRecordSlots([{}, { record: 'title' }, { record: 'title' }])).toEqual([
      undefined,
      'title',
      undefined
    ])
    // A duplicate title falls back to the wide alias, and never hands the title to another column.
    expect(resolveLumenTableRecordSlots([{ record: 'title' }, { record: 'title', wide: true }, {}])).toEqual([
      'title',
      'wide',
      undefined
    ])
  })

  it('puts the expand toggle in the title, else the first column that is not secondary', () => {
    const titled = [{ secondary: true }, {}, {}]
    expect(resolveLumenTableDisclosureColumn(titled, resolveLumenTableRecordSlots(titled))).toBe(1)
    const explicit = [{}, { record: 'title' as const }]
    expect(resolveLumenTableDisclosureColumn(explicit, resolveLumenTableRecordSlots(explicit))).toBe(1)
    const untitled = [{ secondary: true }, { record: 'meta' as const }]
    expect(resolveLumenTableDisclosureColumn(untitled, resolveLumenTableRecordSlots(untitled))).toBe(1)
    const allSecondary = [{ secondary: true }, { secondary: true }]
    expect(resolveLumenTableDisclosureColumn(allSecondary, resolveLumenTableRecordSlots(allSecondary))).toBe(0)
    expect(resolveLumenTableDisclosureColumn([], [])).toBe(0)
  })

  it('leaves a table without a free column unchanged', () => {
    expect(resolveLumenTableRecordSlots([{ record: 'meta' }, { wide: true }])).toEqual(['meta', 'wide'])
    expect(resolveLumenTableRecordSlots([])).toEqual([])
  })

  it('maps slots to body and header classes', () => {
    // An explicit secondary title stays visible: the card needs its heading and the folded values.
    expect(getLumenTableCellClasses('title', true)).toEqual(['ui-table__cell--title'])
    expect(getLumenTableCellClasses('meta', true)).toEqual(['ui-table__cell--meta', 'ui-table__cell--secondary'])
    expect(getLumenTableHeaderClasses('title', true)).toEqual(['ui-table__cell--title'])
    expect(getLumenTableCellClasses(undefined)).toEqual([])
    expect(getLumenTableHeaderClasses('title')).toEqual(['ui-table__cell--title'])
    expect(getLumenTableHeaderClasses('actions', true)).toEqual(['ui-table__cell--secondary'])
  })

  it('keeps secondary columns visible when no title repeats their values', () => {
    expect(getLumenTableCellClasses(undefined, true, false)).toEqual([])
    expect(getLumenTableCellClasses('meta', true, false)).toEqual(['ui-table__cell--meta'])
    expect(getLumenTableHeaderClasses(undefined, true, false)).toEqual([])
    expect(getLumenTableCellClasses(undefined, true, true)).toEqual(['ui-table__cell--secondary'])
  })

  it('validates record and secondary from JSON columns', () => {
    const columns = [
      { key: 'name', record: 'title' },
      { key: 'email', secondary: true }
    ]
    expect(parseLumenDataTableColumns(JSON.stringify(columns))).toEqual(columns)
    expect(parseLumenDataTableColumns([{ key: 'name', record: 'header' }])).toEqual([])
    expect(parseLumenDataTableColumns([{ key: 'name', secondary: 'yes' }])).toEqual([])
  })
})
