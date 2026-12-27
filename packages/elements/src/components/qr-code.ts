import type { LumenQRCodeResult } from '@santi020k/lumen-core/qr-code'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { reportLumenError } from '../report-error.js'

/**
 * Encodes `value` as a QR code in the browser. Children are the fallback: they show in the frame when
 * the value is too long, and stay where they are without a `value` or `src`.
 */
export const lumenQRCodeElementConfig = {
  baseClassName: 'ui-qr-code',
  defaults: { 'data-ui-qr-code': '', role: 'figure' },
  observedAttributes: [
    'background',
    'caption',
    'color',
    'corner-color',
    'corners',
    'correction',
    'error-label',
    'gradient',
    'gradient-color',
    'label',
    'logo',
    'logo-size',
    'quiet-zone',
    'shape',
    'show-value',
    'size',
    'src',
    'value'
  ],
  tagName: 'lumen-qr-code'
} as const satisfies LumenElementConfig

type LumenQRCodeAttribute = (typeof lumenQRCodeElementConfig.observedAttributes)[number]

export class LumenQRCodeElement extends LumenElement {
  static override config = lumenQRCodeElementConfig
  #caption: HTMLElement | undefined
  #fallback: Node[] = []
  #frame: HTMLElement | undefined
  /** Counts renders, so a slow engine download can't draw over a newer value. */
  #revision = 0

  override connectedCallback(): void {
    super.connectedCallback()

    void this.#render()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value) void this.#render()
  }

  #text(name: LumenQRCodeAttribute): string | undefined {
    return this.getAttribute(name) || undefined
  }

  #number(name: LumenQRCodeAttribute, fallback: number): number {
    const value = Number(this.#text(name) ?? fallback)

    return Number.isFinite(value) ? value : fallback
  }

  async #render(): Promise<void> {
    this.#revision += 1

    const revision = this.#revision
    const value = this.#text('value')
    const src = this.#text('src')

    if (!value && !src) {
      this.#reset()

      return
    }

    const frame = this.#ensureFrame()

    this.style.setProperty('--ui-qr-code-size', `${this.#number('size', 160)}px`)

    this.#renderCaption(value)

    if (src || !value) {
      this.style.removeProperty('--ui-qr-code-background')

      frame.replaceChildren(this.#image(src ?? '', value))

      return
    }

    const result = await this.#encode(value)

    if (revision === this.#revision) this.#renderResult(frame, value, result)
  }

  async #encode(value: string): Promise<LumenQRCodeResult | undefined> {
    try {
      const engine = await import('@santi020k/lumen-core/qr-code')

      const named = <T extends string>(options: readonly T[], name: LumenQRCodeAttribute): T | undefined =>
        options.find(option => option === this.getAttribute(name))

      return engine.createLumenQRCode(value, {
        background: this.#text('background'),
        color: this.#text('color'),
        cornerColor: this.#text('corner-color'),
        corners: named(engine.lumenQRCodeCorners, 'corners'),
        correction: named(engine.lumenQRCodeCorrections, 'correction'),
        gradient: named(engine.lumenQRCodeGradients, 'gradient'),
        gradientColor: this.#text('gradient-color'),
        logo: this.#text('logo'),
        logoSize: this.#number('logo-size', 0.2),
        quietZone: this.#number('quiet-zone', 1),
        shape: named(engine.lumenQRCodeShapes, 'shape')
      })
    } catch (error) {
      reportLumenError(error, this.ownerDocument)

      return undefined
    }
  }

  #renderResult(frame: HTMLElement, value: string, result: LumenQRCodeResult | undefined): void {
    if (result?.status !== 'ready') {
      this.style.removeProperty('--ui-qr-code-background')

      frame.replaceChildren(...(this.#fallback.length > 0 ? this.#fallback : [this.#error()]))

      return
    }

    if (this.#text('background')) this.style.setProperty('--ui-qr-code-background', result.background)
    else this.style.removeProperty('--ui-qr-code-background')

    frame.replaceChildren(this.#image(result.src, value))

    const logo = this.#text('logo')

    if (logo && result.logoWidth) {
      const image = this.ownerDocument.createElement('img')

      image.alt = ''

      image.className = 'ui-qr-code__logo'

      image.src = logo

      image.style.width = `${result.logoWidth}%`

      frame.append(image)
    }
  }

  #image(src: string, value: string | undefined): HTMLImageElement {
    const image = this.ownerDocument.createElement('img')
    const size = this.#number('size', 160)

    image.alt = this.#text('label') ?? (value ? `QR code for ${value}` : 'QR code')

    image.className = 'ui-qr-code__image'

    image.height = size

    image.width = size

    image.src = src

    return image
  }

  #error(): HTMLElement {
    const error = this.ownerDocument.createElement('span')

    error.className = 'ui-qr-code__error'

    error.textContent = this.#text('error-label') ?? 'Unable to generate QR code'

    return error
  }

  #renderCaption(value: string | undefined): void {
    const text = this.#text('caption') ?? (this.getAttribute('show-value') === 'false' ? undefined : value)

    if (!text) {
      this.#caption?.remove()

      this.#caption = undefined

      return
    }

    if (!this.#caption) {
      this.#caption = this.ownerDocument.createElement('span')

      this.#caption.className = 'ui-qr-code__value'

      this.append(this.#caption)
    }

    this.#caption.textContent = text
  }

  #ensureFrame(): HTMLElement {
    if (this.#frame) return this.#frame

    const frame = this.ownerDocument.createElement('div')

    // A cloned element carries the parts this one drew, and those aren't a fallback.
    const drawn = new Set<Node>(this.querySelectorAll(':scope > .ui-qr-code__frame, :scope > .ui-qr-code__value'))

    // Authored elements stay even without text, such as an `img`; blank text and comments don't.
    this.#fallback = [...this.childNodes].filter(node => {
      if (drawn.has(node)) return false
      if (node.nodeType === node.ELEMENT_NODE) return true

      return node.nodeType === node.TEXT_NODE && Boolean(node.textContent?.trim())
    })

    frame.className = 'ui-qr-code__frame'

    this.replaceChildren(frame)

    this.#frame = frame

    return frame
  }

  /** Puts the authored children back once nothing is left to encode. */
  #reset(): void {
    if (!this.#frame) return

    this.replaceChildren(...this.#fallback)

    this.style.removeProperty('--ui-qr-code-background')

    this.style.removeProperty('--ui-qr-code-size')

    this.#caption = undefined

    this.#frame = undefined
  }
}
