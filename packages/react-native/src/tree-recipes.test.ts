import { describe, expect, test as it, test } from 'vitest'

import { LumenTreeModel, type LumenTreeNode } from './tree-recipes.js'

describe('tree hierarchy', () => {
  it('rejects duplicate, dangling, empty and cyclic identities', () => {
    for (const nodes of [
      [{ id: '', label: '' }],
      [
        { id: 'a', label: '' },
        { id: 'a', label: '' }
      ],
      [{ id: 'a', label: '', parentId: 'missing' }],
      [
        { id: 'a', label: '', parentId: 'b' },
        { id: 'b', label: '', parentId: 'a' }
      ]
    ]) {
      const model = new LumenTreeModel(nodes)

      expect(model.valid).toBe(false)
      expect(model.visibleRows(new Set())).toEqual([])
      expect(model.path('a')).toEqual([])
    }
  })
  it('preserves graph order and unknown selected IDs, propagating disabled ancestors', () => {
    const model = new LumenTreeModel([
      { id: 'r', label: 'Root' },
      { id: 'c', parentId: 'r', label: 'Child' },
      { id: 'd', label: 'Disabled', disabled: true },
      { id: 'x', parentId: 'd', label: 'Blocked' }
    ])

    expect(model.visibleRows(new Set(['r'])).map(row => [row.node.id, row.depth])).toEqual([
      ['r', 0],
      ['c', 1],
      ['d', 0]
    ])
    expect(model.path('c').map(node => node.id)).toEqual(['r', 'c'])
    expect([...model.togglingSelection('c', new Set(['missing', 'r']))]).toEqual(['missing', 'r', 'c'])
    expect([...model.togglingSelection('x', new Set(['missing']))]).toEqual(['missing'])
    expect([...model.togglingExpansion('d', new Set())]).toEqual([])
  })
  it('bounds traversal when caller-owned nodes change after validation', () => {
    const child = { id: 'child', label: 'Child', parentId: 'root' }
    const model = new LumenTreeModel([{ id: 'root', label: 'Root' }, child])

    expect(model.valid).toBe(true)
    // Fail deterministically if a regression follows a cycle forever.
    const change = (key: 'id' | 'parentId', value: string): void => {
      let reads = 0

      Object.defineProperty(child, key, {
        get() {
          if (++reads > 12) throw new Error('Repeated tree traversal')

          return value
        }
      })
    }

    change('parentId', 'child')
    expect(model.path('child')).toEqual([])
    change('id', 'root')
    expect(model.visibleRows(new Set(['root']))).toEqual([])
  })

  it('handles adversarial wide and deep graphs without call-stack or argument limits', () => {
    const wide: LumenTreeNode[] = [{ id: 'r', label: 'Root' }]
    const deep: LumenTreeNode[] = []

    for (let index = 0; index < 150000; index += 1) {
      wide.push({ id: `w${index}`, label: '', parentId: 'r' })
      deep.push({ id: String(index), label: '', parentId: index === 0 ? null : String(index - 1) })
    }

    expect(new LumenTreeModel(wide).visibleRows(new Set(['r']))).toHaveLength(150001)
    const model = new LumenTreeModel(deep)

    if (!(model instanceof LumenTreeModel)) throw new Error('Unexpected model')

    expect(model.valid).toBe(true)
    expect(model.path('149999')).toHaveLength(150000)
    expect(model.visibleRows(new Set(deep.map(node => node.id)))).toHaveLength(150000)
  })
})

test('rejects malformed decoded tree collections and nodes before traversal', () => {
  const malformed: unknown[] = [
    null,
    undefined,
    42,
    'node',
    [],
    {},
    { id: 42, label: 'Node' },
    { id: 'a', label: null },
    { id: 'a', label: '', parentId: 42 },
    { id: 'a', label: '', disabled: 'false' },
    { id: 'a', label: '', selectable: 0 }
  ]

  for (const input of [...malformed.map(node => [node]), null, {}, 42, 'nodes', new Array<unknown>(1)]) {
    const model: unknown = Reflect.construct(LumenTreeModel, [input])

    if (!(model instanceof LumenTreeModel)) throw new Error('Unexpected model')

    expect(model.valid).toBe(false)
    expect(model.visibleRows(new Set())).toEqual([])
    expect(model.path('a')).toEqual([])
  }
})

test('rejects decoded expansion collections before traversal and toggling', () => {
  const model = new LumenTreeModel([
    { id: 'r', label: 'Root' },
    { id: 'c', parentId: 'r', label: 'Child' }
  ])

  for (const value of [null, undefined, [], {}, new Set([7])]) {
    const input = { expanded: new Set<string>() }

    Object.defineProperty(input, 'expanded', { value, enumerable: true })
    expect(model.visibleRows(input.expanded)).toEqual([])
    expect(model.togglingExpansion('r', input.expanded)).toEqual(new Set())
  }
})
