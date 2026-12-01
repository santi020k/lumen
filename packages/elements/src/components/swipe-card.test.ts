// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenSwipeCard, type LumenSwipeCardElement } from './swipe-card.js'

const mount = (html: string): LumenSwipeCardElement => {
  document.body.innerHTML = html

  const element = document.querySelector('lumen-swipe-card')

  if (!element) throw new Error('Expected a mounted element')

  return element as LumenSwipeCardElement
}

const query = (root: ParentNode, selector: string): HTMLElement => {
  const element = root.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Expected ${selector}`)

  return element
}

const pointer = (target: Element, type: string, x: number, time: number): void => {
  const event = new PointerEvent(type, {
    bubbles: true,
    button: 0,
    cancelable: true,
    clientX: x,
    clientY: 0,
    isPrimary: true,
    pointerId: 1
  })

  Object.defineProperty(event, 'timeStamp', { value: time })

  target.dispatchEvent(event)
}

const collect = (element: HTMLElement): unknown[] => {
  const details: unknown[] = []

  element.addEventListener('ui:swipe', event => {
    if (event instanceof CustomEvent) details.push(event.detail)
  })

  return details
}

beforeAll(() => {
  defineLumenSwipeCard()
})

afterEach(() => {
  document.body.replaceChildren()

  vi.restoreAllMocks()
})

describe('lumen-swipe-card', () => {
  it('wraps authored children in the card and renders cues, buttons, hint, and status', () => {
    const element = mount(
      '<lumen-swipe-card label="Article" start-label="Pass" end-label="Keep" end-tone="success"><h3>Title</h3></lumen-swipe-card>'
    )
    const card = query(element, '[data-slot="swipe-card-card"]')
    const hint = query(element, '[data-slot="swipe-card-hint"]')

    expect(element.classList.contains('ui-swipe-card')).toBe(true)
    expect(element.getAttribute('role')).toBe('group')
    expect(element.getAttribute('aria-label')).toBe('Article')
    expect(element.hasAttribute('data-ui-swipe-card')).toBe(true)
    expect(query(card, '[data-slot="swipe-card-content"] h3').textContent).toBe('Title')
    expect(card.getAttribute('aria-describedby')).toBe(hint.id)
    expect(card.tabIndex).toBe(0)
    expect(query(element, '[data-ui-swipe-card-action="start"]').textContent).toBe('Pass')
    expect(query(element, '[data-ui-swipe-card-action="start"]').dataset.tone).toBe('neutral')
    expect(query(element, '[data-ui-swipe-card-action="end"]').dataset.tone).toBe('success')
    expect(query(element, '[data-slot="swipe-card-cue"][data-direction="end"]').getAttribute('aria-hidden')).toBe(
      'true'
    )
    expect(query(element, '[data-slot="swipe-card-status"]').getAttribute('aria-live')).toBe('polite')
  })

  it('falls back to Skip and Save and reflects attribute changes', () => {
    const element = mount('<lumen-swipe-card>Body</lumen-swipe-card>')

    expect(query(element, '[data-ui-swipe-card-action="start"]').textContent).toBe('Skip')
    expect(query(element, '[data-ui-swipe-card-action="end"]').textContent).toBe('Save')

    element.setAttribute('end-label', 'Bookmark')
    element.setAttribute('end-tone', 'warning')
    element.setAttribute('end-announcement', 'Bookmarked')

    const end = query(element, '[data-ui-swipe-card-action="end"]')

    expect(end.textContent).toBe('Bookmark')
    expect(end.dataset.tone).toBe('warning')
    expect(query(element, '[data-slot="swipe-card-cue"][data-direction="end"]').textContent).toBe('Bookmark')

    end.click()

    expect(query(element, '[data-slot="swipe-card-status"]').textContent).toBe('Bookmarked')
  })

  it('keeps an authored aria-label without a label attribute and restores it after label is removed', () => {
    const element = mount('<lumen-swipe-card aria-label="Suggested article" hint="Swipe it">Body</lumen-swipe-card>')

    expect(element.getAttribute('aria-label')).toBe('Suggested article')

    element.setAttribute('start-label', 'Pass')

    expect(element.getAttribute('aria-label')).toBe('Suggested article')

    element.setAttribute('label', 'Article')

    expect(element.getAttribute('aria-label')).toBe('Article')

    element.removeAttribute('label')

    expect(element.getAttribute('aria-label')).toBe('Suggested article')
  })

  it('removes only the aria-label it derived from label', () => {
    const element = mount('<lumen-swipe-card label="Article">Body</lumen-swipe-card>')

    expect(element.getAttribute('aria-label')).toBe('Article')

    element.removeAttribute('label')

    expect(element.hasAttribute('aria-label')).toBe(false)
  })

  it('dispatches ui:swipe once per commit from buttons, keys, drags, and methods', () => {
    const element = mount('<lumen-swipe-card>Body</lumen-swipe-card>')
    const details = collect(element)
    const card = query(element, '[data-slot="swipe-card-card"]')

    query(element, '[data-ui-swipe-card-action="start"]').click()
    query(element, '[data-ui-swipe-card-action="end"]').click()

    expect(details).toEqual([{ direction: 'start', source: 'button' }])

    element.reset()

    card.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' }))

    expect(details.at(-1)).toEqual({ direction: 'end', source: 'keyboard' })

    element.reset()

    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 200))

    pointer(card, 'pointerdown', 0, 0)
    pointer(card, 'pointermove', -60, 400)
    pointer(card, 'pointermove', -120, 800)
    pointer(card, 'pointerup', -120, 1000)

    expect(details.at(-1)).toEqual({ direction: 'start', source: 'gesture' })

    element.reset()
    element.swipe('end')

    expect(details).toHaveLength(4)
  })

  it('follows the writing direction for arrow keys', () => {
    const element = mount('<div dir="rtl"><lumen-swipe-card>Body</lumen-swipe-card></div>')
    const details = collect(element)

    query(element, '[data-slot="swipe-card-card"]').dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowRight' })
    )

    expect(details).toEqual([{ direction: 'start', source: 'keyboard' }])
  })

  it('cleans up on disconnect and re-enhances without duplicating parts on reconnect', () => {
    const element = mount('<lumen-swipe-card>Body</lumen-swipe-card>')
    const details = collect(element)
    const button = query(element, '[data-ui-swipe-card-action="end"]')

    element.remove()

    button.click()

    expect(details).toEqual([])
    expect(element.dataset.enhanced).toBeUndefined()

    document.body.append(element)

    expect(element.querySelectorAll('[data-slot="swipe-card-card"]')).toHaveLength(1)

    button.click()

    expect(details).toEqual([{ direction: 'end', source: 'button' }])
  })
})
