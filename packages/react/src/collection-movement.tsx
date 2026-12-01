'use client'

import {
  type LumenCollectionMove,
  type LumenCollectionNode,
  moveLumenCollectionItem,
  orderLumenCollection
} from '@santi020k/lumen-core'
import { type ButtonHTMLAttributes, type HTMLAttributes, useRef, useState } from 'react'

export interface CollectionMovementOptions<T extends LumenCollectionNode> {
  items: readonly T[]
  onMove: (move: LumenCollectionMove, next: readonly T[]) => void
  canMove?: (move: LumenCollectionMove) => boolean
  disabled?: boolean
  labels: {
    handle: (item: T) => string
    requested: (item: T, target: T, position: LumenCollectionMove['position']) => string
    invalid: string
  }
}

/** Controlled movement requests with optional desktop drag; buttons expose the same action on touch/keyboard. */
export const useCollectionMovement = <T extends LumenCollectionNode>({
  items,
  onMove,
  canMove,
  disabled = false,
  labels
}: CollectionMovementOptions<T>) => {
  const ordered = orderLumenCollection(items)
  const draggedRef = useRef<string | undefined>(undefined)
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [announcement, setAnnouncement] = useState('')

  const valid = (move: LumenCollectionMove): boolean =>
    !disabled && canMove?.(move) !== false && moveLumenCollectionItem(items, move).accepted

  const request = (move: LumenCollectionMove): boolean => {
    if (disabled) return false

    const result = moveLumenCollectionItem(items, move)
    const item = ordered.find(node => node.id === move.itemId)
    const target = ordered.find(node => node.id === move.targetId)

    if (!result.accepted || !item || !target || canMove?.(move) === false) {
      setAnnouncement(labels.invalid)

      return false
    }

    onMove(move, result.items)

    setAnnouncement(labels.requested(item, target, move.position))

    setSelectedId(undefined)

    draggedRef.current = undefined

    return true
  }

  return {
    items: ordered,
    selectedId,
    announcement,
    request,
    canMove: valid,
    cancel: () => {
      draggedRef.current = undefined

      setSelectedId(undefined)
    },
    getHandleProps: (item: T): ButtonHTMLAttributes<HTMLButtonElement> => ({
      type: 'button',
      disabled,
      draggable: !disabled,
      'aria-label': labels.handle(item),
      'aria-pressed': selectedId === item.id,
      onClick: () => {
        if (!disabled) setSelectedId(item.id)
      },
      onKeyDown: event => {
        if (event.key === 'Escape') {
          draggedRef.current = undefined

          setSelectedId(undefined)
        }
      },
      onDragStart: event => {
        if (disabled) {
          event.preventDefault()

          return
        }

        draggedRef.current = item.id

        event.dataTransfer.effectAllowed = 'move'

        event.dataTransfer.setData('application/x-lumen-collection', item.id)
      },
      onDragEnd: () => {
        draggedRef.current = undefined
      }
    }),
    getDropProps: (
      targetId: string,
      position: LumenCollectionMove['position'] = 'before'
    ): HTMLAttributes<HTMLElement> => ({
      onDragOver: event => {
        const itemId = draggedRef.current

        if (itemId && valid({ itemId, targetId, position })) {
          event.preventDefault()

          event.dataTransfer.dropEffect = 'move'
        }
      },
      onDrop: event => {
        const itemId = draggedRef.current

        if (!itemId) return

        event.preventDefault()

        request({ itemId, targetId, position })

        draggedRef.current = undefined
      }
    })
  }
}
