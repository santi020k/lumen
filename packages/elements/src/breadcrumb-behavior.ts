import { type LumenBreadcrumbItem, resolveLumenBreadcrumbItems } from '@santi020k/lumen-core'

import { LumenElement } from './element-base.js'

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
