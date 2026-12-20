'use client'

import {
  createLumenMotionGroupController,
  isLumenWorkflowMotionReduced,
  type LumenMotionGroupController
} from '@santi020k/lumen-core'
import { Component, type HTMLAttributes } from 'react'

import { type DataTableSort, sameDataTableSort } from './data-table-model.js'

type ListMotionProps = HTMLAttributes<HTMLElement> &
  ({ as: 'div'; sorting?: never } | { as: 'tbody'; sorting: readonly DataTableSort[] | null })

// Match the core table controller. Expanded details move with their record and don't count twice.
const sortMotionLimit = 100
const visibleRecords = ':scope > [data-ui-datatable-row]:not([hidden])'
const tagItems = ':scope > :is([data-ui-tag], [role="listitem"], [data-ui-motion-key])'

interface ListSnapshot {
  items: HTMLElement[]
  temporary: Map<HTMLElement, string>
}

const changedSort = (previous: ListMotionProps, next: ListMotionProps): boolean => {
  const before = previous.sorting
  const after = next.sorting

  // Manual tables leave both the ordering and updates to the application.
  if (!before || !after) return false

  return (
    before.length !== after.length || before.some((criterion, index) => !sameDataTableSort(criterion, after[index]))
  )
}

// Snapshot immediately before React moves the nodes. Measuring on mount or on a sort request would
// also animate any scrolling, resizing or layout changes before a controlled update commits.
export class ListMotion extends Component<ListMotionProps, unknown, ListSnapshot> {
  #root: HTMLElement | null = null
  #motion: LumenMotionGroupController | undefined

  #setRoot = (root: HTMLElement | null) => {
    this.#root = root
  }

  override getSnapshotBeforeUpdate(previous: ListMotionProps): ListSnapshot | null {
    const root = this.#root
    const tags = this.props.as === 'div'

    if (previous.children === this.props.children) return null

    // A page refresh can discard the last measured nodes even when the sort stays the same.
    this.#stopMotion()

    if (!root || typeof root.animate !== 'function') return null
    if (!tags && !changedSort(previous, this.props)) return null
    if (isLumenWorkflowMotionReduced(root)) return null

    if (!tags) {
      const count = root.querySelectorAll(visibleRecords).length

      if (count < 2 || count > sortMotionLimit) return null
    }

    const items = [...root.querySelectorAll<HTMLElement>(tags ? tagItems : ':scope > tr:not([hidden])')]

    if (!items.length) return null

    // React preserves the DOM node of a keyed child. Keep that identity across moves and respect
    // explicit motion keys, including keys supplied by consumer components and fragments.
    const reserved = new Set(items.map(item => item.dataset.uiMotionKey))
    const temporary = new Map<HTMLElement, string>()
    let nextKey = 0

    for (const item of items) {
      if (item.dataset.uiMotionKey !== undefined) continue

      let key: string
      do {
        nextKey += 1
        key = `ui-list-${String(nextKey)}`
      } while (reserved.has(key))

      item.dataset.uiMotionKey = key
      temporary.set(item, key)
    }

    this.#motion = createLumenMotionGroupController(root, { enterExit: tags })

    return { items, temporary }
  }

  override componentDidUpdate(_previous: ListMotionProps, _state: unknown, snapshot?: ListSnapshot) {
    if (!snapshot) return

    const skip =
      this.props.as === 'div'
        ? snapshot.items.every(item => item.parentElement === this.#root)
        : !this.#root || this.#root.querySelectorAll(visibleRecords).length > sortMotionLimit

    try {
      if (skip) this.#stopMotion()
      else this.#motion?.refresh()
    } finally {
      // The controller has measured both orders. Leave only keys supplied by the application.
      for (const [item, key] of snapshot.temporary) {
        if (item.dataset.uiMotionKey === key) delete item.dataset.uiMotionKey
      }
    }
  }

  #stopMotion() {
    this.#motion?.destroy()
    this.#motion = undefined
  }

  override componentWillUnmount() {
    this.#stopMotion()
  }

  override render() {
    const { as: Tag, sorting: _sorting, ...props } = this.props

    return <Tag {...props} ref={this.#setRoot} />
  }
}
