import {
  createLumenTimerController,
  type LumenTimerController,
  type LumenTimerOptions,
  type LumenTimerState,
  resolveLumenTimerAnnounce,
  resolveLumenTimerFormat,
  resolveLumenTimerMode
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenTimerElementConfig = {
  baseClassName: 'ui-timer',
  defaults: { 'aria-live': 'off', 'data-slot': 'timer', 'data-ui-timer': '' },
  observedAttributes: ['announce', 'complete-label', 'format', 'from', 'locale', 'mode', 'to', 'units'],
  role: 'timer',
  tagName: 'lumen-timer'
} as const satisfies LumenElementConfig

/**
 * Live countdown (`to`) or elapsed time (`from`). Renders a `<time datetime>` with an ISO 8601
 * duration and dispatches `ui:timer-complete` once when a running countdown reaches zero.
 */
export class LumenTimerElement extends LumenElement {
  static override config: LumenElementConfig = lumenTimerElementConfig
  private controller: LumenTimerController | undefined

  /** `running`, `complete`, or `invalid`; mirrors `data-state`. */
  get state(): LumenTimerState {
    return this.controller?.snapshot.state ?? 'invalid'
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.ensureParts()

    this.controller ??= createLumenTimerController(this, this.readOptions())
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

  private readOptions(): LumenTimerOptions {
    return {
      announce: resolveLumenTimerAnnounce(this.getAttribute('announce')),
      completeLabel: this.getAttribute('complete-label') ?? undefined,
      format: resolveLumenTimerFormat(this.getAttribute('format')),
      from: this.getAttribute('from') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      mode: resolveLumenTimerMode(this.getAttribute('mode')),
      to: this.getAttribute('to') ?? undefined,
      units: this.getAttribute('units') ?? undefined
    }
  }

  /** Replaces any authored fallback text with the shared value and live-region parts. */
  private ensureParts(): void {
    const owns = (selector: string): boolean => Array.from(this.children).some(child => child.matches(selector))

    if (owns('[data-slot="timer-value"]') && owns('[data-slot="timer-announcer"]')) return

    const value = this.ownerDocument.createElement('time')
    const announcer = this.ownerDocument.createElement('span')

    value.className = 'ui-timer__value'

    value.dataset.slot = 'timer-value'

    announcer.className = 'ui-sr-only'

    announcer.dataset.slot = 'timer-announcer'

    announcer.setAttribute('aria-live', 'polite')

    announcer.setAttribute('aria-atomic', 'true')

    this.replaceChildren(value, announcer)
  }
}

export const defineLumenTimer = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenTimerElementConfig, LumenTimerElement, registry)
}
