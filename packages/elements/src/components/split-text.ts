import {
  normalizeLumenSplitTextBy,
  normalizeLumenSplitTextCount,
  normalizeLumenSplitTextTrigger,
  splitLumenText
} from '@santi020k/lumen-core'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

export const lumenSplitTextElementConfig = {
  attributeClasses: {
    duration: {
      fast: 'ui-motion-duration-fast',
      slow: 'ui-motion-duration-slow',
      standard: 'ui-motion-duration-standard'
    }
  },
  baseClassName: 'ui-split-text',
  defaults: { duration: 'slow' },
  observedAttributes: ['by', 'duration', 'offset', 'stagger', 'text', 'trigger'],
  tagName: 'lumen-split-text'
} as const satisfies LumenElementConfig

/**
 * Renders the split markup from the `text` attribute, or from the initial text content so
 * the words stay readable before the element upgrades.
 */
export class LumenSplitTextElement extends LumenElement {
  static override config = lumenSplitTextElementConfig
  #controller: { destroy: () => void } | undefined
  #initialText: string | undefined
  #textObserver: MutationObserver | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.#render()
  }

  override attributeChangedCallback(name?: string, previousValue?: string | null, value?: string | null): void {
    super.attributeChangedCallback(name, previousValue, value)

    if (this.isConnected && previousValue !== value && name !== 'duration') this.#render()
  }

  override disconnectedCallback(): void {
    this.#stopWaitingForText()

    this.#controller?.destroy()

    this.#controller = undefined
  }

  get text(): string {
    return this.getAttribute('text') ?? this.#initialText ?? ''
  }

  set text(value: string) {
    this.setAttribute('text', value)
  }

  /**
   * Text content can arrive after connection, as with `createElement`, `append`, then `textContent`.
   * Until non-empty text arrives, the children are left untouched and observed.
   */
  #waitForText(): void {
    if (this.#textObserver) return

    const MutationObserverType = this.ownerDocument.defaultView?.MutationObserver

    if (!MutationObserverType) return

    this.#textObserver = new MutationObserverType(() => {
      if (this.isConnected && this.textContent) this.#render()
    })

    this.#textObserver.observe(this, { characterData: true, childList: true, subtree: true })
  }

  #stopWaitingForText(): void {
    this.#textObserver?.disconnect()

    this.#textObserver = undefined
  }

  #render(): void {
    // Capture authored text before the first render replaces the children with split markup.
    if (this.#initialText === undefined) {
      const authored = this.textContent

      if (!authored && !this.hasAttribute('text')) {
        this.#waitForText()

        return
      }

      this.#initialText = authored
    }

    this.#stopWaitingForText()

    const document = this.ownerDocument
    const by = normalizeLumenSplitTextBy(this.getAttribute('by'))
    const trigger = normalizeLumenSplitTextTrigger(this.getAttribute('trigger'))
    const label = this.text
    const { parts } = splitLumenText(label, { by, offset: normalizeLumenSplitTextCount(this.getAttribute('offset')) })
    const copy = document.createElement('span')
    const visual = document.createElement('span')

    copy.className = 'ui-sr-only ui-split-text__label'

    copy.textContent = label

    visual.className = 'ui-split-text__visual'

    visual.setAttribute('aria-hidden', 'true')

    for (const part of parts) {
      if (part.kind === 'space') {
        visual.append(part.value)

        continue
      }

      const word = document.createElement('span')

      word.className = 'ui-split-text__word'

      for (const item of part.items) {
        const mask = document.createElement('span')
        const content = document.createElement('span')

        mask.className = 'ui-split-text__mask'

        content.className = 'ui-split-text__item'

        content.style.setProperty('--ui-split-index', String(item.index))

        content.textContent = item.value

        mask.append(content)

        word.append(mask)
      }

      visual.append(word)
    }

    this.dataset.by = by

    this.dataset.trigger = trigger

    this.dataset.uiSplitText = ''

    this.style.setProperty('--ui-split-stagger', `${normalizeLumenSplitTextCount(this.getAttribute('stagger'), 40)}ms`)

    this.replaceChildren(copy, visual)

    this.#controller?.destroy()

    this.#controller = trigger === 'visible' ? createLumenRevealController(this) : undefined
  }
}
