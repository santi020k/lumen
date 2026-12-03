// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenDrawerElement, LumenSheetElement } from './index.js'

const nativeShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const nativeClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)

  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.open = true
      this.querySelector<HTMLElement>('[autofocus]')?.focus()
    })
  })

  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    })
  })
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()

  if (nativeShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', nativeShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')

  if (nativeClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', nativeClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

const mountNative = (kind: 'drawer' | 'sheet', autofocus = true) => {
  const autoAttr = autofocus ? ' autofocus' : ''

  document.body.innerHTML = `
    <button id="trigger" data-ui-${kind}-trigger="panel" type="button">Open</button>
    <lumen-${kind} id="panel">
      <dialog>
        <button id="close-btn" data-ui-${kind}-close type="button">Close</button>
        <input id="field" aria-label="Name"${autoAttr}>
        <button id="save-btn" type="button">Save</button>
      </dialog>
    </lumen-${kind}>
  `

  const host = document.querySelector(`lumen-${kind}`)
  const dialog = host?.querySelector('dialog')
  const trigger = document.querySelector<HTMLButtonElement>('#trigger')
  const closeButton = document.querySelector<HTMLButtonElement>('#close-btn')
  const field = document.querySelector<HTMLInputElement>('#field')
  const saveButton = document.querySelector<HTMLButtonElement>('#save-btn')

  if (!(host instanceof HTMLElement) || !dialog || !trigger || !closeButton || !field || !saveButton) {
    throw new Error(`Missing native ${kind} fixture`)
  }

  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200))

  return { closeButton, dialog, field, host, saveButton, trigger }
}

const mountLightDom = (kind: 'drawer' | 'sheet', autofocus = false) => {
  const autoAttr = autofocus ? ' autofocus' : ''

  document.body.innerHTML = `
    <button id="trigger" data-ui-${kind}-trigger="panel" type="button">Open</button>
    <lumen-${kind} id="panel">
      <button id="close-btn" data-ui-${kind}-close type="button">Close</button>
      <input id="field" aria-label="Name"${autoAttr}>
      <button id="save-btn" type="button">Save</button>
    </lumen-${kind}>
  `

  const host = document.querySelector(`lumen-${kind}`)
  const trigger = document.querySelector<HTMLButtonElement>('#trigger')
  const closeButton = document.querySelector<HTMLButtonElement>('#close-btn')
  const field = document.querySelector<HTMLInputElement>('#field')
  const saveButton = document.querySelector<HTMLButtonElement>('#save-btn')

  if (!(host instanceof HTMLElement) || !trigger || !closeButton || !field || !saveButton) {
    throw new Error(`Missing light-DOM ${kind} fixture`)
  }

  return { closeButton, field, host, saveButton, trigger }
}

test('Drawer and Sheet constructors extend dialog behavior', () => {
  const drawer = document.createElement('lumen-drawer')
  const sheet = document.createElement('lumen-sheet')

  expect(drawer).toBeInstanceOf(LumenDrawerElement)
  expect(sheet).toBeInstanceOf(LumenSheetElement)
})

test.each(['drawer', 'sheet'] as const)('%s opens via trigger, closes via close button, and restores focus', kind => {
  const { closeButton, field, host, trigger } = mountLightDom(kind)

  expect(host.hidden).toBe(true)
  expect(host.dataset.state).toBe('closed')

  trigger.focus()
  trigger.click()

  expect(host.hidden).toBe(false)
  expect(host.dataset.state).toBe('open')
  expect(document.activeElement).toBe(closeButton)

  field.focus()
  closeButton.click()

  expect(host.hidden).toBe(true)
  expect(host.dataset.state).toBe('closed')
  expect(document.activeElement).toBe(trigger)
})

test.each(['drawer', 'sheet'] as const)(
  '%s preserves [autofocus] target when opening in native and light-DOM modes',
  kind => {
    const native = mountNative(kind, true)

    native.trigger.click()
    expect(native.dialog.open).toBe(true)
    expect(document.activeElement).toBe(native.field)

    document.body.replaceChildren()

    const lightDom = mountLightDom(kind, true)

    lightDom.trigger.click()
    expect(lightDom.host.hidden).toBe(false)
    expect(document.activeElement).toBe(lightDom.field)
  }
)

