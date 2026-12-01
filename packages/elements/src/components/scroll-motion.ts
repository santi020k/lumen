import { lumenParallaxStyleProperties, lumenViewProgressRanges, resolveLumenParallax } from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

export const lumenParallaxElementConfig = {
  attributeClasses: {
    clip: { true: 'ui-parallax--clip' }
  },
  baseClassName: 'ui-parallax',
  observedAttributes: ['clip', 'from', 'to', 'zoom'],
  tagName: 'lumen-parallax'
} as const satisfies LumenElementConfig

/**
 * `<lumen-parallax from="-3" to="3" zoom="1.08" clip>` moves its direct children while it
 * crosses the viewport. The motion is a CSS scroll-driven animation; the element only turns
 * its attributes into clamped custom properties.
 */
export class LumenParallaxElement extends LumenElement {
  static override config = lumenParallaxElementConfig

  override connectedCallback(): void {
    super.connectedCallback()

    this.#applyOffsets()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.#applyOffsets()
  }

  #applyOffsets(): void {
    const model = resolveLumenParallax({
      from: this.getAttribute('from'),
      to: this.getAttribute('to'),
      zoom: this.getAttribute('zoom')
    })

    const properties: Record<string, string> = lumenParallaxStyleProperties(model)

    for (const name of ['--ui-parallax-from', '--ui-parallax-to', '--ui-parallax-zoom']) {
      const value = properties[name]

      if (value === undefined) this.style.removeProperty(name)
      else this.style.setProperty(name, value)
    }
  }
}

export const lumenViewProgressElementConfig = {
  attributeClasses: {
    range: Object.fromEntries(lumenViewProgressRanges.map(range => [range, `ui-view-progress--${range}`]))
  },
  baseClassName: 'ui-view-progress',
  defaults: { range: 'cover' },
  observedAttributes: ['range'],
  tagName: 'lumen-view-progress'
} as const satisfies LumenElementConfig

/**
 * `<lumen-view-progress range="entry">` scrubs the registered `--ui-view-progress` number
 * from 0 to 1 on itself while it crosses the viewport. CSS only; an unknown range maps to no
 * modifier class, so the root keeps the default cover pass.
 */
export class LumenViewProgressElement extends LumenElement {
  static override config = lumenViewProgressElementConfig
}
