import { describe, expect, test as it } from 'vitest'

import {
  nextDataTableSorting,
  sameDataTableSort,
  toggleDataTableId,
  toggleDataTableIds,
  validDataTableSorting
} from './data-table-model.js'

describe('DataTable sorting model', () => {
  it('single sorting cycles ascending, descending, then unsorted', () => {
    const ascending = nextDataTableSorting([], 'name', false)
    const descending = nextDataTableSorting(ascending, 'name', false)

    expect(ascending).toEqual([{ key: 'name', direction: 'ascending' }])
    expect(descending).toEqual([{ key: 'name', direction: 'descending' }])
    expect(nextDataTableSorting(descending, 'name', false)).toEqual([])
    expect(
      nextDataTableSorting(
        [
          { key: 'name', direction: 'ascending' },
          { key: 'total', direction: 'descending' }
        ],
        'name',
        false
      )
    ).toEqual([{ key: 'name', direction: 'descending' }])
    expect(
      nextDataTableSorting(
        [
          { key: 'name', direction: 'descending' },
          { key: 'total', direction: 'descending' }
        ],
        'name',
        false
      )
    ).toEqual([])
    expect(nextDataTableSorting([{ key: 'total', direction: 'descending' }], 'name', false)).toEqual([
      { key: 'name', direction: 'ascending' }
    ])
  })

  it('plain multi-sort activation replaces criteria and toggles the primary column without clearing it', () => {
    expect(nextDataTableSorting([], 'name', false, true)).toEqual([{ key: 'name', direction: 'ascending' }])
    expect(
      nextDataTableSorting(
        [
          { key: 'name', direction: 'ascending' },
          { key: 'total', direction: 'descending' }
        ],
        'name',
        false,
        true
      )
    ).toEqual([{ key: 'name', direction: 'descending' }])
    expect(nextDataTableSorting([{ key: 'name', direction: 'descending' }], 'name', false, true)).toEqual([
      { key: 'name', direction: 'ascending' }
    ])
    expect(nextDataTableSorting([{ key: 'total', direction: 'descending' }], 'name', false, true)).toEqual([
      { key: 'name', direction: 'ascending' }
    ])
  })

  it('additive activation appends or reverses a criterion without changing priority', () => {
    const first = nextDataTableSorting([{ key: 'status', direction: 'ascending' }], 'total', true)

    expect(first).toEqual([
      { key: 'status', direction: 'ascending' },
      { key: 'total', direction: 'ascending' }
    ])
    expect(nextDataTableSorting(first, 'total', true)).toEqual([
      { key: 'status', direction: 'ascending' },
      { key: 'total', direction: 'descending' }
    ])
    expect(nextDataTableSorting(first, 'status', true)).toEqual([
      { key: 'status', direction: 'descending' },
      { key: 'total', direction: 'ascending' }
    ])
  })

  it('validation drops malformed and duplicate criteria', () => {
    expect(validDataTableSorting(undefined)).toEqual([])
    expect(validDataTableSorting({ key: 'name', direction: 'ascending' })).toEqual([])
    expect(
      validDataTableSorting([
        { key: 'name', direction: 'ascending' },
        { key: 'name', direction: 'descending' },
        { key: 'total', direction: 'sideways' },
        null,
        { key: 'total', direction: 'descending', extra: true }
      ])
    ).toEqual([
      { key: 'name', direction: 'ascending' },
      { key: 'total', direction: 'descending' }
    ])
    expect(sameDataTableSort(undefined, undefined)).toBe(true)
    expect(sameDataTableSort({ key: 'a', direction: 'ascending' }, { key: 'a', direction: 'descending' })).toBe(false)
  })
})

describe('DataTable row ID model', () => {
  it('toggles one ID', () => {
    expect(toggleDataTableId(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleDataTableId(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('select-all affects rendered rows only and keeps IDs from other pages', () => {
    expect(toggleDataTableIds(['other'], ['a', 'b'])).toEqual(['other', 'a', 'b'])
    expect(toggleDataTableIds(['other', 'a'], ['a', 'b'])).toEqual(['other', 'a', 'b'])
    expect(toggleDataTableIds(['other', 'a', 'b'], ['a', 'b'])).toEqual(['other'])
    expect(toggleDataTableIds(['other'], [])).toEqual(['other'])
  })
})
