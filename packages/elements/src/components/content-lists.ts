import { resolveLumenStepsCounterOffset } from '@santi020k/lumen-core'

import {
  createLumenElementClass,
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenStepsElementConfig = {
  attributeClasses: {
    layout: {
      list: 'ui-steps--list',
      rail: 'ui-steps--rail'
    }
  },
  baseClassName: 'ui-steps',
  defaults: { 'data-slot': 'steps', layout: 'list' },
  observedAttributes: ['layout', 'start'],
  role: 'list',
  tagName: 'lumen-steps'
} as const satisfies LumenElementConfig

const decorateStep = (item: HTMLLIElement): void => {
  item.classList.add('ui-steps__item')

  item.dataset.slot = 'steps-item'

  if (!item.querySelector(':scope > [data-slot="steps-marker"]')) {
    const marker = item.ownerDocument.createElement('span')

    marker.className = 'ui-steps__marker'

    marker.dataset.slot = 'steps-marker'

    marker.setAttribute('aria-hidden', 'true')

    item.prepend(marker)
  }

  if (item.querySelector(':scope > [data-slot="steps-content"]')) return

  const content = item.ownerDocument.createElement('div')

  content.className = 'ui-steps__content'

  content.dataset.slot = 'steps-content'

  for (const node of [...item.childNodes]) {
    if (!(node instanceof HTMLElement && node.dataset.slot === 'steps-marker')) content.append(node)
  }

  item.append(content)
}

/**
 * Numbered documentation steps. Author native `<li>` children; each one gets a
 * `steps-marker` (an empty marker shows the step number) and a `steps-content`
 * wrapper for `steps-title` and `steps-body` when they are missing. The
 * `start` attribute sets the first number shown.
 */
export class LumenStepsElement extends LumenElement {
  static override config: LumenElementConfig = lumenStepsElementConfig
  #observer: MutationObserver | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#syncStart()

    this.#decorate()

    this.#observer?.disconnect()

    this.#observer = new MutationObserver(() => {
      this.#decorate()
    })

    this.#observer.observe(this, { childList: true })
  }

  override disconnectedCallback(): void {
    this.#observer?.disconnect()

    this.#observer = undefined
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (name === 'start') this.#syncStart()
  }

  #syncStart(): void {
    const offset = resolveLumenStepsCounterOffset(this.getAttribute('start') ?? undefined)

    if (offset === undefined) this.style.removeProperty('--ui-steps-offset')
    else this.style.setProperty('--ui-steps-offset', String(offset))
  }

  #decorate(): void {
    for (const child of this.children) {
      if (child instanceof HTMLLIElement) decorateStep(child)
    }
  }
}

/**
 * Responsive feature list. Author `<li data-slot="feature-grid-item">` children
 * holding an optional `feature-grid-icon` or `feature-grid-index`, an h1-h6
 * `feature-grid-title`, `feature-grid-description`, and `feature-grid-body`.
 */
export const lumenFeatureGridElementConfig = {
  attributeClasses: {
    columns: {
      2: 'ui-feature-grid--columns-2',
      3: 'ui-feature-grid--columns-3',
      4: 'ui-feature-grid--columns-4'
    },
    variant: {
      card: 'ui-feature-grid--card',
      plain: 'ui-feature-grid--plain'
    }
  },
  baseClassName: 'ui-feature-grid',
  defaults: { columns: '3', 'data-slot': 'feature-grid', variant: 'plain' },
  role: 'list',
  tagName: 'lumen-feature-grid'
} as const satisfies LumenElementConfig

export const LumenFeatureGridElement = createLumenElementClass(lumenFeatureGridElementConfig)

export const defineLumenSteps = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenStepsElementConfig, LumenStepsElement, registry)
}

export const defineLumenFeatureGrid = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenFeatureGridElementConfig, LumenFeatureGridElement, registry)
}
