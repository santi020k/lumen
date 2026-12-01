// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from 'vitest'

import {
  LumenParallaxElement,
  LumenViewProgressElement,
  lumenParallaxElementConfig,
  lumenViewProgressElementConfig
} from './scroll-motion.js'

beforeAll(() => {
  for (const [config, element] of [
    [lumenParallaxElementConfig, LumenParallaxElement],
    [lumenViewProgressElementConfig, LumenViewProgressElement]
  ] as const) {
    if (!customElements.get(config.tagName)) customElements.define(config.tagName, element)
  }
})

afterEach(() => {
  document.body.replaceChildren()
})

const mount = (tagName: string, attributes: Record<string, string>): HTMLElement => {
  const root = document.createElement(tagName)

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  root.innerHTML = '<img alt="Cover" src="/cover.webp">'

  document.body.append(root)

  return root
}

test('lumen-parallax turns attributes into clamped custom properties', () => {
  const root = mount(lumenParallaxElementConfig.tagName, { clip: '', from: '-3', to: '999', zoom: '1.08' })

  expect(root).toBeInstanceOf(LumenParallaxElement)
  expect([...root.classList]).toEqual(['ui-parallax', 'ui-parallax--clip'])
  expect(root.style.getPropertyValue('--ui-parallax-from')).toBe('-3%')
  expect(root.style.getPropertyValue('--ui-parallax-to')).toBe('50%')
  expect(root.style.getPropertyValue('--ui-parallax-zoom')).toBe('1.08')
  expect(root.firstElementChild?.tagName).toBe('IMG')
})

test('lumen-parallax follows attribute changes after connection', () => {
  const root = mount(lumenParallaxElementConfig.tagName, {})

  expect(root.style.getPropertyValue('--ui-parallax-from')).toBe('-6%')
  expect(root.classList.contains('ui-parallax--clip')).toBe(false)

  root.setAttribute('zoom', '1.2')

  expect(root.style.getPropertyValue('--ui-parallax-zoom')).toBe('1.2')

  root.setAttribute('from', '0')
  root.setAttribute('zoom', 'not-a-number')
  root.setAttribute('clip', '')

  expect(root.style.getPropertyValue('--ui-parallax-from')).toBe('0%')
  expect(root.style.getPropertyValue('--ui-parallax-zoom')).toBe('')
  expect(root.classList.contains('ui-parallax--clip')).toBe(true)

  root.setAttribute('clip', 'false')

  expect(root.classList.contains('ui-parallax--clip')).toBe(false)
})

test('lumen-view-progress maps known ranges and ignores unknown ones', () => {
  const root = mount(lumenViewProgressElementConfig.tagName, {})

  expect(root).toBeInstanceOf(LumenViewProgressElement)
  expect([...root.classList]).toEqual(['ui-view-progress', 'ui-view-progress--cover'])

  root.setAttribute('range', 'exit')

  expect([...root.classList]).toEqual(['ui-view-progress', 'ui-view-progress--exit'])

  root.setAttribute('range', 'sideways')

  expect([...root.classList]).toEqual(['ui-view-progress'])
})
