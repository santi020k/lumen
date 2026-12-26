import {
  createLumenDotStatusModel,
  normalizeLumenDotCount,
  normalizeLumenDotDensity,
  normalizeLumenDotStatus,
  normalizeLumenDotStatusPattern,
  normalizeLumenDotStatusSize,
  normalizeLumenDotStatusTone,
  normalizeLumenDotSurfaceStatus,
  normalizeLumenDotTone
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export type LumenDotBinder =
  | 'bindLumenDotChart'
  | 'bindLumenDotField'
  | 'bindLumenDotFlow'
  | 'bindLumenDotGlobe'
  | 'bindLumenDotImage'
  | 'bindLumenDotProgress'
  | 'bindLumenDotShape'
  | 'bindLumenDotSurface'
  | 'bindLumenDotWave'
  | 'bindLumenWorldMapDots'

/**
 * Loads the canvas code once a dot element connects and runs it. Without that code the lattice, the
 * text or the finished content is still there. Returns a stop function.
 */
export const startLumenDots = (root: HTMLElement, binder: LumenDotBinder): (() => void) => {
  let active = true
  let cleanup: (() => void) | undefined

  const start = async (): Promise<void> => {
    try {
      const dots = await import('@santi020k/lumen-core/dots')

      if (active) cleanup = dots[binder](root)
    } catch {
      // The fallback in the page is complete, so there is nothing to undo.
    }
  }

  void start()

  return () => {
    active = false

    cleanup?.()
  }
}

export const setDotData = (root: HTMLElement, name: string, value: string | undefined): void => {
  setAttributeIfChanged(root, `data-${name}`, value ?? null)
}

export const isDotOptionOn = (root: HTMLElement, name: string): boolean => root.getAttribute(name) !== 'false'

const createSpan = (root: HTMLElement, className: string, slot: string): HTMLSpanElement => {
  const element = root.ownerDocument.createElement('span')

  element.className = className

  element.dataset.slot = slot

  return element
}

export abstract class LumenDotElement extends LumenElement {
  #stop: (() => void) | undefined

  protected abstract readonly binder: LumenDotBinder

  /** Writes the markup the canvas code and the styles read. */
  protected abstract render(): void

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()

    this.#stop?.()

    this.#stop = startLumenDots(this, this.binder)
  }

  override disconnectedCallback(): void {
    this.#stop?.()

    this.#stop = undefined

    super.disconnectedCallback()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }
}

export const lumenDotFieldElementConfig = {
  baseClassName: 'ui-dot-field',
  defaults: { 'data-slot': 'dot-field' },
  observedAttributes: ['backdrop', 'calm', 'density', 'interactive', 'tone'],
  tagName: 'lumen-dot-field'
} as const satisfies LumenElementConfig

/** `<lumen-dot-field backdrop>` draws a lattice of dots behind its parent's content or its own. */
export class LumenDotFieldElement extends LumenDotElement {
  static override config = lumenDotFieldElementConfig

  protected readonly binder = 'bindLumenDotField'

  protected override render(): void {
    if (!this.querySelector(':scope > .ui-dot-field__dots')) {
      const dots = createSpan(this, 'ui-dot-field__dots', 'dot-field-dots')

      dots.setAttribute('aria-hidden', 'true')

      this.prepend(dots)
    }

    setDotData(this, 'backdrop', this.hasAttribute('backdrop') && isDotOptionOn(this, 'backdrop') ? '' : undefined)

    setDotData(this, 'calm', String(isDotOptionOn(this, 'calm')))

    setDotData(this, 'density', normalizeLumenDotDensity(this.getAttribute('density')))

    setDotData(this, 'interactive', String(isDotOptionOn(this, 'interactive')))

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))
  }
}

export const lumenDotSurfaceElementConfig = {
  baseClassName: 'ui-dot-surface',
  defaults: { 'data-slot': 'dot-surface' },
  observedAttributes: ['label', 'status', 'tone'],
  tagName: 'lumen-dot-surface'
} as const satisfies LumenElementConfig

/** `<lumen-dot-surface status="pending">` scatters into dots and settles into its content when ready. */
export class LumenDotSurfaceElement extends LumenDotElement {
  static override config = lumenDotSurfaceElementConfig

  protected readonly binder = 'bindLumenDotSurface'

