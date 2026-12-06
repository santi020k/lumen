// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements } from './define.js'

const setScrollY = (value: number): void => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value })
}

const flushFrame = async (): Promise<void> => {
  await new Promise(resolve => {
    window.requestAnimationFrame(() => {
      resolve(undefined)
    })
  })
}

const getElement = <T extends Element>(selector: string, type: new () => T): T => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const stubReducedMotion = (matches: boolean): void => {
  vi.stubGlobal('matchMedia', (media: string) => ({ matches, media }))
}

const scrollTo = vi.fn<(options: ScrollToOptions) => void>()

beforeEach(() => {
  defineLumenElements()

  setScrollY(0)

  scrollTo.mockReset()

  vi.stubGlobal('scrollTo', scrollTo)

  stubReducedMotion(false)
})

afterEach(() => {
  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('BackToTop without reveal-after stays visible and scrolls to the top', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  expect(button.hasAttribute('data-ui-back-to-top-reveal')).toBe(false)

  expect(button.dataset.state).toBeUndefined()

  expect(button.hasAttribute('inert')).toBe(false)

  button.click()

  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', top: 0 })
})

test('BackToTop without reveal-after keeps author inert and data-state', () => {
  document.body.innerHTML = '<lumen-back-to-top inert data-state="custom">Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  expect(button.hasAttribute('inert')).toBe(true)

  expect(button.dataset.state).toBe('custom')

  button.setAttribute('focus-target', '#main')

  expect(button.hasAttribute('inert')).toBe(true)
})

test('BackToTop reveal-after hides until the threshold and moves focus to the target', async () => {
  document.body.innerHTML =
    '<main id="main">Content</main><lumen-back-to-top reveal-after="400" focus-target="#main">Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)
  const main = getElement('#main', HTMLElement)

  expect(button.hasAttribute('data-ui-back-to-top-reveal')).toBe(true)

  expect(button.dataset.state).toBe('hidden')

  expect(button.hasAttribute('inert')).toBe(true)

  setScrollY(600)

  window.dispatchEvent(new Event('scroll'))

  await flushFrame()

  expect(button.dataset.state).toBe('visible')

  expect(button.hasAttribute('inert')).toBe(false)

  button.click()

  expect(document.activeElement).toBe(main)

  expect(main.getAttribute('tabindex')).toBe('-1')

  main.blur()

  expect(main.hasAttribute('tabindex')).toBe(false)

  setScrollY(100)

  window.dispatchEvent(new Event('scroll'))

  await flushFrame()

  expect(button.dataset.state).toBe('hidden')
})

test('BackToTop respects reduced motion and ignores invalid thresholds and selectors', () => {
  stubReducedMotion(true)

  document.body.innerHTML = '<lumen-back-to-top reveal-after="-4" focus-target="[[invalid">Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  expect(button.hasAttribute('data-ui-back-to-top-reveal')).toBe(false)

  expect(button.dataset.state).toBeUndefined()

  expect(() => {
    button.click()
  }).not.toThrow()

  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'auto', top: 0 })
})

test('BackToTop rebinds when reveal-after is added or removed', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  button.setAttribute('reveal-after', '200')

  expect(button.dataset.state).toBe('hidden')

  expect(button.hasAttribute('inert')).toBe(true)

  button.removeAttribute('reveal-after')

  expect(button.dataset.state).toBeUndefined()

  expect(button.hasAttribute('inert')).toBe(false)

  expect(button.hasAttribute('data-ui-back-to-top-reveal')).toBe(false)

  button.click()

  expect(scrollTo).toHaveBeenCalledTimes(1)
})

const press = (target: HTMLElement, type: 'keydown' | 'keyup', key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

test('BackToTop exposes button semantics and joins the tab order', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  expect(button.getAttribute('role')).toBe('button')

  expect(button.getAttribute('tabindex')).toBe('0')

  button.focus()

  expect(document.activeElement).toBe(button)
})

test('BackToTop keeps role and tabindex the author set', () => {
  document.body.innerHTML = '<lumen-back-to-top role="link" tabindex="-1">Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  expect(button.getAttribute('role')).toBe('link')

  expect(button.getAttribute('tabindex')).toBe('-1')
})

