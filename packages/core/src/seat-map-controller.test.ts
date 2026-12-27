// @vitest-environment jsdom
// cspell:words asiento asientos

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenSeatMapView,
  createLumenSeatRows,
  type LumenSeatMapViewOptions,
  type LumenSeatRowsOptions
} from './seat-map.js'
import { bindLumenSeatMap, type LumenSeatMapChangeDetail, lumenSeatMapChangeEvent } from './seat-map-controller.js'

interface FixtureOptions extends Partial<LumenSeatMapViewOptions> {
  attributes?: Record<string, string>
  pattern?: Partial<LumenSeatRowsOptions>
}

const cleanups: (() => void)[] = []

const bind = (root: HTMLElement): (() => void) => {
  const cleanup = bindLumenSeatMap(root)

  cleanups.push(cleanup)

  return cleanup
}

/** Three rows of six with an aisle, rendered from the shared view as the adapters do. */
const createSeatMap = ({ attributes = {}, pattern = {}, ...options }: FixtureOptions = {}): HTMLElement => {
  const view = createLumenSeatMapView({
    label: 'Seats',
    layout: 'cabin',
    rows: createLumenSeatRows({ pattern: 'ABC DEF', rows: 3, ...pattern }),
    ...options
  })

  const root = document.createElement('fieldset')
  const viewport = document.createElement('div')
  const plan = document.createElement('div')
  const summary = document.createElement('output')

  root.className = 'ui-seat-map'
  root.dataset.layout = view.layout
  viewport.className = 'ui-seat-map__viewport'
  plan.className = 'ui-seat-map__plan'
  summary.className = 'ui-seat-map__summary'
  summary.textContent = view.summary

  if (view.max !== undefined) root.dataset.max = String(view.max)

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  for (const group of view.groups) {
    const row = document.createElement('div')

    row.className = 'ui-seat-map__row'

    for (const seat of group.seats) {
      const label = document.createElement('label')
      const input = document.createElement('input')

      label.className = 'ui-seat-map__seat'
      label.style.setProperty('--ui-seat-x', seat.x)
      label.style.setProperty('--ui-seat-y', seat.y)
      input.className = 'ui-seat-map__input'
      input.type = 'checkbox'
      input.name = 'seats'
      input.value = seat.id
      input.defaultChecked = seat.checked
      input.disabled = seat.disabled
      label.append(input)
      row.append(label)
    }

    plan.append(row)
  }

  viewport.append(plan)
  root.append(viewport, summary)
  document.body.append(root)

  return root
}

const seat = (root: HTMLElement, id: string): HTMLInputElement => {
  const input = root.querySelector<HTMLInputElement>(`input[value="${id}"]`)

  if (!input) throw new Error(`Expected seat ${id}`)

  return input
}

const seats = (root: HTMLElement): HTMLInputElement[] => [
  ...root.querySelectorAll<HTMLInputElement>('.ui-seat-map__input')
]

const chosen = (root: HTMLElement): string[] =>
  seats(root)
    .filter(input => input.checked)
    .map(input => input.value)

const tabStops = (root: HTMLElement): string[] =>
  seats(root)
    .filter(input => input.tabIndex === 0)
    .map(input => input.value)

const summaryOf = (root: HTMLElement): string => root.querySelector('.ui-seat-map__summary')?.textContent ?? ''

const focused = (): string | undefined =>
  document.activeElement instanceof HTMLInputElement ? document.activeElement.value : undefined

const press = (key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  document.activeElement?.dispatchEvent(event)

  return event
}

const isChangeEvent = (event: Event): event is CustomEvent<LumenSeatMapChangeDetail> => event instanceof CustomEvent

/** Records the selection of every change event. */
const recordChanges = (target: EventTarget): string[][] => {
  const changes: string[][] = []

  target.addEventListener(lumenSeatMapChangeEvent, event => {
    if (isChangeEvent(event)) changes.push(event.detail.selected)
  })

  return changes
}

/** Lets mutation observers report. */
const settle = async (): Promise<void> => {
  await Promise.resolve()
}

const setSize = (element: Element, sizes: Partial<Record<'clientWidth' | 'scrollWidth', number>>): void => {
  for (const [name, value] of Object.entries(sizes)) Object.defineProperty(element, name, { configurable: true, value })
}

