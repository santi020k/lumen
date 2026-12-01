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

const mountTour = (): void => {
  document.body.innerHTML = `
    <button data-ui-tour-open="#tour">Open</button>
    <lumen-tour id="tour" hidden>
      <div data-ui-tour-popover>
        <section data-target="[" data-ui-tour-step>
          <button data-ui-tour-next>Next</button>
        </section>
        <section data-target="#missing" data-ui-tour-step hidden>
          <button data-ui-tour-close>Done</button>
        </section>
      </div>
    </lumen-tour>
  `
}

test('tour tolerates invalid targets, focuses each step, and restores focus on Escape', () => {
  mountTour()

  const opener = requireElement('[data-ui-tour-open]', HTMLButtonElement)
  const root = requireElement('lumen-tour', HTMLElement)
  const next = requireElement('[data-ui-tour-next]', HTMLButtonElement)
  const done = requireElement('[data-ui-tour-close]', HTMLButtonElement)

  opener.focus()
  opener.click()

  expect(root.hidden).toBe(false)
  expect(document.activeElement).toBe(next)

  next.click()
  expect(document.activeElement).toBe(done)

  done.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(root.hidden).toBe(true)
  expect(document.activeElement).toBe(opener)
})

test('tour honors prevented Escape and removes document handlers when disconnected', () => {
  mountTour()

  const opener = requireElement('[data-ui-tour-open]', HTMLButtonElement)
  const root = requireElement('lumen-tour', HTMLElement)
  const next = requireElement('[data-ui-tour-next]', HTMLButtonElement)

  opener.focus()
  opener.click()

  const prevented = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  prevented.preventDefault()
  next.dispatchEvent(prevented)
  expect(root.hidden).toBe(false)

  root.remove()

  const escapeEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  document.dispatchEvent(escapeEvent)
  expect(escapeEvent.defaultPrevented).toBe(false)
  expect(root.hidden).toBe(false)

  document.body.append(root)
  opener.click()
  next.click()
  expect(
    requireElement('[data-ui-tour-step]:not([hidden])', HTMLElement).contains(
      requireElement('[data-ui-tour-close]', HTMLButtonElement)
    )
  ).toBe(true)
  requireElement('[data-ui-tour-close]', HTMLButtonElement).click()
  expect(root.hidden).toBe(true)
})

const mountTreeSelect = (): void => {
  document.body.innerHTML = `
    <lumen-tree-select>
      <button data-ui-trigger aria-expanded="false">Choose</button>
      <div data-ui-panel hidden>
        <button data-value="first" role="treeitem">First</button>
        <button data-value="second" role="treeitem">Second</button>
      </div>
      <span data-ui-tree-select-value>Select</span>
      <input data-ui-tree-select-input>
    </lumen-tree-select>
  `
}

test.each(['disabled', 'aria-disabled', 'hidden', 'inert', 'prevented'])('tree select ignores %s options', state => {
  mountTreeSelect()

  const root = requireElement('lumen-tree-select', HTMLElement)
  const trigger = requireElement('[data-ui-trigger]', HTMLButtonElement)
  const option = requireElement('[data-value="first"]', HTMLButtonElement)
  const changed = vi.fn()

  root.addEventListener('ui:tree-select-change', changed)
  trigger.click()

  if (state === 'prevented') {
    option.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { capture: true }
    )
  } else {
    option.setAttribute(state, state === 'aria-disabled' ? 'true' : '')
  }

  option.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(changed).not.toHaveBeenCalled()
  expect(requireElement('[data-ui-tree-select-input]', HTMLInputElement).value).toBe('')
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
  expect(option.hasAttribute('aria-selected')).toBe(false)
})

test('tree select updates selection, restores focus, and avoids duplicate listeners after reconnect', () => {
  mountTreeSelect()

  const root = requireElement('lumen-tree-select', HTMLElement)
  const trigger = requireElement('[data-ui-trigger]', HTMLButtonElement)
  const first = requireElement('[data-value="first"]', HTMLButtonElement)
  const second = requireElement('[data-value="second"]', HTMLButtonElement)
  const changed = vi.fn()

  root.addEventListener('ui:tree-select-change', changed)
  trigger.click()
  first.focus()
  first.click()

  expect(first.getAttribute('aria-selected')).toBe('true')
  expect(second.getAttribute('aria-selected')).toBe('false')
  expect(document.activeElement).toBe(trigger)
  expect(requireElement('[data-ui-tree-select-input]', HTMLInputElement).value).toBe('first')

  root.remove()
  document.body.append(root)
  trigger.click()
  second.focus()
  second.click()

  expect(first.getAttribute('aria-selected')).toBe('false')
  expect(second.getAttribute('aria-selected')).toBe('true')
  expect(changed).toHaveBeenCalledTimes(2)
  expect(requireElement('[data-ui-tree-select-input]', HTMLInputElement).value).toBe('second')
})