test('BackToTop activates on Enter and moves focus to the target', () => {
  document.body.innerHTML =
    '<main id="main">Content</main><lumen-back-to-top focus-target="#main">Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)
  const main = getElement('#main', HTMLElement)
  const clicks = vi.fn()

  button.addEventListener('click', clicks)

  button.focus()

  press(button, 'keydown', 'Enter')

  expect(clicks).toHaveBeenCalledTimes(1)

  expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', top: 0 })

  expect(document.activeElement).toBe(main)
})

test('BackToTop activates once on Space release without scrolling during presses or repeats', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  const keydown = press(button, 'keydown', ' ')

  expect(keydown.defaultPrevented).toBe(true)

  const repeatedKeydown = press(button, 'keydown', ' ', { repeat: true })

  expect(repeatedKeydown.defaultPrevented).toBe(true)

  expect(scrollTo).not.toHaveBeenCalled()

  press(button, 'keyup', ' ')

  press(button, 'keyup', ' ')

  expect(scrollTo).toHaveBeenCalledTimes(1)
})

test('BackToTop cancels a repeated Space without arming an activation', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)
  const repeatedKeydown = press(button, 'keydown', ' ', { repeat: true })

  expect(repeatedKeydown.defaultPrevented).toBe(true)

  press(button, 'keyup', ' ')

  expect(scrollTo).not.toHaveBeenCalled()
})

test('BackToTop ignores repeats, composition, cancelled presses, other keys, and child targets', () => {
  document.body.innerHTML = '<lumen-back-to-top><span id="label">Top</span></lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)
  const label = getElement('#label', HTMLElement)

  press(button, 'keydown', 'Enter', { repeat: true })

  press(button, 'keydown', 'Enter', { isComposing: true })

  press(button, 'keydown', 'a')

  press(label, 'keydown', 'Enter')

  button.addEventListener(
    'keydown',
    event => {
      event.preventDefault()
    },
    { capture: true, once: true }
  )

  press(button, 'keydown', 'Enter')

  // A Space released without a press on the host, or after the host lost focus, does nothing.
  press(button, 'keyup', ' ')

  press(button, 'keydown', ' ')

  button.dispatchEvent(new FocusEvent('blur'))

  press(button, 'keyup', ' ')

  expect(scrollTo).not.toHaveBeenCalled()
})

test('BackToTop keyboard handling survives rebinding without double activation', () => {
  document.body.innerHTML = '<lumen-back-to-top>Top</lumen-back-to-top>'

  const button = getElement('lumen-back-to-top', HTMLElement)

  button.setAttribute('reveal-after', '0')

  button.removeAttribute('reveal-after')

  button.remove()

  document.body.append(button)

  press(button, 'keydown', 'Enter')

  expect(scrollTo).toHaveBeenCalledTimes(1)
})

test('Pagination data mode renders page links, steps, and the current page', () => {
  document.body.innerHTML = '<lumen-pagination current="2" total="5" href-template="/blog/{page}/"></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)
  const pages = [...pagination.querySelectorAll('a.ui-pagination__link:not(.ui-pagination__step)')]
  const previous = getElement('[data-step="previous"]', HTMLAnchorElement)
  const next = getElement('[data-step="next"]', HTMLAnchorElement)

  expect(pagination.dataset.uiPaginationMode).toBe('data')

  expect(pagination.getAttribute('aria-label')).toBe('Pagination')

  expect(pagination.querySelector('ul.ui-pagination__list')?.getAttribute('role')).toBe('list')

  expect(pages.map(page => page.textContent)).toEqual(['1', '2', '3', '4', '5'])

  expect(pages.map(page => page.getAttribute('aria-current'))).toEqual([null, 'page', null, null, null])

  expect(pages[1]?.getAttribute('aria-label')).toBe('Page 2')

  expect(previous.getAttribute('href')).toBe('/blog/1/')

  expect(previous.rel).toBe('prev')

  expect(next.getAttribute('href')).toBe('/blog/3/')

  expect(next.rel).toBe('next')
})

test('Pagination collapses hidden runs and disables steps at the ends', () => {
  document.body.innerHTML = '<lumen-pagination current="1" total="12" href-template="?page={page}"></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)
  const previous = getElement('[data-step="previous"]', HTMLSpanElement)

  expect(previous.getAttribute('aria-disabled')).toBe('true')

  expect(pagination.querySelectorAll('[data-key="ellipsis-end"][aria-hidden="true"]')).toHaveLength(1)

  pagination.setAttribute('current', '12')

  expect(getElement('[data-step="next"]', HTMLSpanElement).getAttribute('aria-disabled')).toBe('true')

  expect(pagination.querySelectorAll('[data-key="ellipsis-start"]')).toHaveLength(1)

  expect(pagination.querySelectorAll('ul.ui-pagination__list')).toHaveLength(1)
})

