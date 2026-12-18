'use client'

import {
  createLumenReorderDetail,
  formatLumenMessageTemplate,
  formatLumenReorderMessage,
  type LumenReorderableListLabels,
  type LumenReorderableListMessage,
  type LumenReorderDetail,
  lumenReorderDragThreshold,
  moveLumenReorderableItem,
  resolveLumenReorderableListLabels,
  resolveLumenReorderKey,
  resolveLumenReorderKeyTarget,
  resolveLumenReorderPointerIndex
} from '@santi020k/lumen-core'
import { ChevronDown, ChevronUp, GripVertical } from '@santi020k/lumen-core/component-icons'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

import { renderCatalogIconSvg } from './icon-svg.js'

export interface ReorderableListItem {
  /** Secondary text shown under the label. */
  description?: ReactNode
  /** Prevents grabbing the item and cancels its pending or active grab; other items can still move around it. */
  disabled?: boolean
  /** Stable identity reported in `onReorder`. */
  id: string
  /** Plain-text name used for the handle, buttons, and announcements. */
  label: string
}

export interface ReorderableListProps<Item extends ReorderableListItem = ReorderableListItem>
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** Initial items for an uncontrolled list. */
  defaultItems?: readonly Item[]
  /**
   * Items in display order. Changing their IDs/order or disabling the grabbed item cancels its
   * pending or active grab. Content updates and disabling other items preserve the grab.
   */
  items?: readonly Item[]
  /** Accessible name of the list. */
  label?: string
  /** Localized copy. `{item}`, `{position}`, and `{count}` are replaced in each message. */
  labels?: Partial<LumenReorderableListLabels>
  /** Shows Move up and Move down buttons beside each item. */
  moveButtons?: boolean
  /** Called after an item is dropped at a new position, with the reordered items. */
  onReorder?: (detail: LumenReorderDetail, items: Item[]) => void
  /** Renders an item's content. Defaults to its label and description. */
  renderItem?: (item: Item) => ReactNode
}

interface Session {
  id: string
  input: 'keyboard' | 'pointer'
  initialOrder: readonly string[]
  order: readonly string[]
  origin: number
}

interface PointerState {
  active: boolean
  handle: HTMLButtonElement
  id: string
  initialOrder: readonly string[]
  pointerId: number
  startY: number
}

const subscribeNothing = (): (() => void) => () => undefined

const matchesItemOrder = (order: readonly string[], items: readonly ReorderableListItem[]): boolean =>
  order.length === items.length && order.every((id, index) => id === items[index]?.id)

const canReorderItem = (id: string, order: readonly string[], items: readonly ReorderableListItem[]): boolean =>
  matchesItemOrder(order, items) && items.some(item => item.id === id && !item.disabled)

/**
 * A vertical list whose items reorder by dragging a handle, by keyboard (Space or Enter on a handle
 * to grab, arrow keys to move, Space or Enter to drop, Escape to cancel), or with optional Move up
 * and Move down buttons. Each committed move calls `onReorder`.
 */
