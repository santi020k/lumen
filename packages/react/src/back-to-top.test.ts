// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { BackToTop } from './components.js'

const roots: Root[] = []
let frames: FrameRequestCallback[] = []
const scrollTo = vi.fn()

const setScroll = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

const flushFrames = (): void => {
  act(() => {
    for (const frame of frames.splice(0)) frame(0)
  })
}

const mount = (props: Parameters<typeof BackToTop>[0]): HTMLButtonElement => {
  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  roots.push(root)

  act(() => {
    root.render(createElement(BackToTop, props, 'Top'))
  })

  flushFrames()

  const button = container.querySelector('button')

  if (!button) throw new Error('Expected a button')

  return button
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  frames = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))
  scrollTo.mockReset()
  vi.stubGlobal('scrollTo', scrollTo)
  setScroll(0)
})

afterEach(() => {
  for (const root of roots.splice(0))
    act(() => {
      root.unmount()
    })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

test('keeps the default button presentational', () => {
  const markup = renderToStaticMarkup(createElement(BackToTop, null, 'Top'))

  expect(markup).toBe('<button class="ui-back-to-top" type="button">Top</button>')

  const button = mount({})

  button.click()

  expect(scrollTo).not.toHaveBeenCalled()
})

test('server-renders a hidden, inert button when revealAfter is set', () => {
  const markup = renderToStaticMarkup(createElement(BackToTop, { revealAfter: 400 }, 'Top'))

  expect(markup).toContain('data-state="hidden"')
  expect(markup).toContain('inert=""')
})

test('reveals after the threshold with a frame-throttled scroll listener', () => {
  const button = mount({ revealAfter: 400 })

  expect(button.dataset.state).toBe('hidden')
  expect(button.hasAttribute('inert')).toBe(true)

  setScroll(800)
  window.dispatchEvent(new Event('scroll'))
  window.dispatchEvent(new Event('scroll'))

  expect(frames).toHaveLength(1)

  flushFrames()

  expect(button.dataset.state).toBe('visible')
  expect(button.hasAttribute('inert')).toBe(false)
})

test('scrolls instantly under reduced motion and moves focus to the target', () => {
  document.body.innerHTML = '<main id="main">Content</main>'

  const main = document.getElementById('main')
  const onClick = vi.fn()
  const button = mount({ focusTarget: '#main', onClick })

  button.click()

  expect(onClick).toHaveBeenCalledOnce()
  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'auto', top: 0 })
  expect(document.activeElement).toBe(main)
  expect(main?.getAttribute('tabindex')).toBe('-1')

  button.focus()

  expect(main?.hasAttribute('tabindex')).toBe(false)
})

test('respects a prevented click and ignores invalid selectors', () => {
  const button = mount({
    focusTarget: '[[invalid',
    onClick: event => {
      event.preventDefault()
    }
  })

  button.click()

  expect(scrollTo).not.toHaveBeenCalled()

  const second = mount({ focusTarget: '[[invalid' })

  expect(() => {
    second.click()
  }).not.toThrow()
  expect(scrollTo).toHaveBeenCalledOnce()
})

test('moves focus before hiding a focused button', () => {
  document.body.innerHTML = '<main id="main">Content</main>'
  setScroll(800)

  const button = mount({ focusTarget: '#main', revealAfter: 400 })

  expect(button.dataset.state).toBe('visible')

  button.focus()
  setScroll(0)
  window.dispatchEvent(new Event('scroll'))
  flushFrames()

  expect(document.activeElement).toBe(document.getElementById('main'))
  expect(button.dataset.state).toBe('hidden')
})

test('keeps a focused button visible until blur when no focus target is set', () => {
  setScroll(800)

  const button = mount({ revealAfter: 400 })

  button.focus()
  setScroll(0)
  window.dispatchEvent(new Event('scroll'))
  flushFrames()

  expect(button.dataset.state).toBe('visible')

  button.blur()
  flushFrames()

  expect(button.dataset.state).toBe('hidden')
})
