// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenSpeedDialElement } from './index.js'

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const key = (target: EventTarget, value: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: value, ...init })

  target.dispatchEvent(event)

  return event
}

test('SpeedDial constructor and ShadowRoot navigation retain aria-disabled items while suppressing activation', () => {
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = `
    <lumen-speed-dial>
      <button data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Create</button>
        <button role="menuitem" type="button" disabled>Native Disabled</button>
        <button role="menuitem" type="button" aria-disabled="true">Aria Disabled</button>
        <span hidden><button role="menuitem" type="button">Hidden</button></span>
        <span inert><button role="menuitem" type="button">Inert</button></span>
        <button role="menuitem" type="button">Share</button>
      </div>
    </lumen-speed-dial>
  `

  document.body.append(host)

  const root = shadow.querySelector<HTMLElement>('lumen-speed-dial')
  const trigger = shadow.querySelector<HTMLButtonElement>('[data-ui-speed-dial-trigger]')
  const items = [...shadow.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
  const [create, nativeDisabled, ariaDisabled, hiddenItem, inertItem, share] = items

  if (
    !(root instanceof LumenSpeedDialElement) ||
    !trigger ||
    !create ||
    !nativeDisabled ||
    !ariaDisabled ||
    !hiddenItem ||
    !inertItem ||
    !share
  ) {
    throw new Error('Expected speed dial shadow fixture')
  }

  expect(root.dataset.state).toBe('closed')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')

  trigger.focus()
  key(trigger, 'ArrowDown')
  expect(root.dataset.state).toBe('open')
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(shadow.activeElement).toBe(create)

  key(create, 'ArrowDown')
  expect(shadow.activeElement).toBe(ariaDisabled)

  const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true })

  ariaDisabled.dispatchEvent(clickEvent)
  expect(clickEvent.defaultPrevented).toBe(true)
  expect(root.dataset.state).toBe('open')

  key(ariaDisabled, 'ArrowDown')
  expect(shadow.activeElement).toBe(share)

  key(share, 'Home')
  expect(shadow.activeElement).toBe(create)

  key(create, 'End')
  expect(shadow.activeElement).toBe(share)

  key(share, 'ArrowRight')
  expect(shadow.activeElement).toBe(create)

  key(create, 'ArrowLeft')
  expect(shadow.activeElement).toBe(share)

  share.click()
  expect(root.dataset.state).toBe('closed')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
})

test('opens last item on ArrowUp/ArrowLeft and closes with Escape restoring trigger focus', () => {
  document.body.innerHTML = `
    <lumen-speed-dial>
      <button data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">First</button>
        <button role="menuitem" type="button">Last</button>
      </div>
    </lumen-speed-dial>
  `

  const root = document.querySelector<HTMLElement>('lumen-speed-dial')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-speed-dial-trigger]')
  const [first, last] = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]

  if (!root || !trigger || !first || !last) throw new Error('Expected speed dial fixture')

  trigger.focus()
  key(trigger, 'ArrowUp')
  expect(root.dataset.state).toBe('open')
  expect(document.activeElement).toBe(last)

  key(last, 'Escape')
  expect(root.dataset.state).toBe('closed')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger)

  trigger.click()
  expect(root.dataset.state).toBe('open')
  key(trigger, 'Escape')
  expect(root.dataset.state).toBe('closed')
})

test('ignores disabled and aria-disabled speed dial triggers', () => {
  document.body.innerHTML = `
    <lumen-speed-dial>
      <button data-ui-speed-dial-trigger type="button" aria-disabled="true">Actions</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Create</button>
      </div>
    </lumen-speed-dial>
  `

  const root = document.querySelector<HTMLElement>('lumen-speed-dial')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-speed-dial-trigger]')

  if (!root || !trigger) throw new Error('Expected speed dial fixture')

  trigger.click()
  expect(root.dataset.state).toBe('closed')

  key(trigger, 'ArrowDown')
  expect(root.dataset.state).toBe('closed')

  trigger.removeAttribute('aria-disabled')
  trigger.disabled = true
  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(root.dataset.state).toBe('closed')
})

