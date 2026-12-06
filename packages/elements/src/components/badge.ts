import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenBadgeElementConfig = {
  attributeClasses: {
    variant: {
      default: 'ui-badge--default',
      destructive: 'ui-badge--destructive',
      info: 'ui-badge--info',
      outline: 'ui-badge--outline',
      secondary: 'ui-badge--secondary',
      success: 'ui-badge--success',
      warning: 'ui-badge--warning'
    }
  },
  baseClassName: 'ui-badge',
  defaults: { variant: 'default' },
  observedAttributes: ['dot', 'variant'],
  tagName: 'lumen-badge'
} as const satisfies LumenElementConfig

/** A badge. `dot` renders a decorative status dot before the label. */
export class LumenBadgeElement extends LumenElement {
  static override config: LumenElementConfig = lumenBadgeElementConfig
  #dot: HTMLSpanElement | undefined

  override connectedCallback() {
    super.connectedCallback()

    this.#syncDot()
  }

  override attributeChangedCallback(name?: string, previous?: string | null, value?: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (name === 'dot' && this.isConnected) this.#syncDot()
  }

  #syncDot(): void {
    if (!this.hasAttribute('dot') || this.getAttribute('dot') === 'false') {
      this.#dot?.remove()

      this.#dot = undefined

      return
    }

    const dot = this.#dot ?? this.ownerDocument.createElement('span')

    dot.className = 'ui-status-dot'

    dot.setAttribute('aria-hidden', 'true')

    this.#dot = dot

    if (this.firstChild !== dot) this.prepend(dot)
  }
}

export const defineLumenBadge = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenBadgeElementConfig, LumenBadgeElement, registry)
}
