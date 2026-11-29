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
 * React TextRoll from its attributes; the roll itself is CSS only.
 */
export class LumenTextRollElement extends LumenElement {
  static override config = lumenTextRollElementConfig

  override connectedCallback(): void {
    super.connectedCallback()

    this.render()
  }

  override attributeChangedCallback(): void {
    super.attributeChangedCallback()

    if (this.isConnected) this.render()
  }

  private render(): void {
    const model = resolveLumenTextRoll({
      mode: this.getAttribute('mode'),
      stagger: this.getAttribute('stagger'),
      text: this.getAttribute('text') ?? ''
    })

    this.dataset.mode = model.mode

    this.style.setProperty('--ui-text-roll-stagger', `${model.stagger}ms`)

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
}
