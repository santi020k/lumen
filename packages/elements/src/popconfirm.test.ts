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
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const mountPopconfirm = (disabled = false) => {
  document.body.innerHTML = `
    <lumen-popconfirm>
      <span data-ui-trigger aria-expanded="false" aria-haspopup="dialog">
        <button id="trigger" ${disabled ? 'disabled' : ''}>Delete</button><span>Help</span>
      </span>
      <div data-ui-panel hidden>
        <p class="ui-popconfirm__message">Delete this item?</p>
        <button data-ui-popconfirm-cancel>Cancel</button>
        <button data-ui-popconfirm-confirm>Confirm</button>
      </div>
    </lumen-popconfirm>
    <button id="outside">Outside</button>
  `

  return {
    cancel: requireElement('[data-ui-popconfirm-cancel]', HTMLButtonElement),
    confirm: requireElement('[data-ui-popconfirm-confirm]', HTMLButtonElement),
    outside: requireElement('#outside', HTMLButtonElement),
    panel: requireElement('[data-ui-panel]', HTMLElement),
    root: requireElement('lumen-popconfirm', HTMLElement),
    trigger: requireElement('#trigger', HTMLButtonElement),
    wrapper: requireElement('[data-ui-trigger]', HTMLElement)
  }
}

test('enhances wrapped triggers and labels the dialog, including initially disabled buttons', () => {
  const { panel, trigger, wrapper } = mountPopconfirm(true)

  expect(wrapper.hasAttribute('aria-expanded')).toBe(false)
  expect(wrapper.hasAttribute('aria-haspopup')).toBe(false)
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('role')).toBe('dialog')
  expect(panel.getAttribute('aria-labelledby')).toBe(requireElement('.ui-popconfirm__message', HTMLElement).id)

  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(panel.hidden).toBe(true)
  trigger.disabled = false
  trigger.click()
  expect(panel.hidden).toBe(false)
})

test('confirmation and cancellation bubble with null detail and can prevent closing', () => {
  const { cancel, confirm, panel, root, trigger } = mountPopconfirm()
  const emitted: Event[] = []
  const record = (event: Event): void => {
    emitted.push(event)
  }
  const prevent = (event: Event): void => {
    event.preventDefault()
  }

  document.body.addEventListener('ui:popconfirm-confirm', record)
  document.body.addEventListener('ui:popconfirm-cancel', record)
  root.addEventListener('ui:popconfirm-confirm', prevent)
  trigger.click()
  confirm.focus()
  confirm.click()
  expect(panel.hidden).toBe(false)
  expect(emitted[0]).toBeInstanceOf(CustomEvent)
  expect(emitted[0]).toMatchObject({ bubbles: true, cancelable: true, detail: null, target: root })

  root.removeEventListener('ui:popconfirm-confirm', prevent)
  confirm.click()
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)

  trigger.click()
  cancel.focus()
  root.addEventListener('ui:popconfirm-cancel', prevent)
  cancel.click()
  expect(panel.hidden).toBe(false)
  root.removeEventListener('ui:popconfirm-cancel', prevent)
  cancel.click()
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
  expect(emitted.map(event => event.type)).toEqual([
    'ui:popconfirm-confirm',
    'ui:popconfirm-confirm',
    'ui:popconfirm-cancel',
    'ui:popconfirm-cancel'
  ])

  document.body.removeEventListener('ui:popconfirm-confirm', record)
  document.body.removeEventListener('ui:popconfirm-cancel', record)
})

test('preserves authored panel labels and ignores prevented or aria-disabled triggers', () => {
  const { panel, root, trigger } = mountPopconfirm()

  root.remove()
  panel.removeAttribute('aria-labelledby')
  panel.setAttribute('aria-label', 'Remove saved item')
  document.body.append(root)

  expect(panel.getAttribute('aria-label')).toBe('Remove saved item')
  expect(panel.hasAttribute('aria-labelledby')).toBe(false)

  trigger.setAttribute('aria-disabled', 'true')
  trigger.click()
  expect(panel.hidden).toBe(true)
  trigger.removeAttribute('aria-disabled')

  const prevented = new MouseEvent('click', { bubbles: true, cancelable: true })

  prevented.preventDefault()
  trigger.dispatchEvent(prevented)
  expect(panel.hidden).toBe(true)
})

test.each(['disabled', 'aria-disabled', 'hidden', 'inert', 'prevented'])('ignores %s actions', state => {
  const { confirm, panel, root, trigger } = mountPopconfirm()
  const emitted = vi.fn()

  root.addEventListener('ui:popconfirm-confirm', emitted)
  trigger.click()

  if (state === 'prevented') {
    confirm.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { capture: true }
    )
  } else {
    confirm.setAttribute(state, state === 'aria-disabled' ? 'true' : '')
  }

  confirm.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(emitted).not.toHaveBeenCalled()
  expect(panel.hidden).toBe(false)
})

test('Escape and outside dismissal restore panel focus without emitting cancellation', () => {
  const { cancel, outside, panel, root, trigger } = mountPopconfirm()
  const emitted = vi.fn()

  root.addEventListener('ui:popconfirm-cancel', emitted)
  trigger.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' }))
  expect(document.activeElement).toBe(cancel)
  cancel.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)

  trigger.click()
  cancel.focus()
  outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
  expect(emitted).not.toHaveBeenCalled()

  trigger.click()
  outside.focus()
  outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  expect(document.activeElement).toBe(outside)
})

test('disconnect aborts listeners and reconnect binds actions once', () => {
  const { confirm, outside, panel, root, trigger } = mountPopconfirm()
  const emitted = vi.fn()

  root.addEventListener('ui:popconfirm-confirm', emitted)
  trigger.click()
  root.remove()
  outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  confirm.click()
  expect(panel.hidden).toBe(false)
  expect(emitted).not.toHaveBeenCalled()

  document.body.append(root)
  confirm.click()
  expect(panel.hidden).toBe(true)
  expect(emitted).toHaveBeenCalledTimes(1)
  trigger.click()
  expect(panel.hidden).toBe(false)
})
