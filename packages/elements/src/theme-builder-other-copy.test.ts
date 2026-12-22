import { afterEach, beforeAll, expect, test } from 'vitest'

import { LumenThemeBuilderElement } from './define.js'

/**
 * A Textarea registered by an older copy of Lumen: it doesn't report taking its control, writes its
 * value attribute until it holds the control, and reads its reset default when it first connects.
 */
class OlderCopyTextarea extends HTMLElement {
  static formAssociated = true

  #control: HTMLTextAreaElement | undefined
  #defaultValue = ''

  get value(): string {
    return this.#control?.value ?? this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    if (this.#control) this.#control.value = value
    else this.setAttribute('value', value)
  }

  connectedCallback(): void {
    if (!this.#control) this.#defaultValue = this.getAttribute('value') ?? this.textContent ?? ''

    const existing = this.querySelector<HTMLTextAreaElement>(':scope > [data-ui-element-control]')

    if (existing) {
      this.#control = existing

      return
    }

    const control = document.createElement('textarea')

    control.dataset.uiElementControl = ''
    control.defaultValue = this.#defaultValue
    this.replaceChildren(control)
    this.#control = control
  }

  formResetCallback(): void {
    if (this.#control) this.#control.value = this.#defaultValue
  }
}

beforeAll(() => {
  customElements.define('lumen-theme-builder', LumenThemeBuilderElement)
})

afterEach(() => {
  document.body.replaceChildren()
})

// This file runs in its own environment, so the older copy owns lumen-textarea here. The first test
// registers it after a builder connects; later tests find it registered.
const defineOlderCopy = (): void => {
  if (!customElements.get('lumen-textarea')) customElements.define('lumen-textarea', OlderCopyTextarea)
}

const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

test('a builder waits on the scoped registry that holds a Textarea from an older copy', async () => {
  expect(customElements.get('lumen-textarea')).toBeUndefined()
  document.body.innerHTML =
    '<form><div id="scoped-preview"></div><lumen-theme-builder data-ui-theme-target="#scoped-preview"></lumen-theme-builder></form>'
  const builder = document.querySelector('lumen-theme-builder')
  if (!builder) throw new Error('Missing scoped fixture')
  // The browser gives an element in a scoped shadow root that root's registry; an older copy then
  // defines Textarea there, never in the global registry.
  let define: () => void = () => undefined
  const output = document.createElement('lumen-textarea')
  const scoped = { whenDefined: () => new Promise<void>(resolve => (define = resolve)) }
  Object.defineProperty(output, 'customElementRegistry', { value: scoped })
  output.setAttribute('data-ui-theme-output', '')
  output.textContent = 'Authored'
  builder.append(output)
  builder.remove()
  document.querySelector('form')?.append(builder)
  await settle()
  expect(output.textContent).toBe('Authored')

  // The older copy upgrades the Textarea: it takes a control and a value accessor.
  const control = document.createElement('textarea')
  control.dataset.uiElementControl = ''
  control.defaultValue = 'Authored'
  output.replaceChildren(control)
  Object.defineProperty(output, 'value', {
    get: () => control.value,
    set: (value: string) => {
      control.value = value
    }
  })
  define()
  await settle()

  expect(control.value).toContain('--ui-')
  expect(output.hasAttribute('value')).toBe(false)
  expect(control.defaultValue).toBe('Authored')
})

test('a builder writes the export once an older copy of Lumen registers Textarea', async () => {
  expect(customElements.get('lumen-textarea')).toBeUndefined()
  document.body.innerHTML =
    '<form><div id="late-preview"></div><lumen-theme-builder data-ui-theme-target="#late-preview"><lumen-textarea data-ui-theme-output aria-label="Theme CSS">Authored</lumen-textarea></lumen-theme-builder></form><form id="detached"><div id="detached-preview"></div><lumen-theme-builder data-ui-theme-target="#detached-preview"><lumen-textarea data-ui-theme-output aria-label="Theme CSS"><textarea data-ui-element-control>Authored</textarea></lumen-textarea></lumen-theme-builder></form>'
  await settle()
  const pending = document.querySelector('lumen-textarea')
  const detachedForm = document.querySelector('#detached')
  const detachedBuilder = detachedForm?.querySelector('lumen-theme-builder')
  const detached = detachedForm?.querySelector('lumen-textarea')
  if (!pending || !detachedForm || !detachedBuilder || !detached) throw new Error('Missing late-registration fixture')
  expect(pending.hasAttribute('value')).toBe(false)

  // The other builder leaves the page; its Textarea upgrades there without taking its copied control.
  detachedBuilder.remove()
  defineOlderCopy()
  customElements.upgrade(detachedBuilder)
  await settle()
  expect(detached.hasAttribute('value')).toBe(false)
  detachedForm.append(detachedBuilder)
  await settle()
  const detachedControl = detached.querySelector('textarea')
  if (!(detached instanceof OlderCopyTextarea) || !detachedControl) throw new Error('Detached Textarea did not upgrade')
  expect(detachedControl.value).toContain('--ui-')
  detached.formResetCallback()
  expect(detachedControl.value).toBe('Authored')

  const control = pending.querySelector('textarea')
  if (!(pending instanceof OlderCopyTextarea) || !control) throw new Error('Textarea did not upgrade')

  expect(control.value).toContain('--ui-')
  expect(pending.hasAttribute('value')).toBe(false)
  pending.formResetCallback()
  expect(control.value).toBe('Authored')
})

test('Export sends the generated value to a Textarea from another copy of Lumen', async () => {
  defineOlderCopy()
  document.body.innerHTML =
    '<div id="export-preview"></div><lumen-theme-builder data-ui-theme-target="#export-preview"><lumen-textarea data-ui-theme-output aria-label="Theme CSS">Authored</lumen-textarea><button type="button" data-ui-theme-export>Export</button></lumen-theme-builder>'
  await settle()
  const builder = document.querySelector('lumen-theme-builder')
  const control = document.querySelector('lumen-textarea textarea')
  const exportButton = document.querySelector<HTMLButtonElement>('[data-ui-theme-export]')
  if (!builder || !(control instanceof HTMLTextAreaElement) || !exportButton) throw new Error('Missing export fixture')
  const generated = control.value
  expect(generated).toContain('--ui-')
  const sent: unknown[] = []
  builder.addEventListener('ui:theme-export', event => {
    if (event instanceof CustomEvent) sent.push(Reflect.get(Object(event.detail), 'value'))
  })

  control.value = 'Notes'
  exportButton.click()

  expect(sent).toEqual([generated])
  await settle()
  expect(control.value).toBe(generated)
})

test('a cloned builder waits for a Textarea from another copy of Lumen to take its control', async () => {
  defineOlderCopy()
  document.body.innerHTML =
    '<form id="source"><div id="other-preview"></div><lumen-theme-builder data-ui-theme-target="#other-preview"><lumen-textarea data-ui-theme-output aria-label="Theme CSS">Authored</lumen-textarea></lumen-theme-builder></form><form id="copy"></form>'
  await Promise.resolve()
  await Promise.resolve()
  const source = document.querySelector('#source lumen-theme-builder')
  const copy = document.querySelector<HTMLFormElement>('#copy')
  if (!source || !copy) throw new Error('Missing other-copy fixture')

  // The clone holds a copied control child, but its own control field is empty until it connects.
  copy.append(source.cloneNode(true))
  await Promise.resolve()
  await Promise.resolve()

  const output = copy.querySelector('lumen-textarea')
  const control = output?.querySelector('textarea')
  if (!(output instanceof OlderCopyTextarea) || !control) throw new Error('Clone did not connect')

  expect(control.value).toContain('--ui-')
  expect(output.hasAttribute('value')).toBe(false)
  output.formResetCallback()
  expect(control.value).toBe('Authored')
})