test('Pagination renders no links for unsafe href templates', () => {
  document.body.innerHTML =
    '<lumen-pagination current="2" total="3" href-template="javascript:{page}"></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)
  const current = pagination.querySelector('[aria-current="page"]')

  expect(pagination.querySelectorAll('a')).toHaveLength(0)

  expect(current?.querySelector('.ui-sr-only')?.textContent).toBe('Page 2')

  expect(pagination.querySelectorAll('[aria-disabled="true"]')).toHaveLength(4)
})

test('Pagination applies localized labels without overriding an author aria-label', () => {
  document.body.innerHTML =
    '<lumen-pagination current="2" total="3" href-template="/p/{page}" label-navigation="Pages" label-previous="Back" label-next="Forward" label-page="Sheet {page}"></lumen-pagination><lumen-pagination id="named" aria-label="Results pages" current="1" total="2" href-template="/r/{page}" label-navigation="Results"></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)
  const named = getElement('#named', HTMLElement)

  expect(pagination.getAttribute('aria-label')).toBe('Pages')

  expect(getElement('[data-step="previous"]', HTMLAnchorElement).textContent).toBe('Back')

  expect(getElement('[data-step="next"]', HTMLAnchorElement).textContent).toBe('Forward')

  expect(pagination.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe('Sheet 2')

  pagination.setAttribute('label-navigation', 'Page navigation')

  expect(pagination.getAttribute('aria-label')).toBe('Page navigation')

  expect(named.getAttribute('aria-label')).toBe('Results pages')
})

test('Pagination keeps slot mode unchanged and restores children when data mode ends', () => {
  document.body.innerHTML = '<lumen-pagination><a href="/one">One</a></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)
  const slotted = getElement('a[href="/one"]', HTMLAnchorElement)

  expect(pagination.dataset.uiPaginationMode).toBeUndefined()

  expect(pagination.getAttribute('aria-label')).toBe('Pagination')

  expect(pagination.firstElementChild).toBe(slotted)

  pagination.setAttribute('total', '4')

  pagination.setAttribute('href-template', '/page/{page}')

  expect(pagination.querySelector('ul')).toBeNull()

  pagination.setAttribute('current', '3')

  expect(pagination.dataset.uiPaginationMode).toBe('data')

  expect(slotted.isConnected).toBe(false)

  pagination.removeAttribute('current')

  expect(pagination.querySelector('ul')).toBeNull()

  expect(pagination.dataset.uiPaginationMode).toBeUndefined()

  expect(pagination.firstElementChild).toBe(slotted)
})

test('Pagination data mode waits for parsing before capturing slot children', () => {
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

  const pagination = document.createElement('lumen-pagination')

  pagination.setAttribute('current', '2')

  pagination.setAttribute('total', '3')

  pagination.setAttribute('href-template', '/page/{page}')

  document.body.append(pagination)

  expect(pagination.querySelector('ul')).toBeNull()

  const fallback = document.createElement('a')

  fallback.href = '/fallback'

  pagination.append(fallback)

  vi.restoreAllMocks()

  document.dispatchEvent(new Event('DOMContentLoaded'))

  expect(pagination.dataset.uiPaginationMode).toBe('data')

  expect(pagination.querySelectorAll('ul')).toHaveLength(1)

  expect(fallback.isConnected).toBe(false)

  pagination.removeAttribute('current')

  expect(pagination.querySelector('ul')).toBeNull()

  expect(pagination.firstElementChild).toBe(fallback)
})

test('Pagination disconnected while loading does not render later', () => {
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')

  document.body.innerHTML = '<lumen-pagination current="1" total="2" href-template="/p/{page}"></lumen-pagination>'

  const pagination = getElement('lumen-pagination', HTMLElement)

  pagination.remove()

  vi.restoreAllMocks()

  document.dispatchEvent(new Event('DOMContentLoaded'))

  expect(pagination.querySelector('ul')).toBeNull()
})
