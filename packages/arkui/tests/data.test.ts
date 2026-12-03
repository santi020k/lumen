import { describe, expect, test as it, test } from 'vitest'
import { LumenCascaderModel } from '../src/main/ets/components/Cascader'
import { type LumenKanbanColumnData, LumenKanbanModel } from '../src/main/ets/components/Kanban'
import {
  insertLumenMention,
  isLumenMentionsSelectionValid,
  LumenMentionsDraft,
  resolveLumenMentionQuery
} from '../src/main/ets/components/Mentions'
import {
  getLumenTableCell,
  type LumenTableCell,
  type LumenTableRow,
  nextLumenTableSort,
  sortLumenTableRows,
  toggleLumenTableVisibleRows,
  validateLumenTable
} from '../src/main/ets/components/Table'
import { moveLumenTransferItems, toggleLumenTransferItem } from '../src/main/ets/components/Transfer'
import { LumenTreeModel, type LumenTreeNode } from '../src/main/ets/components/Tree'
import { LumenTreeGridModel, lumenTreeGridCell } from '../src/main/ets/components/TreeGrid'
import { LumenTreeSelectModel } from '../src/main/ets/components/TreeSelect'

const nodes: LumenTreeNode[] = [
  { id: 'root', label: 'Root' },
  { id: 'leaf', label: 'Leaf', parentId: 'root' },
  { id: 'disabled', label: 'Disabled', disabled: true },
  { id: 'hidden', label: 'Hidden', parentId: 'disabled' }
]

describe('native hierarchical data', () => {
  it('rejects ambiguous graphs without recursing', () => {
    for (const input of [
      [
        { id: 'a', label: 'A', parentId: 'b' },
        { id: 'b', label: 'B', parentId: 'a' }
      ],
      [{ id: 'a', label: 'A', parentId: 'missing' }],
      [
        { id: 'a', label: 'A' },
        { id: 'a', label: 'B' }
      ]
    ]) {
      const model = new LumenTreeModel(input)
      expect(model.valid).toBe(false)
      expect(model.visibleRows(new Set(['a', 'b']))).toEqual([])
    }
    const deep = Array.from(
      { length: 10000 },
      (_, i): LumenTreeNode => ({ id: `${i}`, label: `${i}`, parentId: i === 0 ? null : `${i - 1}` })
    )
    const model = new LumenTreeModel(deep)
    expect(model.path('9999')).toHaveLength(10000)
    expect(model.visibleRows(new Set(deep.map(node => node.id)))).toHaveLength(10000)
  })
  it('retains hidden IDs and inherited disabled state', () => {
    const model = new LumenTreeModel(nodes)
    expect(model.visibleRows(new Set(['root'])).map(row => row.node.id)).toEqual(['root', 'leaf', 'disabled'])
    expect(model.isDisabled('hidden')).toBe(true)
    expect([...model.togglingSelection('leaf', new Set(['unknown']))]).toEqual(['unknown', 'leaf'])
    expect([...model.togglingSelection('hidden', new Set(['unknown']))]).toEqual(['unknown'])
    expect([...model.togglingExpansion('disabled', new Set(['unknown']))]).toEqual(['unknown'])
  })
  it('cascader selects leaves while tree select permits enabled parents', () => {
    const cascader = new LumenCascaderModel(nodes)
    expect(cascader.canSelect('root')).toBe(false)
    expect(cascader.selecting('leaf', ['unknown'])).toEqual(['root', 'leaf'])
    expect(cascader.isPathValid(['leaf'])).toBe(false)
    expect(cascader.selecting('hidden', ['unknown'])).toEqual(['unknown'])
    const select = new LumenTreeSelectModel(nodes)
    expect(select.canSelect('root')).toBe(true)
    expect(select.selectionLabel('unknown', 'Choose', 'Unavailable')).toBe('Unavailable')
  })
  it('tree grids join safe cells and preserve unknown expansion IDs', () => {
    const model = new LumenTreeGridModel(
      [{ key: 'status', label: 'Status' }],
      nodes.map(node => ({ node, cells: { status: { text: 'Ready' } } }))
    )
    expect(model.valid).toBe(true)
    expect(model.visibleRows(new Set(['root'])).map(row => row.record.node.id)).toEqual(['root', 'leaf', 'disabled'])
    expect([...model.togglingExpansion('root', new Set(['unknown']))]).toEqual(['unknown', 'root'])
  })
})

