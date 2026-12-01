import { moveLumenMediaItem } from './media-workspace.js'
import { formatLumenMessageTemplate, resolveLumenMessageOverrides } from './message-template.js'

/**
 * Copy for ReorderableList controls and announcements. `{item}` is the item label, `{position}`
 * its one-based position, and `{count}` the number of items.
 */
export interface LumenReorderableListLabels {
  canceled: string
  dropped: string
  grabbed: string
  handle: string
  instructions: string
  moveDown: string
  moveUp: string
  moved: string
}

export const lumenReorderableListLabels: Readonly<LumenReorderableListLabels> = {
  canceled: 'Reorder canceled. {item} returned to position {position} of {count}.',
  dropped: 'Dropped {item} at position {position} of {count}.',
  grabbed: 'Grabbed {item}. Position {position} of {count}.',
  handle: 'Reorder {item}',
  instructions:
    'Press Space or Enter on a reorder handle to grab an item. Use the up and down arrow keys to move it, Space or Enter to drop it, and Escape to cancel.',
  moveDown: 'Move {item} down',
  moveUp: 'Move {item} up',
  moved: 'Moved {item} to position {position} of {count}.'
}

export const resolveLumenReorderableListLabels = (overrides?: unknown): LumenReorderableListLabels =>
  resolveLumenMessageOverrides({ ...lumenReorderableListLabels }, overrides)

export type LumenReorderableListMessage = Exclude<keyof LumenReorderableListLabels, 'instructions'>

/** Formats one ReorderableList message for an item at a zero-based index. */
export const formatLumenReorderMessage = (
  labels: LumenReorderableListLabels,
  message: LumenReorderableListMessage,
  item: string,
  index: number,
  count: number
): string => formatLumenMessageTemplate(labels[message], { count, item, position: index + 1 })

/** Detail of the `ui:reorder` event and the React `onReorder` callback. */
export interface LumenReorderDetail {
  /** Zero-based index the item started from. */
  from: number
  /** Stable ID of the moved item. */
  id: string
  /** Item IDs in their new order. */
  order: string[]
  /** Zero-based index the item was dropped at. */
  to: number
}

export interface LumenReorderableItem {
  disabled?: boolean
  id: string
}

/**
 * Moves the item at `from` to `to` and returns a new array. Out-of-range, fractional, or disabled
 * requests return the original order, as `moveLumenMediaItem` does.
 */
export const moveLumenReorderableItem = <Item extends LumenReorderableItem>(
  items: readonly Item[],
  from: number,
  to: number
): Item[] => {
  const item = Number.isInteger(from) ? items[from] : undefined

  return item ? moveLumenMediaItem(items, item.id, to) : [...items]
}

/** Builds the event detail for a committed move, or `null` when the order did not change. */
export const createLumenReorderDetail = (
  order: readonly string[],
  id: string,
  from: number
): LumenReorderDetail | null => {
  const to = order.indexOf(id)

  if (to < 0 || to === from) return null

  return { from, id, order: [...order], to }
}

export type LumenReorderKeyAction = 'cancel' | 'first' | 'last' | 'next' | 'previous'

/** Maps a key pressed while an item is grabbed. Space and Enter drop through native button activation. */
export const resolveLumenReorderKey = (key: string): LumenReorderKeyAction | undefined => {
  switch (key) {
    case 'ArrowUp':
      return 'previous'

    case 'ArrowDown':
      return 'next'

    case 'Home':
      return 'first'

    case 'End':
      return 'last'

    case 'Escape':
      return 'cancel'

    default:
      return undefined
  }
}

/** Target index for a keyboard move, clamped to the list. */
export const resolveLumenReorderKeyTarget = (
  action: Exclude<LumenReorderKeyAction, 'cancel'>,
  index: number,
  count: number
): number => {
  const last = Math.max(0, count - 1)

  switch (action) {
    case 'first':
      return 0

    case 'last':
      return last

    case 'previous':
      return Math.max(0, index - 1)

    case 'next':
      return Math.min(last, index + 1)
  }
}

/**
 * Index a dragged item should take for a pointer at `position`, given the vertical midpoints of the
 * other items in display order. Non-finite input keeps the item where it is.
 */
