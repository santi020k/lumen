import { createId } from '../editorial-behaviors.js'
import {
  defineLumenElement,
  glassAttributeClasses,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenFieldElementConfig = {
  attributeClasses: glassAttributeClasses('ui-field--glass'),
  baseClassName: 'ui-field',
  defaults: { 'data-ui-field': '' },
  observedAttributes: ['error', 'hint', 'label', 'required'],
  tagName: 'lumen-field'
} as const satisfies LumenElementConfig

/** Elements that copy their ID, description and constraints to the native control they render. */
const scalarHostSelector = [
  'lumen-checkbox',
  'lumen-color-picker',
  'lumen-input',
  'lumen-native-select',
  'lumen-number-field',
  'lumen-search-field',
  'lumen-slider',
  'lumen-switch',
  'lumen-textarea',
  'lumen-time-field'
].join(',')

const nativeControlSelector = 'input:not([type="hidden"]), select, textarea'

const setText = (element: Element, text: string): void => {
  if (element.textContent !== text) element.textContent = text
}

/**
 * A label, a control and its messages. Write the parts as children, or set `label` and let the field
 * render them: it adds the label, a required mark, the `hint` and an error message, and connects
 * them to the one control inside.
 *
 * Validation in a `data-ui-form` writes to that error message. Set `error` to show one yourself; it
 * is removed when the control's value changes.
 */
export class LumenFieldElement extends LumenElement {
  static override config: LumenElementConfig = lumenFieldElementConfig
  #error: HTMLElement | undefined
  #hint: HTMLElement | undefined
  #label: HTMLLabelElement | undefined
  #listeners: AbortController | undefined
  #observer: MutationObserver | undefined
  #parseWait: AbortController | undefined
  #ready = false
  #shownError = ''

  override connectedCallback(): void {
    super.connectedCallback()

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      this.#ready = true

      this.#listen()

      this.#sync()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#listeners?.abort()

    this.#listeners = undefined

    this.#observer?.disconnect()

    this.#observer = undefined

    this.#ready = false

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue !== value && this.#ready) this.#sync()
  }

  /** The element that carries the control's attributes: a scalar Lumen element, or the native control. */
  get #control(): HTMLElement | null {
    return this.querySelector<HTMLElement>(scalarHostSelector) ?? this.#nativeControl
  }

  get #nativeControl(): HTMLElement | null {
    return this.querySelector<HTMLElement>(nativeControlSelector)
  }

  #listen(): void {
    this.#listeners?.abort()

    this.#listeners = new AbortController()

    const dropError = (): void => {
      if (this.#label) this.removeAttribute('error')
    }

    // An error describes the value it was set for.
    for (const type of ['input', 'change']) {
      this.addEventListener(type, dropError, { signal: this.#listeners.signal })
    }
  }

  #sync(): void {
    const label = readLumenTextAttribute(this, 'label')

    if (label === undefined) {
      this.#removeParts()

      return
    }

    const control = this.#control

    this.#syncHint()

    this.#error ??= this.#createError()

    if (!this.#error.isConnected) this.append(this.#error)

    this.#syncLabel(label, control)

    if (control) this.#connect(control)

    this.#syncError()

    this.#observe(this.#nativeControl !== null)
  }

  #syncLabel(text: string, control: HTMLElement | null): void {
    const label = this.#label ?? this.ownerDocument.createElement('label')

    this.#label = label

    label.className = 'ui-label'

    const required = this.hasAttribute('required') || control?.hasAttribute('required') === true
    const mark = label.querySelector('.ui-field__required')

    if (label.firstChild?.nodeType === Node.TEXT_NODE) {
      if (label.firstChild.nodeValue !== text) label.firstChild.nodeValue = text
    } else {
      label.prepend(text)
    }

    if (required && !mark) {
      const star = this.ownerDocument.createElement('span')

      star.className = 'ui-field__required'

      star.setAttribute('aria-hidden', 'true')

      star.textContent = '*'

      label.append(star)
    }

    if (!required) mark?.remove()

    if (!label.isConnected) this.prepend(label)
  }

  #syncHint(): void {
    const text = readLumenTextAttribute(this, 'hint')

    if (text === undefined) {
      this.#hint?.remove()

      this.#hint = undefined

      return
    }

    if (!this.#hint) {
      this.#hint = this.ownerDocument.createElement('p')

      this.#hint.className = 'ui-field__hint'

      this.#hint.id = createId('ui-field-hint')

      this.#hint.setAttribute('data-ui-field-hint', '')
    }

    setText(this.#hint, text)

    if (this.#hint.isConnected) return

    if (this.#error?.isConnected) this.#error.before(this.#hint)
    else this.append(this.#hint)
  }

  #createError(): HTMLElement {
    const error = this.ownerDocument.createElement('p')

    error.className = 'ui-field-error'

    error.id = createId('ui-field-error')

    error.hidden = true

    error.setAttribute('data-ui-field-error', '')

    return error
  }

  /** Points the label at the control and describes the control with the messages. */
  #connect(control: HTMLElement): void {
    if (!control.id) control.id = createId('ui-field-control')

    // A scalar element derives its native control's ID from its own.
    const nativeId = control.matches(scalarHostSelector) ? `${control.id}-control` : control.id

    this.#label?.setAttribute('for', nativeId)

    const own = [this.#hint?.id, this.#error?.id].filter((id): id is string => Boolean(id))
    const authored = (control.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(id => id && !id.startsWith('ui-field-hint-') && !own.includes(id))

    const describedBy = [...authored, ...own].join(' ')

    if (control.getAttribute('aria-describedby') !== describedBy) control.setAttribute('aria-describedby', describedBy)

    if (this.hasAttribute('required') && !control.hasAttribute('required')) control.setAttribute('required', '')
  }

  #syncError(): void {
    const message = readLumenTextAttribute(this, 'error') ?? ''
    const element = this.#error

    if (!element) return

    const control = this.#nativeControl
    const previous = this.#shownError

    if (message === previous && !(message && control && !control.hasAttribute('aria-invalid'))) return

    this.#shownError = message

    if (message) {
      element.textContent = message

      element.hidden = false

      this.dataset.invalid = 'true'

      control?.setAttribute('aria-invalid', 'true')

      return
    }

    // Validation may have replaced the message already; that one is its own to clear.
    if (element.textContent !== previous || control?.dataset.uiValidationInvalid === 'true') return

    element.textContent = ''

    element.hidden = true

    this.dataset.invalid = 'false'

    control?.removeAttribute('aria-invalid')
  }

  /** Waits for a control that is added later, or that another element renders once it upgrades. */
  #observe(connected: boolean): void {
    if (connected) {
      this.#observer?.disconnect()

      this.#observer = undefined

      return
    }

    if (this.#observer || typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(() => {
      if (!this.#ready || !this.#nativeControl) return

      // The messages were appended before the control; put them back after it.
      this.#hint?.remove()

      this.#error?.remove()

      this.#sync()
    })

    this.#observer.observe(this, { childList: true, subtree: true })
  }

  #removeParts(): void {
    for (const part of [this.#label, this.#hint, this.#error]) part?.remove()

    this.#label = undefined

    this.#hint = undefined

    this.#error = undefined

    this.#shownError = ''

    this.#observe(true)
  }
}

export const defineLumenField = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFieldElementConfig, LumenFieldElement, registry)
}
