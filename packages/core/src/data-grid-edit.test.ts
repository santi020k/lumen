import { describe, expect, test as it } from 'vitest'

import {
  applyLumenGridChanges,
  copyLumenGridRange,
  createLumenGridHistory,
  getLumenGridRowId,
  type LumenGridColumn,
  parseLumenGridCell,
  parseLumenGridClipboard,
  planLumenGridEdit,
  planLumenGridPaste,
  recordLumenGridTransaction,
  redoLumenGridHistory,
  serializeLumenGridClipboard,
  undoLumenGridHistory
} from './data-grid-edit.js'

interface Product {
  [key: string]: unknown
  id: string
  name: string
  price: string
  qty: number | string
  sku: string
}

const columns: LumenGridColumn<Product>[] = [
  { key: 'name', required: true },
  { key: 'price', type: 'currency', currency: 'USD', locale: 'en-US' },
  { key: 'sku', readOnly: true },
  { key: 'qty', type: 'integer', min: '0' }
]

const products: Product[] = [
  { id: 'r1', name: 'Lamp', price: '1.00', sku: 'S1', qty: '1' },
  { id: 'r2', name: 'Desk', price: '2.00', sku: 'S2', qty: 2 },
  { id: 'r3', name: 'Chair', price: '3.00', sku: 'S3', qty: '3' }
]

