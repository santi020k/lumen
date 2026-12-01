// cspell:words contentinfo
import { createLumenSiteHeaderController, type LumenSiteHeaderController } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

type SlotTargets = Readonly<Record<string, HTMLElement>> & { readonly default: HTMLElement }

interface LayoutParts {
  nodes: readonly HTMLElement[]
  slots: SlotTargets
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

const hasContent = (element: HTMLElement): boolean => (
  Array.from(element.childNodes).some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()))
)

const textAttribute = (host: HTMLElement, name: string, fallback: string): string => (
  host.getAttribute(name)?.trim() || fallback
)

/**
 * Light-DOM layout element. Authored children move into named parts by their `slot` attribute;
 * children without one go to the default part. Empty optional parts stay hidden.
 */
abstract class LumenSlottedLayoutElement extends LumenElement {
  protected slotTargets: SlotTargets | undefined
  private generated = new Set<Node>()
  private observer: MutationObserver | undefined
  private parseWait: AbortController | undefined

  protected abstract build(): LayoutParts

  protected sync(): void {
    /* Subclasses reflect attributes and part visibility. */
  }

  override connectedCallback(): void {
    super.connectedCallback()

    // A synchronous define in <head> can upgrade before the parser appends the children.
    if (!this.slotTargets && this.ownerDocument.readyState === 'loading') {
      this.waitForParse()

      return
    }

    this.render()
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    this.observer?.disconnect()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.slotTargets) this.sync()
  }

  protected hideWhenEmpty(...elements: readonly (HTMLElement | undefined)[]): void {
    for (const element of elements) {
      if (element) element.hidden = !hasContent(element)
    }
  }

  private waitForParse(): void {
    if (this.parseWait) return

    const wait = new AbortController()

    this.parseWait = wait

    this.ownerDocument.addEventListener('DOMContentLoaded', () => {
      this.parseWait = undefined

      if (this.isConnected) this.render()
    }, { once: true, signal: wait.signal })
  }

  private render(): void {
    if (!this.slotTargets) {
      const authored = Array.from(this.childNodes)
      const { nodes, slots } = this.build()

      for (const node of nodes) this.generated.add(node)

      this.replaceChildren(...nodes)

      this.slotTargets = slots

      for (const node of authored) this.place(node)
    }

    this.sync()

    this.observe()
  }

  private place(node: Node): void {
    const targets = this.slotTargets

    if (!targets) return

    const name = node instanceof Element ? node.getAttribute('slot') : null
    const target = name !== null && Object.hasOwn(targets, name) ? targets[name] : targets.default

    target?.append(node)
  }

  /** Children appended after the upgrade join their slot, keeping the generated structure intact. */
  private observe(): void {
    if (typeof MutationObserver === 'undefined') return

    this.observer ??= new MutationObserver(records => {
      let changed = false

      for (const record of records) {
        for (const added of record.addedNodes) {
          if (added.parentNode !== this || this.generated.has(added)) continue

          this.place(added)

          changed = true
        }
      }

      if (changed) this.sync()
    })

    this.observer.observe(this, { childList: true })
  }
}

export const lumenSiteHeaderElementConfig = {
  attributeClasses: {
    sticky: { true: 'ui-site-header--sticky' }
  },
  baseClassName: 'ui-site-header',
  defaults: { 'data-slot': 'site-header', 'data-ui-site-header': '', sticky: 'true' },
  observedAttributes: ['menu-label', 'nav-label', 'sticky'],
  role: 'banner',
  tagName: 'lumen-site-header'
} as const satisfies LumenElementConfig

let nextSiteHeaderId = 0

/**
 * Public website header. Children with `slot="brand"` form the logo lockup, `slot="actions"` holds
 * trailing controls, and other children become the primary navigation. On narrow widths the
 * navigation and actions collapse behind a menu toggle.
 */
