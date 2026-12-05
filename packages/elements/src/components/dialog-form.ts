import { createLumenDialogFormController, type LumenDialogFormController } from '@santi020k/lumen-core/dialog-form'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenDialogFormElementConfig = {
  baseClassName: 'ui-form ui-dialog-form',
  observedAttributes: ['failure-message'],
  tagName: 'lumen-dialog-form'
} as const satisfies LumenElementConfig

/**
 * The form of a `lumen-dialog` or `lumen-alert-dialog`. Wrap one native `<form>` child that holds the
 * dialog header, body and footer; the form receives the component classes and markers.
 *
 * Once upgraded, the form validates its controls itself and dispatches a cancelable
 * `ui:dialog-form-submit` event with `{ values, waitUntil }`. A listener that calls
 * `waitUntil(promise)` keeps the dialog open, refusing every way to dismiss it, until the promise
 * settles. Resolve with field or form errors to show them in the form's ErrorSummary and focus the
 * first one; resolve with nothing to close the dialog. A rejection shows `failure-message`. Without
 * a listener the form submits natively, and `method="dialog"` closes the dialog.
 */
export class LumenDialogFormElement extends LumenElement {
  static override config: LumenElementConfig = lumenDialogFormElementConfig
  #controller: LumenDialogFormController | undefined
  #form: HTMLFormElement | undefined
  #parseWait: AbortController | undefined

  /** True while a `waitUntil` request is pending. */
  get pending(): boolean {
    return this.#controller?.pending ?? false
  }

  get #nativeForm(): HTMLFormElement | null {
    const form = this.querySelector(':scope > form')

    return form instanceof HTMLFormElement ? form : null
  }

  /** The native form child carries the classes, so Form and dialog layout styles apply to it. */
  protected override get classNameTarget(): HTMLElement {
    return this.#nativeForm ?? this
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      this.#bind()
    })
  }

  override disconnectedCallback() {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#controller?.destroy()

    this.#controller = undefined

    this.#form = undefined

    super.disconnectedCallback()
  }

  #bind() {
    if (!this.isConnected) return

    // An upgrade before the parser appended the form put the classes on the host; move them.
    this.attributeChangedCallback()

    const form = this.#nativeForm

    if (!form || (form === this.#form && this.#controller)) return

    this.#controller?.destroy()

    form.dataset.slot = 'dialog-form'

    form.setAttribute('data-ui-dialog-form', '')

    if (!form.hasAttribute('method')) form.setAttribute('method', 'dialog')

    form.dataset.status ??= 'idle'

    // Without script the browser validates natively; once upgraded, the controller validates.
    form.noValidate = true

    this.#form = form

    this.#controller = createLumenDialogFormController(form, {
      failureMessage: () => readLumenTextAttribute(this, 'failure-message')
    })
  }
}

export const defineLumenDialogForm = (registry: LumenCustomElementRegistry = customElements): void => {
  defineLumenElement(lumenDialogFormElementConfig, LumenDialogFormElement, registry)
}
