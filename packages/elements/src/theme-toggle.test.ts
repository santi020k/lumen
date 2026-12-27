// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

interface ThemeChangeRecord {
  bubbles: boolean
  detail: unknown
  target: EventTarget | null
}

const root = document.documentElement

let listeners = new AbortController()

beforeAll(() => {
  defineLumenElements(['ThemeToggle'])
})

afterEach(() => {
  listeners.abort()

  listeners = new AbortController()

  document.body.replaceChildren()

  document.body.removeAttribute('style')

  for (const style of document.head.querySelectorAll('style[data-theme-toggle-test]')) style.remove()

  Reflect.deleteProperty(document, 'startViewTransition')

  root.removeAttribute('data-ui-theme-dots')

  root.removeAttribute('style')

  root.removeAttribute('data-theme')

  root.removeAttribute('class')

  localStorage.clear()

  vi.unstubAllGlobals()

  vi.restoreAllMocks()
})

const stubMediaQueries = (matchingQuery?: string): void => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    addEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
    matches: query === matchingQuery,
    media: query,
    onchange: null,
    removeEventListener: vi.fn()
  }))
}

const stubReducedMotion = (): void => {
  stubMediaQueries('(prefers-reduced-motion: reduce)')
}

const mountToggle = (attributes: Record<string, string> = {}): HTMLElement => {
  const toggle = document.createElement('lumen-theme-toggle')

  for (const [name, value] of Object.entries(attributes)) toggle.setAttribute(name, value)

  document.body.append(toggle)

  return toggle
}

const recordThemeChanges = (): ThemeChangeRecord[] => {
  const records: ThemeChangeRecord[] = []

  window.addEventListener(
    'ui:theme-change',
    event => {
      if (event instanceof CustomEvent) {
        records.push({ bubbles: event.bubbles, detail: event.detail, target: event.target })
      }
    },
    { signal: listeners.signal }
  )

  return records
}

/** Lets a test run the update and finish the view transition, as the browser does. */
const stubViewTransitions = () => {
  const updates: (() => void)[] = []
  let finish = (): void => undefined

  const start = vi.fn((update: () => void) => {
    updates.push(update)

    return {
      finished: new Promise<void>(resolve => {
        finish = resolve
      }),
      ready: Promise.resolve(),
      updateCallbackDone: Promise.resolve()
    }
  })

  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })

  return {
    finish: () => {
      finish()
    },
    start,
    update: () => {
      for (const update of updates.splice(0)) update()
    }
  }
}

const flushMutations = (): Promise<void> =>
  new Promise<void>(resolve => {
    queueMicrotask(resolve)
  })

const detailsOf = (records: ThemeChangeRecord[]): unknown[] => records.map(({ detail }) => detail)

const bubbledFrom = (records: ThemeChangeRecord[], target: EventTarget): boolean =>
  records.every(record => record.bubbles && record.target === target)

test('mounting leaves a theme the page set alone when nothing was saved', () => {
  root.dataset.theme = 'dark'

  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const changes = recordThemeChanges()
  const toggle = mountToggle()

  expect(toggle.getAttribute('role')).toBe('switch')
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  expect(root.dataset.theme).toBe('dark')
  expect(root.getAttribute('class')).toBeNull()
  expect(setItem).not.toHaveBeenCalled()
  expect(localStorage).toHaveLength(0)
  expect(changes).toEqual([])
})

test('mounting on a page without a theme writes nothing', () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const changes = recordThemeChanges()
  const toggle = mountToggle()

  expect(toggle.getAttribute('aria-checked')).toBe('false')
  expect(root.hasAttribute('data-theme')).toBe(false)
  expect(root.getAttribute('class')).toBeNull()
  expect(setItem).not.toHaveBeenCalled()
  expect(changes).toEqual([])
})

test('mounting restores a saved choice without saving or announcing it again', () => {
  localStorage.setItem('lumen-theme', 'dark')

  root.dataset.theme = 'light'

  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const changes = recordThemeChanges()
  const toggle = mountToggle()

  expect(root.dataset.theme).toBe('dark')
  expect(root.classList.contains('dark')).toBe(true)
  expect(toggle.getAttribute('aria-checked')).toBe('true')

  toggle.remove()

  document.body.append(toggle)

  expect(root.dataset.theme).toBe('dark')
  expect(setItem).not.toHaveBeenCalled()
  expect(changes).toEqual([])
})