test.each(['drawer', 'sheet'] as const)(
  '%s ignores inside clicks and drag-outs, closing only on a genuine backdrop press',
  kind => {
    const { dialog, trigger } = mountNative(kind)

    const point = (type: string, inside: boolean, detail = 1) =>
      dialog.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: inside ? 150 : 50,
          clientY: inside ? 150 : 50,
          detail
        })
      )

    trigger.click()

    point('pointerdown', true)
    point('click', true)
    expect(dialog.open).toBe(true)

    point('pointerdown', true)
    point('click', false)
    expect(dialog.open).toBe(true)

    point('pointerdown', false)
    point('click', true)
    expect(dialog.open).toBe(true)

    point('pointerdown', false)
    point('pointercancel', false)
    point('click', false)
    expect(dialog.open).toBe(true)

    point('pointerdown', false)
    point('click', false)
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)
  }
)

test.each(['drawer', 'sheet'] as const)(
  '%s respects disabled, aria-disabled, fieldset-disabled, and canceled triggers',
  kind => {
    const { dialog, trigger } = mountNative(kind)
    const showModal = vi.spyOn(dialog, 'showModal')

    trigger.addEventListener(
      'click',
      event => {
        event.preventDefault()
      },
      { once: true }
    )
    trigger.click()
    expect(dialog.open).toBe(false)

    trigger.setAttribute('aria-disabled', 'true')
    trigger.click()
    expect(dialog.open).toBe(false)
    trigger.removeAttribute('aria-disabled')

    trigger.disabled = true
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(false)
    trigger.disabled = false

    const fieldset = document.createElement('fieldset')
    const legend = document.createElement('legend')

    fieldset.disabled = true
    fieldset.append(legend, trigger)
    document.body.append(fieldset)

    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(false)

    legend.append(trigger)
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(true)
    expect(showModal).toHaveBeenCalledTimes(1)
  }
)

test.each(['drawer', 'sheet'] as const)(
  '%s ignores disabled native-button descendants and disabled lumen-button triggers',
  kind => {
    const { dialog } = mountNative(kind)
    const wrappedTrigger = document.createElement('span')
    const lumenTrigger = document.createElement('lumen-button')

    wrappedTrigger.dataset[kind === 'drawer' ? 'uiDrawerTrigger' : 'uiSheetTrigger'] = 'panel'
    wrappedTrigger.innerHTML = '<button disabled type="button">Open</button>'

    lumenTrigger.dataset[kind === 'drawer' ? 'uiDrawerTrigger' : 'uiSheetTrigger'] = 'panel'
    lumenTrigger.setAttribute('disabled', '')
    lumenTrigger.textContent = 'Open'

    document.body.append(wrappedTrigger, lumenTrigger)

    const innerButton = wrappedTrigger.querySelector('button')

    if (!innerButton) throw new Error('Expected inner disabled button')

    innerButton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(dialog.open).toBe(false)

    wrappedTrigger.click()
    expect(dialog.open).toBe(false)

    lumenTrigger.click()
    expect(dialog.open).toBe(false)

    innerButton.disabled = false
    wrappedTrigger.click()
    expect(dialog.open).toBe(true)
  }
)

