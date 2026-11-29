// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { cleanupBackToTopButtons, initBackToTopButtons } from './runtime/controllers/back-to-top.js'

let frames: FrameRequestCallback[] = []
const scrollTo = vi.fn()
let reducedMotion = false

const setScroll = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

const flushFrames = (): void => {
  for (const frame of frames.splice(0)) frame(0)
}

const fixture = (attributes: string): HTMLButtonElement => {
  document.body.insertAdjacentHTML('beforeend', `<button type="button" data-ui-back-to-top ${attributes}>Top</button>`)

  const button = document.body.querySelector<HTMLButtonElement>('button[data-ui-back-to-top]:last-of-type')

  if (!button) throw new Error('Expected back-to-top fixture')

  return button
}

beforeEach(() => {
  frames = []
  reducedMotion = false
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion && query.includes('reduce'), media: query }))
  scrollTo.mockReset()
  vi.stubGlobal('scrollTo', scrollTo)
  setScroll(0)
})

afterEach(() => {
  cleanupBackToTopButtons()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('keeps the default always-visible smooth scroll', () => {
  const button = fixture('')

  initBackToTopButtons(document)
  button.click()

  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', top: 0 })
  expect(button.dataset.state).toBeUndefined()
  expect(button.hasAttribute('inert')).toBe(false)
})

test('scrolls instantly under reduced motion and focuses the target landmark', () => {
  reducedMotion = true
  document.body.innerHTML = '<main id="main">Content</main><a id="link" href="/x">x</a>'

  const button = fixture('data-ui-back-to-top-focus="#main"')

  initBackToTopButtons(document)
  button.click()

  const main = document.getElementById('main')

  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'auto', top: 0 })
  expect(document.activeElement).toBe(main)
  expect(main?.getAttribute('tabindex')).toBe('-1')

  document.getElementById('link')?.focus()

  expect(main?.hasAttribute('tabindex')).toBe(false)
})

test('does not alter an already focusable target', () => {
  document.body.innerHTML = '<h1 id="title" tabindex="0">Title</h1>'

  const button = fixture('data-ui-back-to-top-focus="#title"')

  initBackToTopButtons(document)
  button.click()

  const title = document.getElementById('title')

  expect(document.activeElement).toBe(title)
  expect(title?.getAttribute('tabindex')).toBe('0')
})

test('reveals after the threshold with one frame per scroll burst', () => {
  const button = fixture('data-ui-back-to-top-reveal="400" data-state="hidden" inert')

  initBackToTopButtons(document)

  expect(button.dataset.state).toBe('hidden')
  expect(button.hasAttribute('inert')).toBe(true)

  setScroll(401)
  window.dispatchEvent(new Event('scroll'))
  window.dispatchEvent(new Event('scroll'))

  expect(frames).toHaveLength(1)

  flushFrames()

  expect(button.dataset.state).toBe('visible')
  expect(button.hasAttribute('inert')).toBe(false)

  setScroll(400)
  window.dispatchEvent(new Event('scroll'))
  flushFrames()

  expect(button.dataset.state).toBe('hidden')
})

test('moves focus before hiding a focused button', () => {
  document.body.innerHTML = '<main id="main">Content</main>'
  setScroll(900)

  const button = fixture('data-ui-back-to-top-reveal="400" data-ui-back-to-top-focus="#main"')

  initBackToTopButtons(document)
  button.focus()
  setScroll(0)
  window.dispatchEvent(new Event('scroll'))
  flushFrames()

  expect(document.activeElement).toBe(document.getElementById('main'))
  expect(button.dataset.state).toBe('hidden')
})

test('keeps a focused button visible until blur without a focus target', () => {
  setScroll(900)

  const button = fixture('data-ui-back-to-top-reveal="400"')

  initBackToTopButtons(document)
  button.focus()
  setScroll(0)
  window.dispatchEvent(new Event('scroll'))
  flushFrames()

  expect(button.dataset.state).toBe('visible')

  button.blur()
  flushFrames()

  expect(button.dataset.state).toBe('hidden')
})

test('ignores invalid thresholds and selectors', () => {
  const button = fixture('data-ui-back-to-top-reveal="soon" data-ui-back-to-top-focus="[[bad"')

  initBackToTopButtons(document)

  expect(() => {
    button.click()
  }).not.toThrow()
  expect(button.dataset.state).toBeUndefined()
})

test('cleanup removes listeners and allows rebinding', () => {
  const button = fixture('data-ui-back-to-top-reveal="400"')

  initBackToTopButtons(document)
  cleanupBackToTopButtons()

  expect(button.dataset.uiBound).toBeUndefined()

  setScroll(800)
  window.dispatchEvent(new Event('scroll'))
  button.click()

  expect(frames).toHaveLength(0)
  expect(scrollTo).not.toHaveBeenCalled()

  initBackToTopButtons(document)

  expect(button.dataset.state).toBe('visible')
  expect(button.dataset.uiBound).toBe('true')
})
