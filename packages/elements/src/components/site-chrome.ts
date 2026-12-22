// cspell:words contentinfo
import {
  createLumenSiteHeaderController,
  type LumenSiteHeaderCollapse,
  type LumenSiteHeaderController,
  resolveLumenHeadingLevel,
  resolveLumenSiteHeaderCollapse,
  resolveLumenSiteHeaderItems
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

interface LayoutParts {
  /** The default part that receives children without a known `data-slot`. */
  fallback: HTMLElement
  nodes: readonly HTMLElement[]
  /** Generated wrappers, keyed by the `data-slot` value an authored child can use to replace them. */
  parts: Readonly<Record<string, HTMLElement>>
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

const hasContent = (element: HTMLElement): boolean =>
  Array.from(element.childNodes).some(node => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()))

const textAttribute = (host: HTMLElement, name: string, fallback: string): string =>
  host.getAttribute(name)?.trim() || fallback

/** Ancestors that scope a `<header>` or `<footer>` so it no longer maps to a page landmark. */
const sectioningAncestor = [
  'article',
  'aside',
  'main',
  'nav',
  'section',
  '[role="article"]',
  '[role="complementary"]',
  '[role="main"]',
  '[role="navigation"]',
  '[role="region"]'
].join(', ')

/**
 * Light-DOM layout element. An authored child whose `data-slot` names a known part (for example
 * `site-header-brand`) becomes that part: it replaces the generated wrapper and receives the part
 * class. Another child for an already filled part goes inside it. Children without a known
 * `data-slot` go to the default part. Empty optional parts stay hidden.
 *
 * Like `<header>` and `<footer>`, the element exposes its page landmark role only when it is not
 * inside article, aside, main, nav, or section content (or an element with the matching role).
 * An author-supplied `role` always wins.
 */
abstract class LumenSlottedLayoutElement extends LumenElement {
  /** Landmark role used when the element is scoped to the page body. */
  protected abstract readonly landmarkRole: string
  private appliedRole: string | undefined
  private fallback: HTMLElement | undefined
  private readonly adopted = new Set<string>()
  private readonly generated = new Set<Node>()
  private observer: MutationObserver | undefined
  private parts = new Map<string, HTMLElement>()
  private parseWait: AbortController | undefined

  protected abstract build(): LayoutParts

  protected sync(): void {
    /* Subclasses reflect attributes and part visibility. */
  }

  /** The current element for a part, authored or generated. */
  protected partElement(name: string): HTMLElement | undefined {
    return this.parts.get(name)
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.syncLandmark()

    if (this.fallback) {
      this.render()

      return
    }

    this.parseWait?.abort()

    this.parseWait = whenLumenChildrenParsed(this, () => {
      this.parseWait = undefined

      if (this.isConnected) this.render()
    })
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    this.observer?.disconnect()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.fallback) this.sync()
  }

  protected hideWhenEmpty(...elements: readonly (HTMLElement | undefined)[]): void {
    for (const element of elements) {
      if (element) element.hidden = !hasContent(element)
    }
  }

  private syncLandmark(): void {
    const current = this.getAttribute('role')

    if (current !== null && current !== this.appliedRole) {
      this.appliedRole = undefined

      return
    }

    if (this.parentElement?.closest(sectioningAncestor)) {
      if (current !== null) this.removeAttribute('role')

      this.appliedRole = undefined

      return
    }

    this.setAttribute('role', this.landmarkRole)

    this.appliedRole = this.landmarkRole
  }

  private render(): void {
    if (!this.fallback) {
      const authored = Array.from(this.childNodes)
      const { fallback, nodes, parts } = this.build()

      for (const node of nodes) this.generated.add(node)

      this.parts = new Map(Object.entries(parts))

      this.replaceChildren(...nodes)

      this.fallback = fallback

      for (const node of authored) this.place(node)
    }

    this.sync()

    this.observe()
  }

  private place(node: Node): void {
    const fallback = this.fallback

    if (!fallback) return

    const name = node instanceof HTMLElement ? node.dataset.slot : undefined
    const target = name === undefined ? undefined : this.parts.get(name)

    if (!(node instanceof HTMLElement) || name === undefined || !target) {
      fallback.append(node)

      return
    }

    if (this.adopted.has(name)) {
      target.append(node)

      return
    }

    node.classList.add(...target.classList)

    node.append(...Array.from(target.childNodes))

    this.generated.add(node)

    target.replaceWith(node)

    this.generated.delete(target)

    this.parts.set(name, node)

    this.adopted.add(name)
  }

  /** Children appended after the upgrade join their part, keeping the generated structure intact. */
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
    collapse: { sheet: 'ui-site-header--sheet' },
    sticky: { true: 'ui-site-header--sticky' }
  },
  baseClassName: 'ui-site-header',
  defaults: { 'data-slot': 'site-header', 'data-ui-site-header': '', sticky: 'true' },
  observedAttributes: [
    'close-label',
    'collapse',
    'current-path',
    'hide-on-scroll',
    'items',
    'menu-label',
    'nav-label',
    'sticky'
  ],
  tagName: 'lumen-site-header'
} as const satisfies LumenElementConfig

