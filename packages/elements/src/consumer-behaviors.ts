import { createLumenAmountFieldController, createLumenMessageScrollerController, type LumenAmountFieldController, type LumenBreadcrumbItem, type LumenMessageScrollerController, resolveLumenBreadcrumbItems } from '@santi020k/lumen-core'

import { LumenElement } from './element-base.js'

const lumenAmountFieldElementConfig = {
  baseClassName: 'ui-amount-field-root',
  defaults: { 'data-ui-amount-field': '' },
  tagName: 'lumen-amount-field'
}

export class LumenAmountFieldElement extends LumenElement {
  static override config = lumenAmountFieldElementConfig

  static override get observedAttributes() {
    return ['value', 'locale', 'fraction-digits', 'allow-negative', 'default-value', 'min', 'max', 'invalid-message', 'range-underflow-message', 'range-overflow-message', 'name', 'form', 'disabled', 'readonly', 'required', 'id', 'aria-label', 'aria-labelledby', 'aria-describedby', 'placeholder']
  }

  #amountController: LumenAmountFieldController | undefined
  #inputIdentity: [HTMLInputElement, string, string] | undefined

  get value(): string {
    return this.getAttribute('value') ?? ''
  }

  set value(draft: string) {
    this.setAttribute('value', draft)
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#mountAmount()
  }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    super.attributeChangedCallback()

    if (!this.#amountController || !this.isConnected || oldValue === newValue) return

    if (name === 'value') this.#amountController.setValue(newValue ?? '')
    else this.#mountAmount()
  }

  #mountAmount() {
    this.#amountController?.destroy()

    const input = this.#input('data-ui-amount-input')
    const submission = this.#input('data-ui-amount-value')

    input.type = 'text'

    input.inputMode = 'decimal'

    input.classList.add('ui-input', 'ui-amount-field')

    submission.type = 'hidden'

    this.#forward(submission, ['name', 'form'])

    this.#forward(input, [
      'form', 'aria-label', 'aria-labelledby', 'aria-describedby', 'placeholder', 'disabled', 'readonly', 'required'
    ])

    const previous = this.#inputIdentity
    const authored = previous?.[0] === input && previous[2] === input.id ? previous[1] : input.id
    const id = this.id ? `${this.id}-input` : authored

    this.#inputIdentity = [input, authored, id]

    if (id) input.id = id
    else input.removeAttribute('id')

    submission.disabled = input.disabled

    this.#amountController = createLumenAmountFieldController(this, detail => {
      this.value = detail.draft
    })
  }

  #forward(input: HTMLInputElement, names: readonly string[]) {
    for (const name of names) {
      const value = this.getAttribute(name)

      if (value === null) input.removeAttribute(name)
      else input.setAttribute(name, value)
    }
  }

  #input(attribute: string): HTMLInputElement {
    const existing = this.querySelector<HTMLInputElement>(`[${attribute}]`)

    if (existing) return existing

    const input = this.ownerDocument.createElement('input')

    input.setAttribute(attribute, '')

    this.append(input)

    return input
  }

  override disconnectedCallback() {
    this.#amountController?.destroy()

    this.#amountController = undefined
  }
}

const lumenMessageScrollerElementConfig = {
  attributeClasses: {
    glass: {
      strong: 'ui-message-scroller--glass ui-glass-strong',
      subtle: 'ui-message-scroller--glass ui-glass-subtle',
      true: 'ui-message-scroller--glass'
    }
  },
  baseClassName: 'ui-message-scroller',
  tagName: 'lumen-message-scroller'
}

export class MessageElement extends LumenElement {
  static override config = lumenMessageScrollerElementConfig

  static override get observedAttributes() {
    return [...super.observedAttributes, 'auto-scroll', 'scroll-threshold']
  }

  #scrollController: LumenMessageScrollerController | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#mountScroller()
  }

  override attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    super.attributeChangedCallback(name, oldValue, newValue)

    if (this.isConnected && oldValue !== newValue && ['auto-scroll', 'scroll-threshold'].includes(name)) this.#mountScroller()
  }

  #mountScroller() {
    this.#scrollController?.destroy()

    this.#scrollController = this.hasAttribute('auto-scroll') ? createLumenMessageScrollerController(this, { threshold: Number(this.getAttribute('scroll-threshold') ?? 32) }) : undefined
  }

  override disconnectedCallback() {
    this.#scrollController?.destroy()

    this.#scrollController = undefined
  }
}

const isBreadcrumbItem = (value: unknown): value is LumenBreadcrumbItem => typeof value === 'object' && value !== null &&
  'label' in value && typeof value.label === 'string' &&
  (!('href' in value) || value.href === undefined || typeof value.href === 'string') &&
  (!('current' in value) || value.current === undefined || typeof value.current === 'boolean')

/** Parses the `items` attribute JSON. Invalid JSON or item shapes return undefined so authored children stay intact. */
const parseLumenBreadcrumbItems = (source: string | null): readonly LumenBreadcrumbItem[] | undefined => {
  if (source === null) return undefined

  let parsed: unknown

  try {
    parsed = JSON.parse(source)
  } catch {
    return undefined
  }

  const list: readonly unknown[] = Array.isArray(parsed) ? parsed : []

  return Array.isArray(parsed) && list.every(isBreadcrumbItem) ? list : undefined
}

/** Renders an `items` trail (property or JSON attribute) while keeping authored children when no items are set. */
export class LumenBreadcrumbBehaviorElement extends LumenElement {
  static override get observedAttributes() {
    return [...super.observedAttributes, 'items']
  }

  #items: readonly LumenBreadcrumbItem[] | undefined

  get items(): readonly LumenBreadcrumbItem[] | undefined {
    return this.#items ?? parseLumenBreadcrumbItems(this.getAttribute('items'))
  }

  set items(value: readonly LumenBreadcrumbItem[] | undefined) {
    this.#items = value

    this.#render()
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#render()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'items' && previousValue !== value) this.#render()
  }

  #render() {
    const items = this.items

    if (!items || !this.isConnected) return

    // A custom element host has no implicit landmark role; items mode owns the navigation semantics.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'navigation')

    const document = this.ownerDocument
    const list = document.createElement('ol')

    for (const item of resolveLumenBreadcrumbItems(items)) {
      const entry = document.createElement('li')
      const content = document.createElement(item.href ? 'a' : 'span')

      content.textContent = item.label

      if (item.href) content.setAttribute('href', item.href)

      if (item.current) content.setAttribute('aria-current', 'page')

      entry.append(content)

      list.append(entry)
    }

    this.replaceChildren(list)
  }
}
