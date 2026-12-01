import { type LumenBreadcrumbItem, resolveLumenBreadcrumbItems } from '@santi020k/lumen-core'

import { LumenElement } from './element-base.js'

const isBreadcrumbItem = (value: unknown): value is LumenBreadcrumbItem =>
  typeof value === 'object' &&
  value !== null &&
  'label' in value &&
  typeof value.label === 'string' &&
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

/** Renders an `items` trail (property or JSON attribute); authored children return when items are cleared. */
export class LumenBreadcrumbBehaviorElement extends LumenElement {
  static override get observedAttributes() {
    // biome-ignore lint/complexity/noThisInStatic: `super` keeps the parent getter bound to this subclass's config.
    return [...super.observedAttributes, 'items']
  }

  #items: readonly LumenBreadcrumbItem[] | undefined
  /** Authored children set aside while items mode owns the trail, restored when items are cleared. */
  #authored: Node[] | undefined
  #ownsRole = false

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

  #restoreAuthored() {
    if (!this.#authored) return

    this.replaceChildren(...this.#authored)

    this.#authored = undefined

    if (this.#ownsRole) this.removeAttribute('role')

    this.#ownsRole = false
  }

  #render() {
    if (!this.isConnected) return

    const items = this.items

    if (!items) {
      this.#restoreAuthored()

      return
    }

    this.#authored ??= [...this.childNodes]

    // A custom element host has no implicit landmark role; items mode owns the navigation semantics.
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'navigation')

      this.#ownsRole = true
    }

    // An empty trail renders nothing rather than an empty list.
    if (!items.length) {
      this.replaceChildren()

      return
    }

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
