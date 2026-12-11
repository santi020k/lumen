// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import {
  cleanupDocumentNavigationControllers,
  initDocumentNavigationControllers
} from './runtime/controllers/document-navigation.js'

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('style')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const fixture = (scrollHeight: number) => {
  document.body.innerHTML =
    '<nav data-ui-anchor><a href="#first">First</a><a href="#last">Last</a></nav><section id="first"></section><section id="last"></section>'
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(scrollHeight)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
  vi.spyOn(document.documentElement, 'scrollTop', 'get').mockReturnValue(0)
  for (const [index, target] of [...document.querySelectorAll('section')].entries()) {
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 200, 100, 100))
  }
  return [...document.querySelectorAll('a')]
}

test('shares one scroll/resize listener pair across repeated anchor markup and skips detached anchors', () => {
  const iframe = document.createElement('iframe')
  document.body.append(iframe)
  const owner = iframe.contentDocument
  const view = owner?.defaultView
  if (!owner || !view) throw new Error('Expected anchor document')
  const addEventListenerSpy = vi.spyOn(view, 'addEventListener')
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  })

  vi.spyOn(owner.documentElement, 'scrollHeight', 'get').mockReturnValue(800)
  vi.spyOn(owner.documentElement, 'clientHeight', 'get').mockReturnValue(800)
  vi.spyOn(owner.documentElement, 'scrollTop', 'get').mockReturnValue(0)

  owner.body.innerHTML = '<nav data-ui-anchor><a href="#first">First</a></nav><section id="first"></section>'

  const firstTarget = owner.getElementById('first')
  if (!firstTarget) throw new Error('Expected first target')

  const firstRectSpy = vi.spyOn(firstTarget, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100))

  initDocumentNavigationControllers(owner)

  const firstNav = owner.querySelector('nav')
  const firstReadsAfterInit = firstRectSpy.mock.calls.length

  owner.body.innerHTML = '<nav data-ui-anchor><a href="#second">Second</a></nav><section id="second"></section>'

  const secondTarget = owner.getElementById('second')
  if (!secondTarget) throw new Error('Expected second target')

  const secondRectSpy = vi.spyOn(secondTarget, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100))

  initDocumentNavigationControllers(owner)

  view.dispatchEvent(new Event('scroll'))

  for (const frame of frames) frame(0)

  expect(addEventListenerSpy.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)
  expect(addEventListenerSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(1)
  expect(firstNav?.isConnected).toBe(false)
  expect(firstRectSpy.mock.calls).toHaveLength(firstReadsAfterInit)
  expect(secondRectSpy).toHaveBeenCalled()
  expect(owner.querySelector('[href="#second"]')?.getAttribute('aria-current')).toBe('location')
})

test('keeps the first visible section current when the page cannot scroll', () => {
  const [first, last] = fixture(800)
  initDocumentNavigationControllers(document)
  expect(first?.getAttribute('aria-current')).toBe('location')
  expect(last?.hasAttribute('aria-current')).toBe(false)
})

test('reveals a pending progress track only after its first value is measured', () => {
  fixture(1600)
  vi.spyOn(document.documentElement, 'scrollTop', 'get').mockReturnValue(400)
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div data-ui-scroll-progress data-ui-scroll-progress-pending><span class="ui-scroll-progress__bar"></span></div>'
  )
  const progress = document.querySelector<HTMLElement>('[data-ui-scroll-progress]')

  initDocumentNavigationControllers(document)

  expect(progress?.getAttribute('aria-valuenow')).toBe('50')
  expect(progress?.hasAttribute('data-ui-scroll-progress-pending')).toBe(false)
  expect(progress?.querySelector<HTMLElement>('.ui-scroll-progress__bar')?.style.transform).toBe('scaleX(0.5)')
})

test('keeps a fragment target current below the native scroll padding and margin', () => {
  const [first, last] = fixture(2000)
  document.documentElement.style.scrollPaddingTop = '20%'
  const target = document.getElementById('last')
  if (!target) throw new Error('Expected last heading')
  target.style.scrollMarginTop = '40px'
  initDocumentNavigationControllers(document)
  expect(first?.hasAttribute('aria-current')).toBe(false)
  expect(last?.getAttribute('aria-current')).toBe('location')
})

test('marks the final section current at the bottom of a scrollable page', () => {
  const [first, last] = fixture(1000)
  vi.spyOn(document.documentElement, 'scrollTop', 'get').mockReturnValue(200)
  initDocumentNavigationControllers(document)
  expect(first?.hasAttribute('aria-current')).toBe(false)
  expect(last?.getAttribute('aria-current')).toBe('location')
})

