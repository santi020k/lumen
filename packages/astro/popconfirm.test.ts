// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  closeDisclosure,
  focusDisclosureTrigger,
  initDisclosures,
  isOpenDisclosure
} from './runtime/features/disclosures.js'

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

const popconfirmFixture = () => {
  document.body.innerHTML = `
    <div data-surface="default" data-ui-popconfirm data-ui-popover>
      <span class="ui-popconfirm__trigger" data-ui-trigger>
        <button id="delete-btn" type="button">Delete</button>
      </span>
      <div aria-labelledby="msg-1" class="ui-popover__panel ui-popconfirm__panel" data-ui-panel hidden id="panel-1" role="dialog">
        <p class="ui-popconfirm__message" id="msg-1">Delete item?</p>
        <div class="ui-popconfirm__actions">
          <button data-ui-popconfirm-cancel type="button">Cancel</button>
          <button data-ui-popconfirm-confirm type="button">Confirm</button>
        </div>
      </div>
    </div>
    <input id="external-target" type="text">
  `

  initDisclosures(document)

  const root = document.querySelector<HTMLElement>('[data-ui-popconfirm]')
  const wrapper = document.querySelector<HTMLElement>('[data-ui-trigger]')
  const trigger = document.querySelector<HTMLButtonElement>('#delete-btn')
  const panel = document.querySelector<HTMLElement>('[data-ui-panel]')
  const cancel = document.querySelector<HTMLButtonElement>('[data-ui-popconfirm-cancel]')
  const confirm = document.querySelector<HTMLButtonElement>('[data-ui-popconfirm-confirm]')

  if (!root || !wrapper || !trigger || !panel || !cancel || !confirm) {
    throw new Error('Expected Popconfirm fixture')
  }

  return { cancel, confirm, panel, root, trigger, wrapper }
}

test('Popconfirm.astro places dialog ARIA labels on the panel and omits invalid trigger attributes on the wrapper span', async () => {
  const source = await readFile(join(dirname(fileURLToPath(import.meta.url)), 'components', 'Popconfirm.astro'), 'utf8')

  expect(source).toContain(`const panelId = \`ui-popconfirm-\${uid}-panel\``)
  expect(source).toContain(`const messageId = \`ui-popconfirm-\${uid}-message\``)
  expect(source).toContain('aria-labelledby={messageId}')
  expect(source).toContain('id={panelId}')
  expect(source).toContain('id={messageId}')
  expect(source).toContain('<span class="ui-popconfirm__trigger" data-ui-trigger>')
  expect(source).not.toContain('aria-expanded="false"')
  expect(source).not.toContain('aria-haspopup="dialog"')
})

test('wires ARIA attributes onto the slotted button instead of the span wrapper', () => {
  const { panel, root, trigger, wrapper } = popconfirmFixture()

  expect(wrapper.hasAttribute('aria-expanded')).toBe(false)
  expect(wrapper.hasAttribute('aria-haspopup')).toBe(false)
  expect(wrapper.hasAttribute('aria-controls')).toBe(false)

  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
  expect(panel.getAttribute('aria-labelledby')).toBe('msg-1')
  expect(isOpenDisclosure(root)).toBe(false)
})

test('Escape closes the panel and restores focus to the slotted trigger button', () => {
  const { cancel, panel, root, trigger } = popconfirmFixture()

  trigger.focus()
  trigger.click()

  expect(isOpenDisclosure(root)).toBe(true)
  expect(panel.hidden).toBe(false)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')

  cancel.focus()
  panel.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

  expect(panel.hidden).toBe(true)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger)

  trigger.click()
  expect(isOpenDisclosure(root)).toBe(true)

  closeDisclosure(root)
  focusDisclosureTrigger(root)

  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
})

test('Cancel and Confirm dispatch cancelable events, close the panel, and restore focus unless prevented or disabled', () => {
  const { cancel, confirm, panel, root, trigger } = popconfirmFixture()
  const events: string[] = []

  root.addEventListener('ui:popconfirm-cancel', event => {
    events.push(event.type)
  })
  root.addEventListener('ui:popconfirm-confirm', event => {
    events.push(event.type)
  })

  // Cancel closes and restores focus.
  trigger.click()
  cancel.focus()
  cancel.click()

  expect(events).toEqual(['ui:popconfirm-cancel'])
  expect(panel.hidden).toBe(true)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(trigger)

  // Disabled Confirm does not dispatch or close.
  trigger.click()
  confirm.setAttribute('aria-disabled', 'true')
  confirm.click()

  expect(events).toEqual(['ui:popconfirm-cancel'])
  expect(panel.hidden).toBe(false)

  confirm.removeAttribute('aria-disabled')

  // Canceled ui:popconfirm-confirm keeps the panel open.
  root.addEventListener(
    'ui:popconfirm-confirm',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  confirm.focus()
  confirm.click()

  expect(events).toEqual(['ui:popconfirm-cancel', 'ui:popconfirm-confirm'])
  expect(panel.hidden).toBe(false)

  // Uncanceled Confirm closes and restores focus.
  confirm.click()

  expect(events).toEqual(['ui:popconfirm-cancel', 'ui:popconfirm-confirm', 'ui:popconfirm-confirm'])
  expect(panel.hidden).toBe(true)
  expect(document.activeElement).toBe(trigger)
})

test('resolves an initially disabled slotted button and panel when extra slot siblings exist', () => {
  document.body.innerHTML = `
    <div data-surface="default" data-ui-popconfirm data-ui-popover>
      <span class="ui-popconfirm__trigger" data-ui-trigger>
        <button disabled id="disabled-btn" type="button">Delete</button>
        <span id="slot-hint">hint</span>
      </span>
      <div aria-labelledby="msg-2" class="ui-popover__panel ui-popconfirm__panel" data-ui-panel hidden id="panel-2" role="dialog">
        <p class="ui-popconfirm__message" id="msg-2">Delete item?</p>
        <div class="ui-popconfirm__actions">
          <button data-ui-popconfirm-cancel type="button">Cancel</button>
          <button data-ui-popconfirm-confirm type="button">Confirm</button>
        </div>
      </div>
    </div>
  `

  initDisclosures(document)

  const wrapper = document.querySelector<HTMLElement>('[data-ui-trigger]')
  const trigger = document.querySelector<HTMLButtonElement>('#disabled-btn')
  const hint = document.querySelector<HTMLElement>('#slot-hint')
  const panel = document.querySelector<HTMLElement>('#panel-2')

  if (!wrapper || !trigger || !hint || !panel) throw new Error('Expected disabled Popconfirm fixture')

  expect(wrapper.hasAttribute('aria-expanded')).toBe(false)
  expect(wrapper.hasAttribute('aria-haspopup')).toBe(false)
  expect(wrapper.hasAttribute('aria-controls')).toBe(false)

  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.getAttribute('aria-controls')).toBe('panel-2')
  expect(hint.hidden).toBe(false)
  expect(panel.hidden).toBe(true)

  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  expect(panel.hidden).toBe(true)

  trigger.disabled = false
  trigger.click()
  expect(panel.hidden).toBe(false)
  expect(trigger.getAttribute('aria-expanded')).toBe('true')
})
