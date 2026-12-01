import {
  createLumenRouteProgressController,
  type LumenRouteProgressController,
  lumenRouteProgressDefaults,
  type LumenRouteProgressStartOptions,
  type LumenRouteProgressState,
  resolveLumenRouteProgressDelay
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenRouteProgressElementConfig = {
  baseClassName: 'ui-route-progress',
  defaults: { 'data-slot': 'route-progress', 'data-ui-route-progress': '' },
  observedAttributes: ['active', 'delay', 'label'],
  tagName: 'lumen-route-progress'
} as const satisfies LumenElementConfig

const isEnabled = (value: string | null): boolean => value !== null && value !== 'false'

/**
 * Thin top loading bar for page transitions. Toggle the `active` attribute, or call `start()` and
 * `done()`, around a navigation. The bar shows after `delay` milliseconds, trickles toward the end,
 * and completes on `done()`. It is a progressbar named by `label` only while visible, and it stays
 * static when the user prefers reduced motion.
 */
export class LumenRouteProgressElement extends LumenElement {
  static override config: LumenElementConfig = lumenRouteProgressElementConfig
  #controller: LumenRouteProgressController | undefined

  /** The current phase: idle, pending (waiting out the delay), loading, or complete. */
  get state(): LumenRouteProgressState {
    return this.#controller?.state ?? 'idle'
  }

  /** Begin a navigation. Pass `{ immediate: true }` to skip the show delay. */
  start(options?: LumenRouteProgressStartOptions): void {
    this.#controller?.start(options)
  }

  /** Complete the bar, or cancel it silently when it has not shown yet. */
  done(): void {
    this.#controller?.done()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    if (!this.querySelector(':scope > [data-slot="route-progress-bar"]')) {
      const bar = this.ownerDocument.createElement('div')

      bar.className = 'ui-route-progress__bar'

      bar.dataset.slot = 'route-progress-bar'

      this.replaceChildren(bar)
    }

    this.#syncLabel()

    this.#connect()
  }

  override disconnectedCallback(): void {
    this.#controller?.destroy()

    this.#controller = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (!this.#controller || previousValue === value) return

    if (name === 'label') this.#syncLabel()
    else if (name === 'delay') this.#connect()
    else if (name === 'active') this.#syncActive()
  }

  /** The controller reads `data-label` whenever it paints, so a new label applies on the next frame. */
  #syncLabel(): void {
    const label = this.getAttribute('label')?.trim() || lumenRouteProgressDefaults.label

    this.dataset.label = label

    if (this.getAttribute('role') === 'progressbar') this.setAttribute('aria-label', label)
  }

  #connect(): void {
    this.#controller?.destroy()

    this.#controller = createLumenRouteProgressController(this, {
      delay: resolveLumenRouteProgressDelay(this.getAttribute('delay'))
    })

    if (isEnabled(this.getAttribute('active'))) this.#controller.start()
  }

  #syncActive(): void {
    if (isEnabled(this.getAttribute('active'))) this.#controller?.start()
    else this.#controller?.done()
  }
}

export const defineLumenRouteProgress = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenRouteProgressElementConfig, LumenRouteProgressElement, registry)
}
