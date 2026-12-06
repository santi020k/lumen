import {
  bindLumenSplitTextLines,
  type LumenSplitTextPart,
  lumenSplitTextStyleProperties,
  normalizeLumenSplitTextBy,
  normalizeLumenSplitTextCount,
  normalizeLumenSplitTextTrigger,
  splitLumenText
} from '@santi020k/lumen-core'
import { createLumenRevealController } from '@santi020k/lumen-core/reveal'

import { LumenElement, type LumenElementConfig } from '../element-base.js'
import { lumenMotionDurationClasses } from '../motion-classes.js'

export const lumenSplitTextElementConfig = {
  attributeClasses: {
    duration: lumenMotionDurationClasses
  },
  baseClassName: 'ui-split-text',
  defaults: { duration: 'slow' },
  observedAttributes: ['by', 'duration', 'max-delay', 'offset', 'stagger', 'text', 'trigger'],
  tagName: 'lumen-split-text'
} as const satisfies LumenElementConfig

/**
 * Renders the split markup from the `text` attribute, or from the initial text content so
 * the words stay readable before the element upgrades.
 */
/** The aria-hidden masked markup, matching the Astro and React SplitText. */
const createSplitTextVisual = (document: Document, parts: readonly LumenSplitTextPart[]): HTMLSpanElement => {
  const visual = document.createElement('span')

  visual.className = 'ui-split-text__visual'

  visual.setAttribute('aria-hidden', 'true')

  for (const part of parts) {
    if (part.kind === 'space') {
      const space = document.createElement('span')

      space.dataset.uiSplitValue = part.value

      visual.append(space)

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

      content.dataset.uiSplitValue = item.value

      mask.append(content)

      word.append(mask)
    }

    visual.append(word)
  }

  return visual
}

export class LumenSplitTextElement extends LumenElement {
  static override config = lumenSplitTextElementConfig
  #controller: { destroy: () => void } | undefined
  #initialText: string | undefined
  #lines: (() => void) | undefined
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

    this.#lines?.()

    this.#lines = undefined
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

  /** Writes the stagger, the last stagger index, and an optional max-delay, removing it when unset. */
  #applyTiming(count: number, offset: number): void {
    const properties: Record<string, string> = lumenSplitTextStyleProperties({
      count,
      maxDelay: this.getAttribute('max-delay'),
      offset,
      stagger: this.getAttribute('stagger')
    })

    for (const name of ['--ui-split-stagger', '--ui-split-last', '--ui-split-max-delay']) {
      const value = properties[name]

      if (value === undefined) this.style.removeProperty(name)
      else this.style.setProperty(name, value)
    }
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
    const offset = normalizeLumenSplitTextCount(this.getAttribute('offset'))
    const { count, parts } = splitLumenText(label, { by, offset })
    const copy = document.createElement('span')
    const visual = createSplitTextVisual(document, parts)

    copy.className = 'ui-sr-only ui-split-text__label'

    copy.textContent = label

    this.dataset.by = by

    this.dataset.trigger = trigger

    this.dataset.uiSplitText = ''

    this.#applyTiming(count, offset)

    this.replaceChildren(copy, visual)

    this.#controller?.destroy()

    this.#controller = trigger === 'visible' ? createLumenRevealController(this) : undefined

    this.#lines?.()

    this.#lines = by === 'line' ? bindLumenSplitTextLines(this) : undefined
  }
}