let nextSiteHeaderId = 0

interface SiteHeaderParts {
  close: HTMLButtonElement
  closeLabel: HTMLElement
  label: HTMLElement
  nav: HTMLElement
  panel: HTMLElement
  toggle: HTMLButtonElement
}

/** Switches the generated markup between the inline panel and the popover sheet contracts. */
const applySiteHeaderCollapse = (
  host: HTMLElement,
  { close, panel, toggle }: SiteHeaderParts,
  collapse: LumenSiteHeaderCollapse
): void => {
  if (collapse === 'sheet') {
    host.dataset.collapse = 'sheet'

    panel.setAttribute('popover', 'auto')

    panel.prepend(close)

    toggle.hidden = false

    toggle.removeAttribute('aria-expanded')

    toggle.setAttribute('popovertarget', panel.id)

    return
  }

  delete host.dataset.collapse

  panel.removeAttribute('popover')

  close.remove()

  toggle.hidden = true

  toggle.setAttribute('aria-expanded', 'false')

  toggle.removeAttribute('popovertarget')
}

/**
 * Public website header. A child with `data-slot="site-header-brand"` becomes the logo lockup, a
 * child with `data-slot="site-header-actions"` holds trailing controls, and other children become
 * the primary navigation. On narrow widths the navigation and actions collapse behind a menu
 * toggle: inline below the brand by default, or with `collapse="sheet"` in an off-canvas native
 * popover whose close button `close-label` names. It is a `banner` landmark unless it sits inside
 * sectioning content, like `<header>`.
 */
