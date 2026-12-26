import { formatLumenMessageTemplate } from './message-template.js'
import {
  describeLumenSeatSelection,
  findClosestLumenSeat,
  type LumenSeatDirection,
  type LumenSeatMapGeometry,
  lumenSeatMapLabels,
  moveLumenSeat,
  normalizeLumenSeatMapLayout,
  normalizeLumenSeatMax
} from './seat-map.js'
import { readMapScrollLeft, writeMapScrollLeft } from './world-map-navigation.js'

export interface LumenSeatMapChangeDetail {
  /** Values of the chosen seats, in map order. */
  selected: string[]
}

export const lumenSeatMapChangeEvent = 'ui:seat-map-change'

const inputSelector = 'input.ui-seat-map__input'
const rowSelector = '.ui-seat-map__row'
const seatSelector = '.ui-seat-map__seat'
const summarySelector = '.ui-seat-map__summary'

/** What the controller reads from the markup besides the seats themselves. */
const watchedAttributes = [
  'data-max',
  'data-none-label',
  'data-required',
  'data-required-label',
  'data-selected-label',
  'disabled',
  'value'
] as const

const arrows = new Map<string, LumenSeatDirection>([
  ['ArrowDown', 'down'],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'up']
])

interface SeatMapBinding {
  count: number
  destroy: () => void
}

const bindings = new WeakMap<HTMLElement, SeatMapBinding>()

/** Viewports that already opened at their center, so a new binding leaves their scroll position alone. */
const openedViewports = new WeakSet<HTMLElement>()

const isSameSelection = (first: readonly string[], second: readonly string[]): boolean => {
  const values = new Set(first)

  return first.length === second.length && second.every(value => values.has(value))
}

const readNumber = (value: string | undefined, fallback: number): number => {
  const number = Number.parseFloat(value ?? '')

  return Number.isFinite(number) ? number : fallback
}

/** The rendered positions, with each seat's place in the list as its id because values can repeat in markup. */
const readGeometry = (
  root: HTMLElement,
  seats: readonly HTMLInputElement[]
): Pick<LumenSeatMapGeometry, 'layout' | 'seats'> => {
  const rows = new Map<Element | null, number>()

  return {
    layout: normalizeLumenSeatMapLayout(root.dataset.layout),
    seats: seats.map((input, index) => {
      const group = input.closest(rowSelector)
      const row = rows.get(group) ?? rows.size
      const style = input.closest<HTMLElement>(seatSelector)?.style

      rows.set(group, row)

      return {
        id: String(index),
        row,
        section: '',
        x: readNumber(style?.getPropertyValue('--ui-seat-x'), index),
        y: readNumber(style?.getPropertyValue('--ui-seat-y'), row)
      }
    })
  }
}

/**
 * Opens a plan that is wider than its viewport at its first chosen seat, or else at its center. Returns
 * whether that is settled; a hidden plan, or one that fits, may still need it later.
 */
const openViewport = (viewport: HTMLElement, chosen: HTMLElement | undefined): boolean => {
  // The visitor, or the browser going back to this page, already chose a position.
  if (openedViewports.has(viewport) || viewport.scrollLeft !== 0) {
    openedViewports.add(viewport)

    return true
  }

  const overflow = viewport.scrollWidth - viewport.clientWidth

  if (viewport.clientWidth === 0 || overflow <= 0) return false

  openedViewports.add(viewport)

  let left = overflow / 2

  if (chosen) {
    const frame = viewport.getBoundingClientRect()
    const seat = chosen.getBoundingClientRect()
    const offset = seat.left - frame.left - viewport.clientLeft

    left = readMapScrollLeft(viewport) + offset - (viewport.clientWidth - seat.width) / 2
  }

  writeMapScrollLeft(viewport, Math.min(overflow, left))

  return true
}

