import { connectLumenBanner } from '@santi020k/lumen-core'
import { LumenElement, type LumenElementConfig } from '../element-base.js'

export const lumenBannerElementConfig = {
  baseClassName: 'ui-banner',
  defaults: { 'data-slot': 'banner' },
  role: 'complementary',
  observedAttributes: ['sticky'],
  tagName: 'lumen-banner'
} as const satisfies LumenElementConfig

export class LumenBannerElement extends LumenElement {
  static override config: LumenElementConfig = lumenBannerElementConfig
  private release: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.updateSticky()
  }
  override attributeChangedCallback() {
    super.attributeChangedCallback()
    if (this.isConnected) this.updateSticky()
  }
  override disconnectedCallback() {
    this.release?.()
    this.release = undefined
    super.disconnectedCallback()
  }
  private updateSticky() {
    const sticky = this.hasAttribute('sticky')
    this.classList.toggle('ui-banner--sticky', sticky)
    if (sticky) this.release ??= connectLumenBanner(this)
    else {
      this.release?.()
      this.release = undefined
    }
  }
}
