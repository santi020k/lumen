// @vitest-environment jsdom
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenSwipeCardController,
  type LumenSwipeCardController,
  type LumenSwipeCardSwipeDetail
} from './swipe-card-controller.js'

// Mirrors the SwipeCard.astro output so the controller is exercised against the shared contract.
const markup = `
<div class="ui-swipe-card" data-slot="swipe-card" data-ui-swipe-card role="group" aria-label="Article">
  <div class="ui-swipe-card__card" data-slot="swipe-card-card" aria-describedby="s-hint">
    <div class="ui-swipe-card__content" data-slot="swipe-card-content"><a href="#read">Read</a> Title</div>
    <span class="ui-swipe-card__cue" data-slot="swipe-card-cue" data-direction="start" aria-hidden="true">Skip</span>
    <span class="ui-swipe-card__cue" data-slot="swipe-card-cue" data-direction="end" aria-hidden="true">Save</span>
  </div>
  <div class="ui-swipe-card__actions" data-slot="swipe-card-actions">
    <button type="button" data-slot="swipe-card-action" data-ui-swipe-card-action="start">Skip</button>
    <button type="button" data-slot="swipe-card-action" data-ui-swipe-card-action="end" data-announcement="Saved for later">Save</button>
  </div>
  <span class="ui-sr-only" id="s-hint" data-slot="swipe-card-hint">Hint</span>
  <span class="ui-sr-only" data-slot="swipe-card-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

const required = (selector: string, parent: ParentNode = document): HTMLElement => {
  const element = parent.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

interface Mounted {
  card: HTMLElement
  controller: LumenSwipeCardController
  events: LumenSwipeCardSwipeDetail[]
  root: HTMLElement
  status: HTMLElement
}

let active: LumenSwipeCardController | undefined

const mount = ({ dir }: { dir?: 'ltr' | 'rtl' } = {}): Mounted => {
  document.body.innerHTML = dir ? `<div dir="${dir}">${markup}</div>` : markup

  const root = required('[data-ui-swipe-card]')
  const card = required('[data-slot="swipe-card-card"]')
  const events: LumenSwipeCardSwipeDetail[] = []

  vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 300))

  root.addEventListener('ui:swipe', event => {
    if (event instanceof CustomEvent) events.push(event.detail as LumenSwipeCardSwipeDetail)
  })

  const controller = createLumenSwipeCardController(root)

  active = controller

  return { card, controller, events, root, status: required('[data-slot="swipe-card-status"]') }
}

interface PointerInit {
  button?: number
  isPrimary?: boolean
  pointerId?: number
  time?: number
  x: number
  y?: number
}

const pointer = (
  target: Element,
  type: string,
  { button = 0, isPrimary = true, pointerId = 1, time, x, y = 0 }: PointerInit
): PointerEvent => {
  const event = new PointerEvent(type, {
    bubbles: true,
    button,
    cancelable: true,
    clientX: x,
    clientY: y,
    isPrimary,
    pointerId
  })

  if (time !== undefined) Object.defineProperty(event, 'timeStamp', { value: time })

  target.dispatchEvent(event)

  return event
}

/** Drags slowly so velocity stays below the flick threshold unless the caller asks otherwise. */
const drag = (card: Element, to: number, { from = 0, steps = 4, duration = 1000, y = 0 } = {}): void => {
  pointer(card, 'pointerdown', { time: 0, x: from })

  for (let step = 1; step <= steps; step += 1) {
    pointer(card, 'pointermove', {
      time: (duration / steps) * step,
      x: from + ((to - from) / steps) * step,
      y: (y / steps) * step
    })
  }

  pointer(card, 'pointerup', { time: duration, x: to, y })
}

const setReducedMotion = (reduce: boolean): void => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({ matches: reduce && query.includes('reduce'), media: query }),
    writable: true
  })
}

afterEach(() => {
  active?.destroy()

  active = undefined

  Reflect.deleteProperty(window, 'matchMedia')

  vi.restoreAllMocks()

  document.body.replaceChildren()
})

describe('createLumenSwipeCardController', () => {
  it('enhances the markup: focusable card, idle state, arrow-key shortcut', () => {
    const { card, root } = mount()

    expect(root.dataset.state).toBe('idle')
    expect(root.dataset.enhanced).toBe('true')
    expect(card.tabIndex).toBe(0)
  })

  it('commits a drag past 35% of the width toward the end, once', () => {
    const { card, events, root, status } = mount()

    drag(card, 160)

    expect(events).toEqual([{ direction: 'end', source: 'gesture' }])
    expect(root.dataset.state).toBe('swiped')
    expect(root.dataset.swipeDirection).toBe('end')
    expect(status.textContent).toBe('Saved for later')
    expect(root.style.getPropertyValue('--ui-swipe-card-offset')).toBe('600px')

    drag(card, -200)
    required('[data-ui-swipe-card-action="start"]').click()
    card.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' }))

    expect(events).toHaveLength(1)
  })

  it('fades in the cue for the side the card moves toward while dragging', () => {
    const { card, root } = mount()

    pointer(card, 'pointerdown', { time: 0, x: 0 })
    pointer(card, 'pointermove', { time: 100, x: -70 })

    expect(root.dataset.state).toBe('dragging')
    expect(root.style.getPropertyValue('--ui-swipe-card-offset')).toBe('-70px')
    expect(root.style.getPropertyValue('--ui-swipe-card-start-opacity')).toBe('0.5')
    expect(root.style.getPropertyValue('--ui-swipe-card-end-opacity')).toBe('0')
    expect(root.style.getPropertyValue('--ui-swipe-card-rotate')).toBe('-4deg')
  })

  it('springs back below the threshold without an event', () => {
    const { card, events, root } = mount()

    drag(card, 100)

    expect(events).toEqual([])
    expect(root.dataset.state).toBe('idle')
    expect(root.style.getPropertyValue('--ui-swipe-card-offset')).toBe('')
  })

  it('commits a short fast flick', () => {
    const { card, events } = mount()

    drag(card, -60, { duration: 60, steps: 3 })

    expect(events).toEqual([{ direction: 'start', source: 'gesture' }])
  })

  it('leaves vertical drags to page scrolling', () => {
    const { card, events, root } = mount()

    pointer(card, 'pointerdown', { time: 0, x: 0 })
    const move = pointer(card, 'pointermove', { time: 50, x: 4, y: 30 })
    pointer(card, 'pointermove', { time: 100, x: 200, y: 40 })
    pointer(card, 'pointerup', { time: 150, x: 200, y: 40 })

    expect(move.defaultPrevented).toBe(false)
    expect(events).toEqual([])
    expect(root.dataset.state).toBe('idle')
  })

  it('ignores secondary pointers, non-primary buttons, and drags from controls', () => {
    const { card, events } = mount()
    const link = required('a', card)

    pointer(card, 'pointerdown', { button: 2, time: 0, x: 0 })
    pointer(card, 'pointermove', { button: 2, time: 10, x: 300 })
    pointer(card, 'pointerup', { button: 2, time: 20, x: 300 })

    pointer(card, 'pointerdown', { isPrimary: false, pointerId: 2, time: 0, x: 0 })
    pointer(card, 'pointermove', { pointerId: 2, time: 10, x: 300 })
    pointer(card, 'pointerup', { pointerId: 2, time: 20, x: 300 })

    pointer(link, 'pointerdown', { time: 0, x: 0 })
    pointer(card, 'pointermove', { time: 500, x: 300 })
    pointer(card, 'pointerup', { time: 1000, x: 300 })

    expect(events).toEqual([])
  })

  it('springs back on pointercancel', () => {
    const { card, events, root } = mount()

    pointer(card, 'pointerdown', { time: 0, x: 0 })
    pointer(card, 'pointermove', { time: 500, x: 300 })
    pointer(card, 'pointercancel', { time: 1000, x: 300 })

    expect(events).toEqual([])
    expect(root.dataset.state).toBe('idle')
  })

  it('suppresses the click that follows a drag', () => {
    const { card } = mount()
    const link = required('a', card)

    pointer(card, 'pointerdown', { time: 0, x: 0 })
    pointer(card, 'pointermove', { time: 500, x: 50 })
    pointer(card, 'pointerup', { time: 1000, x: 50 })

    const afterDrag = new MouseEvent('click', { bubbles: true, cancelable: true })

    link.dispatchEvent(afterDrag)

    expect(afterDrag.defaultPrevented).toBe(true)

    const plain = new MouseEvent('click', { bubbles: true, cancelable: true })

    link.dispatchEvent(plain)

    expect(plain.defaultPrevented).toBe(false)
  })

  it('commits from the arrow keys on the focused card only', () => {
    const { card, events, root } = mount()
    const link = required('a', card)

    link.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))
    card.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowUp' }))
    card.dispatchEvent(
      new KeyboardEvent('keydown', { altKey: true, bubbles: true, cancelable: true, key: 'ArrowRight' })
    )

    expect(events).toEqual([])

    const key = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' })

    card.dispatchEvent(key)

    expect(key.defaultPrevented).toBe(true)
    expect(events).toEqual([{ direction: 'start', source: 'keyboard' }])
    expect(root.dataset.swipeDirection).toBe('start')
  })

  it('commits from the visible buttons and announces the label', () => {
    const { events, status } = mount()

    required('[data-ui-swipe-card-action="start"]').click()

    expect(events).toEqual([{ direction: 'start', source: 'button' }])
    expect(status.textContent).toBe('Skip')
  })

  it('maps drags and arrow keys through RTL', () => {
    const rtl = mount({ dir: 'rtl' })

    drag(rtl.card, -200)

    expect(rtl.events).toEqual([{ direction: 'end', source: 'gesture' }])
    expect(rtl.root.style.getPropertyValue('--ui-swipe-card-offset')).toBe('-600px')

    rtl.controller.reset()

    rtl.card.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowLeft' }))

    expect(rtl.events.at(-1)).toEqual({ direction: 'end', source: 'keyboard' })
  })

  it('commits instantly without the fly-out when motion is reduced', () => {
    setReducedMotion(true)

    const { card, events, root } = mount()

    drag(card, 200)

    expect(events).toEqual([{ direction: 'end', source: 'gesture' }])
    expect(root.dataset.state).toBe('swiped')
    expect(root.style.getPropertyValue('--ui-swipe-card-offset')).toBe('')
  })

  it('swipe() and reset() drive the same commit path', () => {
    const { controller, events, root, status } = mount()

    controller.swipe('end')
    controller.swipe('start')

    expect(events).toEqual([{ direction: 'end', source: 'program' }])
    expect(controller.state).toBe('swiped')

    controller.reset()

    expect(root.dataset.state).toBe('idle')
    expect(root.dataset.swipeDirection).toBeUndefined()
    expect(status.textContent).toBe('')

    controller.swipe('start')

    expect(events).toHaveLength(2)
  })

  it('a swiped card leaves the tab order and its actions report disabled until reset', () => {
    const { card, controller, events } = mount()
    const save = required('[data-ui-swipe-card-action="end"]')
    const skip = required('[data-ui-swipe-card-action="start"]')

    save.focus()

    save.click()

    expect(card.hasAttribute('inert')).toBe(true)
    expect(save.getAttribute('aria-disabled')).toBe('true')
    expect(skip.getAttribute('aria-disabled')).toBe('true')
    // The pressed button keeps focus: it stays focusable and is not natively disabled.
    expect(document.activeElement).toBe(save)
    expect(save.hasAttribute('disabled')).toBe(false)

    skip.click()

    expect(events).toHaveLength(1)

    controller.reset()

    expect(card.hasAttribute('inert')).toBe(false)
    expect(save.hasAttribute('aria-disabled')).toBe(false)
    expect(skip.hasAttribute('aria-disabled')).toBe(false)
  })

  it('keeps authored inert and aria-disabled values through swipe, reset, and destroy', () => {
    const { card, controller } = mount()
    const skip = required('[data-ui-swipe-card-action="start"]')

    skip.setAttribute('aria-disabled', 'false')

    controller.swipe('end')
    controller.reset()

    expect(skip.getAttribute('aria-disabled')).toBe('false')

    card.setAttribute('inert', '')

    controller.swipe('end')
    controller.destroy()

    expect(card.hasAttribute('inert')).toBe(true)
  })

  it('destroy restores a swiped card', () => {
    const { card, controller } = mount()

    controller.swipe('start')
    controller.destroy()

    expect(card.hasAttribute('inert')).toBe(false)
    expect(required('[data-ui-swipe-card-action="end"]').hasAttribute('aria-disabled')).toBe(false)
  })

  it('destroy removes listeners and enhancement state', () => {
    const { card, controller, events, root } = mount()

    controller.destroy()

    required('[data-ui-swipe-card-action="end"]').click()
    drag(card, 300)

    expect(events).toEqual([])
    expect(root.dataset.state).toBeUndefined()
    expect(root.dataset.enhanced).toBeUndefined()
    expect(card.hasAttribute('tabindex')).toBe(false)
  })
})