export class LumenSiteHeaderElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenSiteHeaderElementConfig
  protected readonly landmarkRole = 'banner'
  private appliedCollapse: LumenSiteHeaderCollapse | undefined
  private controller: LumenSiteHeaderController | undefined
  private header: SiteHeaderParts | undefined

  private itemSource: string | undefined

  private syncItems(nav: HTMLElement): void {
    const raw = this.getAttribute('items')
    const path = this.getAttribute('current-path')
    const source = JSON.stringify([raw, path])

    if (this.itemSource === source) return
    this.itemSource = source

    for (const child of nav.querySelectorAll(':scope > [data-ui-header-item]')) child.remove()
    if (!raw) return

    let items: unknown
    try {
      items = JSON.parse(raw)
    } catch {
      return
    }

    const link = ({ href, label, current }: { href: string; label: string; current: boolean }) => {
      const anchor = this.ownerDocument.createElement('a')
      anchor.href = href
      anchor.textContent = label
      if (current) anchor.setAttribute('aria-current', 'page')
      return anchor
    }

    const fragment = this.ownerDocument.createDocumentFragment()
    for (const item of resolveLumenSiteHeaderItems(items, path)) {
      if ('children' in item) {
        const details = part(this, 'details', 'ui-site-header__submenu', 'site-header-submenu')
        const summary = this.ownerDocument.createElement('summary')
        const list = this.ownerDocument.createElement('div')

        details.dataset.uiHeaderItem = ''
        summary.textContent = item.label
        for (const child of item.children) list.append(link(child))
        details.append(summary, list)
        fragment.append(details)
      } else {
        const anchor = link(item)
        anchor.dataset.uiHeaderItem = ''
        fragment.append(anchor)
      }
    }
    nav.prepend(fragment)
  }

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
    const close = part(this, 'button', 'ui-site-header__close', 'site-header-close')
    const closeIcon = part(this, 'span', 'ui-site-header__toggle-icon', 'site-header-close-icon')
    const closeLabel = part(this, 'span', 'ui-site-header__toggle-label', 'site-header-close-label')
    const nav = part(this, 'nav', 'ui-site-header__nav', 'site-header-nav')
    const collapsed = part(this, 'nav', 'ui-site-header__collapsed', 'site-header-collapsed')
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

    // The close button joins the panel only in the sheet mode; see applySiteHeaderCollapse.
    close.type = 'button'

    close.setAttribute('popovertarget', panel.id)

    close.setAttribute('popovertargetaction', 'hide')

    closeIcon.setAttribute('aria-hidden', 'true')

    close.append(closeIcon, closeLabel)

    panel.append(nav, collapsed, actions)

    inner.append(brand, toggle, panel)

    this.header = { close, closeLabel, label, nav, panel, toggle }

    this.appliedCollapse = 'panel'

    return {
      fallback: nav,
      nodes: [inner],
      parts: { 'site-header-actions': actions, 'site-header-brand': brand, 'site-header-collapsed': collapsed }
    }
  }

  protected override sync(): void {
    const parts = this.header

    if (!parts) return

    const label = textAttribute(this, 'nav-label', 'Main')
    const collapsed = this.partElement('site-header-collapsed')

    parts.nav.setAttribute('aria-label', label)
    collapsed?.setAttribute('aria-label', label)
    parts.nav.toggleAttribute('data-has-collapsed', Boolean(collapsed && hasContent(collapsed)))
    this.hideWhenEmpty(collapsed)
    this.syncItems(parts.nav)

    parts.label.textContent = textAttribute(this, 'menu-label', 'Menu')

    parts.closeLabel.textContent = textAttribute(this, 'close-label', 'Close menu')

    this.dataset.sticky = this.getAttribute('sticky') === 'false' ? 'false' : 'true'

    // The shared controller reads data-hide-on-scroll on every scroll, so no rebind is needed.
    this.toggleAttribute(
      'data-hide-on-scroll',
      this.dataset.sticky === 'true' &&
        this.hasAttribute('hide-on-scroll') &&
        this.getAttribute('hide-on-scroll') !== 'false'
    )

    this.hideWhenEmpty(this.partElement('site-header-brand'), this.partElement('site-header-actions'))

    const collapse = resolveLumenSiteHeaderCollapse(this.getAttribute('collapse'))

    // The controller reads the collapse contract when it starts, so a change rebinds it.
    if (collapse !== this.appliedCollapse) {
      this.controller?.destroy()

      this.controller = undefined

      applySiteHeaderCollapse(this, parts, collapse)

      this.appliedCollapse = collapse
    }

    if (this.isConnected) this.controller ??= createLumenSiteHeaderController(this)
  }
}

export const lumenSiteFooterElementConfig = {
  baseClassName: 'ui-site-footer',
  defaults: { 'data-slot': 'site-footer' },
  observedAttributes: ['nav-label'],
  tagName: 'lumen-site-footer'
} as const satisfies LumenElementConfig