const viewportOf = (root: HTMLElement): HTMLElement => {
  const viewport = root.querySelector<HTMLElement>('.ui-seat-map__viewport')

  if (!viewport) throw new Error('Expected a viewport')

  return viewport
}

beforeEach(() => {
  document.body.replaceChildren()
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()

  vi.useRealTimers()

  vi.unstubAllGlobals()

  vi.restoreAllMocks()
})

describe('seat map binding', () => {
  it('shares one controller between bindings and removes it with the last cleanup', () => {
    const root = createSeatMap()
    const changes = recordChanges(root)

    seat(root, '1A').setAttribute('tabindex', '3')

    const first = bind(root)
    const second = bind(root)

    seat(root, '1B').click()

    expect(changes).toEqual([['1B']])

    first()

    first()

    seat(root, '1C').click()

    expect(changes).toHaveLength(2)

    second()

    seat(root, '1D').click()

    expect(changes).toHaveLength(2)
    expect(seat(root, '1A').getAttribute('tabindex')).toBe('3')
    expect(seat(root, '1B').hasAttribute('tabindex')).toBe(false)

    seat(root, '1B').focus()

    press('ArrowRight')

    expect(focused()).toBe('1B')
  })

  it('works again after a cleanup, and with no seats at all', () => {
    const root = createSeatMap()
    const changes = recordChanges(root)

    bind(root)()

    bind(root)

    seat(root, '1A').click()

    expect(changes).toEqual([['1A']])

    const empty = document.createElement('fieldset')

    expect(() => {
      bind(empty)()
    }).not.toThrow()
  })

  it('binds without an event and without taking the focus', () => {
    const root = createSeatMap({ selected: ['2C'] })
    const changes = recordChanges(root)

    bind(root)

    expect(changes).toEqual([])
    expect(document.activeElement).toBe(document.body)
    expect(summaryOf(root)).toBe('1 selected: 2C')
  })
})

describe('seat map keyboard', () => {
  it('has one tab stop: the first chosen seat, or else the first free one', () => {
    const chosenMap = createSeatMap({ selected: ['2C', '3A'] })
    const freeMap = createSeatMap({ pattern: { taken: ['1A', '1B'] } })

    bind(chosenMap)

    bind(freeMap)

    expect(tabStops(chosenMap)).toEqual(['2C'])
    expect(tabStops(freeMap)).toEqual(['1C'])
  })

  it('moves by the drawn position, over the aisle and unavailable seats, and stops at the edges', () => {
    const root = createSeatMap({ pattern: { taken: ['1D', '2C'] } })

    bind(root)

    seat(root, '1C').focus()

    expect(press('ArrowRight').defaultPrevented).toBe(true)
    expect(focused()).toBe('1E')
    expect(tabStops(root)).toEqual(['1E'])

    press('ArrowLeft')

    expect(focused()).toBe('1C')

    press('ArrowDown')

    // Seat 2C is taken, so this is the closest one in the next row.
    expect(focused()).toBe('2B')

    press('ArrowDown')

    expect(focused()).toBe('3C')
    expect(press('ArrowDown').defaultPrevented).toBe(true)
    expect(focused()).toBe('3C')
    expect(chosen(root)).toEqual([])
  })

  it('comes back to its column after a row that has no seat there', () => {
    const root = createSeatMap({ pattern: { taken: ['2A', '2B', '2C', '2D', '2E'] } })

    bind(root)

    seat(root, '1A').focus()

    press('ArrowDown')

    expect(focused()).toBe('2F')

    press('ArrowDown')

    expect(focused()).toBe('3A')

    press('ArrowRight')

    press('ArrowUp')

    press('ArrowUp')

    expect(focused()).toBe('1B')
  })

  it('goes to the ends of a row with Home and End', () => {
    const root = createSeatMap({ pattern: { held: ['2A'], taken: ['2F'] } })

    bind(root)

    seat(root, '2C').focus()

    expect(press('End').defaultPrevented).toBe(true)
    expect(focused()).toBe('2E')

    press('Home')

    expect(focused()).toBe('2B')
  })

  it('leaves other keys, modified arrows and handled events alone', () => {
    const root = createSeatMap()

    bind(root)

    seat(root, '2B').focus()

    for (const event of [
      press(' '),
      press('Tab'),
      press('ArrowRight', { ctrlKey: true }),
      press('ArrowRight', { shiftKey: true }),
      press('End', { metaKey: true }),
      press('ArrowRight', { isComposing: true })
    ]) {
      expect(event.defaultPrevented).toBe(false)
    }

    seat(root, '2B').addEventListener('keydown', event => {
      event.preventDefault()
    })

    press('ArrowRight')

    expect(focused()).toBe('2B')
  })

  it('keeps physical directions on a right-to-left page', () => {
    const root = createSeatMap({ attributes: { dir: 'rtl' } })

    bind(root)

    seat(root, '1B').focus()

    press('ArrowRight')

    expect(focused()).toBe('1C')
  })

  it('makes the seat that received the focus the tab stop', () => {
    const root = createSeatMap()

    bind(root)

    seat(root, '3E').focus()

    expect(tabStops(root)).toEqual(['3E'])
  })
})

