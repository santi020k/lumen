import { queryScope } from '../scope.js'

import { getLoopedIndex, shouldIgnoreKeydown } from './shared.js'

const collapsedBranchSelector = '[role="treeitem"][aria-expanded="false"]'

// A click on one of these inside an item belongs to that control, not to the branch toggle.
const itemControlSelector =
  'a[href], button, input, select, textarea, summary, label, [contenteditable=""], [contenteditable="true"]'

// Mirrors the stylesheet, which hides the group that follows a collapsed branch or is its direct
// child. Returns the outermost collapsed branch above the item, which is the visible one, or null.
// The walk stops at the root so a tree nested inside another tree's item keeps its own state.
const collapsedBranchOwner = (item: HTMLElement, root: HTMLElement): HTMLElement | null => {
  let owner: HTMLElement | null = null

  for (let node = item.parentElement; node && node !== root; node = node.parentElement) {
    if (!node.matches('[role="group"]')) continue

    const branch = [node.previousElementSibling, node.parentElement].find(
      candidate => candidate instanceof HTMLElement && candidate.matches(collapsedBranchSelector)
    )

    if (branch instanceof HTMLElement) owner = branch
  }

  return owner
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

/** Moves the tab stop, and focus, from items that were just hidden to the branch that collapsed them. */
const settleHiddenItems = (owners: ReadonlyMap<HTMLElement, HTMLElement>): void => {
  for (const [item, owner] of owners) {
    if (item.tabIndex === 0) {
      item.tabIndex = -1
      owner.tabIndex = 0
    }

    const active = item.ownerDocument.activeElement

    if (active && item.contains(active)) owner.focus()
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
  // React islands and other adapters that mark their root own its state; leave them alone.
  if (root.dataset.uiBound === 'true' || root.closest('[data-ui-owner]')) return

  const itemSelector = '[role="treeitem"], [role="row"]'

  const items = [...root.querySelectorAll<HTMLElement>(itemSelector)].filter(
    item => item.closest('[role="tree"], [role="treegrid"]') === root
  )

  const isNavigable = (item: HTMLElement): boolean =>
    !item.matches(':disabled') && !item.closest('[hidden], [inert]') && !collapsedBranchOwner(item, root)

  const navigableItems = (): HTMLElement[] => items.filter(isNavigable)

  if (!items.length) return

  root.dataset.uiBound = 'true'

  const rows = root.matches('[role="treegrid"]') ? items.filter(item => item.matches('[role="row"]')) : []

  const collapsedTreeItems = (): Map<HTMLElement, HTMLElement> => {
    const owners = new Map<HTMLElement, HTMLElement>()

    for (const item of items) {
      const owner = collapsedBranchOwner(item, root)

      if (owner) owners.set(item, owner)
    }

    return owners
  }

  const syncCollapsed = (): void => {
    settleHiddenItems(rows.length ? syncTreeGridRows(rows) : collapsedTreeItems())
  }

  const takeTabStop = (item: HTMLElement): void => {
    for (const other of items) {
      other.tabIndex = other === item ? 0 : -1
    }
  }

  syncCollapsed()

  const initialItem = navigableItems()[0]

  for (const item of items) {
    item.tabIndex = item === initialItem ? 0 : -1

    // A pointer can focus any item, which then becomes the roving tab stop.
    item.addEventListener('focus', () => {
      if (isNavigable(item)) takeTabStop(item)
    })

    item.addEventListener('keydown', event => {
      if (shouldIgnoreKeydown(event)) return

      if (!(event.target instanceof Element) || event.target.closest(itemSelector) !== item) return

      if (!isNavigable(item)) return

      if (handleTreeBranchKey(item, event)) {
        // Collapsing can hide the previous tab stop, so the branch the key acted on takes it.
        takeTabStop(item)

        syncCollapsed()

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

  // Delegated so a click handler on an item, or on a control inside it, runs first and can cancel
  // the toggle with preventDefault.
  root.addEventListener('click', event => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return

    const item = event.target.closest<HTMLElement>(itemSelector)

    if (!item || !items.includes(item) || !item.hasAttribute('aria-expanded')) return

    const control = event.target.closest(itemControlSelector)

    if (control && control !== item && item.contains(control)) return

    if (!isNavigable(item) || item.matches('[aria-disabled="true"]')) return

    item.setAttribute('aria-expanded', String(item.getAttribute('aria-expanded') !== 'true'))

    takeTabStop(item)

    syncCollapsed()
  })

  // Application code can also expand or collapse branches; keep focus and hidden rows in step.
  new MutationObserver(syncCollapsed).observe(root, {
    attributeFilter: ['aria-expanded', 'aria-level'],
    attributes: true,
    subtree: true
  })
}

export const initTreeCollections = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[role="tree"], [role="treegrid"]')) bindTreeCollections(root)
}