/**
 * Website footer. Children with `data-slot="site-footer-brand"`, `data-slot="site-footer-colophon"`
 * and `data-slot="site-footer-legal"` become the brand column, the copyright and credit line, and
 * the bottom row that holds it before the legal links; other children are navigation groups, usually
 * `lumen-site-footer-group` elements. It is a `contentinfo` landmark unless it sits inside sectioning
 * content, like `<footer>`.
 */
export class LumenSiteFooterElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenSiteFooterElementConfig
  protected readonly landmarkRole = 'contentinfo'
  private footer: { nav: HTMLElement; top: HTMLElement } | undefined

  protected build(): LayoutParts {
    const inner = part(this, 'div', 'ui-site-footer__inner', 'site-footer-inner')
    const top = part(this, 'div', 'ui-site-footer__top', 'site-footer-top')
    const brand = part(this, 'div', 'ui-site-footer__brand', 'site-footer-brand')
    const nav = part(this, 'nav', 'ui-site-footer__nav', 'site-footer-nav')
    const legal = part(this, 'div', 'ui-site-footer__legal', 'site-footer-legal')
    // A phrasing placeholder, so an authored `<p>` legal row stays valid until a colophon replaces it.
    const colophon = part(this, 'span', 'ui-site-footer__colophon', 'site-footer-colophon')

    top.append(brand, nav)

    legal.append(colophon)

    inner.append(top, legal)

    this.footer = { nav, top }

    return {
      fallback: nav,
      nodes: [inner],
      parts: { 'site-footer-brand': brand, 'site-footer-colophon': colophon, 'site-footer-legal': legal }
    }
  }

  protected override sync(): void {
    const parts = this.footer

    if (!parts) return

    parts.nav.setAttribute('aria-label', textAttribute(this, 'nav-label', 'Footer'))

    const brand = this.partElement('site-footer-brand')
    const colophon = this.partElement('site-footer-colophon')
    const legal = this.partElement('site-footer-legal')

    // An authored legal row adopts the colophon after its own children; the colophon opens the row.
    if (legal && colophon?.parentElement === legal && legal.firstChild !== colophon) legal.prepend(colophon)

    this.hideWhenEmpty(brand, parts.nav, colophon)

    if (legal) {
      legal.hidden = !Array.from(legal.childNodes).some(node =>
        node === colophon ? !colophon.hidden : node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim())
      )
    }

    parts.top.hidden = (brand?.hidden ?? true) && parts.nav.hidden
  }
}

export const lumenSiteFooterGroupElementConfig = {
  baseClassName: 'ui-site-footer__group',
  defaults: { 'data-slot': 'site-footer-group' },
  observedAttributes: ['heading', 'heading-level'],
  tagName: 'lumen-site-footer-group'
} as const satisfies LumenElementConfig

/** Children that belong in the group's list: list items, and bare links that get one each. */
const isSiteFooterGroupItem = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement && (node.tagName === 'LI' || node.tagName === 'A')

/**
 * A titled list of links in a `lumen-site-footer`. Set `heading` (and `heading-level`, default 2)
 * to generate the title, or author an h1-h6 with `data-slot="site-footer-group-title"`. `<li>`
 * children, and bare `<a>` children, move into a generated `<ul>`; an authored `<ul>` or `<ol>`
 * becomes the list instead.
 */
export class LumenSiteFooterGroupElement extends LumenElement {
  static override config: LumenElementConfig = lumenSiteFooterGroupElementConfig
  #list: HTMLElement | undefined
  #observer: MutationObserver | undefined
  #parseWait: AbortController | undefined
  #title: HTMLElement | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    if (this.#list) {
      this.#sync()

      this.#observe()