export const ReorderableList = <Item extends ReorderableListItem = ReorderableListItem>({
  className,
  defaultItems,
  items: controlledItems,
  label,
  labels: labelOverrides,
  moveButtons = false,
  onKeyDown,
  onPointerCancel,
  onPointerMove,
  onPointerUp,
  onReorder,
  ref,
  renderItem,
  ...props
}: ReorderableListProps<Item>) => {
  const instructionsId = `ui-reorderable-list-${useId().replaceAll(':', '')}-instructions`
  const [uncontrolledItems, setUncontrolledItems] = useState<readonly Item[]>(() => defaultItems ?? [])
  const [storedSession, setSession] = useState<Session | null>(null)
  const [announcement, setAnnouncement] = useState('')
  // False for the server render and hydration, so the markup matches the no-script contract.
  const enhanced = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const sessionRef = useRef<Session | null>(null)
  const pointerRef = useRef<PointerState | null>(null)
  const suppressClickRef = useRef(false)
  const movingRef = useRef(false)
  const focusRef = useRef<{ id: string; slot: string } | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const committed: readonly Item[] = controlledItems ?? uncontrolledItems
  const copy = resolveLumenReorderableListLabels(labelOverrides)
  const byId = new Map(committed.map(item => [item.id, item]))
  const session =
    storedSession && canReorderItem(storedSession.id, storedSession.initialOrder, committed) ? storedSession : null

  // A refresh can change membership, ordering, or whether the grabbed item can move. Cancel before
  // rendering the new items so a later drop cannot overwrite that refresh with the old snapshot.
  if (storedSession !== session) setSession(session)

  useLayoutEffect(() => {
    const active = sessionRef.current

    if (active && !canReorderItem(active.id, active.initialOrder, committed)) {
      sessionRef.current = null

      focusRef.current = null

      movingRef.current = false
    }

    const pointer = pointerRef.current

    if (pointer && !canReorderItem(pointer.id, pointer.initialOrder, committed)) {
      const item = byId.get(pointer.id)

      suppressClickRef.current = pointer.active && item !== undefined && !item.disabled

      pointerRef.current = null
    }
  })

  const displayed =
    session?.order.every(id => byId.has(id)) && session.order.length === committed.length
      ? session.order.flatMap(id => byId.get(id) ?? [])
      : committed

  const updateSession = (next: Session | null): void => {
    sessionRef.current = next

    setSession(next)
  }

  const announce = (message: LumenReorderableListMessage, id: string, order: readonly string[]): void => {
    const item = byId.get(id)

    if (item) setAnnouncement(formatLumenReorderMessage(copy, message, item.label, order.indexOf(id), order.length))
  }

  const commit = (order: readonly string[], id: string, origin: number, initialOrder: readonly string[]): boolean => {
    if (!canReorderItem(id, initialOrder, committed)) return false

    const detail = createLumenReorderDetail(order, id, origin)

    if (!detail) return true

    const next = order.flatMap(itemId => byId.get(itemId) ?? [])

    if (controlledItems === undefined) setUncontrolledItems(next)

    onReorder?.(detail, next)

    return true
  }

  const requestFocus = (id: string, slot: string): void => {
    movingRef.current = true

    focusRef.current = { id, slot }
  }

  // Moving a list item can blur the control inside it, so focus returns after the DOM update.
  useLayoutEffect(() => {
    const request = focusRef.current

    focusRef.current = null

    if (request) {
      const item = Array.from(
        rootRef.current?.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]') ?? []
      ).find(candidate => candidate.dataset.value === request.id)

      const control = item?.querySelector<HTMLElement>(`[data-slot="${request.slot}"]`)

      if (control && control.ownerDocument.activeElement !== control) control.focus({ preventScroll: true })
    }

    movingRef.current = false
  })

  const drop = (): void => {
    const active = sessionRef.current

    if (!active) return

    updateSession(null)

    if (commit(active.order, active.id, active.origin, active.initialOrder))
      announce('dropped', active.id, active.order)
  }

  const cancel = (): void => {
    const active = sessionRef.current

    pointerRef.current = null

    if (!active) return

    updateSession(null)

    announce(
      'canceled',
      active.id,
      committed.map(item => item.id)
    )
  }

  const moveTo = (active: Session, target: number): void => {
    const current = active.order.indexOf(active.id)

    if (target === current) return

    const order = moveLumenReorderableItem(
      active.order.map(id => ({ id })),
      current,
      target
    ).map(entry => entry.id)

    updateSession({ ...active, order })

    if (active.input === 'keyboard') {
      requestFocus(active.id, 'reorderable-list-handle')

      announce('moved', active.id, order)
    }
  }

  const handleClick = (item: Item): void => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false

      return
    }

    if (item.disabled) return

    const active = sessionRef.current

    if (active?.id === item.id) {
      drop()

      return
    }

    if (active) cancel()

    const order = committed.map(entry => entry.id)

    updateSession({ id: item.id, input: 'keyboard', initialOrder: order, order, origin: order.indexOf(item.id) })

    announce('grabbed', item.id, order)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event)

    const active = sessionRef.current

    if (event.defaultPrevented || event.nativeEvent.isComposing || !active) return

    const action = resolveLumenReorderKey(event.key)

    if (!action) return

    event.preventDefault()

    if (action === 'cancel') {
      cancel()

      return
    }

    if (active.input === 'keyboard')
      moveTo(active, resolveLumenReorderKeyTarget(action, active.order.indexOf(active.id), active.order.length))
  }

  const handleBlur = (event: FocusEvent<HTMLButtonElement>): void => {
    const active = sessionRef.current

    if (movingRef.current || active?.input !== 'keyboard') return

    const next = event.relatedTarget

    if (
      next instanceof Node &&
      next.closest('[data-slot="reorderable-list-item"]')?.getAttribute('data-value') === active.id
    )
      return

    cancel()
  }

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>, item: Item): void => {
    if (item.disabled || (event.pointerType === 'mouse' && event.button !== 0)) return

    suppressClickRef.current = false

    pointerRef.current = {
      active: false,
      handle: event.currentTarget,
      id: item.id,
      initialOrder: committed.map(entry => entry.id),
      pointerId: event.pointerId,
      startY: event.clientY
    }
  }

  /** Starts a drag once the pointer has moved past the threshold; returns whether it is dragging. */
  const startPointerDrag = (state: PointerState, pointerId: number, clientY: number): boolean => {
    if (!canReorderItem(state.id, state.initialOrder, committed)) return false

    if (Math.abs(clientY - state.startY) < lumenReorderDragThreshold) return false

    state.active = true

    if (sessionRef.current) cancel()

    pointerRef.current = state

    try {
      state.handle.setPointerCapture(pointerId)
    } catch {
      // The pointer may already be released; moves still bubble to the list.
    }

    const order = committed.map(entry => entry.id)

    updateSession({ id: state.id, input: 'pointer', initialOrder: order, order, origin: order.indexOf(state.id) })

    return true
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    onPointerMove?.(event)

    const state = pointerRef.current

    if (state?.pointerId !== event.pointerId) return

    if (!state.active && !startPointerDrag(state, event.pointerId, event.clientY)) return

    event.preventDefault()

    const active = sessionRef.current

    if (!active) return

    const rendered = rootRef.current?.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]') ?? []
    const elements = new Map(Array.from(rendered).map(element => [element.dataset.value ?? '', element]))

    const midpoints = active.order
      .filter(id => id !== active.id)
      .map(id => {
        const rect = elements.get(id)?.getBoundingClientRect()

        return rect ? rect.top + rect.height / 2 : Number.NaN
      })

    const current = active.order.indexOf(active.id)

    moveTo(active, resolveLumenReorderPointerIndex(midpoints, event.clientY, current))
  }

  const finishPointer = (event: PointerEvent<HTMLDivElement>, commitMove: boolean): void => {
    const state = pointerRef.current

    if (state?.pointerId !== event.pointerId) return

    pointerRef.current = null

    if (!state.active) return

    suppressClickRef.current = commitMove

    if (commitMove) drop()
    else cancel()
  }

  const moveBy = (item: Item, direction: -1 | 1): void => {
    const order = committed.map(entry => entry.id)
    const from = order.indexOf(item.id)
    const to = from + direction

    if (sessionRef.current || item.disabled || to < 0 || to >= order.length) return

    const next = moveLumenReorderableItem(
      order.map(id => ({ id })),
      from,
      to
    ).map(entry => entry.id)

    requestFocus(item.id, direction < 0 ? 'reorderable-list-move-up' : 'reorderable-list-move-down')

    commit(next, item.id, from, order)

    announce('moved', item.id, next)
  }

  let rootState: 'dragging' | 'grabbed' | undefined

  if (session) rootState = session.input === 'pointer' ? 'dragging' : 'grabbed'

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the wrapper handles keys and pointer moves bubbling from the item handles inside; it is not itself interactive.
    <div
      className={composeClassName('ui-reorderable-list', className)}
      data-enhanced={enhanced ? 'true' : undefined}
      data-move-buttons={moveButtons ? '' : undefined}
      data-slot="reorderable-list"
      data-state={rootState}
      data-ui-owner="react"
      data-ui-reorderable-list=""
      onKeyDown={handleKeyDown}
      onPointerCancel={event => {
        onPointerCancel?.(event)

        finishPointer(event, false)
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={event => {
        onPointerUp?.(event)

        finishPointer(event, true)
      }}
      ref={element => {
        rootRef.current = element

        if (typeof ref === 'function') return ref(element)

        if (ref) ref.current = element
      }}
      {...props}
    >
      <ol aria-label={label} className="ui-reorderable-list__items" data-slot="reorderable-list-items">
        {displayed.map((item, index) => {
          const grabbed = session?.id === item.id

          return (
            <li
              className="ui-reorderable-list__item"
              data-disabled={item.disabled ? '' : undefined}
              data-label={item.label}
              data-slot="reorderable-list-item"
              data-state={grabbed ? rootState : undefined}
              data-value={item.id}
              key={item.id}
            >
              <button
                aria-describedby={instructionsId}
                aria-label={formatLumenMessageTemplate(copy.handle, { item: item.label })}
                aria-pressed={grabbed}
                className="ui-reorderable-list__handle"
                data-slot="reorderable-list-handle"
                disabled={item.disabled}
                hidden={!enhanced}
                onBlur={handleBlur}
                onClick={() => {
                  handleClick(item)
                }}
                onPointerDown={event => {
                  handlePointerDown(event, item)
                }}
                type="button"
              >
                {renderCatalogIconSvg(GripVertical)}
              </button>
              <div className="ui-reorderable-list__content" data-slot="reorderable-list-content">
                {renderItem ? (
                  renderItem(item)
                ) : (
                  <>
                    {item.label}
                    {item.description === undefined ? null : (
                      <span className="ui-reorderable-list__description" data-slot="reorderable-list-description">
                        {item.description}
                      </span>
                    )}
                  </>
                )}
              </div>
              <div
                className="ui-reorderable-list__moves"
                data-slot="reorderable-list-moves"
                hidden={!enhanced || !moveButtons}
              >
                <button
                  aria-disabled={Boolean(item.disabled) || index === 0}
                  aria-label={formatLumenMessageTemplate(copy.moveUp, { item: item.label })}
                  className="ui-reorderable-list__move"
                  data-slot="reorderable-list-move-up"
                  onClick={() => {
                    if (!item.disabled && index > 0) moveBy(item, -1)
                  }}
                  type="button"
                >
                  {renderCatalogIconSvg(ChevronUp)}
                </button>
                <button
                  aria-disabled={Boolean(item.disabled) || index === displayed.length - 1}
                  aria-label={formatLumenMessageTemplate(copy.moveDown, { item: item.label })}
                  className="ui-reorderable-list__move"
                  data-slot="reorderable-list-move-down"
                  onClick={() => {
                    if (!item.disabled && index < displayed.length - 1) moveBy(item, 1)
                  }}
                  type="button"
                >
                  {renderCatalogIconSvg(ChevronDown)}
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <p className="ui-reorderable-list__instructions" data-slot="reorderable-list-instructions" id={instructionsId}>
        {copy.instructions}
      </p>
      <span
        aria-atomic="true"
        aria-live="polite"
        className="ui-reorderable-list__status"
        data-slot="reorderable-list-status"
        role="status"
      >
        {announcement}
      </span>
    </div>
  )
}
