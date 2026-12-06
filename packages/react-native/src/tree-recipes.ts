import type { TextStyle } from 'react-native'

import type { LumenTheme } from './theme.js'

export interface LumenTreeNode {
  id: string
  label: string
  parentId?: string | null
  disabled?: boolean
  selectable?: boolean
}
export interface LumenTreeRow {
  node: LumenTreeNode
  depth: number
  hasChildren: boolean
  disabled: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const optionalBoolean = (value: unknown): boolean => value === undefined || typeof value === 'boolean'

const isTreeNode = (value: unknown): value is LumenTreeNode => {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.label !== 'string') return false

  return (
    (value.parentId == null || typeof value.parentId === 'string') &&
    optionalBoolean(value.disabled) &&
    optionalBoolean(value.selectable)
  )
}

const validNodes = (value: unknown): value is readonly LumenTreeNode[] => {
  if (!Array.isArray(value)) return false

  for (const node of value as readonly unknown[]) if (!isTreeNode(node)) return false

  return true
}

export const isLumenTreeIdSet = (value: unknown): value is ReadonlySet<string> => {
  try {
    const values: IterableIterator<unknown> = Set.prototype.values.call(value)

    for (const id of values) if (typeof id !== 'string') return false

    return true
  } catch {
    return false
  }
}

/** A flat, single-parent hierarchy with iterative validation and traversal. */
export class LumenTreeModel {
  readonly valid: boolean
  readonly #byId = new Map<string, LumenTreeNode>()
  readonly #children = new Map<string | null, LumenTreeNode[]>()
  readonly #disabled = new Set<string>()