test('honors defaultPrevented on trigger and action clicks and isolates nested speed dials', () => {
  document.body.innerHTML = `
    <lumen-speed-dial id="outer">
      <button id="outer-trigger" data-ui-speed-dial-trigger type="button">Outer</button>
      <div data-ui-speed-dial-actions>
        <lumen-speed-dial id="inner">
          <button id="inner-trigger" data-ui-speed-dial-trigger type="button">Inner</button>
          <div data-ui-speed-dial-actions>
            <button id="inner-item" role="menuitem" type="button">Inner Item</button>
          </div>
        </lumen-speed-dial>
      </div>
    </lumen-speed-dial>
  `

  const outer = document.getElementById('outer')
  const outerTrigger = document.getElementById('outer-trigger')
  const inner = document.getElementById('inner')
  const innerTrigger = document.getElementById('inner-trigger')
  const innerItem = document.getElementById('inner-item')

  if (!outer || !outerTrigger || !inner || !innerTrigger || !innerItem) {
    throw new Error('Expected nested speed dial fixture')
  }

  outerTrigger.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { capture: true, once: true }
  )
  outerTrigger.click()
  expect(outer.dataset.state).toBe('closed')

  outerTrigger.click()
  expect(outer.dataset.state).toBe('open')

  innerTrigger.click()
  expect(inner.dataset.state).toBe('open')
  expect(outer.dataset.state).toBe('open')

  innerItem.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { capture: true, once: true }
  )
  innerItem.click()
  expect(inner.dataset.state).toBe('open')

  innerItem.click()
  expect(inner.dataset.state).toBe('closed')
  expect(outer.dataset.state).toBe('open')
})

test('ignores modified Escape and foreign-owned speed dial roots or descendants', () => {
  document.body.innerHTML = `
    <lumen-speed-dial id="elements-sd">
      <button id="elements-trigger" data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-speed-dial-actions>
        <button id="elements-item" role="menuitem" type="button">Create</button>
        <div data-ui-owner="react">
          <button id="foreign-item" role="menuitem" type="button">Foreign</button>
        </div>
      </div>
    </lumen-speed-dial>
    <lumen-speed-dial id="foreign-sd" data-ui-owner="react">
      <button id="foreign-trigger" data-ui-speed-dial-trigger type="button">External</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Item</button>
      </div>
    </lumen-speed-dial>
  `

  const elementsSd = document.getElementById('elements-sd')
  const elementsTrigger = document.getElementById('elements-trigger')
  const elementsItem = document.getElementById('elements-item')
  const foreignItem = document.getElementById('foreign-item')
  const foreignSd = document.getElementById('foreign-sd')
  const foreignTrigger = document.getElementById('foreign-trigger')

  if (!elementsSd || !elementsTrigger || !elementsItem || !foreignItem || !foreignSd || !foreignTrigger) {
    throw new Error('Expected foreign-owned speed dial fixture')
  }

  foreignTrigger.click()
  expect(foreignSd.dataset.state).toBeUndefined()
  expect(foreignTrigger.hasAttribute('aria-expanded')).toBe(false)

  elementsTrigger.click()
  expect(elementsSd.dataset.state).toBe('open')

  for (const init of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }] as const) {
    const triggerEsc = key(elementsTrigger, 'Escape', init)

    expect(triggerEsc.defaultPrevented).toBe(false)
    expect(elementsSd.dataset.state).toBe('open')

    const itemEsc = key(elementsItem, 'Escape', init)

    expect(itemEsc.defaultPrevented).toBe(false)
    expect(elementsSd.dataset.state).toBe('open')
  }

  foreignItem.click()
  expect(elementsSd.dataset.state).toBe('open')
})

