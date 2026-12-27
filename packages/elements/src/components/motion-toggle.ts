import {
  commitLumenMotionPause,
  isLumenMotionPaused,
  observeLumenMotionPause,
  renderLumenIconDataSvg,
  restoreLumenMotionPause
} from '@santi020k/lumen-core'
import { Pause, Play } from '@santi020k/lumen-core/component-icons'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export const lumenMotionToggleElementConfig = {
  baseClassName: 'ui-motion-toggle',
  defaults: { 'data-slot': 'motion-toggle', role: 'button', tabindex: '0' },
  observedAttributes: ['label', 'storage-key'],
  tagName: 'lumen-motion-toggle'
} as const satisfies LumenElementConfig

/** `<lumen-motion-toggle>` pauses every Lumen animation on the page and remembers the choice. */
export class LumenMotionToggleElement extends LumenElement {
  static override config = lumenMotionToggleElementConfig

  #abort: AbortController | undefined
  #stopObserving: (() => void) | undefined

  get #root(): HTMLElement {
    return this.ownerDocument.documentElement
  }

  get #storageKey(): string | undefined {
    return this.getAttribute('storage-key') ?? undefined
  }

  override connectedCallback(): void {
    super.connectedCallback()

    if (!this.hasChildNodes()) this.#drawIcons()

    restoreLumenMotionPause(this.#root, { storageKey: this.#storageKey })

    this.#sync()

    this.#stopObserving?.()

    // The root is the source of truth, so toggles from every adapter agree.
    this.#stopObserving = observeLumenMotionPause(this.#root, this.#sync)

    this.#abort?.abort()

    this.#abort = new AbortController()

    const { signal } = this.#abort

    this.addEventListener('click', this.#toggle, { signal })

    this.addEventListener(
      'keydown',
      event => {
        if (event.key !== 'Enter' && event.key !== ' ') return

        event.preventDefault()

        if (!event.repeat) this.click()
      },
      { signal }
    )
  }

  override disconnectedCallback(): void {
    this.#abort?.abort()

    this.#stopObserving?.()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.#sync()
  }

  #drawIcons(): void {
    for (const [name, artwork] of [
      ['pause', Pause],
      ['play', Play]
    ] as const) {
      const icon = this.ownerDocument.createElement('span')

      icon.className = `ui-icon ui-motion-toggle__${name}`

      icon.dataset.slot = `motion-toggle-${name}`

      icon.setAttribute('aria-hidden', 'true')

      icon.innerHTML = renderLumenIconDataSvg(artwork)

      this.append(icon)
    }
  }

  readonly #sync = (): void => {
    if (!this.hasAttribute('aria-labelledby'))
      setAttributeIfChanged(this, 'aria-label', this.getAttribute('label') ?? 'Pause motion')

    setAttributeIfChanged(this, 'aria-pressed', String(isLumenMotionPaused(this.#root)))
  }

  readonly #toggle = (event: Event): void => {
    if (event.defaultPrevented) return

    commitLumenMotionPause(this.#root, !isLumenMotionPaused(this.#root), {
      source: this,
      storageKey: this.#storageKey
    })
  }
}