test('isolates malformed fragments while enhancing valid links and scroll progress', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  fixture(1000)
  const nav = document.querySelector('nav')
  if (!nav) throw new Error('Expected navigation fixture')
  nav.insertAdjacentHTML(
    'afterbegin',
    '<a href="#invalid%g">Invalid</a><a href="#100%">Percent</a><a href="#caf%C3%A9">Encoded</a>'
  )
  document.body.insertAdjacentHTML(
    'beforeend',
    '<section id="100%"></section><section id="café"></section><div data-ui-scroll-progress><span class="ui-scroll-progress__bar"></span></div>'
  )
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  })
  expect(() => {
    initDocumentNavigationControllers(document)
  }).not.toThrow()
  nav.querySelector<HTMLAnchorElement>('[href="#100%"]')?.click()
  vi.runAllTimers()
  expect(nav.querySelector('[href="#100%"]')?.getAttribute('aria-current')).toBe('location')
  nav.querySelector<HTMLAnchorElement>('[href="#caf%C3%A9"]')?.click()
  vi.runAllTimers()
  expect(nav.querySelector('[href="#caf%C3%A9"]')?.getAttribute('aria-current')).toBe('location')
  for (const frame of frames) frame(0)
  expect(document.querySelector('[data-ui-scroll-progress]')?.getAttribute('aria-valuenow')).toBe('0')
})

test('Anchor focuses only uncanceled activation and leaves passive updates alone', async () => {
  fixture(2400)
  initDocumentNavigationControllers(document)
  const link = document.querySelector<HTMLAnchorElement>('a[href="#last"]')
  const target = document.getElementById('last')
  if (!link || !target) throw new Error('Expected anchor fixture')
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(document.activeElement).toBe(target)
  target.blur()
  const cancel = (event: Event) => {
    event.preventDefault()
  }
  document.body.addEventListener('click', cancel, { once: true })
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(document.activeElement).not.toBe(target)
  window.dispatchEvent(new Event('scroll'))
  expect(document.activeElement).not.toBe(target)
})

test('Astro leaves React and custom element Anchor ownership alone', () => {
  document.body.innerHTML =
    '<nav data-ui-anchor data-ui-owner="react"><a href="#heading">React</a></nav><lumen-anchor data-ui-anchor><a href="#heading">Elements</a></lumen-anchor><h2 id="heading">Heading</h2>'
  initDocumentNavigationControllers(document)
  expect(document.querySelector('[data-ui-bound]')).toBeNull()
})

test('initializes scroll progress only inside its scope', () => {
  const markup = '<div data-ui-scroll-progress><span class="ui-scroll-progress__bar"></span></div>'
  document.body.innerHTML = markup + markup
  const [first, second] = document.querySelectorAll<HTMLElement>('[data-ui-scroll-progress]')
  if (!first || !second) throw new Error('Missing progress controls')

  initDocumentNavigationControllers(first)
  expect(first.dataset.uiBound).toBe('true')
  expect(second.dataset.uiBound).toBeUndefined()
})

test('disconnects ResizeObserver idempotently on cleanup and reinitializes cleanly', () => {
  const observe = vi.fn()
  const disconnect = vi.fn()

  class ResizeObserverStub {
    observe = observe
    unobserve = vi.fn()
    disconnect = disconnect
  }

  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  vi.stubGlobal('requestAnimationFrame', () => 1)

  document.body.innerHTML = '<div data-ui-scroll-progress><span class="ui-scroll-progress__bar"></span></div>'

  initDocumentNavigationControllers(document)
  expect(observe).toHaveBeenCalledTimes(1)

  cleanupDocumentNavigationControllers()
  cleanupDocumentNavigationControllers()
  expect(disconnect).toHaveBeenCalledTimes(1)

  document.body.innerHTML = '<div data-ui-scroll-progress><span class="ui-scroll-progress__bar"></span></div>'
  initDocumentNavigationControllers(document)
  expect(observe).toHaveBeenCalledTimes(2)
})

test('cleanupDocumentNavigationControllers removes scroll and resize listeners, cancels queued RAF, and rebinds cleanly', () => {
  const iframe = document.createElement('iframe')

  document.body.append(iframe)

  const owner = iframe.contentDocument
  const view = owner?.defaultView

  if (!owner || !view) throw new Error('Expected iframe document')

  const addSpy = vi.spyOn(view, 'addEventListener')
  const removeSpy = vi.spyOn(view, 'removeEventListener')
  const frames: FrameRequestCallback[] = []
  const cancelSpy = vi.fn()

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)

    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', cancelSpy)

  owner.body.innerHTML = '<nav data-ui-anchor><a href="#section">Section</a></nav><section id="section"></section>'

  initDocumentNavigationControllers(owner)

  expect(addSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(1)
  expect(addSpy.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)

  view.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(1)

  cleanupDocumentNavigationControllers()

  expect(cancelSpy).toHaveBeenCalledWith(1)
  expect(removeSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(1)
  expect(removeSpy.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)

  // Dispatching scroll after cleanup does not schedule a frame.
  view.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(1)

  // Re-binding fresh markup attaches listeners again cleanly.
  owner.body.innerHTML = '<nav data-ui-anchor><a href="#next">Next</a></nav><section id="next"></section>'
  initDocumentNavigationControllers(owner)

  expect(addSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(2)
  expect(addSpy.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(2)

  view.dispatchEvent(new Event('scroll'))
  expect(frames).toHaveLength(2)

  cleanupDocumentNavigationControllers()
  iframe.remove()
})
