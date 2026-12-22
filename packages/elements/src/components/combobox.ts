import {
  createLumenComboboxController,
  type LumenComboboxController,
  lumenComboboxValueSelector
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenComboboxElementConfig = {
  baseClassName: 'ui-combobox',
  defaults: { 'data-ui-combobox': '' },
  tagName: 'lumen-combobox'
} as const satisfies LumenElementConfig

export class LumenComboboxElement extends LumenElement {
  static override config = lumenComboboxElementConfig

  #controller: LumenComboboxController | undefined
  #observer: MutationObserver | undefined
  #input: HTMLInputElement | null = null
  #list: HTMLElement | null = null
  #valueInput: HTMLInputElement | null = null
  #clearButton: HTMLElement | null = null

  // A hidden `input[data-ui-combobox-value]` child turns on select mode, so adding or replacing it rebinds.
  // So does a `[data-ui-combobox-clear]` button, which the controller shows once it has text to clear.
  #bind(): void {
    const input = this.querySelector<HTMLInputElement>('input[role="combobox"]')
    const list = this.querySelector<HTMLElement>('[role="listbox"]')
    const valueInput = this.querySelector<HTMLInputElement>(lumenComboboxValueSelector)
    const clearButton = this.querySelector<HTMLElement>('[data-ui-combobox-clear]')

    if (
      input === this.#input &&
      list === this.#list &&
      valueInput === this.#valueInput &&
      clearButton === this.#clearButton
    ) {
      return
    }

    this.#controller?.destroy()

    this.#input = input

    this.#list = list

    this.#valueInput = valueInput

    this.#clearButton = clearButton

    this.#controller = input && list ? createLumenComboboxController(this) : undefined
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#observer?.disconnect()

    this.#bind()

    this.#observer = new MutationObserver(() => {
      this.#bind()
    })

    this.#observer.observe(this, { childList: true, subtree: true })
  }

  override disconnectedCallback() {
    this.#observer?.disconnect()

    this.#observer = undefined

    this.#controller?.destroy()

    this.#controller = undefined

    this.#input = null

    this.#list = null

    this.#valueInput = null

    this.#clearButton = null
  }
}

export const defineLumenCombobox = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenComboboxElementConfig, LumenComboboxElement, registry)
}