export const resolveLumenReorderPointerIndex = (
  midpoints: readonly number[],
  position: number,
  current: number
): number => {
  if (!Number.isFinite(position)) return current

  let index = 0

  for (const midpoint of midpoints) {
    if (Number.isFinite(midpoint) && position > midpoint) index += 1
  }

  return index
}

/** Distance in CSS pixels a pointer must travel on a handle before a drag starts. */
export const lumenReorderDragThreshold = 4

export interface LumenReorderableListControllerOptions {
  /** Reads the current label overrides; defaults to the root's `data-label-*` attributes. */
  getLabels?: () => Partial<LumenReorderableListLabels>
}

export interface LumenReorderableListController {
  /** Cancels an active grab or drag and restores the original order. */
  cancel: () => void
  /** Removes listeners and returns the markup to its no-script state. */
  destroy: () => void
  /** Re-reads items, adds missing controls, and refreshes their names. */
  sync: () => void
}

/** Root attributes the DOM controller reads label overrides from. */
export const lumenReorderableListLabelAttributes: Readonly<Record<keyof LumenReorderableListLabels, string>> = {
  canceled: 'data-label-canceled',
  dropped: 'data-label-dropped',
  grabbed: 'data-label-grabbed',
  handle: 'data-label-handle',
  instructions: 'data-label-instructions',
  moveDown: 'data-label-move-down',
  moveUp: 'data-label-move-up',
  moved: 'data-label-moved'
}

const readAttributeLabels = (root: HTMLElement): Partial<LumenReorderableListLabels> => {
  const labels: Partial<LumenReorderableListLabels> = {}

  for (const [key, attribute] of Object.entries(lumenReorderableListLabelAttributes)) {
    const value = root.getAttribute(attribute)

    if (value !== null) Reflect.set(labels, key, value)
  }

  return labels
}

const svgNamespace = 'http://www.w3.org/2000/svg'

const createIcon = (document: Document, path: string): SVGSVGElement => {
  const svg = document.createElementNS(svgNamespace, 'svg')
  const shape = document.createElementNS(svgNamespace, 'path')

  svg.setAttribute('viewBox', '0 0 24 24')

  svg.setAttribute('aria-hidden', 'true')

  svg.setAttribute('focusable', 'false')

  shape.setAttribute('d', path)

  svg.append(shape)

  return svg
}

/** Grip, chevron-up, and chevron-down icon paths shared by every adapter. */
export const lumenReorderableListIcons = {
  down: 'm6 9 6 6 6-6',
  handle: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  up: 'm18 15-6-6-6 6'
} as const

const createControl = (document: Document, className: string, slot: string, icon: string): HTMLButtonElement => {
  const button = document.createElement('button')

  button.type = 'button'

  button.className = className

  button.dataset.slot = slot

  button.dataset.ui = 'generated'

  button.append(createIcon(document, icon))

  return button
}

interface ActiveSession {
  id: string
  input: 'keyboard' | 'pointer'
  item: HTMLElement
  origin: number
  originalOrder: HTMLElement[]
}

interface PointerState {
  active: boolean
  handle: HTMLElement
  item: HTMLElement
  pointerId: number
  startY: number
}

let nextGeneratedId = 0

/**
 * Enhances rendered ReorderableList markup: a `[data-slot="reorderable-list-items"]` list whose
 * `[data-slot="reorderable-list-item"]` children carry a stable `data-value`. The controller reveals
 * (or adds) a drag handle per item, plus Move up and Move down buttons when the root has
 * `data-move-buttons`. It reorders the DOM directly and dispatches a cancelable `ui:reorder` event
 * after each committed move; canceling the event restores the previous order.
 */
