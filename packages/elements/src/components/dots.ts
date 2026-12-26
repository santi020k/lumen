import {
  createLumenDotStatusModel,
  type LumenDotVeilChangeDetail,
  lumenDotVeilChangeEvent,
  normalizeLumenDotCount,
  normalizeLumenDotDensity,
  normalizeLumenDotFieldPattern,
  normalizeLumenDotStatus,
  normalizeLumenDotStatusPattern,
  normalizeLumenDotStatusSize,
  normalizeLumenDotStatusTone,
  normalizeLumenDotSurfaceStatus,
  normalizeLumenDotTone,
  resolveLumenDotVeilLabels
} from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig, setAttributeIfChanged } from '../element-base.js'

export type LumenDotBinder =
  | 'bindLumenDotChart'
  | 'bindLumenDotCursor'
  | 'bindLumenDotEffect'
  | 'bindLumenDotField'
  | 'bindLumenDotFlow'
  | 'bindLumenDotGlobe'
  | 'bindLumenDotImage'
  | 'bindLumenDotProgress'
  | 'bindLumenDotShape'
  | 'bindLumenDotSurface'
  | 'bindLumenDotVeil'
  | 'bindLumenDotWave'
  | 'bindLumenSecretValueDots'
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
  observedAttributes: ['backdrop', 'calm', 'density', 'interactive', 'pattern', 'speed', 'tone'],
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

    setDotData(this, 'speed', this.getAttribute('speed') ?? undefined)

    const pattern = this.getAttribute('pattern')

    setDotData(this, 'pattern', pattern === null ? undefined : normalizeLumenDotFieldPattern(pattern))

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

export const lumenDotVeilElementConfig = {
  baseClassName: 'ui-dot-veil',
  defaults: { 'data-slot': 'dot-veil' },
  observedAttributes: ['hide-label', 'label', 'open', 'show-label', 'tone'],
  tagName: 'lumen-dot-veil'
} as const satisfies LumenElementConfig

let nextDotVeilId = 0

/**
 * `<lumen-dot-veil label="the ending">` covers its content with loose dots until someone presses its
 * button. `open` shows the content and follows the button, which also dispatches `ui:dot-veil-change`.
 * The page still contains the content, so this hides it from view and does not protect it.
 */
export class LumenDotVeilElement extends LumenDotElement {
  static override config = lumenDotVeilElementConfig

  protected readonly binder = 'bindLumenDotVeil'

  #content: HTMLElement | undefined
  #frame: HTMLElement | undefined
  #observer: MutationObserver | undefined
  #toggle: HTMLElement | undefined

  get open(): boolean {
    return this.hasAttribute('open') && isDotOptionOn(this, 'open')
  }

  set open(value: boolean) {
    this.toggleAttribute('open', value)
  }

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

    const { open } = this
    const { hide, show } = resolveLumenDotVeilLabels(this.getAttribute('label') ?? '', {
      hide: this.getAttribute('hide-label'),
      show: this.getAttribute('show-label')
    })
    const label = this.#toggle?.querySelector('[data-slot="dot-veil-toggle-label"]')
    const text = open ? hide : show

    setDotData(this, 'state', open ? 'open' : 'closed')

    setDotData(this, 'tone', normalizeLumenDotTone(this.getAttribute('tone') ?? 'neutral'))

    if (this.#toggle) setAttributeIfChanged(this.#toggle, 'aria-expanded', String(open))

    if (label && label.textContent !== text) label.textContent = text
  }

  readonly #onToggle = (): void => {
    this.open = !this.open

    this.dispatchEvent(
      new CustomEvent<LumenDotVeilChangeDetail>(lumenDotVeilChangeEvent, {
        bubbles: true,
        composed: true,
        detail: { open: this.open }
      })
    )
  }

  #createToggle(contentId: string): HTMLElement {
    const toggle = this.ownerDocument.createElement('button')

    toggle.type = 'button'

    toggle.className = 'ui-button ui-button--outline ui-button--sm ui-dot-veil__toggle'

    toggle.dataset.slot = 'button'

    toggle.setAttribute('aria-controls', contentId)

    toggle.append(createSpan(this, '', 'dot-veil-toggle-label'))

    return toggle
  }

  /** Moves authored children into the content part, which the dots cover. */
  #collect(): void {
    if (!this.#frame || !this.#content || !this.#toggle) {
      const div = (slot: string, className: string): HTMLElement => {
        const part = this.querySelector<HTMLElement>(`:scope [data-slot="${slot}"]`)
        const element = part?.closest('lumen-dot-veil') === this ? part : this.ownerDocument.createElement('div')

        element.dataset.slot = slot

        element.className = className

        return element
      }

      const frame = div('dot-veil-frame', 'ui-dot-veil__frame')
      const content = div('dot-veil-content', 'ui-dot-veil__content')

      if (!content.id) {
        nextDotVeilId += 1

        content.id = `${this.id || `lumen-dot-veil-${nextDotVeilId}`}-content`
      }

      if (content.parentNode !== frame) frame.prepend(content)

      const toggle = this.querySelector<HTMLElement>(':scope > .ui-dot-veil__toggle') ?? this.#createToggle(content.id)

      toggle.addEventListener('click', this.#onToggle)

      this.#content = content

      this.#frame = frame

      this.#toggle = toggle
    }

    const frame = this.#frame
    const toggle = this.#toggle
    const authored = [...this.childNodes].filter(node => node !== frame && node !== toggle)

    if (authored.length > 0) this.#content.append(...authored)

    if (frame.parentNode !== this) this.prepend(frame)

    if (toggle.parentNode !== this) frame.after(toggle)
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
