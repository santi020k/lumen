import {
  createLumenSelectionBarController,
  formatLumenSelectionCount,
  type LumenSelectionBarController,
  lumenSelectionBarDefaults,
  normalizeLumenSelectionCount,
  readLumenSelectionCountLabel
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

const pluralAttributes = ['label-zero', 'label-one', 'label-two', 'label-few', 'label-many', 'label-other'] as const

export const lumenSelectionBarElementConfig = {
  baseClassName: 'ui-selection-bar',
  defaults: { 'data-slot': 'selection-bar', 'data-ui-selection-bar': '' },
  observedAttributes: [
    'clear-label',
    'clear-on-escape',
    'clearable',
    'cleared-label',
    'count',
    'label',
    ...pluralAttributes,
    'locale',
    'placement',
    'region-label'
  ],
  tagName: 'lumen-selection-bar'
} as const satisfies LumenElementConfig

interface SelectionBarParts {
  actions: HTMLElement
  clear: HTMLButtonElement
  clearText: HTMLElement
  count: HTMLElement
  panel: HTMLElement
}

const part = <K extends keyof HTMLElementTagNameMap>(
  host: HTMLElement,
  tag: K,
  className: string,
  slot: string
): HTMLElementTagNameMap[K] => {
  const element = host.ownerDocument.createElement(tag)

  element.className = className

  element.dataset.slot = slot

  return element
}

const isEnabled = (value: string | null): boolean => value !== null && value !== 'false'

/**
 * Floating bulk-action bar. Set `count` as the selection changes; the bar hides at 0. Children are
 * the actions. The clear button, and Escape inside the bar with `clear-on-escape`, dispatch a
 * `ui:selection-clear` event; the page owns the selection and sets `count` back to 0.
 */
export class LumenSelectionBarElement extends LumenElement {
  static override config: LumenElementConfig = lumenSelectionBarElementConfig
  #controller: LumenSelectionBarController | undefined
  #observer: MutationObserver | undefined
  #parts: SelectionBarParts | undefined
  #parseWait: AbortController | undefined

  /** Selected item count; the bar is hidden at 0. */
  get count(): number {
    return normalizeLumenSelectionCount(this.getAttribute('count'))
  }

  set count(value: number) {
    this.setAttribute('count', String(normalizeLumenSelectionCount(value)))
  }

  override connectedCallback(): void {
    super.connectedCallback()

    // A synchronous define in <head> can upgrade before the parser appends the children.
    if (!this.#parts && this.ownerDocument.readyState === 'loading') {
      this.#waitForParse()

      return
    }

    this.#render()
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#observer?.disconnect()

    this.#observer = undefined

    this.#controller?.destroy()

    this.#controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.#parts && previousValue !== value) this.#sync()
  }

  #waitForParse(): void {
    if (this.#parseWait) return

    const wait = new AbortController()

    this.#parseWait = wait

    this.ownerDocument.addEventListener(
      'DOMContentLoaded',
      () => {
        this.#parseWait = undefined

        if (this.isConnected) this.#render()
      },
      { once: true, signal: wait.signal }
    )
  }

  #render(): void {
    if (!this.#parts) {
      const authored = Array.from(this.childNodes)
      const panel = part(this, 'div', 'ui-selection-bar__panel', 'selection-bar-panel')
      const count = part(this, 'p', 'ui-selection-bar__count', 'selection-bar-count')
      const actions = part(this, 'div', 'ui-selection-bar__actions', 'selection-bar-actions')
      const clear = part(
        this,
        'button',
        'ui-button ui-button--ghost ui-button--sm ui-selection-bar__clear',
        'selection-bar-clear'
      )
      const clearText = part(this, 'span', 'ui-button__content', 'selection-bar-clear-label')
      const status = part(this, 'span', 'ui-selection-bar__status', 'selection-bar-status')

      panel.setAttribute('role', 'group')

      clear.type = 'button'

      clear.append(clearText)

      status.setAttribute('role', 'status')

      status.setAttribute('aria-live', 'polite')

      status.setAttribute('aria-atomic', 'true')

      actions.append(...authored)

      panel.append(count, actions, clear)

      this.replaceChildren(panel, status)

      this.#parts = { actions, clear, clearText, count, panel }

      this.#observe()
    }

    this.#sync()

    this.#controller ??= createLumenSelectionBarController(this)
  }

  /** Mirrors the element attributes onto the `data-*` contract the shared controller reads. */
  #reflect(value: number): void {
    this.dataset.count = String(value)

    this.dataset.placement = this.getAttribute('placement') === 'viewport' ? 'viewport' : 'container'

    this.toggleAttribute('data-clear-on-escape', isEnabled(this.getAttribute('clear-on-escape')))

    for (const attribute of ['label', 'cleared-label', ...pluralAttributes]) {
      const text = this.getAttribute(attribute)

      if (text === null) this.removeAttribute(`data-${attribute}`)
      else this.setAttribute(`data-${attribute}`, text)
    }

    const locale = this.getAttribute('locale')?.trim()

    if (locale) this.dataset.locale = locale
    else delete this.dataset.locale
  }

  #sync(): void {
    const parts = this.#parts

    if (!parts) return

    const value = this.count

    this.#reflect(value)

    parts.panel.setAttribute('aria-label', this.getAttribute('region-label') ?? lumenSelectionBarDefaults.regionLabel)

    parts.clearText.textContent = this.getAttribute('clear-label') ?? lumenSelectionBarDefaults.clearLabel

    parts.clear.hidden = this.getAttribute('clearable') === 'false'

    parts.actions.hidden = !parts.actions.hasChildNodes()

    // The controller keeps these current; set them here so the first paint is already correct.
    if (!this.#controller) this.#paint(parts, value)
  }

  #paint(parts: SelectionBarParts, value: number): void {
    const label = readLumenSelectionCountLabel(name => this.getAttribute(name === 'base' ? 'label' : `label-${name}`))

    parts.count.textContent = formatLumenSelectionCount(value, label, this.getAttribute('locale')?.trim() || undefined)

    parts.panel.hidden = value === 0

    this.dataset.state = value === 0 ? 'closed' : 'open'
  }

  /** Children appended after the upgrade become actions. */
  #observe(): void {
    if (typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(records => {
      const parts = this.#parts

      if (!parts) return

      const added = records.flatMap(record => Array.from(record.addedNodes)).filter(node => node.parentNode === this)

      if (!added.length) return

      parts.actions.append(...added)

      parts.actions.hidden = false
    })

    this.#observer.observe(this, { childList: true })
  }
}

export const defineLumenSelectionBar = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSelectionBarElementConfig, LumenSelectionBarElement, registry)
}
