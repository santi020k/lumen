// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { LumenMotionGroupElement, lumenMotionGroupElementConfig } from './visual-interactions.js'

const animate = vi.fn(() => ({ cancel: vi.fn(), finished: new Promise<void>(() => undefined) }))

beforeAll(() => {
  if (!customElements.get(lumenMotionGroupElementConfig.tagName)) {
    customElements.define(lumenMotionGroupElementConfig.tagName, LumenMotionGroupElement)
  }
})

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  animate.mockClear()
})

afterEach(() => {
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  vi.unstubAllGlobals()
})

test('lumen-motion-group staggers entering children from its attributes', async () => {
  document.body.innerHTML =
    '<lumen-motion-group stagger="30" max-delay="60"><div data-ui-motion-key="one"></div></lumen-motion-group>'

  const group = document.querySelector('lumen-motion-group')

  if (!group) throw new Error('Expected lumen-motion-group')

  for (const key of ['two', 'three', 'four', 'five']) {
    const item = document.createElement('div')

    item.dataset.uiMotionKey = key

    group.append(item)
  }

  await Promise.resolve()

  const calls: readonly unknown[][] = animate.mock.calls
  const delays = calls.map(call => {
    const timing = call[1]

    return typeof timing === 'object' && timing !== null && 'delay' in timing ? timing.delay : 0
  })

  expect(delays).toEqual([0, 30, 60, 60])
})
