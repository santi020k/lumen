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
}

export const initTreeCollections = (scope: ParentNode): void => {
  for (const root of queryScope(scope, '[role="tree"], [role="treegrid"]')) bindTreeCollections(root)
}