describe('seat map selection', () => {
  it('reports every change once, in map order, to the page as well', () => {
    const root = createSeatMap()
    const changes = recordChanges(document)
    const events: Event[] = []

    root.addEventListener(lumenSeatMapChangeEvent, event => {
      events.push(event)
    })

    bind(root)

    seat(root, '2A').click()

    seat(root, '1F').click()

    seat(root, '2A').click()

    expect(changes).toEqual([['2A'], ['1F', '2A'], ['1F']])
    expect(events[0]).toMatchObject({ bubbles: true, composed: true })
    expect(summaryOf(root)).toBe('1 selected: 1F')

    seat(root, '1F').click()

    expect(summaryOf(root)).toBe('No seats selected')
  })

  it('refuses seats past the maximum, keeps the focus and announces every refusal', () => {
    const root = createSeatMap({ max: 2, selected: ['1A', '1B'] })
    const changes = recordChanges(root)
    const checkedInListener: boolean[] = []

    bind(root)

    root.addEventListener('change', event => {
      if (event.target instanceof HTMLInputElement) checkedInListener.push(event.target.checked)
    })

    seat(root, '1C').focus()

    seat(root, '1C').click()

    const first = summaryOf(root)

    seat(root, '1C').click()

    expect(chosen(root)).toEqual(['1A', '1B'])
    expect(checkedInListener).toEqual([false, false])
    expect(changes).toEqual([])
    expect(focused()).toBe('1C')
    expect(first).toBe('You can choose up to 2')
    expect(summaryOf(root).trim()).toBe(first)
    expect(summaryOf(root)).not.toBe(first)

    seat(root, '1A').click()

    expect(changes).toEqual([['1B']])
    expect(summaryOf(root)).toBe('1 selected: 1B')
  })

  it('keeps the refusal message until the selection changes', async () => {
    const root = createSeatMap({ max: 2, selected: ['1A', '1B'] })

    bind(root)

    seat(root, '1C').click()

    await settle()

    expect(summaryOf(root)).toBe('You can choose up to 2')
  })

  it.each([
    { expected: ['1C'], max: 1, selected: ['1A'] },
    { expected: ['1A', '1B'], max: 2, selected: ['1A', '1B'] }
  ])('applies max=$max before the form reads the input and change events', ({ expected, max, selected }) => {
    const form = document.body.appendChild(document.createElement('form'))
    const root = form.appendChild(createSeatMap({ max, selected }))
    const changes = recordChanges(root)
    const submitted: FormDataEntryValue[][] = []

    bind(root)

    for (const type of ['input', 'change']) {
      form.addEventListener(type, () => {
        submitted.push(new FormData(form).getAll('seats'))
      })
    }

    seat(root, '1C').click()
    expect(submitted).toEqual([expected, expected])
    expect(changes).toEqual(max === 1 ? [expected] : [])
  })

  it('also enforces the limit for a change dispatched without an input event', () => {
    const root = createSeatMap({ max: 2, selected: ['1A', '1B'] })
    const changes = recordChanges(root)

    bind(root)
    const extra = seat(root, '1C')
    extra.checked = true
    extra.dispatchEvent(new Event('change', { bubbles: true }))

    expect(chosen(root)).toEqual(['1A', '1B'])
    expect(summaryOf(root)).toBe('You can choose up to 2')
    expect(changes).toEqual([])
  })

  it('moves the only choice when the maximum is one', () => {
    const root = createSeatMap({ max: 1, selected: ['1A'] })
    const changes = recordChanges(root)

    bind(root)

    seat(root, '3F').click()

    expect(chosen(root)).toEqual(['3F'])
    expect(changes).toEqual([['3F']])

    seat(root, '3F').click()

    expect(changes).toEqual([['3F'], []])
  })

  it('keeps the selection when the maximum drops below it, and refuses new seats', async () => {
    const root = createSeatMap({ max: 4, selected: ['1A', '1B', '1C'] })
    const changes = recordChanges(root)

    bind(root)

    root.dataset.max = '2'

    await settle()

    expect(chosen(root)).toEqual(['1A', '1B', '1C'])

    seat(root, '1D').click()

    expect(chosen(root)).toEqual(['1A', '1B', '1C'])

    seat(root, '1A').click()

    expect(changes).toEqual([['1B', '1C']])
  })

  it('allows no seat with a maximum of zero and ignores an invalid one', () => {
    const none = createSeatMap({ attributes: { 'data-max': '0' } })
    const invalid = createSeatMap({ attributes: { 'data-max': 'many' } })

    bind(none)

    bind(invalid)

    seat(none, '1A').click()

    seat(invalid, '1A').click()

    seat(invalid, '1B').click()

    expect(chosen(none)).toEqual([])
    expect(chosen(invalid)).toEqual(['1A', '1B'])
  })

  it('counts seats that a script checked since the last event', () => {
    const root = createSeatMap({ max: 2 })
    const changes = recordChanges(root)

    bind(root)

    seat(root, '1A').checked = true

    seat(root, '1B').checked = true

    seat(root, '1C').click()

    expect(chosen(root)).toEqual(['1A', '1B'])

    seat(root, '1B').click()

    expect(changes.at(-1)).toEqual(['1A'])
  })

  it('writes custom labels without reading placeholders inside seat ids', () => {
    const root = createSeatMap({
      attributes: {
        'data-full-label': 'Máximo {max}',
        'data-none-label': 'Sin asientos',
        'data-selected-label': '{count}: {seats}'
      },
      max: 2,
      rows: [{ label: '1', seats: [{ id: '{count}' }, { id: 'B' }, { id: 'C' }] }]
    })

    bind(root)

    expect(summaryOf(root)).toBe('Sin asientos')

    seat(root, '{count}').click()

    seat(root, 'B').click()

    expect(summaryOf(root)).toBe('2: {count}, B')

    seat(root, 'C').click()

    expect(summaryOf(root)).toBe('Máximo 2')
  })
})

