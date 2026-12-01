import {
  enhanceLumenHeadingAnchor,
  formatLumenHeadingAnchorLabel,
  lumenHeadingAnchorDefaults,
  normalizeLumenHeadingAnchorLevel,
  resolveLumenHeadingAnchorHref
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { readLumenTextAttribute, whenLumenChildrenParsed } from '../parse-ready.js'

export const lumenHeadingAnchorElementConfig = {
  baseClassName: 'ui-heading-anchor',
  defaults: { 'data-slot': 'heading-anchor', 'data-ui-heading-anchor': '' },
  observedAttributes: ['copied-label', 'copy-label', 'error-label', 'label', 'link-label', 'no-copy'],
  tagName: 'lumen-heading-anchor'
} as const satisfies LumenElementConfig

const svgNamespace = 'http://www.w3.org/2000/svg'

const icons = {
  copied: ['m5 12 5 5 9-10'],
  copy: ['M5 15V5a2 2 0 0 1 2-2h10', 'M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z'],
  error: ['M6 6l12 12M18 6 6 18']
} as const

const createIcon = (document: Document, paths: readonly string[]): SVGSVGElement => {
  const svg = document.createElementNS(svgNamespace, 'svg')

  svg.setAttribute('aria-hidden', 'true')

  svg.setAttribute('class', 'ui-heading-anchor__icon')

  svg.setAttribute('focusable', 'false')

  svg.setAttribute('viewBox', '0 0 24 24')

  for (const data of paths) {
    const path = document.createElementNS(svgNamespace, 'path')

    path.setAttribute('d', data)

    svg.append(path)
  }

  return svg
}

const headingSelector = ':scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6'

/**
 * A section permalink around an authored heading: `<lumen-heading-anchor><h2 id="install">Install
 * </h2></lumen-heading-anchor>`. Once the children are parsed it appends a fragment link and a
 * `lumen-copy-button` that copies the section's absolute URL, so register CopyButton too. A heading
 * without an id gets no controls. Empty labels fall back to their defaults; `{heading}` in
 * `link-label` and `copy-label` is the section name, which defaults to the heading's text.
 */
export class LumenHeadingAnchorElement extends LumenElement {
  static override config: LumenElementConfig = lumenHeadingAnchorElementConfig
  #actions: HTMLSpanElement | undefined
  #cleanup: (() => void) | undefined
  #heading: HTMLHeadingElement | undefined
  #link: HTMLAnchorElement | undefined
  #parseWait: AbortController | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#parseWait?.abort()

    this.#parseWait = whenLumenChildrenParsed(this, () => {
      this.#parseWait = undefined

      if (this.isConnected) this.#sync()
    })
  }

  override disconnectedCallback(): void {
    this.#parseWait?.abort()

    this.#parseWait = undefined

    this.#cleanup?.()

    this.#cleanup = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && this.#heading && previousValue !== value) this.#sync()
  }

  #findHeading(): HTMLHeadingElement | undefined {
    const heading = this.querySelector(headingSelector)

    return heading instanceof HTMLHeadingElement ? heading : undefined
  }

  #ensureActions(): { actions: HTMLSpanElement; link: HTMLAnchorElement } {
    if (this.#actions?.parentElement === this && this.#link) return { actions: this.#actions, link: this.#link }

    const actions = this.ownerDocument.createElement('span')
    const link = this.ownerDocument.createElement('a')
    const hash = this.ownerDocument.createElement('span')

    actions.className = 'ui-heading-anchor__actions'

    actions.dataset.slot = 'heading-anchor-actions'

    link.className = 'ui-heading-anchor__link'

    link.dataset.slot = 'heading-anchor-link'

    hash.className = 'ui-heading-anchor__hash'

    hash.setAttribute('aria-hidden', 'true')

    hash.textContent = '#'

    link.append(hash)

    actions.append(link)

    this.append(actions)

    this.#actions = actions

    this.#link = link

    return { actions, link }
  }

  #sync(): void {
    const heading = this.#findHeading()

    this.#heading = heading

    this.#cleanup?.()

    this.#cleanup = undefined

    const href = heading ? resolveLumenHeadingAnchorHref(heading.id) : undefined

    if (!heading || href === undefined) {
      this.#actions?.remove()

      this.#actions = undefined

      this.#link = undefined

      return
    }

    heading.classList.add('ui-heading-anchor__heading')

    this.dataset.level = String(normalizeLumenHeadingAnchorLevel(heading.tagName.slice(1)))

    const section = readLumenTextAttribute(this, 'label') ?? heading.textContent.split(/\s+/u).filter(Boolean).join(' ')
    const { actions, link } = this.#ensureActions()

    link.setAttribute('href', href)

    link.setAttribute(
      'aria-label',
      formatLumenHeadingAnchorLabel(
        readLumenTextAttribute(this, 'link-label'),
        section,
        lumenHeadingAnchorDefaults.linkLabel
      )
    )

    this.#syncCopy(actions, href, section)

    this.#cleanup = enhanceLumenHeadingAnchor(this, { valueAttribute: 'value' })
  }

  /** Keeps one copy button, configured before it connects, and updates it in place afterwards. */
  #syncCopy(actions: HTMLSpanElement, href: string, section: string): void {
    let copy = actions.querySelector('lumen-copy-button')

    if (this.hasAttribute('no-copy')) {
      copy?.remove()

      return
    }

    const copyLabel = formatLumenHeadingAnchorLabel(
      readLumenTextAttribute(this, 'copy-label'),
      section,
      lumenHeadingAnchorDefaults.copyLabel
    )

    const copiedLabel = readLumenTextAttribute(this, 'copied-label') ?? lumenHeadingAnchorDefaults.copiedLabel
    const errorLabel = readLumenTextAttribute(this, 'error-label') ?? lumenHeadingAnchorDefaults.errorLabel
    const isNew = !copy

    if (!copy) {
      copy = this.ownerDocument.createElement('lumen-copy-button')

      copy.classList.add('ui-heading-anchor__copy')

      copy.setAttribute('size', 'icon')

      copy.setAttribute('variant', 'ghost')

      copy.toggleAttribute('hidden', true)

      copy.append(createIcon(this.ownerDocument, icons.copy))
    }

    copy.setAttribute('aria-label', copyLabel)

    copy.setAttribute('label', copyLabel)

    copy.setAttribute('copied-label', copiedLabel)

    copy.setAttribute('error-label', errorLabel)

    if (!copy.hasAttribute('value')) copy.setAttribute('value', href)

    if (isNew) actions.append(copy)

    this.#syncCopyIcons(copy)
  }

  /** Feedback labels remain the button's accessible name while the visible feedback is an icon. */
  #syncCopyIcons(copy: Element): void {
    // CopyButton generates text feedback; an icon-sized button shows icons instead.
    for (const [slot, paths] of [
      ['copy-copied', icons.copied],
      ['copy-error', icons.error]
    ] as const) {
      const part = copy.querySelector(`[data-slot="${slot}"]`)

      if (part) part.replaceChildren(createIcon(this.ownerDocument, paths))
    }
  }
}
