// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

const requireElement = <ElementType extends Element>(
  selector: string,
  elementClass: new () => ElementType
): ElementType => {
  const element = document.querySelector(selector)

  if (!(element instanceof elementClass)) throw new Error(`Missing fixture element: ${selector}`)

  return element
}

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const mountHoverCard = () => {
  document.body.innerHTML = `
    <lumen-hover-card>
      <button data-ui-trigger aria-controls="preview" aria-expanded="false">Preview profile</button>
      <div data-ui-panel hidden id="preview"><a href="#profile">View profile</a></div>
    </lumen-hover-card>
    <button id="outside">Outside</button>
  `

  return {
    link: requireElement('#preview a', HTMLAnchorElement),
    outside: requireElement('#outside', HTMLButtonElement),
    panel: requireElement('#preview', HTMLDivElement),
    root: requireElement('lumen-hover-card', HTMLElement),
    trigger: requireElement('[data-ui-trigger]', HTMLButtonElement)
  }
}

test('hover opens the card and pointer departure closes it', () => {
  const { panel, root, trigger } = mountHoverCard()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  expect(panel.hidden).toBe(false)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')

  root.dispatchEvent(new MouseEvent('mouseleave'))
  expect(panel.hidden).toBe(false)
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(true)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
})

test('keyboard focus opens the card and remains open while focus moves inside', () => {
  const { link, outside, panel, root, trigger } = mountHoverCard()

  trigger.focus()
  expect(panel.hidden).toBe(false)
  link.focus()
  expect(panel.hidden).toBe(false)

  root.dispatchEvent(new MouseEvent('mouseleave'))
  expect(panel.hidden).toBe(false)
  outside.focus()
  expect(panel.hidden).toBe(true)
})

test('Escape restores the trigger and outside pointer dismissal closes the card', () => {
  const { link, outside, panel, root, trigger } = mountHoverCard()

  trigger.focus()
  trigger.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowDown' }))
  expect(document.activeElement).toBe(link)
  link.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(document.activeElement).toBe(trigger)
  expect(panel.hidden).toBe(true)

  root.dispatchEvent(new MouseEvent('mouseenter'))
  outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(panel.hidden).toBe(true)
})

test.each(['disabled', 'aria-disabled'])('disabled trigger (%s) prevents hover and focus activation', attribute => {
  const { panel, root, trigger } = mountHoverCard()

  trigger.setAttribute(attribute, attribute === 'aria-disabled' ? 'true' : '')
  root.dispatchEvent(new MouseEvent('mouseenter'))
  trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  expect(panel.hidden).toBe(true)

  trigger.removeAttribute(attribute)
  root.dispatchEvent(new MouseEvent('mouseenter'))
  expect(panel.hidden).toBe(false)
})

test('hover and focus listeners are removed on disconnect and rebound once on reconnect', () => {
  const { panel, root, trigger } = mountHoverCard()

  root.remove()
  root.dispatchEvent(new MouseEvent('mouseenter'))
  trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  expect(panel.hidden).toBe(true)

  document.body.append(root)
  trigger.click()
  expect(panel.hidden).toBe(false)
  trigger.click()
  expect(panel.hidden).toBe(true)
  root.dispatchEvent(new MouseEvent('mouseenter'))
  expect(panel.hidden).toBe(false)
  root.dispatchEvent(new MouseEvent('mouseleave'))
  expect(panel.hidden).toBe(false)
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(true)
})

test('pointer and focus can move into an externally controlled panel without closing it', () => {
  const { link, outside, panel, root, trigger } = mountHoverCard()

  root.remove()
  document.body.append(panel, root)
  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: panel }))
  expect(panel.hidden).toBe(false)

  trigger.focus()
  link.focus()
  expect(panel.hidden).toBe(false)
  outside.focus()
  expect(panel.hidden).toBe(true)
})

test('crossing the gap and reentering cancels a pending pointer close', () => {
  const { panel, root } = mountHoverCard()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  vi.advanceTimersByTime(100)
  root.dispatchEvent(new MouseEvent('mouseenter'))
  vi.advanceTimersByTime(100)
  expect(panel.hidden).toBe(false)

  root.dispatchEvent(new MouseEvent('mouseleave'))
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(true)
})

test('disconnect cancels a pending pointer close even if the same element reconnects', () => {
  const { panel, root } = mountHoverCard()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  root.remove()
  document.body.append(root)
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(false)
})

test('focus entry cancels pending pointer close and focus departure closes immediately', () => {
  const { outside, panel, root, trigger } = mountHoverCard()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  trigger.focus()
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(false)
  outside.focus()
  expect(panel.hidden).toBe(true)
})