export const createLumenReorderableListController = (
  root: HTMLElement,
  options: LumenReorderableListControllerOptions = {}
): LumenReorderableListController => {
  const document = root.ownerDocument
  const abort = new AbortController()
  const { signal } = abort
  const generated = new Set<Element>()
  let session: ActiveSession | undefined
  let pointer: PointerState | undefined
  let suppressClick = false
  let moving = false
  let observer: MutationObserver | undefined

  const labels = (): LumenReorderableListLabels =>
    resolveLumenReorderableListLabels(options.getLabels ? options.getLabels() : readAttributeLabels(root))

  const owns = (element: Element | null): boolean => element?.closest('[data-ui-reorderable-list]') === root

  const list = (): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-items"]')).find(owns)

  const items = (): HTMLElement[] => {
    const container = list()

    return container
      ? Array.from(container.children).filter(
          (child): child is HTMLElement =>
            child instanceof HTMLElement && child.dataset.slot === 'reorderable-list-item'
        )
      : []
  }

  const part = (item: HTMLElement, slot: string): HTMLElement | undefined =>
    Array.from(item.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(
      element => element.closest('[data-slot="reorderable-list-item"]') === item
    )

  const itemId = (item: HTMLElement): string => {
    const value = item.dataset.value?.trim()

    if (value) return value

    nextGeneratedId += 1

    item.dataset.value = item.id || `ui-reorderable-item-${nextGeneratedId}`

    return item.dataset.value
  }

  const itemLabel = (item: HTMLElement): string =>
    item.dataset.label?.trim() || part(item, 'reorderable-list-content')?.textContent.trim() || itemId(item)

  const isDisabled = (item: HTMLElement): boolean =>
    item.hasAttribute('data-disabled') || item.getAttribute('aria-disabled') === 'true'

  const status = (): HTMLElement => {
    const existing = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-status"]')).find(owns)

    if (existing) return existing

    const region = document.createElement('span')

    region.className = 'ui-reorderable-list__status'

    region.dataset.slot = 'reorderable-list-status'

    region.setAttribute('role', 'status')

    region.setAttribute('aria-live', 'polite')

    region.setAttribute('aria-atomic', 'true')

    generated.add(region)

    root.append(region)

    return region
  }

  const announce = (message: LumenReorderableListMessage, item: HTMLElement): void => {
    const current = items()
    const text = formatLumenReorderMessage(labels(), message, itemLabel(item), current.indexOf(item), current.length)

    status().textContent = text
  }

  const ensureContent = (item: HTMLElement): void => {
    if (part(item, 'reorderable-list-content')) return

    const content = document.createElement('div')

    content.className = 'ui-reorderable-list__content'

    content.dataset.slot = 'reorderable-list-content'

    content.append(...Array.from(item.childNodes))

    item.append(content)
  }

  const ensureControls = (item: HTMLElement): void => {
    ensureContent(item)

    let handle = part(item, 'reorderable-list-handle')

    if (!handle) {
      handle = createControl(
        document,
        'ui-reorderable-list__handle',
        'reorderable-list-handle',
        lumenReorderableListIcons.handle
      )

      generated.add(handle)

      item.prepend(handle)
    }

    let moves = part(item, 'reorderable-list-moves')

    if (!moves) {
      moves = document.createElement('div')

      moves.className = 'ui-reorderable-list__moves'

      moves.dataset.slot = 'reorderable-list-moves'

      moves.append(
        createControl(document, 'ui-reorderable-list__move', 'reorderable-list-move-up', lumenReorderableListIcons.up),
        createControl(
          document,
          'ui-reorderable-list__move',
          'reorderable-list-move-down',
          lumenReorderableListIcons.down
        )
      )

      generated.add(moves)

      item.append(moves)
    }
  }

  const instructionsId = (): string => {
    const existing = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-instructions"]')).find(
      owns
    )
    const instructions = existing ?? document.createElement('p')

    if (!existing) {
      instructions.className = 'ui-reorderable-list__instructions'

      instructions.dataset.slot = 'reorderable-list-instructions'

      generated.add(instructions)

      root.append(instructions)
    }

    const text = labels().instructions

    if (instructions.textContent !== text) instructions.textContent = text

    if (!instructions.id) {
      nextGeneratedId += 1

      instructions.id = `ui-reorderable-list-instructions-${nextGeneratedId}`
    }

    return instructions.id
  }

  const sync = (): void => {
    const current = items()
    const copy = labels()
    const showMoves = root.hasAttribute('data-move-buttons') && root.dataset.moveButtons !== 'false'

    for (const [index, item] of current.entries()) {
      ensureControls(item)

      const label = itemLabel(item)
      const disabled = isDisabled(item)
      const handle = part(item, 'reorderable-list-handle')
      const moves = part(item, 'reorderable-list-moves')
      const up = part(item, 'reorderable-list-move-up')
      const down = part(item, 'reorderable-list-move-down')

      itemId(item)

      item.classList.add('ui-reorderable-list__item')

      if (handle instanceof HTMLButtonElement) {
        handle.hidden = false

        handle.disabled = disabled

        handle.setAttribute('aria-label', formatLumenMessageTemplate(copy.handle, { item: label }))

        handle.setAttribute('aria-pressed', String(session?.item === item))

        handle.setAttribute('aria-describedby', instructionsId())
      }

      if (moves) moves.hidden = !showMoves

      if (up) {
        up.setAttribute('aria-label', formatLumenMessageTemplate(copy.moveUp, { item: label }))

        up.setAttribute('aria-disabled', String(disabled || index === 0))
      }

      if (down) {
        down.setAttribute('aria-label', formatLumenMessageTemplate(copy.moveDown, { item: label }))

        down.setAttribute('aria-disabled', String(disabled || index === current.length - 1))
      }
    }

    // The live region must exist before the first announcement for it to be spoken.
    status()

    root.dataset.enhanced = 'true'
  }

  /** Moves the item's element to `index`, keeping focus on the control that had it. */
  const place = (item: HTMLElement, index: number): void => {
    const container = list()

    if (!container) return

    const others = items().filter(candidate => candidate !== item)
    const reference = others[index] ?? null
    const { activeElement } = document
    const focused = activeElement instanceof HTMLElement && item.contains(activeElement) ? activeElement : undefined

    if (item.nextElementSibling === reference && item.parentElement === container) return

    moving = true

    container.insertBefore(item, reference)

    if (focused && document.activeElement !== focused) focused.focus({ preventScroll: true })

    moving = false
  }

  const setState = (item: HTMLElement | undefined, state: 'dragging' | 'grabbed' | undefined): void => {
    for (const candidate of items()) {
      if (candidate === item && state) candidate.dataset.state = state
      else delete candidate.dataset.state
    }

    if (state) root.dataset.state = state
    else delete root.dataset.state
  }

  const begin = (item: HTMLElement, input: ActiveSession['input']): void => {
    const current = items()

    session = { id: itemId(item), input, item, origin: current.indexOf(item), originalOrder: current }

    setState(item, input === 'pointer' ? 'dragging' : 'grabbed')

    sync()

    if (input === 'keyboard') announce('grabbed', item)
  }

  const restore = (order: readonly HTMLElement[]): void => {
    const container = list()

    if (!container) return

    moving = true

    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : undefined

    for (const item of order) if (item.parentElement === container) container.append(item)

    if (focused?.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true })

    moving = false
  }

  const end = (): void => {
    session = undefined

    setState(undefined, undefined)

    sync()
  }

  /** Dispatches `ui:reorder`; a canceled event puts the previous order back. */
  const commit = (item: HTMLElement, origin: number, originalOrder: readonly HTMLElement[]): boolean => {
    const order = items().map(itemId)
    const detail = createLumenReorderDetail(order, itemId(item), origin)

    if (!detail) return true

    const accepted = root.dispatchEvent(
      new CustomEvent<LumenReorderDetail>('ui:reorder', { bubbles: true, cancelable: true, detail })
    )

    if (!accepted) restore(originalOrder)

    return accepted
  }

  const drop = (): void => {
    const active = session

    if (!active) return

    end()

    const accepted = commit(active.item, active.origin, active.originalOrder)

    if (accepted) announce('dropped', active.item)
    else announce('canceled', active.item)
  }

  const cancel = (): void => {
    const active = session

    pointer = undefined

    if (!active) return

    restore(active.originalOrder)

    end()

    announce('canceled', active.item)
  }

  const itemFor = (target: EventTarget | null): HTMLElement | undefined => {
    if (!(target instanceof Element)) return undefined

    const item = target.closest<HTMLElement>('[data-slot="reorderable-list-item"]')

    return item && owns(item) && items().includes(item) ? item : undefined
  }

  const controlFor = (target: EventTarget | null, slot: string): HTMLElement | undefined => {
    if (!(target instanceof Element)) return undefined

    const control = target.closest<HTMLElement>(`[data-slot="${slot}"]`)

    return control && owns(control) ? control : undefined
  }

  const moveBy = (item: HTMLElement, direction: -1 | 1): void => {
    const current = items()
    const from = current.indexOf(item)
    const to = from + direction

    if (session || isDisabled(item) || to < 0 || to >= current.length) return

    place(item, to)

    sync()

    if (commit(item, from, current)) announce('moved', item)
  }

  const toggleGrab = (handle: HTMLElement): void => {
    if (suppressClick) {
      suppressClick = false

      return
    }

    const item = itemFor(handle)

    if (!item || isDisabled(item)) return

    if (session?.item === item) {
      drop()

      return
    }

    if (session) cancel()

    begin(item, 'keyboard')
  }

  const activateMoveButton = (target: EventTarget | null): void => {
    const up = controlFor(target, 'reorderable-list-move-up')
    const control = up ?? controlFor(target, 'reorderable-list-move-down')
    const item = itemFor(control ?? null)

    if (!control || !item || control.getAttribute('aria-disabled') === 'true') return

    moveBy(item, up ? -1 : 1)
  }

  root.addEventListener(
    'click',
    event => {
      const handle = controlFor(event.target, 'reorderable-list-handle')

      if (handle) toggleGrab(handle)
      else activateMoveButton(event.target)
    },
    { signal }
  )

  root.addEventListener(
    'keydown',
    event => {
      if (event.defaultPrevented || event.isComposing) return

      const active = session

      if (!active) return

      const action = resolveLumenReorderKey(event.key)

      if (!action) return

      event.preventDefault()

      if (action === 'cancel') {
        cancel()

        return
      }

      if (active.input !== 'keyboard') return

      const current = items()
      const target = resolveLumenReorderKeyTarget(action, current.indexOf(active.item), current.length)

      if (target === current.indexOf(active.item)) return

      place(active.item, target)

      sync()

      announce('moved', active.item)
    },
    { signal }
  )

  root.addEventListener(
    'focusout',
    event => {
      const active = session

      if (moving || active?.input !== 'keyboard') return

      const next = event.relatedTarget

      if (next instanceof Node && active.item.contains(next)) return

      cancel()
    },
    { signal }
  )

  root.addEventListener(
    'pointerdown',
    event => {
      const handle = controlFor(event.target, 'reorderable-list-handle')
      const item = itemFor(handle ?? null)

      if (!handle || !item || isDisabled(item) || (event.pointerType === 'mouse' && event.button !== 0)) return

      pointer = { active: false, handle, item, pointerId: event.pointerId, startY: event.clientY }
    },
    { signal }
  )

  root.addEventListener(
    'pointermove',
    event => {
      const state = pointer

      if (state?.pointerId !== event.pointerId) return

      if (!state.active) {
        if (Math.abs(event.clientY - state.startY) < lumenReorderDragThreshold) return

        state.active = true

        if (session) cancel()

        pointer = state

        if (typeof state.handle.setPointerCapture === 'function') {
          try {
            state.handle.setPointerCapture(event.pointerId)
          } catch {
            // The pointer may already be released; the drag still follows bubbling move events.
          }
        }

        begin(state.item, 'pointer')
      }

      event.preventDefault()

      const others = items().filter(candidate => candidate !== state.item)

      const midpoints = others.map(candidate => {
        const rect = candidate.getBoundingClientRect()

        return rect.top + rect.height / 2
      })

      const current = items().indexOf(state.item)
      const target = resolveLumenReorderPointerIndex(midpoints, event.clientY, current)

      if (target !== current) place(state.item, target)
    },
    { signal }
  )

  const finishPointer = (event: PointerEvent, commitMove: boolean): void => {
    const state = pointer

    if (state?.pointerId !== event.pointerId) return

    pointer = undefined

    if (!state.active) return

    suppressClick = commitMove

    if (commitMove) drop()
    else cancel()
  }

  root.addEventListener(
    'pointerup',
    event => {
      finishPointer(event, true)
    },
    { signal }
  )

  root.addEventListener(
    'pointercancel',
    event => {
      finishPointer(event, false)
    },
    { signal }
  )

  sync()

  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => {
      if (!moving) sync()
    })

    const container = list()

    if (container) observer.observe(container, { childList: true })
  }

  return {
    cancel,
    destroy: () => {
      if (session) cancel()

      abort.abort()

      observer?.disconnect()

      for (const element of generated) element.remove()

      generated.clear()

      for (const item of items()) {
        delete item.dataset.state

        const handle = part(item, 'reorderable-list-handle')
        const moves = part(item, 'reorderable-list-moves')

        if (handle) handle.hidden = true

        if (moves) moves.hidden = true
      }

      delete root.dataset.enhanced

      delete root.dataset.state
    },
    sync
  }
}