      return
    }

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (!this.isConnected) return

      this.#sync()

      this.#observe()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#observer?.disconnect()

    this.#observer = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.#list && this.isConnected && previousValue !== value) this.#syncTitle()
  }

  #sync(): void {
    this.#syncList()

    this.#syncTitle()
  }

  #syncList(): void {
    if (!this.#list) {
      const authored = Array.from(this.children).find(
        (child): child is HTMLElement =>
          child instanceof HTMLElement && (child.tagName === 'UL' || child.tagName === 'OL')
      )
      const list = authored ?? this.ownerDocument.createElement('ul')

      list.classList.add('ui-site-footer__group-list')

      list.dataset.slot ??= 'site-footer-group-list'

      if (!authored) this.append(list)

      this.#list = list
    }

    for (const node of Array.from(this.childNodes)) this.#adopt(node)
  }

  /** Moves a list item, or a bare link wrapped in one, into the list. */
  #adopt(node: Node): void {
    const list = this.#list

    if (!list || !isSiteFooterGroupItem(node)) return

    if (node.tagName === 'LI') {
      list.append(node)

      return
    }

    const item = this.ownerDocument.createElement('li')

    list.append(item)

    item.append(node)
  }

  #syncTitle(): void {
    const authored = this.querySelector<HTMLElement>('[data-slot="site-footer-group-title"]')
    const text = readLumenTextAttribute(this, 'heading')

    if ((authored && authored !== this.#title) || text === undefined) {
      this.#title?.remove()

      this.#title = undefined

      return
    }

    const tag = `H${resolveLumenHeadingLevel(this.getAttribute('heading-level'), 2)}`
    let title = this.#title

    if (!title || title.tagName !== tag) {
      const replacement = this.ownerDocument.createElement(tag)

      replacement.className = 'ui-site-footer__group-title'

      replacement.dataset.slot = 'site-footer-group-title'

      if (title) title.replaceWith(replacement)
      else this.prepend(replacement)

      title = replacement
    }

    title.textContent = text

    this.#title = title
  }

  /** Items appended after the upgrade join the list. */
  #observe(): void {
    this.#observer?.disconnect()

    if (typeof MutationObserver === 'undefined') return

    this.#observer = new MutationObserver(records => {
      for (const record of records) {
        for (const added of record.addedNodes) {
          if (added.parentNode === this) this.#adopt(added)
        }
      }
    })

    this.#observer.observe(this, { childList: true })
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
 * Application top bar. Children with `data-slot="app-header-leading"`, `data-slot="app-header-status"`,
 * and `data-slot="app-header-actions"` become those parts; other children are the title or
 * context, such as a breadcrumb. Like `<header>`, it is a `banner` landmark only when it is not
 * inside sectioning content such as `<main>`.
 */
export class LumenAppHeaderElement extends LumenSlottedLayoutElement {
  static override config: LumenElementConfig = lumenAppHeaderElementConfig
  protected readonly landmarkRole = 'banner'

  protected build(): LayoutParts {
    const leading = part(this, 'div', 'ui-app-header__leading', 'app-header-leading')
    const title = part(this, 'div', 'ui-app-header__title', 'app-header-title')
    const status = part(this, 'div', 'ui-app-header__status', 'app-header-status')
    const actions = part(this, 'div', 'ui-app-header__actions', 'app-header-actions')

    return {
      fallback: title,
      nodes: [leading, title, status, actions],
      parts: { 'app-header-actions': actions, 'app-header-leading': leading, 'app-header-status': status }
    }
  }

  protected override sync(): void {
    const sticky = this.getAttribute('sticky')

    this.dataset.sticky = sticky !== null && sticky !== 'false' ? 'true' : 'false'

    this.hideWhenEmpty(
      this.partElement('app-header-leading'),
      this.partElement('app-header-status'),
      this.partElement('app-header-actions')
    )
  }
}

export const defineLumenSiteHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSiteHeaderElementConfig, LumenSiteHeaderElement, registry)
}

export const defineLumenSiteFooter = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSiteFooterElementConfig, LumenSiteFooterElement, registry)
}

export const defineLumenSiteFooterGroup = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSiteFooterGroupElementConfig, LumenSiteFooterGroupElement, registry)
}

export const defineLumenAppHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenAppHeaderElementConfig, LumenAppHeaderElement, registry)
}