describe('native table', () => {
  it('reads only own cells, including non-enumerable entries', () => {
    const cells: Record<string, LumenTableCell> = { own: { text: 'Own' } }
    const hidden: LumenTableCell = { text: 'Hidden' }
    Object.setPrototypeOf(cells, { inherited: { text: 'Inherited' } })
    Object.defineProperty(cells, 'hidden', { value: hidden, enumerable: false })
    const row: LumenTableRow = { id: 'row', label: 'Row', cells }
    const record = { node: { id: 'row', label: 'Row' }, cells }

    expect(getLumenTableCell(row, 'own')).toEqual({ text: 'Own' })
    expect(lumenTreeGridCell(record, 'own')).toEqual({ text: 'Own' })
    expect(getLumenTableCell(row, 'hidden')).toBe(hidden)
    expect(lumenTreeGridCell(record, 'hidden')).toBe(hidden)
    expect(getLumenTableCell(row, 'inherited')).toBeUndefined()
    expect(lumenTreeGridCell(record, 'inherited')).toBeUndefined()
    expect(getLumenTableCell(row, 'missing')).toBeUndefined()
    expect(lumenTreeGridCell(record, 'missing')).toBeUndefined()
  })
  it('rejects inherited cell text in a tree grid', () => {
    class InheritedText {
      private readonly value: string
      constructor(value: string) {
        this.value = value
      }
      get text(): string {
        return this.value
      }
    }
    const model = new LumenTreeGridModel(
      [{ key: 'name', label: 'Name' }],
      [{ node: { id: 'row', label: 'Row' }, cells: { name: new InheritedText('Inherited') } }]
    )

    expect(model.valid).toBe(false)
  })
  const columns = [{ key: 'count', label: 'Count', sortable: true }]
  const rows: LumenTableRow[] = [
    { id: 'first', label: 'First', cells: { count: { text: '10', sortValue: 10 } } },
    { id: 'missing', label: 'Missing', cells: {}, disabled: true },
    { id: 'last', label: 'Last', cells: { count: { text: '2', sortValue: 2 } } }
  ]
  it('stable sorting puts missing values last and manual sorting preserves order', () => {
    expect(
      sortLumenTableRows(rows, columns, { key: 'count', direction: 'ascending' }, 'client').map(row => row.id)
    ).toEqual(['last', 'first', 'missing'])
    expect(
      sortLumenTableRows(rows, columns, { key: 'count', direction: 'descending' }, 'client').map(row => row.id)
    ).toEqual(['first', 'last', 'missing'])
    expect(sortLumenTableRows(rows, columns, { key: 'count', direction: 'ascending' }, 'manual')).toBe(rows)
    expect(nextLumenTableSort({ key: 'count', direction: 'descending' }, 'count')).toBeNull()
  })
  it('select all retains hidden selections and ignores disabled records', () => {
    expect([...toggleLumenTableVisibleRows(new Set(['unknown']), rows)]).toEqual(['unknown', 'first', 'last'])
    expect([...toggleLumenTableVisibleRows(new Set(['unknown', 'first', 'last']), rows)]).toEqual(['unknown'])
    expect(validateLumenTable(columns, rows.concat(rows))).toBe(false)
  })
})

test('native action datasets reject whitespace-only names', () => {
  expect(new LumenTreeModel([{ id: 'blank', label: ' ' }]).valid).toBe(false)
  expect(validateLumenTable([{ key: 'key', label: ' ' }], [])).toBe(false)
  expect(
    moveLumenTransferItems([{ id: 'blank', label: ' ' }], { selectedIds: [], checkedIds: ['blank'] }, 'target')
  ).toBeNull()
  expect(new LumenKanbanModel([{ id: 'column', label: 'Column', cards: [{ id: 'blank', label: ' ' }] }]).valid).toBe(
    false
  )
})

