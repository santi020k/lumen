import { normalizeLumenButtonLinkVariant } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenButtonLinkElementConfig = {
  baseClassName: 'ui-button-link',
  observedAttributes: ['shape', 'variant'],
  tagName: 'lumen-button-link'
} as const satisfies LumenElementConfig

const linkSelector = ':scope > a'

/** The classes Astro and React `ButtonLink` give their anchor, without the Tailwind utilities. */
const getButtonLinkClassNames = (variantValue: string | null, shapeValue: string | null): string[] => {
  // Unknown values, including Button-only variants such as `destructive`, render the primary style.
  const variant = normalizeLumenButtonLinkVariant(variantValue ?? undefined)
  const classNames = ['ui-button-link']

  if (variant === 'unstyled') classNames.push('ui-button-link--unstyled')
  else classNames.push('ui-button', `ui-button--${variant}`)

  if (shapeValue === 'icon' && variant !== 'inline') classNames.push('ui-button-link--icon')

  return classNames
}

/**
 * Link styled as a button. Author one `<a href>` child; the host renders no box of its own and
 * gives that link the classes Astro and React `ButtonLink` render, so it keeps native navigation,
 * focus, and context menus. `variant` is `primary` (default), `secondary`, `outline`, `ghost`,
 * `inline`, or `unstyled`; `shape="icon"` makes a square icon link, so give it an accessible name.
 * Classes the author wrote on the link are left alone.
 */
export class LumenButtonLinkElement extends LumenElement {
  static override config: LumenElementConfig = lumenButtonLinkElementConfig
  #link: HTMLAnchorElement | undefined
  #ownedClassNames: string[] = []
  #ownsSlot = false
  #observer: MutationObserver | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#sync()

    // The parser and client renderers can add the link after the host connects.
    if (typeof MutationObserver === 'function') {
      this.#observer ??= new MutationObserver(() => {
        this.#sync()
      })

      this.#observer.observe(this, { childList: true })
    }
  }

  override disconnectedCallback() {
    this.#observer?.disconnect()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected) this.#sync()
  }

  #sync() {
    const link = this.querySelector<HTMLAnchorElement>(linkSelector) ?? undefined

    if (this.#link && this.#link !== link) this.#release(this.#link)

    this.#link = link

    if (!link) return

    for (const className of this.#ownedClassNames) link.classList.remove(className)

    const classNames = getButtonLinkClassNames(this.getAttribute('variant'), this.getAttribute('shape'))

    this.#ownedClassNames = classNames.filter(className => !link.classList.contains(className))

    link.classList.add(...this.#ownedClassNames)

    if (!link.hasAttribute('data-slot')) {
      link.setAttribute('data-slot', 'button-link')

      this.#ownsSlot = true
    }
  }

  #release(link: HTMLAnchorElement) {
    link.classList.remove(...this.#ownedClassNames)

    if (this.#ownsSlot) link.removeAttribute('data-slot')

    this.#ownedClassNames = []

    this.#ownsSlot = false
  }
}

export const defineLumenButtonLink = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenButtonLinkElementConfig, LumenButtonLinkElement, registry)
}
