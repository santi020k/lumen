import {
  createLumenLoadMoreController,
  type LumenLoadMoreController,
  type LumenLoadMoreState,
  lumenLoadMoreDefaults
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

const addedLabelAttributes = [
  'added-label',
  'added-label-zero',
  'added-label-one',
  'added-label-two',
  'added-label-few',
  'added-label-many',
  'added-label-other'
] as const

export const lumenLoadMoreElementConfig = {
  baseClassName: 'ui-load-more',
  defaults: { 'data-slot': 'load-more', 'data-ui-load-more': '' },
  observedAttributes: [
    ...addedLabelAttributes,
    'auto',
    'done-label',
    'error',
    'error-label',
    'focus-new-items',
    'has-more',
    'label',
    'loaded-label',
    'loading',
    'loading-label',
    'locale',
    'retry-label',
    'root-margin',
    'target'
  ],
  tagName: 'lumen-load-more'
} as const satisfies LumenElementConfig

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

/**
 * "Load more" control for a feed. Activating the button, or the end of the feed scrolling into view
 * with `auto`, sets `loading` and dispatches a bubbling, cancelable `ui:load-more` event with
 * `{ retry }`. The page fetches and appends items to the `target` feed, then removes `loading` and
 * sets `has-more="false"` or `error` as needed. Added items are announced politely; focus stays on
 * the button or, with `focus-new-items`, moves to the first new item.
 */
export class LumenLoadMoreElement extends LumenElement {
  static override config: LumenElementConfig = lumenLoadMoreElementConfig
  #controller: LumenLoadMoreController | undefined

  /** The resolved state: `idle`, `loading`, `error`, or `done`. */
  get state(): LumenLoadMoreState {
    const state = this.dataset.state

    return state === 'loading' || state === 'error' || state === 'done' ? state : 'idle'
  }

  get loading(): boolean {
    return this.hasAttribute('loading') && this.getAttribute('loading') !== 'false'
  }

  set loading(value: boolean) {
    this.toggleAttribute('loading', value)
  }

  get hasMore(): boolean {
    return this.getAttribute('has-more') !== 'false'
  }

  set hasMore(value: boolean) {
    if (value) this.removeAttribute('has-more')
    else this.setAttribute('has-more', 'false')
  }

  /** Requests the next page as if the button were activated. */
  request(): void {
    this.#controller?.request()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    if (!this.querySelector('[data-slot="load-more-button"]')) this.#render()

    this.#syncLocale()

    this.#controller ??= createLumenLoadMoreController(this, {
      observe: false,
      read: name => this.getAttribute(name),
      write: (_name, value) => {
        this.toggleAttribute('loading', value)
      }
    })
  }

  override disconnectedCallback(): void {
    this.#controller?.destroy()

    this.#controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue === value) return

    if (name === 'locale') this.#syncLocale()

    this.#controller?.sync()
  }

  #syncLocale(): void {
    const locale = this.getAttribute('locale')?.trim()

    if (locale) this.dataset.locale = locale
    else delete this.dataset.locale
  }

  #render(): void {
    const sentinel = part(this, 'span', 'ui-load-more__sentinel', 'load-more-sentinel')
    const button = part(
      this,
      'button',
      'ui-button ui-button--outline ui-button--default-size ui-load-more__button',
      'load-more-button'
    )
    const spinner = part(this, 'span', 'ui-spinner', 'load-more-spinner')
    const label = part(this, 'span', 'ui-button__content', 'load-more-label')
    const message = part(this, 'p', 'ui-load-more__message', 'load-more-message')
    const status = part(this, 'span', 'ui-load-more__status', 'load-more-status')

    sentinel.setAttribute('aria-hidden', 'true')

    button.type = 'button'

    spinner.setAttribute('aria-hidden', 'true')

    spinner.hidden = true

    label.textContent = this.getAttribute('label')?.trim() || lumenLoadMoreDefaults.label

    button.append(spinner, label)

    message.hidden = true

    status.setAttribute('role', 'status')

    status.setAttribute('aria-live', 'polite')

    status.setAttribute('aria-atomic', 'true')

    this.replaceChildren(sentinel, button, message, status)
  }
}

export const defineLumenLoadMore = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenLoadMoreElementConfig, LumenLoadMoreElement, registry)
}
