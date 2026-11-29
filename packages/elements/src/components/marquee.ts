import { formatLumenMarqueeDuration, lumenMarqueeClassNames } from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

export const lumenMarqueeElementConfig = {
  baseClassName: 'ui-marquee',
  defaults: { 'data-slot': 'marquee' },
  observedAttributes: [
    'controls', 'decorative', 'direction', 'duration', 'fade', 'gap', 'label', 'pause-label', 'pause-on-hover', 'speed'
  ],
  tagName: 'lumen-marquee'
} as const satisfies LumenElementConfig

const enabled = (value: string | null, fallback: boolean): boolean => value === null ? fallback : value !== 'false'

/**
 * Reads its direct element children once at first connection: `<li>` children are kept, other
 * children are wrapped in a list item. A hidden, inert clone provides the seamless loop.
 */
export class LumenMarqueeElement extends LumenElement {
  static override config = lumenMarqueeElementConfig

  private list: HTMLUListElement | undefined
  private clone: HTMLUListElement | undefined
  private control: HTMLLabelElement | undefined
  private controlText: HTMLSpanElement | undefined
  private toggle: HTMLInputElement | undefined
  private modifierClasses: string[] = []
  private ownsHiddenState = false

  /** Whether the built-in pause toggle is checked. */
  get paused(): boolean {
    return this.toggle?.checked ?? this.hasAttribute('paused')
  }

  set paused(value: boolean) {
    if (this.toggle) this.toggle.checked = value
    else this.toggleAttribute('paused', value)
  }

  override connectedCallback(): void {
    super.connectedCallback()

    this.connect()

    queueMicrotask(() => {
      if (this.isConnected && !this.list) this.connect()
    })
  }

  override attributeChangedCallback(name: string): void {
    super.attributeChangedCallback()

    if (name === 'controls' || name === 'decorative' || name === 'pause-label') this.syncControl()

    this.update()
  }

  private connect(): void {
    if (!this.list) this.createContent()

    this.syncControl()

    this.update()
  }

  private createContent(): void {
    const sources = [...this.children]

    if (!sources.length) return

    const document = this.ownerDocument
    const viewport = document.createElement('div')
    const list = document.createElement('ul')

    viewport.className = 'ui-marquee__viewport'

    viewport.dataset.slot = 'marquee-viewport'

    list.className = 'ui-marquee__track'

    list.dataset.slot = 'marquee-track'

    list.setAttribute('role', 'list')

    for (const source of sources) {
      if (source instanceof HTMLLIElement) {
        list.append(source)

        continue
      }

      const item = document.createElement('li')

      item.className = 'ui-marquee__item'

      item.dataset.slot = 'marquee-item'

      item.append(source)

      list.append(item)
    }

    const clone = list.cloneNode(true)

    if (!(clone instanceof HTMLUListElement)) return

    for (const element of clone.querySelectorAll('[id]')) element.removeAttribute('id')

    clone.setAttribute('aria-hidden', 'true')

    clone.toggleAttribute('inert', true)

    clone.dataset.marqueeClone = ''

    viewport.append(list, clone)

    this.replaceChildren(viewport)

    const control = document.createElement('label')
    const toggle = document.createElement('input')
    const controlText = document.createElement('span')

    control.className = 'ui-marquee__control'

    control.dataset.slot = 'marquee-control'

    toggle.className = 'ui-marquee__toggle'

    toggle.dataset.slot = 'marquee-toggle'

    toggle.type = 'checkbox'

    toggle.checked = this.hasAttribute('paused')

    control.append(toggle, controlText)

    this.list = list

    this.clone = clone

    this.control = control

    this.controlText = controlText

    this.toggle = toggle
  }

  private get decorative(): boolean {
    return enabled(this.getAttribute('decorative'), false)
  }

  private syncControl(): void {
    if (!this.control || !this.controlText) return

    this.controlText.textContent = this.getAttribute('pause-label') || 'Pause motion'

    const show = enabled(this.getAttribute('controls'), true) && !this.decorative

    if (show && !this.control.isConnected) this.append(this.control)
    else if (!show) this.control.remove()
  }

  private update(): void {
    for (const className of this.modifierClasses) this.classList.remove(className)

    this.modifierClasses = lumenMarqueeClassNames({
      direction: this.getAttribute('direction'),
      fade: enabled(this.getAttribute('fade'), false),
      gap: this.getAttribute('gap'),
      pauseOnHover: enabled(this.getAttribute('pause-on-hover'), true)
    }).filter(className => className !== 'ui-marquee')

    this.classList.add(...this.modifierClasses)

    this.style.setProperty('--ui-marquee-duration', formatLumenMarqueeDuration(this.getAttribute('speed'), this.getAttribute('duration')))

    const decorative = this.decorative

    if (decorative) {
      this.setAttribute('aria-hidden', 'true')

      this.toggleAttribute('inert', true)

      this.ownsHiddenState = true
    } else if (this.ownsHiddenState) {
      this.removeAttribute('aria-hidden')

      this.removeAttribute('inert')

      this.ownsHiddenState = false
    }

    if (!this.list || !this.clone) return

    const label = this.getAttribute('label')

    if (label && !decorative) this.list.setAttribute('aria-label', label)
    else this.list.removeAttribute('aria-label')
  }
}

export const defineLumenMarquee = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenMarqueeElementConfig, LumenMarqueeElement, registry)
}
