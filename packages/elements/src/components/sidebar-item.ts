import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenSidebarItemElementConfig = {
  baseClassName: 'ui-sidebar-item',
  defaults: { 'data-slot': 'sidebar-item' },
  observedAttributes: ['current', 'disabled'],
  tagName: 'lumen-sidebar-item'
} as const satisfies LumenElementConfig

const linkSelector = ':scope > [data-slot="sidebar-item-link"]'

const isEnabledFlag = (element: Element, name: string): boolean => {
  const value = element.getAttribute(name)

  return value !== null && value !== 'false'
}

/**
 * Sidebar navigation link. Author one `<a data-slot="sidebar-item-link">` child holding
 * `sidebar-item-icon`, `sidebar-item-text` (with `sidebar-item-label` and
 * `sidebar-item-description`), and `sidebar-item-badge`. The host renders no box of its
 * own. The `current` attribute sets `aria-current="page"` on the link, and `disabled`
 * removes its `href` and sets `aria-disabled="true"` until the attribute is removed.
 * State the author wrote directly on the link is left alone.
 */
export class LumenSidebarItemElement extends LumenElement {
  static override config: LumenElementConfig = lumenSidebarItemElementConfig
  #disabledHref: string | null = null
  #ownsCurrent = false
  #ownsDisabled = false
  #ownsRole = false

  override connectedCallback() {
    super.connectedCallback()

    this.#sync()
  }

  override attributeChangedCallback(
    name?: string,
    previousValue?: string | null,
    value?: string | null
  ) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected) this.#sync()
  }

  #sync() {
    const link = this.querySelector<HTMLElement>(linkSelector)

    if (!link) return

    this.#syncCurrent(link)

    this.#syncDisabled(link)
  }

  #syncCurrent(link: HTMLElement) {
    if (isEnabledFlag(this, 'current')) {
      if (!link.hasAttribute('aria-current')) {
        link.setAttribute('aria-current', 'page')

        this.#ownsCurrent = true
      }

      return
    }

    if (this.#ownsCurrent) link.removeAttribute('aria-current')

    this.#ownsCurrent = false
  }

  #syncDisabled(link: HTMLElement) {
    if (isEnabledFlag(this, 'disabled')) {
      if (this.#ownsDisabled) return

      this.#disabledHref = link.getAttribute('href')

      link.removeAttribute('href')

      link.setAttribute('aria-disabled', 'true')

      if (!link.hasAttribute('role')) {
        link.setAttribute('role', 'link')

        this.#ownsRole = true
      }

      this.#ownsDisabled = true

      return
    }

    if (!this.#ownsDisabled) return

    if (this.#disabledHref !== null) link.setAttribute('href', this.#disabledHref)

    link.removeAttribute('aria-disabled')

    if (this.#ownsRole) link.removeAttribute('role')

    this.#disabledHref = null

    this.#ownsDisabled = false

    this.#ownsRole = false
  }
}

export const defineLumenSidebarItem = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSidebarItemElementConfig, LumenSidebarItemElement, registry)
}