describe('seat map updates', () => {
  it('goes back to the initial selection with its form', () => {
    vi.useFakeTimers()

    const form = document.createElement('form')
    const root = createSeatMap({ selected: ['1A'] })

    document.body.append(form)

    form.append(root)

    const changes = recordChanges(root)

    bind(root)

    seat(root, '1B').click()

    form.reset()

    vi.runAllTimers()

    expect(changes).toEqual([['1A', '1B']])
    expect(summaryOf(root)).toBe('1 selected: 1A')
  })

  it('ignores a canceled reset and the reset of another form', () => {
    vi.useFakeTimers()

    const form = document.createElement('form')
    const other = document.createElement('form')
    const root = createSeatMap()

    document.body.append(form, other)

    form.append(root)

    form.addEventListener('reset', event => {
      event.preventDefault()
    })

    const changes = recordChanges(root)

    bind(root)

    seat(root, '1B').click()

    form.reset()

    other.reset()

    vi.runAllTimers()

    expect(changes).toEqual([['1B']])
    expect(summaryOf(root)).toBe('1 selected: 1B')
  })

  it('includes seats that arrive later in the tab order and the selection', async () => {
    const root = createSeatMap()
    const later = createSeatMap({ pattern: { rows: 1, start: 9 }, selected: ['9A'] })
    const row = later.querySelector('.ui-seat-map__row')

    later.remove()

    const changes = recordChanges(root)

    bind(root)

    if (row) root.querySelector('.ui-seat-map__plan')?.append(row)

    await settle()

    expect(changes).toEqual([['9A']])
    expect(tabStops(root)).toEqual(['1A'])
    expect(seat(root, '9B').tabIndex).toBe(-1)
  })

  it('reports seats that are taken or removed later, and moves the tab stop without the focus', async () => {
    const root = createSeatMap({ selected: ['1A', '1B'] })
    const changes = recordChanges(root)

    bind(root)

    seat(root, '1A').disabled = true

    await settle()

    expect(changes).toEqual([['1B']])
    expect(tabStops(root)).toEqual(['1B'])

    seat(root, '1B').closest('label')?.remove()

    await settle()

    expect(changes).toEqual([['1B'], []])
    expect(tabStops(root)).toEqual(['1C'])
    expect(document.activeElement).toBe(document.body)
  })

  it('keeps a lost seat out of the form when it becomes available again', async () => {
    const form = document.body.appendChild(document.createElement('form'))
    const root = form.appendChild(createSeatMap({ selected: ['1A', '1B'] }))
    const changes = recordChanges(root)

    bind(root)
    seat(root, '1A').disabled = true
    await settle()
    seat(root, '1A').disabled = false
    await settle()

    expect(new FormData(form).getAll('seats')).toEqual(['1B'])
    expect(summaryOf(root)).toBe('1 selected: 1B')
    expect(changes).toEqual([['1B']])
  })

  it('gives the focus of a taken seat to the closest free one', async () => {
    const root = createSeatMap({ pattern: { taken: ['1B'] } })

    bind(root)

    seat(root, '1C').focus()

    seat(root, '1C').disabled = true

    await settle()

    // 1B is taken, 2C is one row away and 1D is across the aisle.
    expect(focused()).toBe('2C')
    expect(tabStops(root)).toEqual(['2C'])
  })

  it('gives the focus to the plan when no seat is left', async () => {
    const root = createSeatMap()
    const viewport = root.querySelector<HTMLElement>('.ui-seat-map__viewport')

    bind(root)

    if (viewport) viewport.tabIndex = 0

    seat(root, '1A').focus()

    root.setAttribute('disabled', '')

    await settle()

    expect(document.activeElement).toBe(viewport)
  })

  it('keeps the selection and the summary while its fieldset is disabled', async () => {
    const root = createSeatMap({ selected: ['1A'] })
    const changes = recordChanges(root)

    bind(root)

    root.setAttribute('disabled', '')

    await settle()

    expect(changes).toEqual([])
    expect(summaryOf(root)).toBe('1 selected: 1A')
  })

  it('stops following the markup after its cleanup', async () => {
    vi.useFakeTimers()

    const form = document.createElement('form')
    const root = createSeatMap({ selected: ['1A'] })

    document.body.append(form)

    form.append(root)

    const changes = recordChanges(root)
    const cleanup = bind(root)

    seat(root, '1B').click()

    form.reset()

    cleanup()

    vi.runAllTimers()

    seat(root, '1A').disabled = true

    await settle()

    expect(changes).toEqual([['1A', '1B']])
  })
})