describe('native transfer and board', () => {
  it('transfer moves only eligible checked items atomically', () => {
    const items = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B', disabled: true }
    ]
    const value = { selectedIds: ['unknown'], checkedIds: ['a', 'b', 'hidden'] }
    expect(moveLumenTransferItems(items, value, 'target')).toEqual({
      selectedIds: ['unknown', 'a'],
      checkedIds: ['b', 'hidden']
    })
    expect(toggleLumenTransferItem(items, value, 'b', false)).toBeNull()
    expect(moveLumenTransferItems(items, value, 'source')).toBeNull()
    expect(value.checkedIds).toEqual(['a', 'b', 'hidden'])
  })
  it('kanban moves preserve metadata and reject capacity, disabled and stale IDs', () => {
    const columns: LumenKanbanColumnData[] = [
      {
        id: 'todo',
        label: 'To do',
        cards: [
          { id: 'a', label: 'A', meta: 'Due today' },
          { id: 'b', label: 'B' }
        ]
      },
      { id: 'done', label: 'Done', cards: [], capacity: 1 }
    ]
    const model = new LumenKanbanModel(columns)
    const moved = model.moving('a', 'done', 0)
    expect(moved?.[1]?.cards[0]?.meta).toBe('Due today')
    expect(new LumenKanbanModel(moved ?? []).moving('b', 'done', 1)).toBeNull()
    expect(model.moving('unknown', 'done', 0)).toBeNull()
    expect(model.moving('a', 'todo', 0)).toBeNull()
    expect(model.moveDetail('a', 'todo', 0)).toBeNull()
    expect(model.moveDetail('a', 'done', 0)).toMatchObject({
      fromColumnId: 'todo',
      toColumnId: 'done',
      fromIndex: 0,
      toIndex: 0,
      card: { id: 'a' }
    })
    expect(model.moveDetail('a', 'todo', 1)).toMatchObject({
      fromColumnId: 'todo',
      toColumnId: 'todo',
      fromIndex: 0,
      toIndex: 1
    })
    expect(model.moving('a', 'done', -1)).toBeNull()
    expect(columns[0]?.cards).toHaveLength(2)
  })
})

describe('native mentions', () => {
  it('native selection after deletion cannot restore the old controlled text', () => {
    const host = { text: 'Hello @ana', selection: { start: 10, end: 10 } }
    const draft = new LumenMentionsDraft(host)
    expect(draft.edit('Hello @a', 8)?.text).toBe('Hello @a')
    expect(draft.select(8, 8)).toEqual({ text: 'Hello @a', selection: { start: 8, end: 8 } })
    expect(host.text).toBe('Hello @ana')
    draft.acceptHost({ text: 'Reset', selection: { start: 0, end: 0 } })
    expect(draft.select(2, 2)?.text).toBe('Reset')
  })
  it('uses caret tokens and preserves following Unicode text', () => {
    const value = { text: 'Hi @an 👋', selection: { start: 6, end: 6 } }
    expect(resolveLumenMentionQuery(value)?.query).toBe('an')
    expect(insertLumenMention(value, { id: 'ana', label: 'Ana', value: 'ana' })).toEqual({
      text: 'Hi @ana  👋',
      selection: { start: 8, end: 8 }
    })
    expect(insertLumenMention(value, { id: 'ana', label: 'Ana', value: 'ana', disabled: true })).toBeNull()
    expect(resolveLumenMentionQuery({ text: 'a@an', selection: { start: 4, end: 4 } })).toBeNull()
  })
  it('rejects surrogate splits, stale queries and adversarial trigger strings', () => {
    expect(isLumenMentionsSelectionValid({ text: '👋', selection: { start: 1, end: 1 } })).toBe(false)
    expect(
      resolveLumenMentionQuery({ text: `@${'a'.repeat(100000)}`, selection: { start: 100001, end: 100001 } })?.query
    ).toHaveLength(100000)
    expect(resolveLumenMentionQuery({ text: '@a', selection: { start: 2, end: 2 } }, '@'.repeat(100000))).toBeNull()
    expect(
      insertLumenMention({ text: '@b', selection: { start: 2, end: 2 } }, { id: 'a', label: 'Ana', value: 'ana' })
    ).toBeNull()
  })
})
