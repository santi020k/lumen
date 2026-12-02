// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  clearVisualInteractionControllers,
  initVisualInteractionControllers
} from './runtime/controllers/visual-interactions.js'

const animate = vi.fn(() => ({ cancel: vi.fn(), finish: vi.fn(), finished: new Promise<void>(() => undefined) }))

const enteringDelays = (): unknown[] => {
  const calls: readonly unknown[][] = animate.mock.calls

  return calls.map(call => {
    const timing = call[1]

    return typeof timing === 'object' && timing !== null && 'delay' in timing ? timing.delay : 0
  })
}

const appendKeyed = async (root: Element, keys: readonly string[]): Promise<void> => {
  for (const key of keys) {
    const item = document.createElement('div')

    item.dataset.uiMotionKey = key

    root.append(item)
  }

  await Promise.resolve()
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  animate.mockClear()
})

afterEach(() => {
  clearVisualInteractionControllers()
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  vi.unstubAllGlobals()
})

test('the runtime staggers entering items from the rendered data attributes', async () => {
  document.body.innerHTML =
    '<div data-ui-motion-group data-ui-motion-stagger="40"><div data-ui-motion-key="one"></div></div>'

  initVisualInteractionControllers(document)

  const group = document.querySelector('[data-ui-motion-group]')

  if (!group) throw new Error('Expected a motion group')

  await appendKeyed(group, ['two', 'three'])

  expect(enteringDelays()).toEqual([0, 40])
})

test('a zero max delay lets every entering item rise together', async () => {
  document.body.innerHTML =
    '<div data-ui-motion-group data-ui-motion-max-delay="0" data-ui-motion-stagger="40"><div data-ui-motion-key="one"></div></div>'

  initVisualInteractionControllers(document)

  const group = document.querySelector('[data-ui-motion-group]')

  if (!group) throw new Error('Expected a motion group')

  await appendKeyed(group, ['two', 'three'])

  expect(enteringDelays()).toEqual([0, 0])
})

test('the component renders max delay only when it is set', async () => {
  // A literal new URL('./…', import.meta.url) is rewritten by Vite into a location-relative asset URL
  // under jsdom, so resolve the component path through the file system instead.
  const component = await readFile(
    join(dirname(fileURLToPath(import.meta.url)), 'components', 'MotionGroup.astro'),
    'utf8'
  )

  expect(component).toContain('data-ui-motion-max-delay={maxDelay === undefined ? undefined : timing.maxDelay}')
})