describe('required seat maps', () => {
  it('makes the first free seat carry the message while nothing is chosen', () => {
    const root = createSeatMap({ attributes: { 'data-required': '' }, pattern: { taken: ['1A'] } })

    const cleanup = bind(root)

    expect(seat(root, '1B').validationMessage).toBe('Choose a seat')

    seat(root, '2C').click()

    expect(seats(root).every(input => input.validity.valid)).toBe(true)

    seat(root, '2C').click()

    expect(seat(root, '1B').validity.valid).toBe(false)

    cleanup()

    expect(seat(root, '1B').validity.valid).toBe(true)
  })

  it('follows the attribute and the first free seat', async () => {
    const root = createSeatMap()

    bind(root)

    expect(seat(root, '1A').validity.valid).toBe(true)

    root.dataset.required = 'true'

    await settle()

    expect(seat(root, '1A').validity.valid).toBe(false)

    seat(root, '1A').disabled = true

    await settle()

    expect(seat(root, '1A').validationMessage).toBe('')
    expect(seat(root, '1B').validity.valid).toBe(false)

    root.dataset.required = 'false'

    await settle()

    expect(seat(root, '1B').validity.valid).toBe(true)
  })

  it('uses the message from the markup and follows a new one', async () => {
    const root = createSeatMap({ attributes: { 'data-required': '', 'data-required-label': 'Elige un asiento' } })

    bind(root)

    expect(seat(root, '1A').validationMessage).toBe('Elige un asiento')

    root.dataset.requiredLabel = ' '

    await settle()

    expect(seat(root, '1A').validationMessage).toBe('Choose a seat')
  })

  it('keeps a message that something else put on a seat', () => {
    const root = createSeatMap()

    seat(root, '1A').setCustomValidity('This seat is gone')

    bind(root)

    seat(root, '1B').click()

    expect(seat(root, '1A').validationMessage).toBe('This seat is gone')
  })
})

