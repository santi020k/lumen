import { describe, expect, test as it } from 'vitest'

import {
  formatLumenDataTableCell,
  getLumenDataTableCellSortValue,
  parseLumenDataTableColumns,
  parseLumenDataTableRows,
  resolveLumenTableNumeric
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