const createBinding = (root: HTMLElement): (() => void) | undefined => {
  const view = root.ownerDocument.defaultView

  if (!view) return undefined

  const abort = new AbortController()
  const { signal } = abort
  const authoredTabIndexes = new WeakMap<HTMLInputElement, string | null>()
  let tabStop: HTMLInputElement | undefined
  let requiredSeat: HTMLInputElement | undefined
  let selection: string[] = []
  let resetTimer: ReturnType<typeof view.setTimeout> | undefined
  /** The column where a vertical move began, kept while it goes through rows that have no seat there. */
  let course: { column: number; input: HTMLInputElement } | undefined

  const readSeats = (): HTMLInputElement[] => [...root.querySelectorAll<HTMLInputElement>(inputSelector)]

  const seatFrom = (target: EventTarget | null): HTMLInputElement | null =>
    target instanceof view.Element ? target.closest<HTMLInputElement>(inputSelector) : null

  // A checked seat that is no longer available isn't submitted, and nobody can uncheck it.
  const readChosen = (seats: readonly HTMLInputElement[]): HTMLInputElement[] =>
    seats.filter(seat => seat.checked && !seat.disabled)

  const readSummary = (): HTMLElement | null => root.querySelector<HTMLElement>(summarySelector)

  const describe = (values: readonly string[]): string =>
    describeLumenSeatSelection(values, {
      none: root.dataset.noneLabel?.trim() || lumenSeatMapLabels.none,
      selected: root.dataset.selectedLabel?.trim() || lumenSeatMapLabels.selected
    })

  const writeTabStop = (seats: readonly HTMLInputElement[]): void => {
    // A disabled fieldset doesn't matter here: it takes every seat out of the tab order at once.
    if (!tabStop || tabStop.disabled || !seats.includes(tabStop)) {
      tabStop = readChosen(seats)[0] ?? seats.find(seat => !seat.disabled)
    }

    for (const seat of seats) {
      const tabIndex = seat === tabStop ? '0' : '-1'

      if (!authoredTabIndexes.has(seat)) authoredTabIndexes.set(seat, seat.getAttribute('tabindex'))

      if (seat.getAttribute('tabindex') !== tabIndex) seat.setAttribute('tabindex', tabIndex)
    }
  }

  /** Native checkboxes can't require one of a group, so the first available seat carries the message. */
  const writeRequired = (seats: readonly HTMLInputElement[], values: readonly string[]): void => {
    const isMissing = root.hasAttribute('data-required') && root.dataset.required !== 'false' && values.length === 0
    const next = isMissing ? seats.find(seat => !seat.disabled) : undefined

    if (requiredSeat && requiredSeat !== next) requiredSeat.setCustomValidity('')

    next?.setCustomValidity(root.dataset.requiredLabel?.trim() || lumenSeatMapLabels.required)

    requiredSeat = next
  }

  /** A seat that is taken can't keep the focus. The closest free seat gets it, or else the plan. */
  const rescueFocus = (seats: readonly HTMLInputElement[]): void => {
    const scope = root.getRootNode()
    const active = scope instanceof view.Document || scope instanceof view.ShadowRoot ? scope.activeElement : null
    const lost = active instanceof view.HTMLInputElement ? seats.indexOf(active) : -1
    const isDisabled = root instanceof view.HTMLFieldSetElement && root.disabled

    if (lost < 0 || (!isDisabled && !seats[lost]?.disabled)) return

    const next = isDisabled
      ? undefined
      : findClosestLumenSeat(readGeometry(root, seats), String(lost), id => seats[Number(id)]?.disabled === false)

    const target = next === undefined ? root.querySelector<HTMLElement>('.ui-seat-map__viewport') : seats[Number(next)]

    target?.focus({ preventScroll: true })
  }

  /** Follows the markup, and reports the selection when it changed for another reason than a form reset. */
  const update = (isReset = false): void => {
    const seats = readSeats()

    rescueFocus(seats)

    // A seat taken out of circulation must stay unchecked when it becomes available again.
    // Disabling an entire fieldset leaves each input's own disabled property alone.
    for (const seat of seats) if (seat.disabled && seat.checked) seat.checked = false

    const next = readChosen(seats).map(seat => seat.value)
    const summary = readSummary()
    const text = describe(next)
    const isChanged = !isSameSelection(selection, next)

    selection = next

    writeTabStop(seats)

    writeRequired(seats, next)

    if (summary && summary.textContent !== text) summary.textContent = text

    if (!isChanged || isReset) return

    const detail: LumenSeatMapChangeDetail = { selected: [...next] }

    root.dispatchEvent(new view.CustomEvent(lumenSeatMapChangeEvent, { bubbles: true, composed: true, detail }))
  }

  const announceFull = (max: number): void => {
    const summary = readSummary()

    if (!summary) return

    const text = formatLumenMessageTemplate(root.dataset.fullLabel?.trim() || lumenSeatMapLabels.full, { max })

    // A live region stays silent when its text doesn't change, so a second refusal differs by a space.
    summary.textContent = summary.textContent === text ? `${text}\u00A0` : text
  }

  /** Moves the focus and the tab stop. Focus alone leaves a seat cut off when part of it is visible. */
  const moveTo = (seat: HTMLInputElement): void => {
    tabStop = seat

    writeTabStop(readSeats())

    seat.focus()

    if (typeof seat.scrollIntoView === 'function') seat.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const moveInDirection = (input: HTMLInputElement, direction: LumenSeatDirection): void => {
    const seats = readSeats()
    const geometry = readGeometry(root, seats)
    const from = geometry.seats[seats.indexOf(input)]

    if (!from) return

    const isVertical = direction === 'up' || direction === 'down'
    const column = isVertical && course?.input === input ? course.column : from.x

    const id = moveLumenSeat(
      geometry,
      from.id,
      direction,
      candidate => seats[Number(candidate)]?.disabled === false,
      column
    )

    const target = id === undefined ? undefined : seats[Number(id)]

    if (!target) return

    course = isVertical ? { column, input: target } : undefined

    moveTo(target)
  }

  const moveInRow = (input: HTMLInputElement, key: 'End' | 'Home'): void => {
    const row = input.closest(rowSelector) ?? root
    const seats = [...row.querySelectorAll<HTMLInputElement>(inputSelector)].filter(seat => !seat.disabled)
    const target = key === 'Home' ? seats[0] : seats.at(-1)

    course = undefined

    if (target) moveTo(target)
  }

  root.addEventListener(
    'keydown',
    event => {
      const input = seatFrom(event.target)
      const isModified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey

      if (!input || isModified || event.defaultPrevented || event.isComposing) return

      // Seats keep their physical places on right-to-left pages, so the arrows need no mirroring.
      const direction = arrows.get(event.key)

      if (direction) moveInDirection(input, direction)
      else if (event.key === 'Home' || event.key === 'End') moveInRow(input, event.key)
      else return

      // Also at an edge, where the page would start to scroll under the focused seat.
      event.preventDefault()
    },
    { signal }
  )

  root.addEventListener(
    'focusin',
    event => {
      const input = seatFrom(event.target)

      if (!input || input === tabStop) return

      tabStop = input

      writeTabStop(readSeats())
    },
    { signal }
  )

  // The browser flips a checkbox before its click event, so this recovers the selection before the click,
  // including changes that a script made since the last event.
  root.addEventListener(
    'click',
    event => {
      const input = seatFrom(event.target)

      if (!input) return

      selection = readSeats()
        .filter(seat => !seat.disabled && seat.checked !== (seat === input))
        .map(seat => seat.value)
    },
    { capture: true, signal }
  )

  // A form can read FormData on input, before change. Apply the limit for both events, but
  // report the choice only on change and don't overwrite a refusal just announced on input.
  let refused: HTMLInputElement | undefined

  const handleChoice = (event: Event): void => {
    const input = seatFrom(event.target)

    if (!input) return

    if (event.type === 'change' && input === refused && !input.checked) {
      refused = undefined
      return
    }

    refused = undefined
    const max = normalizeLumenSeatMax(root.dataset.max)

    if (input.checked && max !== undefined) {
      const others = readChosen(readSeats()).filter(seat => seat !== input)

      if (max === 1) {
        for (const seat of others) seat.checked = false
      } else if (others.length >= max) {
        input.checked = false

        if (event.type === 'input') refused = input

        announceFull(max)

        return
      }
    }

    if (event.type === 'change') update()
  }

  root.addEventListener('input', handleChoice, { capture: true, signal })
  root.addEventListener('change', handleChoice, { capture: true, signal })

  root.getRootNode().addEventListener(
    'reset',
    event => {
      const form = readSeats()[0]?.form

      if (!form || event.target !== form) return

      view.clearTimeout(resetTimer)

      // The controls get their values back after the event, unless a listener cancels it.
      resetTimer = view.setTimeout(() => {
        update(true)
      })
    },
    { capture: true, signal }
  )

  const observer = new view.MutationObserver(records => {
    const summary = readSummary()

    // Its own message in the summary is no reason to write the summary again.
    if (records.some(record => !summary?.contains(record.target))) update()
  })

  observer.observe(root, {
    attributeFilter: [...watchedAttributes],
    attributes: true,
    childList: true,
    subtree: true
  })

  selection = readChosen(readSeats()).map(seat => seat.value)

  update()

  const viewport = root.querySelector<HTMLElement>('.ui-seat-map__viewport')
  let resizeObserver: ResizeObserver | undefined

  if (viewport && !openViewport(viewport, readChosen(readSeats())[0]) && typeof view.ResizeObserver === 'function') {
    resizeObserver = new view.ResizeObserver(() => {
      if (openViewport(viewport, readChosen(readSeats())[0])) resizeObserver?.disconnect()
    })

    resizeObserver.observe(viewport)

    const plan = viewport.querySelector('.ui-seat-map__plan')

    if (plan) resizeObserver.observe(plan)
  }

  return () => {
    abort.abort()

    observer.disconnect()

    resizeObserver?.disconnect()

    view.clearTimeout(resetTimer)

    requiredSeat?.setCustomValidity('')

    for (const seat of readSeats()) {
      const authored = authoredTabIndexes.get(seat)

      if (authored === undefined) continue

      if (authored === null) seat.removeAttribute('tabindex')
      else seat.setAttribute('tabindex', authored)
    }
  }
}

/**
 * Enhances rendered SeatMap markup, whose native checkboxes already work and submit without it. It adds
 * one tab stop, arrow keys by the drawn position, Home and End in a row, the `data-max` and
 * `data-required` rules, the summary and the bubbling `ui:seat-map-change` event.
 *
 * It follows seats that are added, removed or disabled later, attribute changes and form reset, which
 * reports nothing, like a native reset. Focus moves only for a key press or when its seat is taken. A
 * plan that is wider than its viewport opens at its first chosen seat or its center, once. After setting
 * `checked` from a script, write the summary as well, or change the seats' markup. Binding a root twice
 * shares one controller; the last cleanup removes it.
 */
export const bindLumenSeatMap = (root: HTMLElement): (() => void) => {
  let binding = bindings.get(root)

  if (!binding) {
    const destroy = createBinding(root)

    if (!destroy) return () => undefined

    binding = { count: 0, destroy }

    bindings.set(root, binding)
  }

  const active = binding
  let isReleased = false

  active.count += 1

  return () => {
    if (isReleased) return

    isReleased = true

    active.count -= 1

    if (active.count > 0) return

    active.destroy()

    if (bindings.get(root) === active) bindings.delete(root)
  }
}
