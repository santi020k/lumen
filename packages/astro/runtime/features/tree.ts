import { queryScope } from '../scope.js'

import { getLoopedIndex, shouldIgnoreKeydown } from './shared.js'

const collapsedBranchSelector = '[role="treeitem"][aria-expanded="false"]'

// Mirrors the stylesheet, which hides the group that follows or nests inside a collapsed branch.
// The walk stops at the root so a tree nested inside another tree's item keeps its own state.
const isInCollapsedBranch = (item: HTMLElement, root: HTMLElement): boolean => {
  for (let node = item.parentElement; node && node !== root; node = node.parentElement) {
    if (!node.matches('[role="group"]')) continue

    if (
      node.previousElementSibling?.matches(collapsedBranchSelector) ||
      node.parentElement?.matches(collapsedBranchSelector)
    ) {
      return true
    }
  }

  return false
}

// Tree grid rows are flat siblings, so CSS can't tell which rows a collapsed row owns: a row belongs
// to the nearest earlier row with a lower aria-level. Rows hidden here carry this marker so a
// consumer's own hidden rows stay hidden; server-rendered rows under a collapsed row can carry it
// with `hidden` to start closed without a flash.
const collapsedRowAttribute = 'data-ui-tree-grid-collapsed'

const rowLevel = (row: HTMLElement): number | null => {
  const level = Number(row.getAttribute('aria-level'))

  return Number.isSafeInteger(level) && level > 0 ? level : null
}

/** Hides the rows under each collapsed row and returns every hidden row with its visible owner. */
const syncTreeGridRows = (rows: readonly HTMLElement[]): Map<HTMLElement, HTMLElement> => {
  const owners = new Map<HTMLElement, HTMLElement>()
  let collapsed: { level: number; row: HTMLElement } | null = null

  for (const row of rows) {
    const level = rowLevel(row)

    if (level === null) continue

    if (collapsed && level > collapsed.level) {
      owners.set(row, collapsed.row)

      if (!row.hidden) {
        row.hidden = true
        row.setAttribute(collapsedRowAttribute, '')
      }

      continue
    }

    collapsed = null

    if (row.hasAttribute(collapsedRowAttribute)) {
      row.hidden = false
      row.removeAttribute(collapsedRowAttribute)
    }

    if (row.getAttribute('aria-expanded') === 'false') collapsed = { level, row }
  }

  return owners
}

/** Moves the tab stop, and focus, from rows that were just hidden to the row that collapsed them. */
const settleHiddenRows = (owners: ReadonlyMap<HTMLElement, HTMLElement>): void => {
  for (const [row, owner] of owners) {
    if (row.tabIndex === 0) {
      row.tabIndex = -1
      owner.tabIndex = 0
    }

    const active = row.ownerDocument.activeElement

    if (active && row.contains(active)) owner.focus()
  }
}

const handleTreeBranchKey = (item: HTMLElement, event: KeyboardEvent): boolean => {
  const opensBranch = ['ArrowRight', 'Enter', ' '].includes(event.key)

  if (!opensBranch && event.key !== 'ArrowLeft') return false

  if (item.matches('[aria-disabled="true"]')) {
    event.preventDefault()

    return true
  }

  if (!item.hasAttribute('aria-expanded')) return false

  event.preventDefault()

  item.setAttribute('aria-expanded', String(opensBranch))

  return true
}

const bindTreeCollections = (root: HTMLElement): void => {
  if (root.dataset.uiBound === 'true') return

  const itemSelector = '[role="treeitem"], [role="row"]'

  const items = [...root.querySelectorAll<HTMLElement>(itemSelector)].filter(
    item => item.closest('[role="tree"], [role="treegrid"]') === root
  )

  const isNavigable = (item: HTMLElement): boolean =>
    !item.matches(':disabled') && !item.closest('[hidden], [inert]') && !isInCollapsedBranch(item, root)

  const navigableItems = (): HTMLElement[] => items.filter(isNavigable)

  if (!items.length) return

  root.dataset.uiBound = 'true'

  const rows = root.matches('[role="treegrid"]') ? items.filter(item => item.matches('[role="row"]')) : []

  const syncRows = (): void => {
    if (rows.length) settleHiddenRows(syncTreeGridRows(rows))
  }

  syncRows()

  const initialItem = navigableItems()[0]

  for (const item of items) {
    item.tabIndex = item === initialItem ? 0 : -1

    item.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event)) return

      if (!(event.target instanceof Element) || event.target.closest(itemSelector) !== item) return

      if (!isNavigable(item)) return

      if (handleTreeBranchKey(item, event)) {
        // Collapsing can hide the previous tab stop, so the branch the key acted on takes it.
        for (const other of items) {
          other.tabIndex = other === item ? 0 : -1
        }

        syncRows()

        return
      }

      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

      event.preventDefault()

      for (const nextItem of items) {
        nextItem.tabIndex = -1
      }

      const candidates = navigableItems()
      const nextItem = candidates[getLoopedIndex(event.key, candidates.indexOf(item), candidates.length, ['ArrowDown'])]

      if (nextItem) {
        nextItem.tabIndex = 0

        nextItem.focus()
      }
    })
  }

  // Application code can also expand or collapse rows; keep their descendants in step.
  if (rows.length) {
    new MutationObserver(syncRows).observe(root, {
      attributeFilter: ['aria-expanded', 'aria-level'],
      attributes: true,
      subtree: true
    })
  }
}

export const initTreeCollections = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[role="tree"], [role="treegrid"]')) bindTreeCollections(root)
}
