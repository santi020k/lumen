// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from 'vitest'

import { LumenTextRollElement, lumenTextRollElementConfig } from './text-roll.js'

beforeAll(() => {
  const { tagName } = lumenTextRollElementConfig

  if (!customElements.get(tagName)) customElements.define(tagName, LumenTextRollElement)
})

afterEach(() => {
  document.body.replaceChildren()
})

const mount = (attributes: Record<string, string>): HTMLElement => {
  const root = document.createElement(lumenTextRollElementConfig.tagName)

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  document.body.append(root)

  return root
}

test('line mode renders the label from the text attribute', () => {
  const root = mount({ text: 'Contact' })

  expect(root).toBeInstanceOf(LumenTextRollElement)
  expect(root.classList.contains('ui-text-roll')).toBe(true)
  expect(root.dataset.mode).toBe('line')
  expect(root.style.getPropertyValue('--ui-text-roll-stagger')).toBe('18ms')
  expect(root.querySelector('.ui-text-roll__line')?.textContent).toBe('Contact')
})

test('chars mode renders a readable copy, hidden glyphs, and updates on attribute change', () => {
  const root = mount({ mode: 'chars', stagger: '-4', text: 'Hi you' })

  expect(root.dataset.mode).toBe('chars')
  expect(root.style.getPropertyValue('--ui-text-roll-stagger')).toBe('0ms')
  expect(root.querySelector('.ui-sr-only')?.textContent).toBe('Hi you')
  expect(root.querySelector('.ui-text-roll__glyphs')?.getAttribute('aria-hidden')).toBe('true')
  expect(root.querySelectorAll('.ui-text-roll__word')).toHaveLength(2)

  const last = Array.from(root.querySelectorAll<HTMLElement>('.ui-text-roll__glyph')).at(-1)

  expect(last?.style.getPropertyValue('--ui-text-roll-index')).toBe('4')

  root.setAttribute('mode', 'line')

  expect(root.querySelector('.ui-text-roll__glyphs')).toBeNull()
  expect(root.querySelector('.ui-text-roll__line')?.textContent).toBe('Hi you')
})

test('untrusted text never becomes markup', () => {
  const root = mount({ mode: 'chars', text: '<img src=x onerror=alert(1)>' })

  expect(root.querySelector('img')).toBeNull()
})

test('without text, authored children roll as one line and return after a text label', () => {
  const root = document.createElement(lumenTextRollElementConfig.tagName)

  root.innerHTML = 'Read <strong>more</strong>'
  root.setAttribute('mode', 'chars')
  document.body.append(root)

  const line = root.querySelector('.ui-text-roll__line')

  expect(root.dataset.mode).toBe('line')
  expect(root.children).toHaveLength(1)
  expect(line?.innerHTML).toBe('Read <strong>more</strong>')

  root.setAttribute('text', 'Contact')

  expect(root.querySelector('.ui-text-roll__glyphs')).not.toBeNull()

  root.removeAttribute('text')

  expect(root.dataset.mode).toBe('line')
  expect(root.childNodes).toHaveLength(1)
  expect(root.querySelector('.ui-text-roll__line')?.innerHTML).toBe('Read <strong>more</strong>')
})

test('children added after the host connects join the rolling line', async () => {
  const root = mount({})

  root.append('Late ', document.createElement('em'))

  await Promise.resolve()

  expect(root.childNodes).toHaveLength(1)
  expect(root.querySelector('.ui-text-roll__line')?.innerHTML).toBe('Late <em></em>')
})
