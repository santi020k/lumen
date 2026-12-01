import { expect, test } from 'vitest'

import { moveLumenCollectionItem, orderLumenCollection } from './collection-move.js'

const items = [
  { id: 'a', parentId: null, label: 'A' },
  { id: 'a1', parentId: 'a', label: 'A1' },
  { id: 'b', parentId: null, label: 'B' },
  { id: 'c', parentId: null, label: 'C' }
]

test('moves a subtree after another item without changing the source', () => {
  const result = moveLumenCollectionItem(items, { itemId: 'a', targetId: 'b', position: 'after' })
  expect(result.accepted && result.items.map(item => item.id)).toEqual(['b', 'a', 'a1', 'c'])
  expect(items.map(item => item.id)).toEqual(['a', 'a1', 'b', 'c'])
})

test('moves into a parent and inserts before a sibling while retaining domain fields', () => {
  const nested = moveLumenCollectionItem(items, { itemId: 'b', targetId: 'a', position: 'inside' })
  expect(nested.accepted && nested.items[2]).toEqual({ id: 'b', parentId: 'a', label: 'B' })
  const before = moveLumenCollectionItem(items, { itemId: 'b', targetId: 'a1', position: 'before' })
  expect(before.accepted && before.items.map(item => item.id)).toEqual(['a', 'b', 'a1', 'c'])
  expect(before.accepted && before.items[1]?.parentId).toBe('a')
})

test('rejects self moves, descendant cycles and missing destinations', () => {
  expect(moveLumenCollectionItem(items, { itemId: 'a', targetId: 'a1', position: 'inside' })).toEqual({
    accepted: false,
    reason: 'cycle'
  })
  expect(moveLumenCollectionItem(items, { itemId: 'a', targetId: 'a', position: 'before' }).accepted).toBe(false)
  expect(moveLumenCollectionItem(items, { itemId: 'missing', targetId: 'a', position: 'before' })).toEqual({
    accepted: false,
    reason: 'missing'
  })
})

test('rejects malformed forests and orders deep valid trees without overflowing the stack', () => {
  expect(() => orderLumenCollection([...items, items[0]].filter(item => item !== undefined))).toThrow('unique')
  expect(() => orderLumenCollection([{ id: 'a', parentId: 'b' }])).toThrow('exist')
  expect(() =>
    orderLumenCollection([
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' }
    ])
  ).toThrow('cycle')
  const deep = Array.from({ length: 20_000 }, (_, index) => ({
    id: String(index),
    parentId: index === 0 ? null : String(index - 1)
  }))
  expect(orderLumenCollection(deep.reverse())).toHaveLength(20_000)
})
