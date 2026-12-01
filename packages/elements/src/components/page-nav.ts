import { resolveLumenPageNavLabels, resolveLumenPageNavLink } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute } from '../parse-ready.js'

export const lumenPageNavElementConfig = {
  baseClassName: 'ui-page-nav',
  defaults: { 'data-slot': 'page-nav' },
  observedAttributes: [
    'label',
    'next-href',
    'next-label',
    'next-title',
    'position',
    'previous-href',
    'previous-label',
    'previous-title'
  ],
  role: 'navigation',
  tagName: 'lumen-page-nav'
} as const satisfies LumenElementConfig

type PageNavDirection = 'next' | 'previous'

const svgNamespace = 'http://www.w3.org/2000/svg'

const arrowPaths: Readonly<Record<PageNavDirection, string>> = {
  next: 'M5 12h14m-7-7 7 7-7 7',
  previous: 'M19 12H5m7 7-7-7 7-7'
}

/**
 * Previous and next links between pages of a series, built from attributes: `previous-href` with
 * `previous-title`, `next-href` with `next-title`, and optional `position` text. A side with an
 * unsafe destination or an empty title is omitted. `label`, `previous-label`, and `next-label`
 * localize the landmark name and direction labels; an author `aria-label` is kept. The host is a
 * navigation landmark and its rendered content replaces any authored children.
 */
export class LumenPageNavElement extends LumenElement {
  static override config: LumenElementConfig = lumenPageNavElementConfig
  /** The name this element applied, so an author `aria-label` is never overwritten. */
  #appliedLabel: string | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value) this.#render()
  }

  #syncLabel(label: string): void {
    const authorLabel = this.getAttribute('aria-label')

    if (authorLabel !== null && authorLabel !== this.#appliedLabel) return

    this.#appliedLabel = label

    this.setAttribute('aria-label', label)
  }

  #link(direction: PageNavDirection, label: string): HTMLAnchorElement | undefined {
    const link = resolveLumenPageNavLink({
      href: this.getAttribute(`${direction}-href`),
      title: this.getAttribute(`${direction}-title`)
    })

    if (!link) return undefined

    const document = this.ownerDocument
    const anchor = document.createElement('a')
    const directionText = document.createElement('span')
    const directionLabel = document.createElement('span')
    const title = document.createElement('span')
    const icon = document.createElementNS(svgNamespace, 'svg')
    const path = document.createElementNS(svgNamespace, 'path')

    anchor.className = 'ui-page-nav__link'

    anchor.dataset.direction = direction

    anchor.dataset.slot = `page-nav-${direction}`

    anchor.href = link.href

    anchor.rel = direction === 'previous' ? 'prev' : 'next'

    icon.setAttribute('aria-hidden', 'true')

    icon.setAttribute('class', 'ui-page-nav__icon')

    icon.setAttribute('focusable', 'false')

    icon.setAttribute('viewBox', '0 0 24 24')

    path.setAttribute('d', arrowPaths[direction])

    icon.append(path)

    directionLabel.textContent = label

    directionText.className = 'ui-page-nav__direction'

    directionText.append(icon, directionLabel)

    title.className = 'ui-page-nav__title'

    title.textContent = link.title

    anchor.append(directionText, title)

    return anchor
  }

  #render(): void {
    const copy = resolveLumenPageNavLabels({
      label: this.getAttribute('label'),
      next: this.getAttribute('next-label'),
      previous: this.getAttribute('previous-label')
    })

    this.#syncLabel(copy.label)

    const nodes: HTMLElement[] = []
    const position = readLumenTextAttribute(this, 'position')

    if (position) {
      const paragraph = this.ownerDocument.createElement('p')

      paragraph.className = 'ui-page-nav__position'

      paragraph.dataset.slot = 'page-nav-position'

      paragraph.textContent = position

      nodes.push(paragraph)
    }

    for (const [direction, label] of [
      ['previous', copy.previous],
      ['next', copy.next]
    ] as const) {
      const link = this.#link(direction, label)

      if (link) nodes.push(link)
    }

    this.replaceChildren(...nodes)
  }
}

export const defineLumenPageNav = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenPageNavElementConfig, LumenPageNavElement, registry)
}
