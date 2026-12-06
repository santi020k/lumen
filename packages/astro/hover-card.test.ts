// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { cleanupHoverCardTimers, initDisclosures } from './runtime/features/disclosures.js'

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  cleanupHoverCardTimers()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const element = (selector: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(selector)

  if (!found) throw new Error(`Missing ${selector}`)

  return found
}

const mount = () => {
  document.body.innerHTML = `
    <div data-ui-hover-card>
      <button data-ui-trigger aria-controls="preview" aria-expanded="false">Preview</button>
      <div data-ui-panel hidden id="preview"><a href="#profile">Profile</a></div>
    </div>
    <button id="outside">Outside</button>
  `
  initDisclosures(document)

  return {
    link: element('#preview a'),
    outside: element('#outside'),
    panel: element('#preview'),
    root: element('[data-ui-hover-card]'),
    trigger: element('[data-ui-trigger]')
  }
}

test('waits across the hover gap and cancels closing when the pointer returns', () => {
  const { panel, root } = mount()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  vi.advanceTimersByTime(100)
  expect(panel.hidden).toBe(false)
  root.dispatchEvent(new MouseEvent('mouseenter'))
  vi.advanceTimersByTime(100)
  expect(panel.hidden).toBe(false)
  root.dispatchEvent(new MouseEvent('mouseleave'))
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(true)
})

test('focus cancels pending pointer close, focus departure is immediate, and Escape does not reopen', () => {
  const { link, outside, panel, root, trigger } = mount()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  trigger.focus()
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(false)
  link.focus()
  link.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(document.activeElement).toBe(trigger)
  expect(panel.hidden).toBe(true)
  outside.focus()
  trigger.focus()
  expect(panel.hidden).toBe(false)
  outside.focus()
  expect(panel.hidden).toBe(true)
})

test('runtime cleanup cancels pending closes for persistent hover cards', () => {
  const { panel, root } = mount()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  cleanupHoverCardTimers()
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(false)
})

test('a detached hover card is not mutated by a pending close', () => {
  const { panel, root } = mount()

  root.dispatchEvent(new MouseEvent('mouseenter'))
  root.dispatchEvent(new MouseEvent('mouseleave'))
  root.remove()
  vi.advanceTimersByTime(150)
  expect(panel.hidden).toBe(false)
})

test('an adopted hover card stays open while focus moves to controls from its new document', () => {
  const { panel, root, trigger } = mount()
  const frame = document.createElement('iframe')

  document.body.append(frame)

  const destination = frame.contentDocument

  if (!destination) throw new Error('Missing iframe document')

  destination.body.append(destination.adoptNode(root))

  // Created by the iframe document, so it belongs to that document's realm.
  const action = destination.createElement('button')

  action.textContent = 'Destination action'
  panel.append(action)
  trigger.focus()
  expect(panel.hidden).toBe(false)
  action.focus()
  expect(destination.activeElement).toBe(action)
  expect(panel.hidden).toBe(false)
  trigger.focus()
  expect(panel.hidden).toBe(false)
})