describe('seat map viewport', () => {
  it('scrolls the whole seat into view when an arrow key moves to it', () => {
    const root = createSeatMap()

    bind(root)

    const scrollIntoView = vi.fn()

    Object.defineProperty(seat(root, '1B'), 'scrollIntoView', { value: scrollIntoView })

    seat(root, '1A').focus()

    press('ArrowRight')

    expect(document.activeElement).toBe(seat(root, '1B'))
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', inline: 'nearest' })
  })

  it('opens a wide plan at its center once', () => {
    const root = createSeatMap()
    const viewport = viewportOf(root)

    setSize(viewport, { clientWidth: 300, scrollWidth: 900 })

    const cleanup = bind(root)

    expect(viewport.scrollLeft).toBe(300)

    cleanup()

    viewport.scrollLeft = 0

    bind(root)

    expect(viewport.scrollLeft).toBe(0)
  })

  it('centers a wide plan on a right-to-left page, where scrolling counts down from zero', () => {
    const root = createSeatMap()
    const viewport = viewportOf(root)

    viewport.style.direction = 'rtl'

    setSize(viewport, { clientWidth: 300, scrollWidth: 1100 })

    bind(root)

    expect(viewport.scrollLeft).toBe(-400)
  })

  it('opens at the first chosen seat', () => {
    const root = createSeatMap({ selected: ['2F', '3A'] })
    const viewport = viewportOf(root)

    setSize(viewport, { clientWidth: 300, scrollWidth: 900 })

    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue(new DOMRect(50, 0, 300, 400))

    vi.spyOn(seat(root, '2F'), 'getBoundingClientRect').mockReturnValue(new DOMRect(550, 0, 40, 40))

    bind(root)

    // The seat is 500 into the plan, and 130 of free space goes on its left.
    expect(viewport.scrollLeft).toBe(370)
  })

  it('never moves a viewport that is already scrolled, or a plan that fits', () => {
    const scrolled = createSeatMap()
    const fitting = createSeatMap()

    setSize(viewportOf(scrolled), { clientWidth: 300, scrollWidth: 900 })

    setSize(viewportOf(fitting), { clientWidth: 300, scrollWidth: 300 })

    viewportOf(scrolled).scrollLeft = 40

    bind(scrolled)

    bind(fitting)

    expect(viewportOf(scrolled).scrollLeft).toBe(40)
    expect(viewportOf(fitting).scrollLeft).toBe(0)
  })

  it('waits for a hidden plan to be shown', () => {
    let resize: (() => void) | undefined
    const disconnect = vi.fn()

    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = disconnect
        observe = vi.fn()

        constructor(callback: () => void) {
          resize = callback
        }
      }
    )

    const root = createSeatMap()
    const viewport = viewportOf(root)

    setSize(viewport, { clientWidth: 0, scrollWidth: 0 })

    bind(root)

    resize?.()

    expect(viewport.scrollLeft).toBe(0)
    expect(disconnect).not.toHaveBeenCalled()

    setSize(viewport, { clientWidth: 300, scrollWidth: 900 })

    resize?.()

    expect(viewport.scrollLeft).toBe(300)
    expect(disconnect).toHaveBeenCalledOnce()
  })
})
