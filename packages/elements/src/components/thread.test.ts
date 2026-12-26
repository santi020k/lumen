// @vitest-environment jsdom
import { expect, test } from 'vitest'

import { LumenThreadElement, lumenThreadElementConfig } from './thread.js'

test('lumen-thread follows endpoint changes and cleans up on disconnect', () => {
  const { tagName } = lumenThreadElementConfig
  if (!customElements.get(tagName)) customElements.define(tagName, LumenThreadElement)
  const line = document.createElement(tagName)
  line.setAttribute('from', 'save')
  line.setAttribute('to', 'favorites')
  document.body.append(line)
  expect(line.dataset.motion).toBe('pulse')
  expect(line.dataset.variant).toBe('solid')
  expect(line.dataset.from).toBe('save')
  expect(line.getAttribute('aria-hidden')).toBe('true')
  line.setAttribute('to', 'cart')
  line.setAttribute('motion', 'flow')
  expect(line.dataset.to).toBe('cart')
  expect(line.dataset.motion).toBe('flow')
  expect(line.querySelectorAll('svg')).toHaveLength(1)
  line.remove()
  expect(line.querySelector('svg')).toBeNull()
})
