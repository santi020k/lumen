import { bindLumenThread } from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export const lumenThreadElementConfig = {
  baseClassName: 'ui-thread',
  defaults: { 'data-slot': 'thread', 'aria-hidden': 'true' },
  observedAttributes: ['from', 'to', 'motion', 'variant'],
  tagName: 'lumen-thread'
} as const satisfies LumenElementConfig

/** Connects live elements by ID. Leave actions and focus on the endpoints. */
export class LumenThreadElement extends LumenElement {
  static override config = lumenThreadElementConfig
  private cleanup: (() => void) | undefined

  override connectedCallback(): void {
    super.connectedCallback()
    this.syncAttributes()
    this.cleanup = bindLumenThread(this)
  }

  override disconnectedCallback(): void {
    this.cleanup?.()
    this.cleanup = undefined
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()
    this.syncAttributes()
  }

  private syncAttributes(): void {
    setAttributeIfChanged(this, 'data-from', this.getAttribute('from'))
    setAttributeIfChanged(this, 'data-to', this.getAttribute('to'))
    setAttributeIfChanged(this, 'data-variant', this.getAttribute('variant') ?? 'solid')
    setAttributeIfChanged(this, 'data-motion', this.getAttribute('motion') ?? 'pulse')
  }
}
