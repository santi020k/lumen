export interface LumenCollectionNode {
  id: string
  parentId: string | null
}

export interface LumenCollectionMove {
  itemId: string
  targetId: string
  position: 'before' | 'after' | 'inside'
}

export type LumenCollectionMoveResult<T> =
  | { accepted: true; items: T[] }
  | { accepted: false; reason: 'missing' | 'cycle' | 'invalid' }

const isNode = (value: unknown): value is LumenCollectionNode =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'string' &&
  value.id.trim().length > 0 &&
  'parentId' in value &&
  (value.parentId === null || typeof value.parentId === 'string')

const indexCollection = <T extends LumenCollectionNode>(items: readonly T[]): Map<string | null, T[]> => {
  const nodes = new Map<string, T>()
  const children = new Map<string | null, T[]>()

  for (const node of items) {
    if (!isNode(node) || nodes.has(node.id))
      throw new TypeError('Collection nodes require unique, nonempty IDs and valid parents.')

    nodes.set(node.id, node)

    const siblings = children.get(node.parentId) ?? []

    siblings.push(node)

    children.set(node.parentId, siblings)
  }

  for (const node of items) {
    if (node.parentId !== null && !nodes.has(node.parentId)) throw new TypeError('Collection parent does not exist.')
  }

  return children
}

/** Validate a flat forest without recursion. Input order defines sibling order. */
export const orderLumenCollection = <T extends LumenCollectionNode>(items: readonly T[]): T[] => {
  const children = indexCollection(items)
  const ordered: T[] = []
  const pending = [...(children.get(null) ?? [])].reverse()

  while (pending.length) {
    const node = pending.pop()

    if (!node) break

    ordered.push(node)

    const descendants = children.get(node.id) ?? []

    for (let index = descendants.length - 1; index >= 0; index--) {
      const descendant = descendants[index]

      if (descendant) pending.push(descendant)
    }
  }

  if (ordered.length !== items.length) throw new TypeError('Collection parents must not form a cycle.')

  return ordered
}

const subtreeIds = (items: readonly LumenCollectionNode[], root: string): Set<string> => {
  const ids = new Set([root])

  for (const item of items) {
    if (item.parentId !== null && ids.has(item.parentId)) ids.add(item.id)
  }

  return ids
}

/** Return a new ordered forest; never mutate source records or persist a move. */
export const moveLumenCollectionItem = <T extends LumenCollectionNode>(
  items: readonly T[],
  move: LumenCollectionMove
): LumenCollectionMoveResult<T> => {
  const ordered = orderLumenCollection(items)

  if (!['before', 'after', 'inside'].includes(move.position)) return { accepted: false, reason: 'invalid' }

  const item = ordered.find(node => node.id === move.itemId)
  const target = ordered.find(node => node.id === move.targetId)

  if (!item || !target) return { accepted: false, reason: 'missing' }

  const moving = subtreeIds(ordered, item.id)

  if (moving.has(target.id)) return { accepted: false, reason: 'cycle' }

  const parentId = move.position === 'inside' ? target.id : target.parentId
  const remainder = ordered.filter(node => !moving.has(node.id))

  const block = ordered
    .filter(node => moving.has(node.id))
    .map(node => (node.id === item.id ? { ...node, parentId } : node))

  const targetTree = subtreeIds(remainder, target.id)
  const targetIndex = remainder.findIndex(node => node.id === target.id)
  let endIndex = targetIndex + 1

  for (let cursor = targetIndex + 1; cursor < remainder.length; cursor++) {
    const node = remainder[cursor]

    if (node && targetTree.has(node.id)) endIndex = cursor + 1
  }

  const index = move.position === 'before' ? targetIndex : endIndex

  return { accepted: true, items: [...remainder.slice(0, index), ...block, ...remainder.slice(index)] }
}