test.each(['drawer', 'sheet'] as const)('%s respects disabled, aria-disabled, and canceled close controls', kind => {
  const { closeButton, dialog, trigger } = mountNative(kind)

  trigger.click()

  closeButton.addEventListener(
    'click',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  closeButton.click()
  expect(dialog.open).toBe(true)

  closeButton.setAttribute('aria-disabled', 'true')
  closeButton.click()
  expect(dialog.open).toBe(true)
  closeButton.removeAttribute('aria-disabled')

  closeButton.disabled = true
  closeButton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(dialog.open).toBe(true)

  closeButton.disabled = false
  closeButton.click()
  expect(dialog.open).toBe(false)
})

test.each(['drawer', 'sheet'] as const)('%s preserves the original opener and mode when already open', kind => {
  const { closeButton, dialog, trigger } = mountNative(kind)
  const secondTrigger = document.createElement('button')

  secondTrigger.dataset[kind === 'drawer' ? 'uiDrawerTrigger' : 'uiSheetTrigger'] = 'panel'
  document.body.append(secondTrigger)

  trigger.click()
  secondTrigger.click()
  closeButton.click()
  expect(document.activeElement).toBe(trigger)

  // `vi.spyOn` returns the prototype mock installed in `beforeEach`, so it already holds
  // the first open. The second trigger must not have reopened the dialog.
  const showModal = vi.spyOn(dialog, 'showModal')

  expect(showModal).toHaveBeenCalledTimes(1)
  showModal.mockClear()

  dialog.open = true
  trigger.click()
  expect(showModal).not.toHaveBeenCalled()
  expect(dialog.open).toBe(true)
})

test.each(['drawer', 'sheet'] as const)('%s closes on Escape and traps Tab focus within its controls', kind => {
  const { closeButton, host, saveButton, trigger } = mountLightDom(kind)

  trigger.click()
  expect(document.activeElement).toBe(closeButton)

  closeButton.dispatchEvent(
    new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Tab', shiftKey: true })
  )
  expect(document.activeElement).toBe(saveButton)

  saveButton.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Tab' }))
  expect(document.activeElement).toBe(closeButton)

  saveButton.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
  expect(host.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
})

test.each(['open', 'closed'] as const)(
  'drawer and sheet scope triggers and outside pointerdown inside %s shadow roots',
  mode => {
    const outsideDrawer = document.createElement('lumen-drawer')

    outsideDrawer.id = 'shared-panel'
    outsideDrawer.innerHTML = '<button type="button">Outside</button>'
    document.body.append(outsideDrawer)

    const host = document.createElement('div')
    const shadow = host.attachShadow({ mode })

    shadow.innerHTML = `
      <button type="button" data-ui-sheet-trigger="shared-panel">Open sheet</button>
      <lumen-sheet id="shared-panel">
        <button type="button" id="inside-btn">Inside</button>
        <button type="button" data-ui-sheet-close>Close</button>
      </lumen-sheet>
    `
    document.body.append(host)

    const trigger = shadow.querySelector<HTMLButtonElement>('[data-ui-sheet-trigger]')
    const shadowSheet = shadow.querySelector<HTMLElement>('#shared-panel')
    const insideBtn = shadow.querySelector<HTMLButtonElement>('#inside-btn')

    if (!trigger || !shadowSheet || !insideBtn) {
      throw new Error('Missing shadow sheet fixture')
    }

    trigger.click()
    expect(shadowSheet.hidden).toBe(false)
    expect(outsideDrawer.hidden).toBe(true)

    insideBtn.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    expect(shadowSheet.hidden).toBe(false)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    expect(shadowSheet.hidden).toBe(true)
  }
)

test.each(['drawer', 'sheet'] as const)(
  '%s cleans up listeners across disconnect and 3x reconnect without leaks',
  kind => {
    const { closeButton, host, trigger } = mountLightDom(kind)

    host.remove()
    trigger.click()
    expect(host.hidden).toBe(true)

    for (let i = 0; i < 3; i += 1) {
      document.body.append(host)
      host.remove()
    }

    document.body.append(host)

    const showSpy = vi.spyOn(closeButton, 'focus')

    trigger.click()
    expect(host.hidden).toBe(false)
    expect(showSpy).toHaveBeenCalledTimes(1)

    host.remove()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    expect(host.hidden).toBe(false)

    document.body.append(host)
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }))
    expect(host.hidden).toBe(true)
  }
)

test('Sheet docks to the inline end by default', () => {
  document.body.innerHTML = '<lumen-sheet aria-label="Details"></lumen-sheet>'

  const host = document.querySelector('lumen-sheet')

  expect(host?.classList.contains('ui-sheet')).toBe(true)
  expect(host?.classList.contains('ui-sheet--start')).toBe(false)
})

test('Sheet side="start" docks to the inline start and follows attribute changes', () => {
  document.body.innerHTML = '<lumen-sheet aria-label="Navigation" glass="subtle" side="start"></lumen-sheet>'

  const host = document.querySelector('lumen-sheet')

  if (!host) throw new Error('Missing sheet fixture')

  expect([...host.classList]).toEqual(
    expect.arrayContaining(['ui-sheet', 'ui-sheet--start', 'ui-sheet--glass', 'ui-glass-subtle'])
  )

  host.setAttribute('side', 'end')
  expect(host.classList.contains('ui-sheet--start')).toBe(false)
  expect(host.classList.contains('ui-sheet--glass')).toBe(true)

  host.setAttribute('side', 'start')
  expect(host.classList.contains('ui-sheet--start')).toBe(true)

  host.removeAttribute('side')
  expect(host.classList.contains('ui-sheet--start')).toBe(false)
})

test('Sheet ignores unknown side values', () => {
  document.body.innerHTML = '<lumen-sheet aria-label="Navigation" side="left"></lumen-sheet>'

  expect(document.querySelector('lumen-sheet')?.classList.contains('ui-sheet--start')).toBe(false)
})

test('Drawer has no side option', () => {
  document.body.innerHTML = '<lumen-drawer aria-label="Filters" side="start"></lumen-drawer>'

  const host = document.querySelector('lumen-drawer')

  expect(host?.classList.contains('ui-sheet--start')).toBe(false)
  expect(host?.className).not.toContain('--start')
})
