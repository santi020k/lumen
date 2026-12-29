import { segmentLumenTextRoll } from '@santi020k/lumen-core'

import type { Design, Setting } from './button-mixer'

// Keep the public components' markup. Only clone the rendered word and glyph
// when the label changes, so adjusting an effect never rebuilds the label.
function updateLabel(button: HTMLElement, text: string) {
  const plain = button.querySelector('[data-plain]')
  const accessible = button.querySelector('.ui-sr-only')
  const glyphs = button.querySelector('.ui-text-roll__glyphs')
  const word = glyphs?.querySelector('.ui-text-roll__word')
  const glyph = word?.querySelector('.ui-text-roll__glyph')
  if (!plain || !accessible || !glyphs || !word || !glyph || plain.textContent === text) return

  plain.textContent = text
  accessible.textContent = text
  const content = document.createDocumentFragment()
  for (const token of segmentLumenTextRoll(text)) {
    if (token.kind === 'space') {
      content.append(token.text)
      continue
    }
    const group = word.cloneNode()
    for (const { character, index } of token.glyphs) {
      const letter = glyph.cloneNode()
      if (!(letter instanceof HTMLElement)) continue
      letter.style.setProperty('--ui-text-roll-index', String(index))
      letter.textContent = character
      group.appendChild(letter)
    }
    content.append(group)
  }
  glyphs.replaceChildren(content)
}

export function paintButton(
  button: HTMLButtonElement,
  design: Design,
  settings: Setting[],
  style: string,
  icon?: Element
) {
  button.removeAttribute('data-ui-button-preview')
  button.style.cssText = style
  button.classList.toggle('ui-button--sm', design.size === 'sm')
  button.classList.toggle('ui-button--default-size', design.size === 'default')
  button.classList.toggle('ui-button--lg', design.size === 'lg')
  button.classList.toggle('ui-button--pill', design.shape === 'pill')

  button.toggleAttribute('data-long-label', design.label.length > 16)
  updateLabel(button, design.label)
  if (button.dataset.icon !== design.icon) {
    const content = button.querySelector('.ui-button__content')
    content?.querySelector('.ui-icon')?.remove()
    if (icon) content?.append(icon.cloneNode(true))
    button.dataset.icon = design.icon
  }
  for (const { id, enabled } of settings) {
    if (id === 'roll') {
      button.querySelector('.ui-text-roll')?.toggleAttribute('hidden', !enabled)
      button.querySelector('[data-plain]')?.toggleAttribute('hidden', enabled)
    } else button.classList.toggle(`ui-button--effect-${id}`, enabled && (id !== 'launch' || Boolean(icon)))
  }
  // Commit the resting state before replaying, including during a slider drag.
  for (const animation of button.getAnimations({ subtree: true })) {
    if (animation instanceof CSSAnimation) animation.currentTime = 0
    if (animation instanceof CSSTransition && animation.transitionProperty === 'translate') animation.finish()
  }
  button.setAttribute('data-ui-button-preview', '')
}