  #content: HTMLElement | undefined
  #observer: MutationObserver | undefined
  #status: HTMLSpanElement | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    // The parser and client renderers can add authored children after the host connects.
    this.#observer ??= new MutationObserver(() => {
      this.#collect()
    })

    this.#observer.observe(this, { childList: true })
  }

  override disconnectedCallback(): void {
    this.#observer?.disconnect()

    super.disconnectedCallback()
  }

  protected override render(): void {
    this.#collect()

    setDotData(this, 'status', normalizeLumenDotSurfaceStatus(this.getAttribute('status')))

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))

    const label = this.getAttribute('label') ?? ''

    if (this.#status && this.#status.textContent !== label) this.#status.textContent = label
  }

  /** Moves authored children into the content part, which waits for the dots. */
  #collect(): void {
    const find = (slot: string): HTMLElement | null => this.querySelector<HTMLElement>(`:scope > [data-slot="${slot}"]`)

    if (!this.#content) {
      this.#content = find('dot-surface-content') ?? this.ownerDocument.createElement('div')

      this.#content.className = 'ui-dot-surface__content'

      this.#content.dataset.slot = 'dot-surface-content'
    }

    if (!this.#status) {
      this.#status = find('dot-surface-status') ?? createSpan(this, 'ui-sr-only', 'dot-surface-status')

      this.#status.setAttribute('role', 'status')
    }

    const content = this.#content
    const status = this.#status
    const authored = [...this.childNodes].filter(
      node => node !== content && node !== status && !(node instanceof HTMLCanvasElement)
    )

    if (authored.length > 0) content.append(...authored)

    if (content.parentNode !== this) this.prepend(content)

    if (status.parentNode !== this) content.after(status)
  }
}

export const lumenDotShapeElementConfig = {
  baseClassName: 'ui-dot-shape',
  defaults: { 'data-slot': 'dot-shape' },
  observedAttributes: ['count', 'interactive', 'label', 'text', 'tone'],
  tagName: 'lumen-dot-shape'
} as const satisfies LumenElementConfig

/** `<lumen-dot-shape text="100">` draws text in dots; without `text` it draws the `<svg>` inside it. */
export class LumenDotShapeElement extends LumenDotElement {
  static override config = lumenDotShapeElementConfig

  protected readonly binder = 'bindLumenDotShape'

  protected override render(): void {
    const label = this.getAttribute('label')
    const text = this.getAttribute('text')

    setDotData(this, 'count', normalizeLumenDotCount(this.getAttribute('count'))?.toString())

    setDotData(this, 'interactive', isDotOptionOn(this, 'interactive') ? '' : undefined)

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone')))

    if (label !== null) {
      this.setAttribute('role', 'img')

      this.setAttribute('aria-label', label)
    }

    const current = this.querySelector<HTMLElement>(':scope > .ui-dot-shape__text')

    if (text === null) {
      current?.remove()

      return
    }

    const line = current ?? createSpan(this, 'ui-dot-shape__text', 'dot-shape-text')

    if (line.textContent !== text) line.textContent = text

    if (!current) this.prepend(line)
  }
}

export const lumenDotStatusElementConfig = {
  baseClassName: 'ui-dot-status',
  defaults: { 'data-slot': 'dot-status' },
  observedAttributes: ['label', 'pattern', 'size', 'status', 'tone'],
  tagName: 'lumen-dot-status'
} as const satisfies LumenElementConfig

const svgNamespace = 'http://www.w3.org/2000/svg'

/** `<lumen-dot-status status="success">` is a loader whose dots become the check or the cross. */
export class LumenDotStatusElement extends LumenElement {
  static override config = lumenDotStatusElementConfig

  #drawn = ''

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.#render()
  }

  #render(): void {
    const pattern = normalizeLumenDotStatusPattern(this.getAttribute('pattern'))
    const size = normalizeLumenDotStatusSize(this.getAttribute('size'))

    setDotData(this, 'pattern', pattern)

    setDotData(this, 'size', size)

    setDotData(this, 'status', normalizeLumenDotStatus(this.getAttribute('status')))

    setDotData(this, 'tone', normalizeLumenDotStatusTone(this.getAttribute('tone')))

    // The same paths stay in place when only the status changes, so the dots move into the mark.
    if (this.#drawn !== `${pattern}-${size}`) {
      this.querySelector(':scope > svg')?.remove()

      this.prepend(this.#draw(pattern, size))

      this.#drawn = `${pattern}-${size}`
    }

    this.#announce(this.getAttribute('label'))
  }

  #draw(pattern: string, size: string): SVGSVGElement {
    const { grid, groups, steps } = createLumenDotStatusModel({ pattern, size })
    const svg = this.ownerDocument.createElementNS(svgNamespace, 'svg')

    svg.setAttribute('aria-hidden', 'true')

    svg.setAttribute('focusable', 'false')

    svg.setAttribute('viewBox', `0 0 ${grid} ${grid}`)

    svg.style.setProperty('--ui-dot-steps', String(steps))

    for (const group of groups) {
      const path = this.ownerDocument.createElementNS(svgNamespace, 'path')

      path.setAttribute('d', group.d)

      path.toggleAttribute('data-error', group.error)

      path.toggleAttribute('data-rest', group.step < 0)

      path.toggleAttribute('data-success', group.success)

      path.style.setProperty('--ui-dot-step', String(group.step))

      svg.append(path)
    }

    return svg
  }

  #announce(label: string | null): void {
    const current = this.querySelector<HTMLElement>(':scope > [role="status"]')

    if (label === null) {
      current?.remove()

      return
    }

    const text = current ?? this.ownerDocument.createElement('span')

    text.className = 'ui-sr-only'

    text.setAttribute('role', 'status')

    if (!current) this.append(text)

    if (text.textContent !== label) text.textContent = label
  }
}