test('skips binding when a foreign-owned wrapper sits between root and trigger or actions', () => {
  document.body.innerHTML = `
    <lumen-speed-dial id="wrapped-trigger-sd">
      <div data-ui-owner="react">
        <button id="wrapped-trigger" data-ui-speed-dial-trigger type="button">Actions</button>
      </div>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Create</button>
      </div>
    </lumen-speed-dial>
    <lumen-speed-dial id="wrapped-actions-sd">
      <button id="unwrapped-trigger" data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-owner="react">
        <div data-ui-speed-dial-actions>
          <button role="menuitem" type="button">Create</button>
        </div>
      </div>
    </lumen-speed-dial>
  `

  const wrappedTriggerSd = document.getElementById('wrapped-trigger-sd')
  const wrappedTrigger = document.getElementById('wrapped-trigger')
  const wrappedActionsSd = document.getElementById('wrapped-actions-sd')
  const unwrappedTrigger = document.getElementById('unwrapped-trigger')

  if (!wrappedTriggerSd || !wrappedTrigger || !wrappedActionsSd || !unwrappedTrigger) {
    throw new Error('Expected wrapped foreign-owned speed dial fixture')
  }

  expect(wrappedTrigger.hasAttribute('aria-expanded')).toBe(false)
  wrappedTrigger.click()
  expect(wrappedTriggerSd.dataset.state).toBeUndefined()
  expect(wrappedTrigger.hasAttribute('aria-expanded')).toBe(false)

  expect(unwrappedTrigger.hasAttribute('aria-expanded')).toBe(false)
  unwrappedTrigger.click()
  expect(wrappedActionsSd.dataset.state).toBeUndefined()
  expect(unwrappedTrigger.hasAttribute('aria-expanded')).toBe(false)
})

test('closes on outside pointerdown and document Escape when open', () => {
  document.body.innerHTML = `
    <button id="outside" type="button">Outside</button>
    <lumen-speed-dial>
      <button data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Create</button>
      </div>
    </lumen-speed-dial>
  `

  const outside = document.getElementById('outside')
  const root = document.querySelector<HTMLElement>('lumen-speed-dial')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-speed-dial-trigger]')
  const item = document.querySelector<HTMLButtonElement>('[role="menuitem"]')

  if (!outside || !root || !trigger || !item) throw new Error('Expected speed dial dismissal fixture')

  trigger.click()
  expect(root.dataset.state).toBe('open')

  item.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
  expect(root.dataset.state).toBe('open')

  outside.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
  expect(root.dataset.state).toBe('closed')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')

  trigger.click()
  expect(root.dataset.state).toBe('open')

  const canceledEsc = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  canceledEsc.preventDefault()
  document.dispatchEvent(canceledEsc)
  expect(root.dataset.state).toBe('open')

  key(document, 'Escape')
  expect(root.dataset.state).toBe('closed')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
})

test('cleans up listeners on disconnect and avoids duplicate handlers across 3x reconnect', () => {
  document.body.innerHTML = `
    <lumen-speed-dial>
      <button data-ui-speed-dial-trigger type="button">Actions</button>
      <div data-ui-speed-dial-actions>
        <button role="menuitem" type="button">Create</button>
      </div>
    </lumen-speed-dial>
  `

  const root = document.querySelector<HTMLElement>('lumen-speed-dial')
  const trigger = document.querySelector<HTMLButtonElement>('[data-ui-speed-dial-trigger]')

  if (!root || !trigger) throw new Error('Expected speed dial reconnect fixture')

  trigger.click()
  expect(root.dataset.state).toBe('open')

  root.remove()
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
  key(document, 'Escape')
  expect(root.dataset.state).toBe('open')

  for (let i = 0; i < 3; i += 1) {
    document.body.append(root)
    root.remove()
  }

  document.body.append(root)

  const setAttributeSpy = vi.spyOn(trigger, 'setAttribute')

  trigger.click()
  expect(root.dataset.state).toBe('closed')
  expect(setAttributeSpy).toHaveBeenCalledTimes(1)

  trigger.click()
  expect(root.dataset.state).toBe('open')
  expect(setAttributeSpy).toHaveBeenCalledTimes(2)

  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
  expect(root.dataset.state).toBe('closed')
  expect(setAttributeSpy).toHaveBeenCalledTimes(3)
})
