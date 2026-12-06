// @vitest-environment jsdom

import { afterEach, expect, test } from 'vitest'

import {
  bindLumenCalendarPointerFocus,
  handleLumenCalendarPointerFocus,
  hasLumenCalendarLostFocus
} from './calendar-focus.js'

afterEach(() => {
  document.body.replaceChildren()
})

const calendar = () => {
  document.body.innerHTML = `<div data-ui-calendar>
    <button type="button" data-ui-calendar-prev>Previous</button>
    <strong data-ui-calendar-label>July 2026</strong>
    <button type="button" data-ui-calendar-next disabled>Next</button>
    <table><tbody><tr>
      <td role="gridcell" tabindex="0" data-ui-calendar-day data-date="2026-07-01"><span>1</span></td>
      <td role="gridcell" tabindex="-1" data-ui-calendar-day data-date="2026-07-02" aria-disabled="true">2</td>
    </tr></tbody></table>
  </div><button type="button" id="outside">Outside</button>`

  const root = document.querySelector<HTMLElement>('[data-ui-calendar]')

  if (!root) throw new Error('Missing calendar fixture')

  return root
}

// jsdom, like Safari, never focuses an element on mousedown, so these presses reproduce the Safari focus loss.
const press = (target: Element, init: MouseEventInit = {}): MouseEvent => {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, ...init })

  target.dispatchEvent(event)

  return event
}

const query = (root: ParentNode, selector: string): HTMLElement => {
  const element = root.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Missing ${selector}`)

  return element
}

test('focuses pressed navigation buttons and day cells, including presses on nested content', () => {
  const root = calendar()
  const cleanup = bindLumenCalendarPointerFocus(root)

  try {
    const previous = press(query(root, '[data-ui-calendar-prev]'))

    expect(previous.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(query(root, '[data-ui-calendar-prev]'))

    press(query(root, '[data-date="2026-07-01"] span'))

    expect(document.activeElement).toBe(query(root, '[data-date="2026-07-01"]'))
  } finally {
    cleanup()
  }
})

test('unavailable buttons keep the current focus instead of dropping it to the body', () => {
  const root = calendar()
  const day = query(root, '[data-date="2026-07-01"]')

  day.focus()

  expect(handleLumenCalendarPointerFocus(press(query(root, '[aria-disabled="true"]')), root)).toBe(true)
  expect(document.activeElement).toBe(day)

  const disabledPress = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })

  Object.defineProperty(disabledPress, 'target', { value: query(root, '[data-ui-calendar-next]') })

  expect(handleLumenCalendarPointerFocus(disabledPress, root)).toBe(true)
  expect(disabledPress.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(day)
})

test('ignores secondary buttons, already handled presses, non-button content and outside targets', () => {
  const root = calendar()
  const cleanup = bindLumenCalendarPointerFocus(root)

  try {
    expect(press(query(root, '[data-ui-calendar-prev]'), { button: 2 }).defaultPrevented).toBe(false)
    expect(press(query(root, '[data-ui-calendar-label]')).defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(document.body)

    const handled = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 })

    handled.preventDefault()

    expect(handleLumenCalendarPointerFocus(handled, root)).toBe(false)

    const outside = query(document, '#outside')

    expect(handleLumenCalendarPointerFocus(press(outside), root)).toBe(false)
    expect(document.activeElement).toBe(document.body)
  } finally {
    cleanup()
  }

  expect(press(query(root, '[data-ui-calendar-prev]')).defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(document.body)
})

test('reports focus lost to the document only when the calendar owned focus before the update', () => {
  const root = calendar()

  expect(hasLumenCalendarLostFocus(root, true)).toBe(true)
  expect(hasLumenCalendarLostFocus(root, false)).toBe(false)

  query(document, '#outside').focus()

  expect(hasLumenCalendarLostFocus(root, true)).toBe(false)

  query(root, '[data-date="2026-07-01"]').focus()

  expect(hasLumenCalendarLostFocus(root, true)).toBe(false)

  const previous = query(root, '[data-ui-calendar-prev]')

  previous.focus()

  previous.setAttribute('disabled', '')

  expect(hasLumenCalendarLostFocus(root, true)).toBe(true)
  expect(hasLumenCalendarLostFocus(root, false)).toBe(false)
})
