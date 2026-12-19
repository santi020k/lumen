import { resolveLumenTextRoll } from '@santi020k/lumen-core'

import { LumenElement, type LumenElementConfig } from '../element-base.js'

export const lumenTextRollElementConfig = {
  baseClassName: 'ui-text-roll',
  observedAttributes: ['mode', 'stagger', 'text'],
  tagName: 'lumen-text-roll'
} as const satisfies LumenElementConfig

const span = (root: HTMLElement, className: string): HTMLSpanElement => {
  const element = root.ownerDocument.createElement('span')

  element.className = className

  return element
}

/**
 * `<lumen-text-roll text="Contact" mode="chars">` renders the same markup as the Astro and
 * React TextRoll from its attributes; the roll itself is CSS only. Without `text`, the authored
 * children roll as one line.
 */
export class LumenTextRollElement extends LumenElement {
  static override config = lumenTextRollElementConfig

  /** The line that holds authored children, kept so they return if `text` is removed again. */
  #slotLine: HTMLSpanElement | undefined

  /** Whether the current children were generated from `text` rather than authored. */
  #renderedText = false

  #observer: MutationObserver | undefined

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()

    // The parser and client renderers can add authored children after the host connects.
    if (typeof MutationObserver === 'function') {
      this.#observer ??= new MutationObserver(() => {
        if (this.getAttribute('text') === null) this.renderSlot()
      })

      this.#observer.observe(this, { childList: true })
    }
  }

  override disconnectedCallback(): void {
    this.#observer?.disconnect()

    super.disconnectedCallback()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }

  private render(): void {
    const text = this.getAttribute('text')
    const model = resolveLumenTextRoll({
      mode: this.getAttribute('mode'),
      stagger: this.getAttribute('stagger'),
      text: text ?? ''
    })

    this.dataset.mode = model.mode

    this.style.setProperty('--ui-text-roll-stagger', `${model.stagger}ms`)

    if (text === null) {
      this.renderSlot()

      return
    }

    this.#renderedText = true

    if (model.mode === 'line') {
      const line = span(this, 'ui-text-roll__line')

      line.textContent = model.text

      this.replaceChildren(line)

      return
    }

    const label = span(this, 'ui-sr-only')

    label.textContent = model.text

    const glyphs = span(this, 'ui-text-roll__glyphs')

    glyphs.setAttribute('aria-hidden', 'true')

    for (const token of model.tokens) {
      if (token.kind === 'space') {
        glyphs.append(token.text)

        continue
      }

      const word = span(this, 'ui-text-roll__word')

      for (const glyph of token.glyphs) {
        const character = span(this, 'ui-text-roll__glyph')

        character.style.setProperty('--ui-text-roll-index', String(glyph.index))

        character.textContent = glyph.character

        word.append(character)
      }

      glyphs.append(word)
    }

    this.replaceChildren(label, glyphs)
  }

  private renderSlot(): void {
    this.#slotLine ??= span(this, 'ui-text-roll__line')

    const line = this.#slotLine

    // Authored nodes join the line; spans generated from an earlier `text` are dropped.
    if (!this.#renderedText) line.append(...[...this.childNodes].filter(node => node !== line))

    this.#renderedText = false

    if (line.parentNode !== this || this.childNodes.length > 1) this.replaceChildren(line)
  }
}
