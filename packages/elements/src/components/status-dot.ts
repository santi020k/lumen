import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'
import { readLumenTextAttribute } from '../parse-ready.js'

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

const statusDotTones = new Set(['brand', 'danger', 'neutral', 'success', 'warning'])

/**
 * Names the dot when `label` is set; otherwise hides it from assistive technology. An author
 * `aria-label` or `aria-labelledby` without `label` is kept and leaves the dot exposed.
 * `data-tone` mirrors the resolved tone, `current` when the tone is missing or unknown.
 */
export class LumenStatusDotElement extends LumenElement {
  static override config: LumenElementConfig = lumenStatusDotElementConfig
  /** The name this element applied, so an author name is never overwritten or removed. */
  #appliedLabel: string | undefined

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

  /** Drops the name this element applied, leaving any author name in place. */
  private releaseAppliedLabel() {
    if (this.#appliedLabel === undefined) return

    if (this.getAttribute('aria-label') === this.#appliedLabel) {
      this.removeAttribute('aria-label')

      if (this.getAttribute('role') === 'img') this.removeAttribute('role')
    }

    this.#appliedLabel = undefined
  }

  private syncSemantics() {
    const tone = this.getAttribute('tone') ?? ''

    this.dataset.tone = statusDotTones.has(tone) ? tone : 'current'

    const label = readLumenTextAttribute(this, 'label')

    if (label) {
      this.setAttribute('role', 'img')

      this.setAttribute('aria-label', label)

      this.removeAttribute('aria-hidden')

      this.#appliedLabel = label

      return
    }

    this.releaseAppliedLabel()

    if (this.hasAttribute('aria-label') || this.hasAttribute('aria-labelledby')) {
      this.removeAttribute('aria-hidden')

      if (!this.hasAttribute('role')) this.setAttribute('role', 'img')

      return
    }

    if (this.getAttribute('role') === 'img') this.removeAttribute('role')

    this.setAttribute('aria-hidden', 'true')
  }
}

export const defineLumenStatusDot = (
  registry?: LumenCustomElementRegistry
): void => {
  defineLumenElement(lumenStatusDotElementConfig, LumenStatusDotElement, registry)
}