test('toggling saves the choice under lumen-theme and announces it from the toggle to window', () => {
  stubReducedMotion()

  root.dataset.theme = 'light'

  const legacyChange = vi.fn()

  window.addEventListener('theme-change', legacyChange, { signal: listeners.signal })

  const changes = recordThemeChanges()
  const toggle = mountToggle()

  toggle.click()

  expect(root.dataset.theme).toBe('dark')
  expect(root.classList.contains('dark')).toBe(true)
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  expect(localStorage.getItem('lumen-theme')).toBe('dark')
  expect(localStorage.getItem('theme')).toBeNull()

  toggle.click()

  expect(root.dataset.theme).toBe('light')
  expect(root.classList.contains('dark')).toBe(false)
  expect(toggle.getAttribute('aria-checked')).toBe('false')
  expect(localStorage.getItem('lumen-theme')).toBe('light')
  expect(detailsOf(changes)).toEqual([
    { previousTheme: 'light', storageKey: 'lumen-theme', theme: 'dark' },
    { previousTheme: 'dark', storageKey: 'lumen-theme', theme: 'light' }
  ])
  expect(bubbledFrom(changes, toggle)).toBe(true)
  expect(legacyChange).not.toHaveBeenCalled()
})

test('storage-key names where the choice is saved and restored', () => {
  stubReducedMotion()

  localStorage.setItem('site-theme', 'dark')

  const changes = recordThemeChanges()
  const toggle = mountToggle({ 'storage-key': 'site-theme' })

  expect(root.dataset.theme).toBe('dark')
  expect(toggle.getAttribute('aria-checked')).toBe('true')

  toggle.click()

  expect(root.dataset.theme).toBe('light')
  expect(localStorage.getItem('site-theme')).toBe('light')
  expect(localStorage.getItem('lumen-theme')).toBeNull()
  expect(detailsOf(changes)).toEqual([{ previousTheme: 'dark', storageKey: 'site-theme', theme: 'light' }])
  expect(bubbledFrom(changes, toggle)).toBe(true)
})

test('system forgets the saved choice when the toggle returns to the system theme', () => {
  stubReducedMotion()

  root.dataset.theme = 'light'

  const changes = recordThemeChanges()
  const toggle = mountToggle({ system: '' })

  toggle.click()

  expect(localStorage.getItem('lumen-theme')).toBe('dark')

  toggle.click()

  expect(root.dataset.theme).toBe('light')
  expect(localStorage.getItem('lumen-theme')).toBeNull()
  expect(detailsOf(changes)).toEqual([
    { previousTheme: 'light', storageKey: 'lumen-theme', theme: 'dark' },
    { followsSystem: true, previousTheme: 'dark', storageKey: 'lumen-theme', theme: 'light' }
  ])
})

test('a theme ending in -dark counts as dark and switches to the light theme', () => {
  stubReducedMotion()

  root.dataset.theme = 'santi020k-dark'

  const toggle = mountToggle()

  expect(toggle.getAttribute('aria-checked')).toBe('true')

  toggle.click()

  expect(root.dataset.theme).toBe('light')
  expect(root.classList.contains('dark')).toBe(false)
  expect(toggle.getAttribute('aria-checked')).toBe('false')
})

test('a -dark theme switches to the named light theme, which switches back to the dark theme', () => {
  stubReducedMotion()

  root.dataset.theme = 'santi020k-dark'

  const toggle = mountToggle({ 'light-theme': 'santi020k-light' })

  toggle.click()

  expect(root.dataset.theme).toBe('santi020k-light')
  expect(toggle.getAttribute('aria-checked')).toBe('false')

  toggle.click()

  expect(root.dataset.theme).toBe('dark')
  expect(root.classList.contains('dark')).toBe(true)
  expect(toggle.getAttribute('aria-checked')).toBe('true')
})

test('light-theme and dark-theme name the themes the toggle switches between', () => {
  stubReducedMotion()

  const changes = recordThemeChanges()
  const toggle = mountToggle({ 'dark-theme': 'midnight', 'light-theme': 'paper' })

  expect(toggle.getAttribute('aria-checked')).toBe('false')

  toggle.click()

  expect(root.dataset.theme).toBe('midnight')
  expect(root.classList.contains('dark')).toBe(true)
  expect(toggle.getAttribute('aria-checked')).toBe('true')

  toggle.click()

  expect(root.dataset.theme).toBe('paper')
  expect(root.classList.contains('dark')).toBe(false)
  expect(toggle.getAttribute('aria-checked')).toBe('false')
  expect(localStorage.getItem('lumen-theme')).toBe('paper')
  expect(detailsOf(changes)).toEqual([
    { previousTheme: undefined, storageKey: 'lumen-theme', theme: 'midnight' },
    { previousTheme: 'midnight', storageKey: 'lumen-theme', theme: 'paper' }
  ])
  expect(bubbledFrom(changes, toggle)).toBe(true)
})

test('changing dark-theme updates the switch state', () => {
  root.dataset.theme = 'midnight'

  const toggle = mountToggle()

  expect(toggle.getAttribute('aria-checked')).toBe('false')

  toggle.setAttribute('dark-theme', 'midnight')

  expect(toggle.getAttribute('aria-checked')).toBe('true')

  toggle.removeAttribute('dark-theme')

  expect(toggle.getAttribute('aria-checked')).toBe('false')
})

