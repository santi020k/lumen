import {
  createLumenCharacterCountController,
  type LumenCharacterCountController,
  type LumenCharacterCountControllerOptions,
  type LumenCharacterCountSnapshot
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenCharacterCountElementConfig = {
  baseClassName: 'ui-character-count',
  defaults: { 'data-slot': 'character-count', 'data-ui-character-count': '' },
  observedAttributes: ['announce-at', 'for', 'locale', 'max', 'over-label', 'remaining-label'],
  tagName: 'lumen-character-count'
} as const satisfies LumenElementConfig

/**
 * Characters left for the input or textarea named by `for` (or the control of the enclosing Field).
 * Links itself through `aria-describedby`, announces only at thresholds, and never truncates input.
 */
export class LumenCharacterCountElement extends LumenElement {
  static override config: LumenElementConfig = lumenCharacterCountElementConfig
  private controller: LumenCharacterCountController | undefined

  /** The current count, remaining characters, and `within`, `near`, or `over` state. */
  get snapshot(): LumenCharacterCountSnapshot | undefined {
    return this.controller?.snapshot
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.ensureParts()

    this.controller ??= createLumenCharacterCountController(this, this.readOptions())
  }

  override disconnectedCallback(): void {
    this.controller?.destroy()

    this.controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue !== value) this.controller?.update(this.readOptions())
  }

  /** Recounts after the control's value changes programmatically, which fires no input event. */
  refresh(): void {
    this.controller?.refresh()
  }

  private readOptions(): LumenCharacterCountControllerOptions {
    return {
      announceAt: this.getAttribute('announce-at'),
      controlId: this.getAttribute('for'),
      locale: this.getAttribute('locale'),
      max: this.getAttribute('max'),
      overLabel: this.getAttribute('over-label'),
      remainingLabel: this.getAttribute('remaining-label')
    }
  }

  /** Replaces any authored fallback text with the shared value and live-region parts. */
  private ensureParts(): void {
    const owns = (selector: string): boolean => Array.from(this.children).some(child => child.matches(selector))

    if (owns('[data-slot="character-count-value"]') && owns('[data-slot="character-count-announcer"]')) return

    const value = this.ownerDocument.createElement('span')
    const announcer = this.ownerDocument.createElement('span')

    value.className = 'ui-character-count__value'

    value.dataset.slot = 'character-count-value'

    announcer.className = 'ui-sr-only'

    announcer.dataset.slot = 'character-count-announcer'

    announcer.setAttribute('aria-live', 'polite')

    announcer.setAttribute('aria-atomic', 'true')

    this.replaceChildren(value, announcer)
  }
}

export const defineLumenCharacterCount = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenCharacterCountElementConfig, LumenCharacterCountElement, registry)
}