describe('grid clipboard', () => {
  it('parses spreadsheet quoting, CRLF and a trailing line break', () => {
    expect(parseLumenGridClipboard('a\tb\r\n"c\td"\t"e ""q"""\n')).toEqual({
      cells: [
        ['a', 'b'],
        ['c\td', 'e "q"']
      ],
      truncated: false
    })
    expect(parseLumenGridClipboard('"multi\nline"\tx').cells).toEqual([['multi\nline', 'x']])
    expect(parseLumenGridClipboard('a\n\nb').cells).toEqual([['a'], [''], ['b']])
    expect(parseLumenGridClipboard('').cells).toEqual([])
  })

  it('keeps a lone empty cell and trailing blank rows when pasting serialized text', () => {
    for (const cells of [[['']], [['A'], ['']], [[''], [''], ['']]]) {
      expect(parseLumenGridClipboard(serializeLumenGridClipboard(cells)).cells).toEqual(cells)
    }
  })

  it('reads an unterminated quote literally', () => {
    expect(parseLumenGridClipboard('"open\tx').cells).toEqual([['"open', 'x']])
    expect(parseLumenGridClipboard('5" screen').cells).toEqual([['5" screen']])
  })

  it('enforces row, column and length limits', () => {
    expect(parseLumenGridClipboard('a\nb\nc', { maxRows: 2 })).toEqual({ cells: [['a'], ['b']], truncated: true })
    expect(parseLumenGridClipboard('a\tb\tc', { maxColumns: 2 })).toEqual({ cells: [['a', 'b']], truncated: true })
    expect(parseLumenGridClipboard('abcdef', { maxLength: 3 })).toEqual({ cells: [], truncated: true })
  })

  it('falls back to the defaults for invalid limits and caps huge ones', () => {
    const tall = Array.from({ length: 2001 }, () => 'x').join('\n')

    for (const maxRows of [Number.NaN, 0, -1, 1.5, Number.POSITIVE_INFINITY]) {
      expect(parseLumenGridClipboard(tall, { maxRows })).toMatchObject({ truncated: true })
      expect(parseLumenGridClipboard(tall, { maxRows }).cells).toHaveLength(2000)
    }

    expect(parseLumenGridClipboard('abc', { maxLength: Number.NaN }).cells).toEqual([['abc']])
    expect(parseLumenGridClipboard('a\tb', { maxColumns: Number.MAX_SAFE_INTEGER }).cells).toEqual([['a', 'b']])
  })

  it('stays linear for adversarial quotes', () => {
    const text = '"'.repeat(100001)
    const started = performance.now()
    const { cells } = parseLumenGridClipboard(text)

    expect(cells[0]?.[0]).toHaveLength(100001)
    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('serializes cells that paste back unchanged', () => {
    const cells = [
      ['a\tb', 'x"y'],
      ['line\nbreak', '']
    ]

    expect(parseLumenGridClipboard(serializeLumenGridClipboard(cells)).cells).toEqual(cells)
  })
})

describe('grid cell parsing', () => {
  it('keeps decimals exact and reports precision separately from invalid text', () => {
    expect(parseLumenGridCell('1,234.56789012345678901', { key: 'n', type: 'decimal' })).toEqual({
      ok: true,
      value: '1234.56789012345678901'
    })
    expect(parseLumenGridCell('1.234', { key: 'n', type: 'decimal', fractionDigits: 2 })).toMatchObject({
      code: 'precision'
    })
    expect(parseLumenGridCell('abc', { key: 'n', type: 'decimal' })).toMatchObject({ code: 'invalid' })
    expect(parseLumenGridCell('1e3', { key: 'n', type: 'decimal' })).toMatchObject({ code: 'invalid' })
  })

  it('checks signs and inclusive bounds exactly', () => {
    const column: LumenGridColumn = { key: 'n', type: 'decimal', min: '0.10', max: '100' }

    expect(parseLumenGridCell('-5', column)).toMatchObject({ code: 'rangeUnderflow' })
    expect(parseLumenGridCell('0.09', column)).toMatchObject({ code: 'rangeUnderflow' })
    expect(parseLumenGridCell('100.000001', column)).toMatchObject({ code: 'rangeOverflow' })
    expect(parseLumenGridCell('100', column)).toEqual({ ok: true, value: '100' })
    expect(parseLumenGridCell('-5', { key: 'n', type: 'decimal', allowNegative: true })).toEqual({
      ok: true,
      value: '-5'
    })
  })

  it('parses integers without dropping fractions', () => {
    expect(parseLumenGridCell('1,000', { key: 'n', type: 'integer' })).toEqual({ ok: true, value: '1000' })
    expect(parseLumenGridCell('1.5', { key: 'n', type: 'integer' })).toMatchObject({ code: 'precision' })
  })

  it('parses localized and canonical currency text', () => {
    const euro: LumenGridColumn = { key: 'p', type: 'currency', currency: 'EUR', locale: 'de-DE' }

    expect(parseLumenGridCell('1.234,56 €', euro)).toEqual({ ok: true, value: '1234.56' })
    expect(parseLumenGridCell('€ 5', euro)).toEqual({ ok: true, value: '5.00' })
    expect(parseLumenGridCell('1234.5', euro)).toEqual({ ok: true, value: '1234.50' })
    expect(parseLumenGridCell('12,345 €', euro)).toMatchObject({ code: 'precision' })
    expect(parseLumenGridCell('5', { key: 'p', type: 'currency' })).toMatchObject({ code: 'invalid' })
  })

  it('reuses number format metadata across a 2,000 by 10 currency and decimal paste', () => {
    const original = Intl.NumberFormat
    let constructed = 0

    // Count constructions without changing what the formatter returns.
    Object.defineProperty(Intl, 'NumberFormat', {
      configurable: true,
      writable: true,
      value: new Proxy(original, {
        construct: (target, args: ConstructorParameters<typeof Intl.NumberFormat>) => {
          constructed += 1

          return new target(...args)
        }
      })
    })

    const currencyColumn: LumenGridColumn = { key: 'c', type: 'currency', currency: 'USD', locale: 'en-US' }
    const decimalColumn: LumenGridColumn = { key: 'd', type: 'decimal', locale: 'en-US', fractionDigits: 2 }

    try {
      let accepted = 0

      for (let row = 0; row < 2000; row += 1) {
        for (let cell = 0; cell < 10; cell += 1) {
          const result =
            cell % 2 === 0
              ? parseLumenGridCell(`$1,${String(row % 1000).padStart(3, '0')}.5`, currencyColumn)
              : parseLumenGridCell(`${row}.25`, decimalColumn)

          if (result.ok) accepted += 1
        }
      }

      expect(accepted).toBe(20_000)
      // Bounded by locale and currency metadata, not by the 20,000 cells.
      expect(constructed).toBeLessThan(50)
      expect(parseLumenGridCell('$1,234.5', currencyColumn)).toEqual({ ok: true, value: '1234.50' })
      expect(parseLumenGridCell('-$7', currencyColumn)).toEqual({ ok: false, code: 'rangeUnderflow' })
      expect(parseLumenGridCell('1,234.567', decimalColumn)).toMatchObject({ code: 'precision' })
    } finally {
      Object.defineProperty(Intl, 'NumberFormat', { configurable: true, writable: true, value: original })
    }
  })

  it('handles empty, text, enum, boolean, date and custom rules', () => {
    expect(parseLumenGridCell('', { key: 't', required: true })).toMatchObject({ code: 'required' })
    expect(parseLumenGridCell('  ', { key: 'n', type: 'decimal' })).toEqual({ ok: true, value: null })
    expect(parseLumenGridCell('abcd', { key: 't', maxLength: 3 })).toMatchObject({ code: 'tooLong' })
    expect(parseLumenGridCell('👍👍👍', { key: 't', maxLength: 3 })).toEqual({ ok: true, value: '👍👍👍' })
    expect(parseLumenGridCell('lost', { key: 's', type: 'enum', options: ['open'] })).toMatchObject({
      code: 'notAnOption'
    })
    expect(parseLumenGridCell('Yes', { key: 'b', type: 'boolean' })).toEqual({ ok: true, value: true })
    expect(parseLumenGridCell('maybe', { key: 'b', type: 'boolean' })).toMatchObject({ code: 'invalid' })
    expect(parseLumenGridCell('2026-02-30', { key: 'd', type: 'date' })).toMatchObject({ code: 'invalid' })
    expect(parseLumenGridCell('2026-01-01', { key: 'd', type: 'date', min: '2026-06-01' })).toMatchObject({
      code: 'rangeUnderflow'
    })

    const custom: LumenGridColumn<Product> = {
      key: 'name',
      validate: (value, row) => (value === row.sku ? 'Name must differ from SKU.' : undefined)
    }

    expect(parseLumenGridCell('S1', custom, products[0])).toEqual({
      ok: false,
      code: 'custom',
      message: 'Name must differ from SKU.'
    })
  })
})

describe('grid paste plans', () => {
  it('validates each target cell and skips read-only and out-of-range cells', () => {
    const plan = planLumenGridPaste({
      columns,
      rows: products.slice(0, 2),
      anchor: { rowIndex: 0, columnKey: 'price' },
      data: '1.00\tX\t5\n$3.5\tY\tabc\n9\t\t1'
    })

    expect(plan.changes).toEqual([
      { columnKey: 'qty', next: '5', previous: '1', rowId: 'r1', rowIndex: 0 },
      { columnKey: 'price', next: '3.50', previous: '2.00', rowId: 'r2', rowIndex: 1 }
    ])
    expect(plan.errors).toEqual([{ code: 'invalid', columnKey: 'qty', rowIndex: 1, text: 'abc' }])
    expect(plan.skipped.map(issue => issue.code)).toEqual([
      'readOnly',
      'readOnly',
      'outOfRange',
      'outOfRange',
      'outOfRange'
    ])
    expect(plan.truncated).toBe(false)
  })

  it('repeats clipboard cells to fill an exact multiple of the selection', () => {
    const filled = planLumenGridPaste({
      columns,
      rows: products,
      anchor: { rowIndex: 0, columnKey: 'name' },
      data: 'Stool',
      selection: { rowCount: 3, columnCount: 1 }
    })

    expect(filled.changes.map(change => [change.rowId, change.next])).toEqual([
      ['r1', 'Stool'],
      ['r2', 'Stool'],
      ['r3', 'Stool']
    ])

    const partial = planLumenGridPaste({
      columns,
      rows: products,
      anchor: { rowIndex: 0, columnKey: 'name' },
      data: 'A\nB',
      selection: { rowCount: 3, columnCount: 1 }
    })

    expect(partial.changes).toHaveLength(2)
  })

  describe('tiling ragged clipboard rows', () => {
    const textColumns: LumenGridColumn[] = [{ key: 'a' }, { key: 'b' }, { key: 'c' }, { key: 'd' }]
    const blankRow = (id: string) => ({ id, a: 'old', b: 'old', c: 'old', d: 'old' })
    const grid = Array.from({ length: 4 }, (_, index) => blankRow(`r${index + 1}`))

    const tile = (data: string | string[][], rowCount: number, columnCount: number) => {
      const plan = planLumenGridPaste({
        columns: textColumns,
        rows: grid,
        anchor: { rowIndex: 0, columnKey: 'a' },
        data,
        selection: { rowCount, columnCount }
      })

      const block = Array.from({ length: rowCount }, () => Array.from({ length: columnCount }, () => '-'))

      for (const change of plan.changes) {
        const row = block[change.rowIndex]

        if (row) row[textColumns.findIndex(column => column.key === change.columnKey)] = String(change.next)
      }

      return { block, plan }
    }

    it('repeats on the widest row and keeps missing cells as holes', () => {
      const { block, plan } = tile('A\tB\nC', 2, 4)

      expect(block).toEqual([
        ['A', 'B', 'A', 'B'],
        ['C', '-', 'C', '-']
      ])
      expect(plan).toMatchObject({ errors: [], skipped: [], truncated: false })
      expect(tile([['A', 'B'], ['C']], 2, 4).block).toEqual(block)
    })

    it('fits an exact block once and repeats rows and columns together', () => {
      expect(tile('A\tB\nC', 2, 2).block).toEqual([
        ['A', 'B'],
        ['C', '-']
      ])
      expect(tile('A\tB\nC', 4, 4).block).toEqual([
        ['A', 'B', 'A', 'B'],
        ['C', '-', 'C', '-'],
        ['A', 'B', 'A', 'B'],
        ['C', '-', 'C', '-']
      ])
      expect(tile('A\nB\tC', 4, 2).block).toEqual([
        ['A', '-'],
        ['B', 'C'],
        ['A', '-'],
        ['B', 'C']
      ])
    })

    it('clears explicit blanks but leaves holes untouched', () => {
      const { block } = tile('A\t\nC', 2, 4)

      expect(block).toEqual([
        ['A', 'null', 'A', 'null'],
        ['C', '-', 'C', '-']
      ])
    })

    it('keeps sparse parsed cells as holes when tiling', () => {
      const sparse = new Array<string>(2)

      sparse[1] = 'B'

      expect(tile([sparse, ['C']], 2, 4).block).toEqual([
        ['-', 'B', '-', 'B'],
        ['C', '-', 'C', '-']
      ])
    })
  })

  it('bounds huge and malformed selections instead of tiling them', () => {
    const paste = (selection: { columnCount: number; rowCount: number }) =>
      planLumenGridPaste({
        columns,
        rows: products,
        anchor: { rowIndex: 0, columnKey: 'name' },
        data: 'Stool',
        selection
      })

    const started = performance.now()

    for (const selection of [
      { rowCount: Number.MAX_SAFE_INTEGER, columnCount: 1 },
      { rowCount: 1e9, columnCount: 0 },
      { rowCount: 2001, columnCount: 1 },
      { rowCount: 1, columnCount: 201 },
      { rowCount: 200, columnCount: 200 }
    ]) {
      const plan = paste(selection)

      expect(plan.changes).toHaveLength(1)
      expect(plan.skipped).toHaveLength(0)
    }

    expect(performance.now() - started).toBeLessThan(1000)
    expect(paste({ rowCount: 2001, columnCount: 1 }).truncated).toBe(true)

    for (const selection of [
      { rowCount: -3, columnCount: 1 },
      { rowCount: Number.NaN, columnCount: 1 },
      { rowCount: 1.5, columnCount: 1 },
      { rowCount: 3, columnCount: Number.POSITIVE_INFINITY }
    ]) {
      expect(paste(selection)).toMatchObject({ changes: [{ next: 'Stool', rowId: 'r1' }], truncated: false })
    }

    expect(
      planLumenGridPaste({
        columns,
        rows: products,
        anchor: { rowIndex: 0, columnKey: 'name' },
        data: 'Stool',
        selection: { rowCount: 3, columnCount: 1 },
        limits: { maxRows: 2 }
      }).truncated
    ).toBe(true)
  })

  it('applies the clipboard limits to already parsed cells', () => {
    const base = { columns, rows: products, anchor: { rowIndex: 0, columnKey: 'name' } }
    const started = performance.now()
    const sparse = planLumenGridPaste({ ...base, data: new Array<string[]>(1e8) })

    expect(sparse).toMatchObject({ changes: [], truncated: true })
    expect(performance.now() - started).toBeLessThan(1000)

    const wide = planLumenGridPaste({
      ...base,
      data: [Array.from({ length: 5 }, () => 'A')],
      limits: { maxColumns: 2 }
    })

    expect(wide.truncated).toBe(true)
    expect(wide.skipped).toEqual([])
    expect(wide.errors).toHaveLength(1)

    const tall = planLumenGridPaste({
      ...base,
      data: [['A'], ['B'], ['C']],
      limits: { maxCells: 2, maxRows: Number.NaN }
    })

    expect(tall.truncated).toBe(true)
    expect(tall.changes.map(change => change.next)).toEqual(['A', 'B'])

    expect(planLumenGridPaste({ ...base, data: [['abcdef']], limits: { maxLength: 3 } })).toMatchObject({
      changes: [],
      truncated: true
    })

    const holey = new Array<string>(2)

    holey[1] = 'Desk'

    const plan = planLumenGridPaste({ ...base, data: [holey] })

    expect(plan.changes).toEqual([])
    expect(plan.errors).toEqual([{ code: 'invalid', columnKey: 'price', rowIndex: 0, text: 'Desk' }])
  })

  it('rejects an unknown anchor and keeps typed tabs as text', () => {
    expect(
      planLumenGridPaste({ columns, rows: products, anchor: { rowIndex: 0, columnKey: 'missing' }, data: 'x' }).skipped
    ).toEqual([{ code: 'outOfRange', rowIndex: 0, text: '' }])

    expect(
      planLumenGridEdit({ columns, rows: products, address: { rowIndex: 0, columnKey: 'name' }, text: 'a\tb' })
        .changes[0]?.next
    ).toBe('a\tb')
  })
})

describe('grid changes and history', () => {
  const plan = planLumenGridPaste({
    columns,
    rows: products,
    anchor: { rowIndex: 0, columnKey: 'qty' },
    data: '5\n6'
  })

  it('rejects duplicate IDs, including collisions with an index fallback', () => {
    const rows = [{ id: '1', name: 'One' }, { name: 'Two' }, { id: 1, name: 'Three' }, { id: 'ok', name: 'Four' }]
    const paste = planLumenGridPaste({
      rows,
      columns: [{ key: 'name' }],
      anchor: { rowIndex: 0, columnKey: 'name' },
      data: 'a\nb\nc\nd'
    })
    expect(paste.errors.map(issue => issue.code)).toEqual(Array.from({ length: 3 }, () => 'ambiguousRowId'))
    expect(paste.changes.map(change => change.rowId)).toEqual(['ok'])
  })

  it('leaves ambiguous rows untouched when ids collide after planning, including undo and redo', () => {
    const duplicates = [...products, ...products]
    expect(applyLumenGridChanges(duplicates, plan.changes)).toEqual(duplicates)
    const applied = applyLumenGridChanges(products, plan.changes)
    const history = recordLumenGridTransaction(createLumenGridHistory(), { changes: plan.changes })
    const undone = undoLumenGridHistory(history, [...applied, ...applied])
    expect(undone.rows).toEqual([...applied, ...applied])
    expect(undone.conflicts).toHaveLength(2)
    const redone = redoLumenGridHistory(undoLumenGridHistory(history, applied).history, duplicates)
    expect(redone.rows).toEqual(duplicates)
    expect(redone.conflicts).toEqual(plan.changes)
  })

  it('rejects values that would change a row id, so undo still finds the row', () => {
    const rows = [
      { id: 'a', title: 'Alpha' },
      { id: 'b', title: 'Beta' }
    ]
    const paste = planLumenGridPaste({
      rows,
      columns: [{ key: 'id' }, { key: 'title' }],
      anchor: { rowIndex: 0, columnKey: 'id' },
      data: 'z\tZulu\nb\tBravo'
    })
    expect(paste.errors).toEqual([{ code: 'rowIdChange', columnKey: 'id', rowIndex: 0, text: 'z' }])
    expect(paste.changes.map(change => [change.rowId, change.columnKey, change.next])).toEqual([
      ['a', 'title', 'Zulu'],
      ['b', 'title', 'Bravo']
    ])

    const applied = applyLumenGridChanges(rows, paste.changes)
    const history = recordLumenGridTransaction(createLumenGridHistory(), { changes: paste.changes })
    const undone = undoLumenGridHistory(history, applied)
    expect(undone.conflicts).toEqual([])
    expect(undone.rows).toEqual(rows)
  })

  it('checks custom row ids, including ids that depend on several cells', () => {
    const rows = [{ code: 'x', title: 'One', flagA: 'off', flagB: 'off' }]
    const byCode = (row: (typeof rows)[number]) => row.code
    const edit = planLumenGridEdit({
      rows,
      columns: [{ key: 'code' }],
      address: { rowIndex: 0, columnKey: 'code' },
      text: 'y',
      getRowId: byCode
    })
    expect(edit.changes).toEqual([])
    expect(edit.errors).toMatchObject([{ code: 'rowIdChange', columnKey: 'code' }])

    // Each flag alone keeps the id, but both together change it, so the second is rejected.
    const locked = (row: (typeof rows)[number]) => (row.flagA === 'on' && row.flagB === 'on' ? 'locked' : row.code)
    const paste = planLumenGridPaste({
      rows,
      columns: [{ key: 'title' }, { key: 'flagA' }, { key: 'flagB' }],
      anchor: { rowIndex: 0, columnKey: 'title' },
      data: 'Two\ton\ton',
      getRowId: locked
    })
    expect(paste.changes.map(change => change.columnKey)).toEqual(['title', 'flagA'])
    expect(paste.errors).toMatchObject([{ code: 'rowIdChange', columnKey: 'flagB' }])
  })

  it('refuses hand-built changes that rename a row in apply, undo and redo', () => {
    const rows = [
      { id: 'a', title: 'Alpha' },
      { id: 'b', title: 'Beta' }
    ]
    const swap = [
      { columnKey: 'id', next: 'b', previous: 'a', rowId: 'a', rowIndex: 0 },
      { columnKey: 'id', next: 'a', previous: 'b', rowId: 'b', rowIndex: 1 },
      { columnKey: 'title', next: 'Alpha 2', previous: 'Alpha', rowId: 'a', rowIndex: 0 }
    ]
    const applied = applyLumenGridChanges(rows, swap)
    expect(applied).toEqual([{ id: 'a', title: 'Alpha 2' }, rows[1]])

    const renamed = { columnKey: 'id', next: 'a', previous: 'old', rowId: 'a', rowIndex: 0 }
    const undone = undoLumenGridHistory(
      recordLumenGridTransaction(createLumenGridHistory(), { changes: [renamed] }),
      rows
    )
    expect(undone.rows).toEqual(rows)
    expect(undone.conflicts).toEqual([renamed])

    const rename = { columnKey: 'id', next: 'c', previous: 'a', rowId: 'a', rowIndex: 0 }
    const redone = redoLumenGridHistory({ future: [{ changes: [rename] }], limit: 10, past: [] }, rows)
    expect(redone.rows).toEqual(rows)
    expect(redone.conflicts).toEqual([rename])
  })

  it('passes cleared cells to the row validator', () => {
    const column: LumenGridColumn<Product> = {
      key: 'qty',
      type: 'integer',
      validate: (value, row) => (value === null && row.id === 'r1' ? 'Keep this quantity.' : undefined)
    }
    const paste = planLumenGridPaste({
      rows: products,
      columns: [column],
      anchor: { rowIndex: 0, columnKey: 'qty' },
      data: [['  '], ['']]
    })
    expect(paste.errors).toMatchObject([{ code: 'custom', message: 'Keep this quantity.' }])
    expect(paste.changes).toMatchObject([{ rowId: 'r2', next: null }])
  })

  it('validates cross-field rules against the complete proposed row in any column order', () => {
    interface Range {
      [key: string]: unknown
      end: string
      id: string
      start: string
    }

    const below = (start: unknown, end: unknown) => Number(end) < Number(start)
    const start: LumenGridColumn<Range> = {
      key: 'start',
      type: 'integer',
      validate: (value, row) => (below(value, row.end) ? 'Start must not follow end.' : undefined)
    }
    const end: LumenGridColumn<Range> = {
      key: 'end',
      type: 'integer',
      validate: (value, row) => (below(row.start, value) ? 'End must not precede start.' : undefined)
    }
    const rows: Range[] = [{ id: 'a', start: '1', end: '5' }]

    for (const order of [
      [start, end],
      [end, start]
    ]) {
      const anchor = { rowIndex: 0, columnKey: order[0]?.key ?? '' }
      const data = order[0] === start ? '10\t7' : '7\t10'
      const rejected = planLumenGridPaste({ rows, columns: order, anchor, data })

      expect(rejected.changes).toEqual([])
      expect(rejected.errors.map(issue => issue.columnKey)).toEqual(order.map(column => column.key))
      expect(rejected.errors.every(issue => issue.code === 'custom')).toBe(true)

      // Moving both bounds together passes even though each value alone would fail against the old row.
      const accepted = planLumenGridPaste({
        rows,
        columns: order,
        anchor,
        data: order[0] === start ? '7\t10' : '10\t7'
      })

      expect(accepted.errors).toEqual([])
      expect(accepted.changes).toHaveLength(2)
    }

    // A single edit still validates against the rest of the current row.
    expect(
      planLumenGridEdit({ rows, columns: [start, end], address: { rowIndex: 0, columnKey: 'end' }, text: '0' }).errors
    ).toMatchObject([{ code: 'custom', columnKey: 'end', message: 'End must not precede start.' }])
  })

  it('keeps pasted keys such as __proto__ as plain data in the proposed row', () => {
    const seen: unknown[] = []
    const column: LumenGridColumn = {
      key: '__proto__',
      validate: (_value, row): undefined => {
        seen.push(Object.getPrototypeOf(row) === Object.prototype, Object.hasOwn(row, '__proto__'))
      }
    }

    planLumenGridPaste({
      rows: [{ id: 'a' }],
      columns: [column],
      anchor: { rowIndex: 0, columnKey: '__proto__' },
      data: 'x'
    })
    expect(seen).toEqual([true, true])
  })

  it('applies changes copy-on-write by row id', () => {
    const next = applyLumenGridChanges(products, plan.changes)

    expect(next[0]?.qty).toBe('5')
    expect(next[1]?.qty).toBe('6')
    expect(next[2]).toBe(products[2])
    expect(products[0]?.qty).toBe('1')

    const reordered = applyLumenGridChanges([...products].reverse(), plan.changes)

    expect(reordered.find(row => row.id === 'r2')?.qty).toBe('6')
  })

  it('undoes and redoes, restoring original value types', () => {
    const applied = applyLumenGridChanges(products, plan.changes)
    const history = recordLumenGridTransaction(createLumenGridHistory(), { label: 'Paste', changes: plan.changes })
    const undone = undoLumenGridHistory(history, applied)

    expect(undone.conflicts).toEqual([])
    expect(undone.rows[0]?.qty).toBe('1')
    expect(undone.rows[1]?.qty).toBe(2)
    expect(undone.transaction?.label).toBe('Paste')
    expect(undone.history.past).toHaveLength(0)

    const redone = redoLumenGridHistory(undone.history, undone.rows)

    expect(redone.rows.map(row => row.qty)).toEqual(['5', '6', '3'])
    expect(redone.history.future).toHaveLength(0)
    expect(redone.history.past).toHaveLength(1)
  })

  it('leaves cells edited since the transaction alone and reports them', () => {
    const applied = applyLumenGridChanges(products, plan.changes)
    const history = recordLumenGridTransaction(createLumenGridHistory(), { changes: plan.changes })
    const edited = applyLumenGridChanges(applied, [
      { columnKey: 'qty', next: '9', previous: '5', rowId: 'r1', rowIndex: 0 }
    ])

    const undone = undoLumenGridHistory(history, edited)

    expect(undone.conflicts.map(change => change.rowId)).toEqual(['r1'])
    expect(undone.rows[0]?.qty).toBe('9')
    expect(undone.rows[1]?.qty).toBe(2)
  })

  it('ignores empty transactions, bounds history and handles empty stacks', () => {
    const empty = createLumenGridHistory()

    expect(recordLumenGridTransaction(empty, { changes: [] })).toBe(empty)

    let bounded = createLumenGridHistory(2)

    for (let index = 0; index < 3; index += 1) bounded = recordLumenGridTransaction(bounded, { changes: plan.changes })

    expect(bounded.past).toHaveLength(2)

    const noop = undoLumenGridHistory(empty, products)

    expect(noop.history).toBe(empty)
    expect(noop.rows).toEqual(products)
    expect(redoLumenGridHistory(empty, products).transaction).toBeUndefined()
  })

  it('uses row ids and falls back to indexes', () => {
    expect(getLumenGridRowId({ id: 7 }, 0)).toBe('7')
    expect(getLumenGridRowId({ name: 'x' }, 3)).toBe('3')
  })
})

describe('grid copy', () => {
  it('copies localized amounts that paste back to the exact value', () => {
    const column: LumenGridColumn = { key: 'n', type: 'decimal', locale: 'de-DE' }
    const text = copyLumenGridRange({
      columns: [column],
      rows: [{ n: '1234.5' }],
      anchor: { rowIndex: 0, columnKey: 'n' },
      rowCount: 1,
      columnCount: 1
    })

    expect(text).toBe('1.234,5')
    expect(parseLumenGridCell(text, column)).toEqual({ ok: true, value: '1234.5' })
  })

  it('copies a block with currency, booleans and empty cells', () => {
    const text = copyLumenGridRange({
      columns: [
        { key: 'price', type: 'currency', currency: 'USD' },
        { key: 'active', type: 'boolean' },
        { key: 'note' }
      ],
      rows: [
        { price: '1234.50', active: true, note: null },
        { price: '9007199254740993.01', active: false, note: 'tab\there' }
      ],
      anchor: { rowIndex: 0, columnKey: 'price' },
      rowCount: 5,
      columnCount: 3
    })

    expect(text).toBe('$1,234.50\ttrue\t\n$9,007,199,254,740,993.01\tfalse\t"tab\there"')
  })
})
