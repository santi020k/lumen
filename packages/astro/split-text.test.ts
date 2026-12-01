// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { cleanupMotionControllers, initMotionControllers } from './runtime/controllers/motion.js'

const observed: Element[] = []

const stubBrowser = (reduced: boolean): void => {
  observed.length = 0

  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: reduced }))

  vi.stubGlobal(
    'IntersectionObserver',
    class implements IntersectionObserver {
      root = null
      rootMargin = '0px'
      scrollMargin = '0px'
      thresholds = [0]
      disconnect = vi.fn<() => void>()
      observe = (element: Element): void => {
        observed.push(element)
      }

      unobserve = vi.fn<(element: Element) => void>()
      takeRecords = (): IntersectionObserverEntry[] => []
    }
  )
}

const fixture = (trigger: string): HTMLElement => {
  document.body.innerHTML = `<h2><span class="ui-split-text" data-trigger="${trigger}" data-ui-split-text>
    <span class="ui-sr-only ui-split-text__label">Ship calm</span>
    <span aria-hidden="true" class="ui-split-text__visual"></span>
  </span></h2>`

  const root = document.querySelector<HTMLElement>('[data-ui-split-text]')

  if (!root) throw new Error('Expected split text fixture')

  return root
}

afterEach(() => {
  cleanupMotionControllers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('binds visible split text to the shared reveal controller', () => {
  stubBrowser(false)

  const root = fixture('visible')

  initMotionControllers(document)

  expect(root.dataset.uiScrollRevealBound).toBe('true')
  expect(observed).toContain(root)
  expect(root.classList.contains('is-revealed')).toBe(false)
})

test('shows visible split text immediately with reduced motion', () => {
  stubBrowser(true)

  const root = fixture('visible')

  initMotionControllers(document)

  expect(root.classList.contains('is-revealed')).toBe(true)
  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
})

test.each(['load', 'none'])('leaves %s split text to CSS or the consumer', trigger => {
  stubBrowser(false)

  const root = fixture(trigger)

  initMotionControllers(document)

  expect(root.dataset.uiScrollRevealBound).toBeUndefined()
  expect(observed).not.toContain(root)
})
