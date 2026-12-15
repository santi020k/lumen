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
  // This file runs in its own environment, so the older copy owns lumen-textarea here.
  customElements.define('lumen-textarea', OlderCopyTextarea)
  customElements.define('lumen-theme-builder', LumenThemeBuilderElement)
})

afterEach(() => {
  document.body.replaceChildren()
})

test('a cloned builder waits for a Textarea from another copy of Lumen to take its control', async () => {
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
