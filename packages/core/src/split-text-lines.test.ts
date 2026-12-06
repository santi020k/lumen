// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindLumenSplitTextLines } from './split-text.js'

type ResizeCallback = () => void

const resizeCallbacks: ResizeCallback[] = []

class MockResizeObserver {
  disconnect = vi.fn<() => void>()
  observe = vi.fn<(target: Element) => void>()
  constructor(callback: ResizeCallback) {
    resizeCallbacks.push(callback)
  }
}

afterEach(() => {
  resizeCallbacks.length = 0
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

/** Renders words the way the adapters do, with each word's top taken from `tops`. */
const mount = (tops: number[], offset = 0): HTMLElement => {
  const root = document.createElement('span')

  root.className = 'ui-split-text'

  for (const [position, top] of tops.entries()) {
    const word = document.createElement('span')
    const item = document.createElement('span')

    word.className = 'ui-split-text__word'

    item.className = 'ui-split-text__item'

    item.style.setProperty('--ui-split-index', String(offset + position))

    word.getBoundingClientRect = () => DOMRect.fromRect({ height: 20, width: 40, x: 0, y: top })

    word.append(item)

    root.append(word, ' ')
  }

  document.body.append(root)

  return root
}

const indices = (root: HTMLElement): string[] =>
  [...root.querySelectorAll<HTMLElement>('.ui-split-text__item')].map(item =>
    item.style.getPropertyValue('--ui-split-index')
  )

test('gives every word on a rendered line the same index, continuing from the offset', () => {
  const root = mount([0, 0, 0, 24, 24, 49], 3)

  bindLumenSplitTextLines(root)

  expect(indices(root)).toEqual(['3', '3', '3', '4', '4', '5'])
  expect(root.style.getPropertyValue('--ui-split-last')).toBe('5')
})

test('treats sub-pixel and half-height shifts as the same line', () => {
  const root = mount([10, 10.4, 19, 31])

  bindLumenSplitTextLines(root)

  expect(indices(root)).toEqual(['0', '0', '0', '1'])
  expect(root.style.getPropertyValue('--ui-split-last')).toBe('1')
})

test('regroups after a resize and stops after cleanup', () => {
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)

    return 1
  })

  const root = mount([0, 0, 0])
  const words = [...root.querySelectorAll<HTMLElement>('.ui-split-text__word')]
  const cleanup = bindLumenSplitTextLines(root)

  expect(indices(root)).toEqual(['0', '0', '0'])

  words.forEach((word, position) => {
    word.getBoundingClientRect = () => DOMRect.fromRect({ height: 20, width: 40, x: 0, y: position * 24 })
  })

  for (const callback of resizeCallbacks) callback()

  expect(indices(root)).toEqual(['0', '1', '2'])

  cleanup()

  words.forEach(word => {
    word.getBoundingClientRect = () => DOMRect.fromRect({ height: 20, width: 40, x: 0, y: 0 })
  })

  for (const callback of resizeCallbacks) callback()

  expect(indices(root)).toEqual(['0', '1', '2'])
})

test('keeps word indices while the root is hidden and groups once it is visible', () => {
  vi.stubGlobal('ResizeObserver', MockResizeObserver)
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)

    return 1
  })

  const root = mount([0, 0, 24])
  let visible = false

  root.checkVisibility = () => visible

  bindLumenSplitTextLines(root)

  expect(indices(root)).toEqual(['0', '1', '2'])
  expect(root.style.getPropertyValue('--ui-split-last')).toBe('')

  visible = true

  for (const callback of resizeCallbacks) callback()

  expect(indices(root)).toEqual(['0', '0', '1'])
})

test('observes the wrapping boxes because inline roots never report resizes', () => {
  const section = document.createElement('section')
  const root = mount([0])

  section.append(root)
  document.body.append(section)

  const observed: Element[] = []

  vi.stubGlobal(
    'ResizeObserver',
    class extends MockResizeObserver {
      override observe = vi.fn<(target: Element) => void>(target => {
        observed.push(target)
      })
    }
  )

  bindLumenSplitTextLines(root)

  expect(observed).toEqual([root, section, document.body, document.documentElement])
})

test('handles an empty root without throwing', () => {
  const root = document.createElement('span')

  document.body.append(root)

  expect(() => {
    bindLumenSplitTextLines(root)()
  }).not.toThrow()
  expect(root.style.getPropertyValue('--ui-split-last')).toBe('1')
})
