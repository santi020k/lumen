import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenStatusDotElementConfig = {
  attributeClasses: {
    pulse: { true: 'ui-status-dot--pulse' },
    tone: {
      brand: 'ui-status-dot--brand',
      danger: 'ui-status-dot--danger',
      neutral: 'ui-status-dot--neutral',
      success: 'ui-status-dot--success',
      warning: 'ui-status-dot--warning'
    }
  },
  baseClassName: 'ui-status-dot',
  observedAttributes: ['label', 'pulse', 'tone'],
  tagName: 'lumen-status-dot'
} as const satisfies LumenElementConfig

/** Names the dot when `label` is set; otherwise hides it from assistive technology. */
export class LumenStatusDotElement extends LumenElement {
  static override config: LumenElementConfig = lumenStatusDotElementConfig

  override connectedCallback() {
    super.connectedCallback()

    this.syncSemantics()
  }

  override attributeChangedCallback(
    name?: string,
    previousValue?: string | null,
    value?: string | null
  ) {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected) this.syncSemantics()
  }

  private syncSemantics() {
    const label = this.getAttribute('label')?.trim()

    if (label) {
      this.setAttribute('role', 'img')

      this.setAttribute('aria-label', label)

      this.removeAttribute('aria-hidden')

      return
    }

    if (this.getAttribute('role') === 'img') this.removeAttribute('role')

    this.removeAttribute('aria-label')

    this.setAttribute('aria-hidden', 'true')
  }
}

export const defineLumenStatusDot = (
  registry?: LumenCustomElementRegistry
): void => {
  defineLumenElement(lumenStatusDotElementConfig, LumenStatusDotElement, registry)
}
