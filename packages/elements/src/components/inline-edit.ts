import {
  createLumenInlineEditController,
  formatLumenInlineEditLabel,
  type LumenHeadingLevel,
  type LumenInlineEditControl,
  type LumenInlineEditController,
  type LumenInlineEditLabels,
  lumenInlineEditLabelAttributes,
  readLumenInlineEditLabels,
  resolveLumenHeadingLevel
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

const labelAttributeNames = Object.values(lumenInlineEditLabelAttributes)

/** Host attributes copied to the native field. A textarea has no `pattern`, so multiline drops it. */
const controlAttributeNames = ['maxlength', 'name', 'pattern', 'placeholder', 'required'] as const

/** Top-level parts the element renders; a rebuild removes and renders them again. */
const ownedPartSlots = ['inline-edit-view', 'inline-edit-editor', 'inline-edit-status'] as const

type InlineEditValueTag = 'span' | `h${LumenHeadingLevel}`

/**
 * Edits one value in place. Read mode shows the value and an Edit button; edit mode swaps them for a
 * labelled field with Save and Cancel. A changed value dispatches the cancelable, bubbling
 * `ui:inline-edit-change` event from the host. Persistence stays in the application.
 */
export const lumenInlineEditElementConfig = {
  baseClassName: 'ui-inline-edit',
  defaults: { 'data-slot': 'inline-edit', 'data-state': 'reading', 'data-ui-inline-edit': '' },
  observedAttributes: [
    'label',
    'value',
    'multiline',
    'heading-level',
    ...controlAttributeNames,
    ...labelAttributeNames
  ],
  tagName: 'lumen-inline-edit'
} as const satisfies LumenElementConfig

let nextInlineEditId = 0

/**
 * The host is the InlineEdit root. It renders its own parts, so leave it empty, and owns a core
 * InlineEdit controller while connected. `multiline` and `heading-level` rebuild the parts and keep
 * the committed value. Setting the `value` attribute or property replaces the committed value
 * without an event; a user's save is not written back to the attribute.
 */
export class LumenInlineEditElement extends LumenElement {
  static override config = lumenInlineEditElementConfig
  #controller: LumenInlineEditController | undefined
  /** The committed value while no controller runs: before the first connection and after a disconnect. */
  #value: string | undefined
  #generatedId: string | undefined

  /** The committed value. Setting it replaces the value without an event; an open editor keeps its draft. */
  get value(): string {
    return this.#controller?.value ?? this.#value ?? this.getAttribute('value') ?? ''
  }

  set value(next: string) {
    if (this.#controller) this.#controller.setValue(next)
    else this.#value = next
  }

  /** Opens the editor with the committed value and focuses the field. */
  open(): void {
    this.#controller?.open()
  }

  /** Restores the committed value, closes the editor, and returns focus to Edit. */
  cancel(): void {
    this.#controller?.cancel()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.#mount(this.#value ?? this.getAttribute('value') ?? '')
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()

    const controller = this.#controller

    if (!controller) return

    this.#value = controller.value

    this.#controller = undefined

    // Restores the read view with the committed value, so a later connection starts from it.
    controller.destroy()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, nextValue?: string | null): void {
    super.attributeChangedCallback(name, previousValue, nextValue)

    // Every `value` write replaces the committed value, even with the same text, so an app can undo a save.
    if (name === 'value') {
      this.value = nextValue ?? ''

      return
    }

    const controller = this.#controller

    if (!controller || previousValue === nextValue) return

    if (name === 'multiline' || name === 'heading-level') {
      if (!this.#partsMatch()) this.#rebuild()

      return
    }

    this.#sync()

    // The read view shows the placeholder while the value is empty.
    if (name === 'placeholder') controller.setValue(controller.value)
  }

  /** Renders missing or outdated parts, then starts a fresh controller with the committed value. */
  #mount(value: string): void {
    this.#controller?.destroy()

    this.#controller = undefined

    if (!this.#partsMatch()) {
      for (const slot of ownedPartSlots) this.#part(slot)?.remove()

      this.#render(value)
    }

    this.#sync()

    const controller = createLumenInlineEditController(this)

    controller.setValue(value)

    this.#controller = controller
  }

  #rebuild(): void {
    const value = this.value
    const focused = this.contains(this.ownerDocument.activeElement)

    this.#mount(value)

    // The focused field or button left the DOM; Edit keeps keyboard users in place.
    if (focused) this.#part('inline-edit-trigger')?.focus()
  }

  #labels(): LumenInlineEditLabels {
    return readLumenInlineEditLabels(name => this.getAttribute(name))
  }

  #baseId(): string {
    if (this.id) return this.id

    if (this.#generatedId === undefined) {
      nextInlineEditId += 1

      this.#generatedId = `lumen-inline-edit-${nextInlineEditId}`
    }

    return this.#generatedId
  }

  #valueTag(): InlineEditValueTag {
    if (!this.hasAttribute('heading-level')) return 'span'

    return `h${resolveLumenHeadingLevel(this.getAttribute('heading-level'), 2)}` as const
  }

  #part(slot: string): HTMLElement | undefined {
    return Array.from(this.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(
      element => element.closest('[data-ui-inline-edit], lumen-inline-edit') === this
    )
  }

  #control(): LumenInlineEditControl | undefined {
    const control = this.#part('inline-edit-control')

    return control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement ? control : undefined
  }

  /**
   * Whether every part exists with the ids, field, and value element the current attributes ask for.
   * A clone renders again, so it does not share part ids with the original.
   */
  #partsMatch(): boolean {
    const control = this.#control()
    const valueElement = this.#part('inline-edit-value')

    if (!control || !valueElement || !this.#part('inline-edit-trigger')) return false

    if (ownedPartSlots.some(slot => !this.#part(slot))) return false

    return (
      control.id === `${this.#baseId()}-control` &&
      (control.localName === 'textarea') === this.hasAttribute('multiline') &&
      valueElement.localName === this.#valueTag()
    )
  }

  #create<K extends keyof HTMLElementTagNameMap>(tag: K, slot: string, className: string): HTMLElementTagNameMap[K] {
    const element = this.ownerDocument.createElement(tag)

    if (slot) element.dataset.slot = slot

    element.className = className

    return element
  }

  #createButton(slot: string, className: string): HTMLButtonElement {
    const button = this.#create('button', slot, `ui-button ${className}`)

    button.type = 'button'

    button.append(this.#create('span', '', 'ui-button__content'))

    return button
  }

  #createControl(): LumenInlineEditControl {
    if (this.hasAttribute('multiline')) {
      const textarea = this.#create('textarea', 'inline-edit-control', 'ui-textarea')

      textarea.rows = 3

      return textarea
    }

    const input = this.#create('input', 'inline-edit-control', 'ui-input')

    input.type = 'text'

    return input
  }

  #render(value: string): void {
    const baseId = this.#baseId()
    const controlId = `${baseId}-control`
    const errorId = `${baseId}-error`
    const view = this.#create('div', 'inline-edit-view', 'ui-inline-edit__view')
    const valueElement = this.#create(this.#valueTag(), 'inline-edit-value', 'ui-inline-edit__value')
    const trigger = this.#createButton(
      'inline-edit-trigger',
      'ui-button--outline ui-button--sm ui-inline-edit__trigger'
    )
    const editor = this.#create('div', 'inline-edit-editor', 'ui-field ui-inline-edit__editor')
    const label = this.#create('label', 'inline-edit-label', 'ui-label')
    const control = this.#createControl()
    const error = this.#create('p', 'inline-edit-error', 'ui-field-error')
    const actions = this.#create('div', 'inline-edit-actions', 'ui-inline-edit__actions')
    const save = this.#createButton('inline-edit-save', 'ui-button--default ui-button--default-size')
    const cancel = this.#createButton('inline-edit-cancel', 'ui-button--outline ui-button--default-size')
    const status = this.#create('span', 'inline-edit-status', 'ui-sr-only')

    // Edit and the editor stay hidden until the controller starts; it reveals Edit.
    trigger.hidden = true

    view.append(valueElement, trigger)

    editor.setAttribute('data-ui-field', '')

    editor.setAttribute('data-ui-field-control', controlId)

    editor.hidden = true

    label.htmlFor = controlId

    control.id = controlId

    control.setAttribute('aria-describedby', errorId)

    control.defaultValue = value

    error.id = errorId

    error.setAttribute('data-ui-field-error', '')

    error.hidden = true

    actions.append(save, cancel)

    editor.append(label, control, error, actions)

    status.setAttribute('aria-atomic', 'true')

    status.setAttribute('aria-live', 'polite')

    status.setAttribute('role', 'status')

    this.append(view, editor, status)
  }

  /** Applies the label, button text, and field constraints from the host attributes. */
  #sync(): void {
    const labels = this.#labels()
    const label = this.getAttribute('label') ?? ''

    this.#setText('inline-edit-label', label)

    this.#setButtonText('inline-edit-trigger', formatLumenInlineEditLabel(labels.edit, label))

    this.#setButtonText('inline-edit-save', labels.save)

    this.#setButtonText('inline-edit-cancel', labels.cancel)

    const control = this.#control()

    if (!control) return

    const multiline = control.localName === 'textarea'

    for (const name of controlAttributeNames) {
      const value = multiline && name === 'pattern' ? null : this.getAttribute(name)

      if (value === null) control.removeAttribute(name)
      else control.setAttribute(name, value)
    }
  }

  #setText(slot: string, text: string): void {
    const part = this.#part(slot)

    if (part) part.textContent = text
  }

  #setButtonText(slot: string, text: string): void {
    const button = this.#part(slot)

    if (!button) return

    const content = button.querySelector('.ui-button__content') ?? button

    content.textContent = text
  }
}
