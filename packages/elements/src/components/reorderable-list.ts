import {
  createLumenReorderableListController,
  type LumenReorderableListController,
  type LumenReorderableListLabels
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

/** Element attributes that override ReorderableList copy. */
const labelAttributes: Readonly<Record<keyof LumenReorderableListLabels, string>> = {
  canceled: 'canceled-label',
  dropped: 'dropped-label',
  grabbed: 'grabbed-label',
  handle: 'handle-label',
  instructions: 'instructions-label',
  moveDown: 'move-down-label',
  moveUp: 'move-up-label',
  moved: 'moved-label'
}

export const lumenReorderableListElementConfig = {
  baseClassName: 'ui-reorderable-list',
  defaults: { 'data-slot': 'reorderable-list', 'data-ui-reorderable-list': '' },
  observedAttributes: ['label', 'move-buttons', ...Object.values(labelAttributes)],
  tagName: 'lumen-reorderable-list'
} as const satisfies LumenElementConfig

const isItem = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement && (node.dataset.slot === 'reorderable-list-item' || node.localName === 'li')

/**
 * A vertical list whose items reorder by dragging a handle, by keyboard, or with optional Move up
 * and Move down buttons (`move-buttons`). Author items as `data-slot="reorderable-list-item"` (or
 * `li`) children with a stable `data-value` and, optionally, a plain-text `data-label`. Each
 * committed move dispatches a cancelable `ui:reorder` event with `{ id, from, to, order }`.
 */
export class LumenReorderableListElement extends LumenElement {
  static override config: LumenElementConfig = lumenReorderableListElementConfig
  #controller: LumenReorderableListController | undefined
  #list: HTMLElement | undefined
  #observer: MutationObserver | undefined
  #parseWait: AbortController | undefined

  /** Item IDs in their current order. */
  get order(): string[] {
    return Array.from(this.#list?.children ?? [])
      .filter(
        (child): child is HTMLElement => child instanceof HTMLElement && child.dataset.slot === 'reorderable-list-item'
      )
      .map(item => item.dataset.value ?? '')
  }

  /** Cancels an active grab or drag and restores the original order. */
  cancel(): void {
    this.#controller?.cancel()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    // A synchronous define in <head> can upgrade before the parser appends the children.
    if (!this.#list && this.ownerDocument.readyState === 'loading') {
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

    if (this.#list && previousValue !== value) this.#sync()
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

  #adopt(list: HTMLElement, nodes: readonly Node[]): void {
    for (const node of nodes) {
      if (!isItem(node)) continue

      node.dataset.slot = 'reorderable-list-item'

      node.classList.add('ui-reorderable-list__item')

      list.append(node)
    }
  }

  #render(): void {
    if (!this.#list) {
      const authored = Array.from(this.children).find(
        child => child instanceof HTMLElement && child.dataset.slot === 'reorderable-list-items'
      )
      const list = authored instanceof HTMLElement ? authored : this.ownerDocument.createElement('ol')

      list.classList.add('ui-reorderable-list__items')

      list.dataset.slot = 'reorderable-list-items'

      if (list === authored) {
        this.#adopt(list, Array.from(list.childNodes))
      } else {
        this.#adopt(list, Array.from(this.childNodes))

        this.prepend(list)
      }

      this.#list = list
    }

    this.#sync()

    this.#controller ??= createLumenReorderableListController(this, { getLabels: () => this.#labels() })

    this.#observe()
  }

  #labels(): Partial<LumenReorderableListLabels> {
    const labels: Partial<LumenReorderableListLabels> = {}

    for (const [key, attribute] of Object.entries(labelAttributes)) {
      const value = this.getAttribute(attribute)

      if (value !== null) Reflect.set(labels, key, value)
    }

    return labels
  }

  #sync(): void {
    const list = this.#list

    if (!list) return

    const label = this.getAttribute('label')

    if (label === null) list.removeAttribute('aria-label')
    else list.setAttribute('aria-label', label)

    const moveButtons = this.getAttribute('move-buttons')

    this.toggleAttribute('data-move-buttons', moveButtons !== null && moveButtons !== 'false')

    this.#controller?.sync()
  }

  /** Items appended to the host after the upgrade join the list. */
  #observe(): void {
    if (this.#observer || typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(records => {
      const list = this.#list

      if (!list) return

      const added = records.flatMap(record => Array.from(record.addedNodes)).filter(node => node.parentNode === this)

      if (!added.length) return

      this.#adopt(list, added)

      this.#controller?.sync()
    })

    this.#observer.observe(this, { childList: true })
  }
}

export const defineLumenReorderableList = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenReorderableListElementConfig, LumenReorderableListElement, registry)
}
