import {
  createLumenSecretValueController,
  createLumenSecretValueMask,
  getLumenSecretValueCopyLabel,
  type LumenSecretValueController,
  type LumenSecretValueLabels,
  lumenSecretValueLabelAttributes,
  readLumenSecretValueLabels
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'
import { startLumenDots } from './dots.js'

const labelAttributeNames = Object.values(lumenSecretValueLabelAttributes)

/**
 * Masks a sensitive value until the user reveals it. Supply the value on reveal by answering the
 * cancelable `ui:secret-value-request` event, or opt in to an authored
 * `<template data-slot="secret-value-source">`, which is present in page source.
 */
export const lumenSecretValueElementConfig = {
  baseClassName: 'ui-secret-value',
  defaults: { 'data-slot': 'secret-value', 'data-state': 'hidden', 'data-ui-secret-value': '', role: 'group' },
  observedAttributes: ['label', 'mask', 'mask-length', 'copy', 'dots', ...labelAttributeNames],
  tagName: 'lumen-secret-value'
} as const satisfies LumenElementConfig

let nextSecretValueId = 0

export class LumenSecretValueElement extends LumenElement {
  static override config = lumenSecretValueElementConfig
  private controller: LumenSecretValueController | undefined
  #stopDots: (() => void) | undefined
  /** The copy action removed by `copy="false"`, kept so `copy` can restore it. */
  #detachedCopy: HTMLElement | undefined

  /** Reveals the value, requesting it from the host when needed. */
  reveal(): Promise<void> {
    return this.controller?.reveal() ?? Promise.resolve()
  }

  /** Masks the value and removes it from the DOM. */
  hide(): void {
    this.controller?.hide()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()

    this.controller?.destroy()

    this.controller = createLumenSecretValueController(this)

    this.#syncDots()
  }

  override disconnectedCallback(): void {
    this.controller?.destroy()

    this.controller = undefined

    this.#stopDots?.()

    this.#stopDots = undefined
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (!this.isConnected || previousValue === value) return

    this.#sync()

    if (name === 'dots') this.#syncDots()
  }

  /** Draws the mask as loose dots while `dots` is set. */
  #syncDots(): void {
    const dots = this.hasAttribute('dots') && this.getAttribute('dots') !== 'false'

    setAttributeIfChanged(this, 'data-mask', dots ? 'dots' : null)

    if (dots) {
      this.#stopDots ??= startLumenDots(this, 'bindLumenSecretValueDots')

      return
    }

    this.#stopDots?.()

    this.#stopDots = undefined
  }

  #labels(): LumenSecretValueLabels {
    return readLumenSecretValueLabels(name => this.getAttribute(name))
  }

  #part(slot: string): HTMLElement | undefined {
    return Array.from(this.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(
      element => element.closest('lumen-secret-value') === this
    )
  }

  #create<K extends keyof HTMLElementTagNameMap>(tag: K, slot: string, className = ''): HTMLElementTagNameMap[K] {
    const element = this.ownerDocument.createElement(tag)

    element.dataset.slot = slot

    if (className) element.className = className

    return element
  }

  #render(): void {
    if (this.#part('secret-value-display')) {
      this.#sync()

      return
    }

    nextSecretValueId += 1

    const baseId = this.id || `lumen-secret-value-${nextSecretValueId}`
    const label = this.#create('span', 'secret-value-label', 'ui-secret-value__label')
    const display = this.#create('span', 'secret-value-display', 'ui-secret-value__display')
    const mask = this.#create('span', 'secret-value-mask', 'ui-secret-value__mask')
    const hiddenText = this.#create('span', 'secret-value-hidden-text', 'ui-sr-only')
    const spinner = this.#create('span', 'secret-value-spinner', 'ui-spinner')
    const text = this.#create('span', 'secret-value-text', 'ui-secret-value__text')
    const actions = this.#create('span', 'secret-value-actions', 'ui-secret-value__actions')
    const toggle = this.#create('button', 'button', 'ui-button ui-button--outline ui-button--sm')
    const toggleLabel = this.#create('span', 'secret-value-toggle-label')
    const status = this.#create('span', 'secret-value-status', 'ui-sr-only')
    const error = this.#create('div', 'secret-value-error', 'ui-secret-value__error')
    const errorMessage = this.#create('span', 'secret-value-error-message')
    const retry = this.#create('button', 'button', 'ui-button ui-button--outline ui-button--sm')
    const retryLabel = this.#create('span', 'secret-value-retry-label')

    label.id = `${baseId}-label`

    display.id = `${baseId}-display`

    text.id = `${baseId}-text`

    toggleLabel.id = `${baseId}-toggle-label`

    mask.setAttribute('aria-hidden', 'true')

    spinner.setAttribute('aria-hidden', 'true')

    spinner.hidden = true

    text.hidden = true

    display.append(mask, hiddenText, spinner, text)

    toggle.type = 'button'

    toggle.setAttribute('data-ui-secret-value-toggle', '')

    toggle.setAttribute('aria-controls', display.id)

    toggle.setAttribute('aria-expanded', 'false')

    toggle.setAttribute('aria-labelledby', `${toggleLabel.id} ${label.id}`)

    toggle.append(toggleLabel)

    actions.append(toggle, this.#createCopy(text.id))

    status.setAttribute('role', 'status')

    status.setAttribute('aria-live', 'polite')

    status.setAttribute('aria-atomic', 'true')

    retry.type = 'button'

    retry.setAttribute('data-ui-secret-value-retry', '')

    retry.append(retryLabel)

    error.setAttribute('role', 'alert')

    error.hidden = true

    error.append(errorMessage, retry)

    // Keep an authored source template; generated parts precede it.
    this.prepend(label, display, actions, status, error)

    this.setAttribute('aria-labelledby', label.id)

    this.#sync()
  }

  #createCopy(textId: string): HTMLElement {
    const copyWrapper = this.#create('span', 'secret-value-copy')
    const copy = this.ownerDocument.createElement('lumen-copy-button')

    copy.setAttribute('size', 'sm')

    copy.setAttribute('variant', 'outline')

    copy.setAttribute('target', `#${textId}`)

    this.#configureCopy(copy, this.#labels())

    copyWrapper.hidden = this.dataset.state !== 'revealed'

    copyWrapper.append(copy)

    return copyWrapper
  }

  /** Reattaches the removed copy action, or creates one for markup that never had it. */
  #restoreCopy(): HTMLElement | undefined {
    const actions = this.#part('secret-value-actions')
    const textId = this.#part('secret-value-text')?.id

    if (!actions || !textId) return undefined

    const copyWrapper = this.#detachedCopy ?? this.#createCopy(textId)

    copyWrapper.hidden = this.dataset.state !== 'revealed'

    actions.append(copyWrapper)

    return copyWrapper
  }

  /** Removes the copy action for `copy="false"` and restores it, configured, otherwise. */
  #syncCopy(labels: LumenSecretValueLabels): void {
    const current = this.#part('secret-value-copy')

    if (this.getAttribute('copy') === 'false') {
      if (current) this.#detachedCopy = current

      current?.remove()

      return
    }

    const copyWrapper = current ?? this.#restoreCopy()

    this.#detachedCopy = undefined

    const copy = copyWrapper?.querySelector('lumen-copy-button')

    if (copy) this.#configureCopy(copy, labels)
  }

  #configureCopy(copy: Element, labels: LumenSecretValueLabels): void {
    copy.setAttribute('label', getLumenSecretValueCopyLabel(labels, this.getAttribute('label') ?? ''))

    copy.setAttribute('copied-label', labels.copied)

    copy.setAttribute('error-label', labels.copyError)

    const idle = copy.querySelector('[data-slot="copy-idle"]')

    if (idle) idle.textContent = labels.copy
    else copy.textContent = labels.copy

    for (const [slot, text] of [
      ['copy-copied', labels.copied],
      ['copy-error', labels.copyError]
    ] as const) {
      const feedback = copy.querySelector(`[data-slot="${slot}"]`)

      if (feedback) feedback.textContent = text
    }
  }

  #sync(): void {
    const labels = this.#labels()
    const expanded = this.dataset.state !== undefined && this.dataset.state !== 'hidden'

    this.#setText('secret-value-label', this.getAttribute('label') ?? '')

    this.#setText(
      'secret-value-mask',
      createLumenSecretValueMask({ mask: this.getAttribute('mask'), maskLength: this.getAttribute('mask-length') })
    )

    this.#setText('secret-value-hidden-text', labels.hidden)

    this.#setText('secret-value-toggle-label', expanded ? labels.hide : labels.show)

    this.#setText('secret-value-retry-label', labels.retry)

    this.#syncCopy(labels)
  }

  #setText(slot: string, text: string): void {
    const part = this.#part(slot)

    if (part) part.textContent = text
  }
}
