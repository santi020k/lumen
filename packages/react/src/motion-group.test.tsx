// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { MotionGroup } from './visual-interactions.js'

const animate = vi.fn(() => ({ cancel: vi.fn(), finished: new Promise<void>(() => undefined) }))
let root: Root | undefined

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate })
  animate.mockClear()
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  vi.unstubAllGlobals()
})

const render = (keys: readonly string[]): void => {
  act(() => {
    root?.render(
      <MotionGroup maxDelay={40} stagger={40}>
        {keys.map(key => (
          <div data-ui-motion-key={key} key={key}>
            {key}
          </div>
        ))}
      </MotionGroup>
    )
  })
}

test('staggers items that enter after the first render and caps the delay', async () => {
  const container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)

  render(['one'])

  render(['one', 'two', 'three', 'four'])

  // The group binds a MutationObserver, which reports the new children in a microtask.
  await act(async () => {
    await Promise.resolve()
  })

  const calls: readonly unknown[][] = animate.mock.calls
  const delays = calls.map(call => {
    const timing = call[1]

    return typeof timing === 'object' && timing !== null && 'delay' in timing ? timing.delay : 0
  })

  expect(delays).toEqual([0, 40, 40])
})