  constructor(nodes: readonly LumenTreeNode[]) {
    if (!validNodes(nodes)) {
      this.valid = false

      return
    }

    let valid = true

    for (const node of nodes) {
      if (!node.id || this.#byId.has(node.id)) valid = false

      this.#byId.set(node.id, node)

      const parentId = node.parentId ?? null
      const siblings = this.#children.get(parentId) ?? []

      siblings.push(node)

      this.#children.set(parentId, siblings)
    }

    this.valid = valid && this.#validateParents(nodes) && this.#validateReachability(nodes.length)
  }

  #validateParents(nodes: readonly LumenTreeNode[]): boolean {
    return nodes.every(node => node.parentId == null || this.#byId.has(node.parentId))
  }

  #validateReachability(count: number): boolean {
    const stack = [...this.childrenOf(null)]
    const visited = new Set<string>()

    while (stack.length > 0) {
      const node = stack.pop()

      if (!node || visited.has(node.id)) return false

      visited.add(node.id)

      if (node.disabled || (node.parentId != null && this.#disabled.has(node.parentId))) this.#disabled.add(node.id)

      for (const child of this.childrenOf(node.id)) stack.push(child)
    }

    return visited.size === count
  }

  childrenOf(parentId: string | null): readonly LumenTreeNode[] {
    return this.#children.get(parentId) ?? []
  }

  node(id: string): LumenTreeNode | undefined {
    return this.#byId.get(id)
  }

  isDisabled(id: string): boolean {
    return this.#disabled.has(id)
  }

  path(id: string): readonly LumenTreeNode[] {
    if (!this.valid) return []

    const result: LumenTreeNode[] = []
    let node = this.node(id)

    while (node) {
      // Caller-owned nodes may have changed since validation. A valid path visits at most every ID once.
      if (result.length >= this.#byId.size) return []

      result.push(node)

      node = node.parentId == null ? undefined : this.node(node.parentId)
    }

    return result.reverse()
  }

  visibleRows(expandedIds: ReadonlySet<string>): readonly LumenTreeRow[] {
    if (!this.valid || !isLumenTreeIdSet(expandedIds)) return []

    const result: LumenTreeRow[] = []
    const stack = this.childrenOf(null)
      .map(node => ({ node, depth: 0 }))
      .reverse()

    while (stack.length > 0) {
      const entry = stack.pop()

      if (!entry) break

      // Changing an ID can reconnect a child to its own indexed children.
      if (result.length >= this.#byId.size) return []

      const children = this.childrenOf(entry.node.id)

      result.push({ ...entry, hasChildren: children.length > 0, disabled: this.isDisabled(entry.node.id) })

      if (Set.prototype.has.call(expandedIds, entry.node.id)) {
        for (let index = children.length - 1; index >= 0; index -= 1) {
          const node = children[index]

          if (node) stack.push({ node, depth: entry.depth + 1 })
        }
      }
    }

    return result
  }

  togglingExpansion(id: string, expandedIds: ReadonlySet<string>): Set<string> {
    if (!isLumenTreeIdSet(expandedIds)) return new Set()

    const next = new Set<string>(Set.prototype.values.call(expandedIds))

    if (!this.valid || this.isDisabled(id) || this.childrenOf(id).length === 0) return next

    if (next.has(id)) next.delete(id)
    else next.add(id)

    return next
  }

  togglingSelection(id: string, selectedIds: ReadonlySet<string>): Set<string> {
    if (!isLumenTreeIdSet(selectedIds)) return new Set()

    const next = new Set<string>(Set.prototype.values.call(selectedIds))
    const node = this.node(id)

    if (!this.valid || !node || this.isDisabled(id) || node.selectable === false) return next

    if (next.has(id)) next.delete(id)
    else next.add(id)

    return next
  }
}

/**
 * Row geometry shared by Tree rows and the TreeSelect and Cascader options, from web `.ui-tree`: a 32pt
 * row with 4×8 padding, a 14pt disclosure slot, a 6pt gap and a 20pt indent per level. The vertical
 * hit slop lifts the 32pt visual row to the 44pt minimum touch target.
 */
export const lumenTreeRowMetrics = {
  blockedOpacity: 0.5,
  chevronSize: 14,
  gap: 6,
  guideInset: 4,
  guideWidth: 1,
  hitSlop: 6,
  indent: 20,
  listGap: 1,
  listPadding: 6,
  maxIndentLevels: 8,
  minHeight: 32,
  paddingHorizontal: 8,
  paddingVertical: 4
} as const

const indentLevels = (depth: number): number =>
  Number.isFinite(depth) ? Math.min(Math.max(0, Math.floor(depth)), lumenTreeRowMetrics.maxIndentLevels) : 0

/** The leading inset of a row at a zero-based depth. Indentation stops growing after eight levels. */
export const resolveLumenTreeIndent = (depth: number): number => indentLevels(depth) * lumenTreeRowMetrics.indent

/**
 * Degrees to rotate the chevron-right disclosure icon: it points down when expanded and toward the
 * reading direction's end when collapsed, so it points left in right-to-left layouts.
 */
export const resolveLumenTreeChevronRotation = (expanded: boolean, rtl: boolean): number => {
  if (expanded) return 90

  return rtl ? 180 : 0
}

export interface LumenTreeGuide {
  /** Inset from the row's leading edge. */
  start: number
  top: number
  bottom: number
}

/**
 * The vertical guides beside a visible row: one per indented ancestor level, centered under that
 * ancestor's chevron. A guide starts and ends 4pt inside its group, like the web `inset-block`, and
 * otherwise reaches over the 1pt list gap so consecutive rows draw one continuous line. Depths are
 * those of the neighboring visible rows; `undefined` marks the start or end of the list.
 */
export const resolveLumenTreeGuides = (
  depth: number,
  previousDepth: number | undefined,
  nextDepth: number | undefined
): readonly LumenTreeGuide[] => {
  const { chevronSize, guideInset, guideWidth, indent, listGap, paddingHorizontal } = lumenTreeRowMetrics
  const guides: LumenTreeGuide[] = []

  for (let level = 0; level < indentLevels(depth); level += 1) {
    const last = nextDepth === undefined || nextDepth <= level

    guides.push({
      start: level * indent + paddingHorizontal + (chevronSize - guideWidth) / 2,
      top: previousDepth === level ? guideInset : 0,
      bottom: last ? guideInset : -listGap
    })
  }

  return guides
}

export interface LumenTreeRowState {
  disabled: boolean
  parent: boolean
  pressed: boolean
  selected: boolean
}

export interface LumenTreeRowAppearance {
  backgroundColor: string
  chevronColor: string
  color: string
  fontWeight: TextStyle['fontWeight']
}

const treeRowFill = (theme: LumenTheme, state: LumenTreeRowState): string => {
  if (state.selected) return theme.colors.brandSoft

  return state.pressed && !state.disabled ? theme.colors.surfaceMuted : 'transparent'
}

const treeRowColor = (theme: LumenTheme, state: LumenTreeRowState): string => {
  if (state.disabled) return theme.colors.inkMuted

  return state.parent || state.selected || state.pressed ? theme.colors.ink : theme.colors.inkSoft
}

/**
 * Tree rows form a quiet list with fills only. Leaves read in soft ink at regular weight and parents in
 * ink at medium weight. A pressed row fills with the muted surface; a selected row keeps the brand-soft
 * fill, reads in ink at medium weight and turns its chevron brand. Disabled rows mute their text.
 */
export const resolveLumenTreeRowAppearance = (theme: LumenTheme, state: LumenTreeRowState): LumenTreeRowAppearance => ({
  backgroundColor: treeRowFill(theme, state),
  chevronColor: state.selected ? theme.colors.brand : theme.colors.inkMuted,
  color: treeRowColor(theme, state),
  fontWeight: String(
    state.parent || state.selected ? theme.fontWeights.medium : theme.fontWeights.regular
  ) as TextStyle['fontWeight']
})

export interface LumenTreeOptionState {
  blocked: boolean
  pressed: boolean
  selected: boolean
}

export interface LumenTreeOptionAppearance {
  backgroundColor: string
  color: string
  fontWeight: TextStyle['fontWeight']
  opacity: number
}

const treeOptionFill = (theme: LumenTheme, state: LumenTreeOptionState): string => {
  if (state.selected) return theme.colors.brandSoft

  return state.pressed && !state.blocked ? theme.colors.surfaceMuted : 'transparent'
}

/**
 * TreeSelect and Cascader options read in ink, fill with the muted surface while pressed and with the
 * brand-soft fill at medium weight when selected. Options that cannot be chosen mute and fade.
 */
export const resolveLumenTreeOptionAppearance = (
  theme: LumenTheme,
  state: LumenTreeOptionState
): LumenTreeOptionAppearance => ({
  backgroundColor: treeOptionFill(theme, state),
  color: state.blocked ? theme.colors.inkMuted : theme.colors.ink,
  fontWeight: String(state.selected ? theme.fontWeights.medium : theme.fontWeights.regular) as TextStyle['fontWeight'],
  opacity: state.blocked ? lumenTreeRowMetrics.blockedOpacity : 1
})
