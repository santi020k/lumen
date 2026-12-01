import { resolveLumenHeroLayout } from '@santi020k/lumen-core'

import {
  createLumenElementClass,
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

/**
 * Page header layout. Author the parts as children with `data-slot`:
 * `page-header-leading`, `page-header-content` (holding `page-header-eyebrow`,
 * an h1-h6 `page-header-title`, and `page-header-description`),
 * `page-header-actions`, and `page-header-body`. The element has no implicit
 * landmark role; place it inside a `<header>` when it heads the page.
 */
export const lumenPageHeaderElementConfig = {
  baseClassName: 'ui-page-header',
  defaults: { 'data-slot': 'page-header' },
  tagName: 'lumen-page-header'
} as const satisfies LumenElementConfig

export const LumenPageHeaderElement = createLumenElementClass(lumenPageHeaderElementConfig)

/**
 * Section header layout with the same `section-header-*` parts as the page
 * header, plus an optional `section-header-count` inside the title.
 */
export const lumenSectionHeaderElementConfig = {
  baseClassName: 'ui-section-header',
  defaults: { 'data-slot': 'section-header' },
  tagName: 'lumen-section-header'
} as const satisfies LumenElementConfig

export const LumenSectionHeaderElement = createLumenElementClass(lumenSectionHeaderElementConfig)

export const lumenHeroElementConfig = {
  attributeClasses: {
    layout: {
      centered: 'ui-hero--centered',
      split: 'ui-hero--split'
    }
  },
  baseClassName: 'ui-hero',
  defaults: { 'data-slot': 'hero', layout: 'split' },
  tagName: 'lumen-hero'
} as const satisfies LumenElementConfig

let nextHeroId = 0

/**
 * Landing hero. Exposes a region named by its `hero-title` heading so it
 * behaves like a labelled `<section>`; author-supplied `role` and
 * `aria-labelledby` win.
 */
export class LumenHeroElement extends LumenElement {
  static override config: LumenElementConfig = lumenHeroElementConfig
  #observer: MutationObserver | undefined
  #ownsLabel = false

  override connectedCallback() {
    super.connectedCallback()

    this.#syncLayout()

    this.#syncLabel()

    this.#observer?.disconnect()

    this.#observer = new MutationObserver(() => {
      this.#syncLabel()
    })

    this.#observer.observe(this, { childList: true, subtree: true })
  }

  override attributeChangedCallback(
    name?: string,
    previousValue?: string | null,
    value?: string | null
  ) {
    super.attributeChangedCallback(name, previousValue, value)

    this.#syncLayout()
  }

  override disconnectedCallback() {
    this.#observer?.disconnect()

    this.#observer = undefined
  }

  /** Unknown layouts fall back to `split`, matching the Astro and React adapters. */
  #syncLayout() {
    const layout = resolveLumenHeroLayout(this.getAttribute('layout'))

    this.classList.toggle('ui-hero--split', layout === 'split')

    this.classList.toggle('ui-hero--centered', layout === 'centered')

    this.dataset.layout = layout
  }

  #syncLabel() {
    const title = this.querySelector<HTMLElement>('[data-slot="hero-title"]')

    if (this.hasAttribute('aria-labelledby') && !this.#ownsLabel) return

    if (!title) {
      if (this.#ownsLabel) {
        this.removeAttribute('aria-labelledby')

        if (this.getAttribute('role') === 'region') this.removeAttribute('role')

        this.#ownsLabel = false
      }

      return
    }

    if (!title.id) {
      nextHeroId += 1

      title.id = `${this.id || `lumen-hero-${nextHeroId}`}-title`
    }

    if (this.getAttribute('aria-labelledby') !== title.id) this.setAttribute('aria-labelledby', title.id)

    if (!this.hasAttribute('role')) this.setAttribute('role', 'region')

    this.#ownsLabel = true
  }
}

export const defineLumenPageHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenPageHeaderElementConfig, LumenPageHeaderElement, registry)
}

export const defineLumenSectionHeader = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSectionHeaderElementConfig, LumenSectionHeaderElement, registry)
}

export const defineLumenHero = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenHeroElementConfig, LumenHeroElement, registry)
}