test('aria-checked follows theme changes made outside the toggle', async () => {
  const toggle = mountToggle()

  expect(toggle.getAttribute('aria-checked')).toBe('false')

  root.dataset.theme = 'dark'

  await flushMutations()

  expect(toggle.getAttribute('aria-checked')).toBe('true')

  root.dataset.theme = 'light'

  await flushMutations()

  expect(toggle.getAttribute('aria-checked')).toBe('false')

  root.removeAttribute('data-theme')

  root.classList.add('dark')

  await flushMutations()

  expect(toggle.getAttribute('aria-checked')).toBe('true')

  root.classList.remove('dark')

  await flushMutations()

  expect(toggle.getAttribute('aria-checked')).toBe('false')
})

test('reconnecting keeps one root observer and one listener, and disconnecting stops observing', async () => {
  stubReducedMotion()

  const changes = recordThemeChanges()
  const toggle = mountToggle()

  for (let index = 0; index < 3; index += 1) {
    toggle.remove()

    document.body.append(toggle)
  }

  toggle.click()

  expect(changes).toHaveLength(1)

  await flushMutations()

  const setAttribute = vi.spyOn(toggle, 'setAttribute')

  root.dataset.theme = 'light'

  await flushMutations()

  expect(setAttribute.mock.calls.filter(([name]) => name === 'aria-checked')).toHaveLength(1)
  expect(toggle.getAttribute('aria-checked')).toBe('false')

  toggle.remove()

  setAttribute.mockClear()

  root.dataset.theme = 'dark'

  await flushMutations()

  expect(setAttribute.mock.calls.filter(([name]) => name === 'aria-checked')).toHaveLength(0)
  expect(toggle.getAttribute('aria-checked')).toBe('false')
})

test('the reveal overlay keeps the page background read before the theme changes', () => {
  stubMediaQueries()

  const style = document.createElement('style')

  style.dataset.themeToggleTest = ''

  style.textContent = [
    'body { background-color: rgb(250, 250, 250); }',
    ':root[data-theme="dark"] body { background-color: rgb(10, 10, 10); }'
  ].join('\n')

  document.head.append(style)

  root.dataset.theme = 'light'

  const pageBackground = getComputedStyle(document.body).backgroundColor
  const toggle = mountToggle()

  toggle.click()

  const overlay = document.body.querySelector('div[aria-hidden="true"]')

  if (!(overlay instanceof HTMLDivElement)) throw new Error('Expected the reveal overlay')

  expect(pageBackground).not.toBe('')
  expect(root.dataset.theme).toBe('dark')
  expect(getComputedStyle(document.body).backgroundColor).not.toBe(pageBackground)
  expect(overlay.style.backgroundColor).toBe(pageBackground)

  toggle.remove()

  expect(document.body.querySelector('div[aria-hidden="true"]')).toBeNull()
})

test('touch devices switch the theme without the reveal overlay', () => {
  stubMediaQueries('(hover: none) and (pointer: coarse)')

  const toggle = mountToggle()

  toggle.click()

  expect(root.dataset.theme).toBe('dark')
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  expect(document.body.querySelector('div[aria-hidden="true"]')).toBeNull()
})

test('dots spread the theme with a view transition and switch it once', async () => {
  stubMediaQueries()

  const transitions = stubViewTransitions()
  const changes = recordThemeChanges()
  const toggle = mountToggle({ transition: 'dots' })

  toggle.click()

  // A second press while the dots run is ignored.
  toggle.click()

  expect(transitions.start).toHaveBeenCalledOnce()
  expect(root.hasAttribute('data-ui-theme-dots')).toBe(true)
  expect(changes).toEqual([])

  transitions.update()

  expect(root.dataset.theme).toBe('dark')
  expect(localStorage.getItem('lumen-theme')).toBe('dark')
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  expect(detailsOf(changes)).toEqual([{ previousTheme: undefined, storageKey: 'lumen-theme', theme: 'dark' }])
  expect(bubbledFrom(changes, toggle)).toBe(true)

  transitions.finish()

  await flushMutations()

  expect(root.hasAttribute('data-ui-theme-dots')).toBe(false)
  expect(changes).toHaveLength(1)
})

test('dots switch the theme at once when the browser has no view transitions', () => {
  stubMediaQueries()

  const changes = recordThemeChanges()

  mountToggle({ transition: 'dots' }).click()

  expect(root.dataset.theme).toBe('dark')
  expect(changes).toHaveLength(1)
})

test('a toggle without a transition switches the theme at once', () => {
  stubMediaQueries()

  const { start } = stubViewTransitions()

  mountToggle({ transition: 'none' }).click()

  expect(root.dataset.theme).toBe('dark')
  expect(document.body.querySelector('div[aria-hidden="true"]')).toBeNull()
  expect(start).not.toHaveBeenCalled()
})