export class LumenSiteHeaderElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenSiteHeaderElementConfig
  private controller: LumenSiteHeaderController | undefined
  private header: { brand: HTMLElement, actions: HTMLElement, label: HTMLElement, nav: HTMLElement } | undefined

  /** Opens the collapsed menu. */
  open(): void {
    this.controller?.open()
  }

  /** Closes the collapsed menu. */
  close(): void {
    this.controller?.close()
  }

  override disconnectedCallback(): void {
    this.controller?.destroy()

    this.controller = undefined

    super.disconnectedCallback()
  }

  protected build(): LayoutParts {
    const inner = part(this, 'div', 'ui-site-header__inner', 'site-header-inner')
    const brand = part(this, 'div', 'ui-site-header__brand', 'site-header-brand')
    const toggle = part(this, 'button', 'ui-site-header__toggle', 'site-header-toggle')
    const icon = part(this, 'span', 'ui-site-header__toggle-icon', 'site-header-toggle-icon')
    const label = part(this, 'span', 'ui-site-header__toggle-label', 'site-header-toggle-label')
    const panel = part(this, 'div', 'ui-site-header__panel', 'site-header-panel')
    const nav = part(this, 'nav', 'ui-site-header__nav', 'site-header-nav')
    const actions = part(this, 'div', 'ui-site-header__actions', 'site-header-actions')

    nextSiteHeaderId += 1

    panel.id = `${this.id || `lumen-site-header-${nextSiteHeaderId}`}-panel`

    toggle.type = 'button'

    toggle.hidden = true

    toggle.setAttribute('data-ui-site-header-toggle', '')

    toggle.setAttribute('aria-controls', panel.id)

    toggle.setAttribute('aria-expanded', 'false')

    icon.setAttribute('aria-hidden', 'true')

    toggle.append(icon, label)

    panel.append(nav, actions)

    inner.append(brand, toggle, panel)

    this.header = { actions, brand, label, nav }

    return { nodes: [inner], slots: { actions, brand, default: nav } }
  }

  protected override sync(): void {
    const parts = this.header

    if (!parts) return

    parts.nav.setAttribute('aria-label', textAttribute(this, 'nav-label', 'Main'))

    parts.label.textContent = textAttribute(this, 'menu-label', 'Menu')

    this.dataset.sticky = this.getAttribute('sticky') === 'false' ? 'false' : 'true'

    this.hideWhenEmpty(parts.brand, parts.actions)

    if (this.isConnected) this.controller ??= createLumenSiteHeaderController(this)
  }
}

export const lumenSiteFooterElementConfig = {
  baseClassName: 'ui-site-footer',
  defaults: { 'data-slot': 'site-footer' },
  observedAttributes: ['nav-label'],
  role: 'contentinfo',
  tagName: 'lumen-site-footer'
} as const satisfies LumenElementConfig

/**
 * Website footer. `slot="brand"` and `slot="legal"` fill the brand column and bottom row; other
 * children are navigation groups, each a `data-slot="site-footer-group"` element with a heading
 * and a list of links.
 */
export class LumenSiteFooterElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenSiteFooterElementConfig
  private footer: { brand: HTMLElement, legal: HTMLElement, nav: HTMLElement, top: HTMLElement } | undefined

  protected build(): LayoutParts {
    const inner = part(this, 'div', 'ui-site-footer__inner', 'site-footer-inner')
    const top = part(this, 'div', 'ui-site-footer__top', 'site-footer-top')
    const brand = part(this, 'div', 'ui-site-footer__brand', 'site-footer-brand')
    const nav = part(this, 'nav', 'ui-site-footer__nav', 'site-footer-nav')
    const legal = part(this, 'div', 'ui-site-footer__legal', 'site-footer-legal')

    top.append(brand, nav)

    inner.append(top, legal)

    this.footer = { brand, legal, nav, top }

    return { nodes: [inner], slots: { brand, default: nav, legal } }
  }

  protected override sync(): void {
    const parts = this.footer

    if (!parts) return

    parts.nav.setAttribute('aria-label', textAttribute(this, 'nav-label', 'Footer'))

    this.hideWhenEmpty(parts.brand, parts.nav, parts.legal)

    parts.top.hidden = parts.brand.hidden && parts.nav.hidden
  }
}

export const lumenAppHeaderElementConfig = {
  attributeClasses: {
    sticky: { true: 'ui-app-header--sticky' }
  },
  baseClassName: 'ui-app-header',
  defaults: { 'data-slot': 'app-header' },
  observedAttributes: ['sticky'],
  tagName: 'lumen-app-header'
} as const satisfies LumenElementConfig

/**
 * Application top bar. `slot="leading"`, `slot="status"`, and `slot="actions"` fill their parts;
 * other children are the title or context, such as a breadcrumb.
 */
export class LumenAppHeaderElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenAppHeaderElementConfig
  private appHeader: { actions: HTMLElement, leading: HTMLElement, status: HTMLElement } | undefined

  protected build(): LayoutParts {
    const leading = part(this, 'div', 'ui-app-header__leading', 'app-header-leading')
    const title = part(this, 'div', 'ui-app-header__title', 'app-header-title')
    const status = part(this, 'div', 'ui-app-header__status', 'app-header-status')
    const actions = part(this, 'div', 'ui-app-header__actions', 'app-header-actions')

    this.appHeader = { actions, leading, status }

    return { nodes: [leading, title, status, actions], slots: { actions, default: title, leading, status } }
  }

  protected override sync(): void {
    const parts = this.appHeader

    if (!parts) return

    const sticky = this.getAttribute('sticky')

    this.dataset.sticky = sticky !== null && sticky !== 'false' ? 'true' : 'false'

    this.hideWhenEmpty(parts.leading, parts.status, parts.actions)
  }
}

export const defineLumenSiteHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSiteHeaderElementConfig, LumenSiteHeaderElement, registry)
}

export const defineLumenSiteFooter = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSiteFooterElementConfig, LumenSiteFooterElement, registry)
}

export const defineLumenAppHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenAppHeaderElementConfig, LumenAppHeaderElement, registry)
}
