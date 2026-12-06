import {
  createLumenSwipeCardController,
  type LumenSwipeCardController,
  type LumenSwipeCardDirection,
  lumenSwipeCardDirections,
  resolveLumenSwipeCardTone
} from '@santi020k/lumen-core'

import {
  defineLumenElement,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig
} from '../element-base.js'

const defaultHint = 'Swipe the card, press the left or right arrow key, or use the buttons below.'
const defaultLabels: Readonly<Record<LumenSwipeCardDirection, string>> = { end: 'Save', start: 'Skip' }

export const lumenSwipeCardElementConfig = {
  baseClassName: 'ui-swipe-card',
  defaults: { 'data-slot': 'swipe-card', 'data-ui-swipe-card': '', role: 'group' },
  observedAttributes: [
    'end-announcement',
    'end-label',
    'end-tone',
    'hint',
    'label',
    'start-announcement',
    'start-label',
    'start-tone'
  ],
  tagName: 'lumen-swipe-card'
} as const satisfies LumenElementConfig

let nextSwipeCardId = 0

/**
 * A card the user swipes toward the inline start or end to choose one of two actions. Authored
 * children become the card content. Set `start-label` and `end-label` (with optional `*-tone` and
 * `*-announcement`); the element renders matching buttons and listens for ArrowLeft and ArrowRight.
 * Each commit dispatches one bubbling `ui:swipe` event with `{ direction, source }`.
 */
export class LumenSwipeCardElement extends LumenElement {
  static override config: LumenElementConfig = lumenSwipeCardElementConfig
  private controller: LumenSwipeCardController | undefined
  private parseWait: AbortController | undefined
  /** True while `aria-label` holds the `label` attribute; an authored `aria-label` is never removed. */
  #ownsAriaLabel = false
  /** The authored `aria-label` that a `label` attribute replaced, restored when `label` is removed. */
  #authoredAriaLabel: string | null = null

  /** Commits an action as if the user chose it. */
  swipe(direction: LumenSwipeCardDirection): void {
    this.controller?.swipe(direction)
  }

  /** Returns a swiped card to rest so it can be swiped again. */
  reset(): void {
    this.controller?.reset()
  }

  override connectedCallback(): void {
    super.connectedCallback()

    // A synchronous define in <head> can upgrade before the parser appends the children.
    if (!this.findPart('swipe-card-card') && this.ownerDocument.readyState === 'loading') {
      this.waitForParse()

      return
    }

    this.enhance()
  }

  override disconnectedCallback(): void {
    this.parseWait?.abort()

    this.parseWait = undefined

    this.controller?.destroy()

    this.controller = undefined
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value) this.sync()
  }

  private waitForParse(): void {
    if (this.parseWait) return

    const wait = new AbortController()

    this.parseWait = wait

    this.ownerDocument.addEventListener(
      'DOMContentLoaded',
      () => {
        this.parseWait = undefined

        if (this.isConnected) this.enhance()
      },
      { once: true, signal: wait.signal }
    )
  }

  private enhance(): void {
    this.render()

    this.controller?.destroy()

    this.controller = createLumenSwipeCardController(this)
  }

  private findPart(slot: string, direction?: LumenSwipeCardDirection): HTMLElement | undefined {
    const selector =
      direction === undefined ? `[data-slot="${slot}"]` : `[data-slot="${slot}"][data-direction="${direction}"]`

    return Array.from(this.querySelectorAll<HTMLElement>(selector)).find(
      element => element.closest('lumen-swipe-card') === this
    )
  }

  private create<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    slot: string,
    className: string
  ): HTMLElementTagNameMap[K] {
    const element = this.ownerDocument.createElement(tag)

    element.className = className

    element.dataset.slot = slot

    return element
  }

  private render(): void {
    if (this.findPart('swipe-card-card')) {
      this.sync()

      return
    }

    nextSwipeCardId += 1

    const hintId = `${this.id || `lumen-swipe-card-${nextSwipeCardId}`}-hint`
    const card = this.create('div', 'swipe-card-card', 'ui-swipe-card__card')
    const content = this.create('div', 'swipe-card-content', 'ui-swipe-card__content')
    const actions = this.create('div', 'swipe-card-actions', 'ui-swipe-card__actions')
    const hint = this.create('span', 'swipe-card-hint', 'ui-sr-only')
    const status = this.create('span', 'swipe-card-status', 'ui-sr-only')

    content.append(...Array.from(this.childNodes))

    card.append(content)

    card.setAttribute('aria-describedby', hintId)

    for (const direction of lumenSwipeCardDirections) {
      const cue = this.create('span', 'swipe-card-cue', 'ui-swipe-card__cue')
      const button = this.create('button', 'swipe-card-action', 'ui-button ui-button--outline ui-swipe-card__action')

      cue.dataset.direction = direction

      cue.setAttribute('aria-hidden', 'true')

      button.type = 'button'

      button.dataset.direction = direction

      button.dataset.uiSwipeCardAction = direction

      card.append(cue)

      actions.append(button)
    }

    hint.id = hintId

    status.setAttribute('role', 'status')

    status.setAttribute('aria-live', 'polite')

    status.setAttribute('aria-atomic', 'true')

    this.replaceChildren(card, actions, hint, status)

    this.sync()
  }

  private text(name: string): string | undefined {
    return this.getAttribute(name)?.trim() || undefined
  }

  private sync(): void {
    this.syncLabel()

    const hint = this.findPart('swipe-card-hint')

    if (hint) hint.textContent = this.text('hint') ?? defaultHint

    for (const direction of lumenSwipeCardDirections) this.syncAction(direction)
  }

  private syncLabel(): void {
    const label = this.text('label')

    if (label) {
      if (!this.#ownsAriaLabel) this.#authoredAriaLabel = this.getAttribute('aria-label')

      this.#ownsAriaLabel = true

      this.setAttribute('aria-label', label)

      return
    }

    if (!this.#ownsAriaLabel) return

    this.#ownsAriaLabel = false

    if (this.#authoredAriaLabel === null) this.removeAttribute('aria-label')
    else this.setAttribute('aria-label', this.#authoredAriaLabel)

    this.#authoredAriaLabel = null
  }

  private syncAction(direction: LumenSwipeCardDirection): void {
    const text = this.text(`${direction}-label`) ?? defaultLabels[direction]
    const tone = resolveLumenSwipeCardTone(direction, this.getAttribute(`${direction}-tone`))
    const button = this.findPart('swipe-card-action', direction)

    for (const element of [this.findPart('swipe-card-cue', direction), button]) {
      if (!element) continue

      element.textContent = text

      element.dataset.tone = tone
    }

    if (!button) return

    const announcement = this.text(`${direction}-announcement`)

    if (announcement) button.dataset.announcement = announcement
    else delete button.dataset.announcement
  }
}

export const defineLumenSwipeCard = (registry?: LumenCustomElementRegistry): void => {
  defineLumenElement(lumenSwipeCardElementConfig, LumenSwipeCardElement, registry)
}
