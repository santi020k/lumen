import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements, enhanceLumenContextMenus, enhanceLumenForms } from './define.js'

const nativeCheckVisibility = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'checkVisibility')

// jsdom has no layout, so every menu item would otherwise count as invisible and never take focus.
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'checkVisibility', { configurable: true, value: () => true })
})

afterEach(() => {
  document.body.replaceChildren()

  if (nativeCheckVisibility) {
    Object.defineProperty(HTMLElement.prototype, 'checkVisibility', nativeCheckVisibility)
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility')
  }
})

const attach = (markup: string, mode: ShadowRootMode = 'open'): ShadowRoot => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = host.attachShadow({ mode })
  root.innerHTML = markup
  return root
}

const get = (root: ParentNode, selector: string): HTMLElement => {
  const element = root.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Expected ${selector}`)
  return element
}

const openMenu = (trigger: HTMLElement): void => {
  trigger.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true }))
}

const pointerDown = (target: HTMLElement): void => {
  target.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
}

const menuMarkup = `<button data-ui-context-menu-trigger="menu" id="trigger">Open</button>
  <div data-ui-context-menu id="menu" role="menu">
    <button id="first" role="menuitem">Copy</button><button id="second" role="menuitem">Delete</button></div>`

test.each(['open', 'closed'] as const)('runs a context menu inside an %s shadow root', mode => {
  defineLumenElements()
  const root = attach(menuMarkup, mode)
  enhanceLumenContextMenus(root)
  const trigger = get(root, '#trigger')
  const menu = get(root, '#menu')

  openMenu(trigger)
  expect(menu.dataset.state).toBe('open')
  expect(root.activeElement).toBe(get(root, '#first'))

  get(root, '#first').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'ArrowDown' }))
  expect(root.activeElement).toBe(get(root, '#second'))

  pointerDown(get(root, '#second'))
  expect(menu.dataset.state).toBe('open')

  pointerDown(document.body)
  expect(menu.dataset.state).toBe('closed')

  openMenu(trigger)
  pointerDown(trigger)
  expect(menu.dataset.state).toBe('closed')
})

test('prefers the menu in the trigger’s own tree and falls back to the document', () => {
  document.body.innerHTML = `<div data-ui-context-menu id="menu"><button role="menuitem">Page</button></div>
    <div data-ui-context-menu id="page-menu"><button role="menuitem">Page</button></div>`
  const root = attach(`${menuMarkup}<button data-ui-context-menu-trigger="page-menu" id="page-trigger">Page</button>`)
  enhanceLumenContextMenus(root)

  openMenu(get(root, '#trigger'))
  expect(get(root, '#menu').dataset.state).toBe('open')
  expect(get(document, '#menu').dataset.state).toBeUndefined()

  openMenu(get(root, '#page-trigger'))
  expect(get(document, '#page-menu').dataset.state).toBe('open')
  expect(get(root, '#menu').dataset.state).toBe('closed')
})

test('links fields and error summaries to controls inside a shadow root', () => {
  const root = attach(`<form data-ui-form><div data-ui-error-summary><a href="#email">Email</a></div>
    <div data-ui-field data-ui-field-control="email"><p data-ui-field-hint id="hint">Work email</p></div>
    <input id="email"></form>`)
  enhanceLumenForms(root)
  const email = get(root, '#email')
  email.scrollIntoView = vi.fn()

  expect(email.getAttribute('aria-describedby')).toBe('hint')
  get(root, 'a').click()
  expect(root.activeElement).toBe(email)
})
