// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { useThemeToggle } from './hooks.js'

const ThemeProbe = ({ defaultTheme }: { defaultTheme?: string | undefined }) => {
  const { setTheme, theme, toggleTheme } = useThemeToggle(defaultTheme)

  return createElement(
    'div',
    null,
    createElement('output', null, theme),
    createElement('button', { 'data-action': 'toggle', onClick: toggleTheme, type: 'button' }, 'Toggle'),
    createElement(
      'button',
      {
        'data-action': 'ocean',
        onClick: () => {
          setTheme('ocean')
        },
        type: 'button'
      },
      'Ocean'
    )
  )
}

const rootElement = document.documentElement
const announced: string[] = []
const mounted: Root[] = []

const recordThemeChange = (event: Event): void => {
  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

  announced.push(typeof detail === 'string' ? detail : '')
}

const stubMotion = (reducedMotion: boolean): void => {
  vi.stubGlobal('matchMedia', (query: string) =>
    Object.assign(new EventTarget(), { matches: reducedMotion && query.includes('reduce'), media: query })
  )
}

const mount = (defaultTheme?: string): HTMLElement => {
  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  mounted.push(root)

  act(() => {
    root.render(createElement(ThemeProbe, { defaultTheme }))
  })

  return container
}

const reportedTheme = (container: HTMLElement): string | null => container.querySelector('output')?.textContent ?? null

const click = (container: HTMLElement, action: string): void => {
  const button = container.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)

  if (!button) throw new Error(`Missing ${action} button`)

  act(() => {
    button.click()
  })
}

/** MutationObserver callbacks run as microtasks, so let them reach React before asserting. */
const flushRootObserver = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  stubMotion(true)

  rootElement.removeAttribute('data-theme')

  rootElement.removeAttribute('class')

  localStorage.clear()

  announced.length = 0

  window.addEventListener('theme-change', recordThemeChange)
})

afterEach(() => {
  act(() => {
    for (const root of mounted.splice(0)) root.unmount()
  })

  window.removeEventListener('theme-change', recordThemeChange)

  document.body.replaceChildren()

  document.body.removeAttribute('style')

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

test('leaves a theme the page set alone on mount', async () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem')

  for (const pageTheme of ['dark', 'ocean']) {
    rootElement.dataset.theme = pageTheme

    const container = mount()

    await flushRootObserver()

    expect(reportedTheme(container)).toBe(pageTheme)
    expect(rootElement.dataset.theme).toBe(pageTheme)
    expect(rootElement.classList.contains('dark')).toBe(false)
  }

  expect(setItem).not.toHaveBeenCalled()
  expect(announced).toEqual([])
})

test('reads a dark class as the dark theme', () => {
  rootElement.classList.add('dark')

  expect(reportedTheme(mount())).toBe('dark')
  expect(rootElement.hasAttribute('data-theme')).toBe(false)
})

test('reports the default without writing it when the root declares no theme', async () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem')

  expect(reportedTheme(mount())).toBe('light')
  expect(reportedTheme(mount('dark'))).toBe('dark')

  await flushRootObserver()

  expect(rootElement.hasAttribute('data-theme')).toBe(false)
  expect(rootElement.classList.contains('dark')).toBe(false)
  expect(setItem).not.toHaveBeenCalled()
  expect(announced).toEqual([])
})

test('restores a stored choice without saving or announcing it again', async () => {
  localStorage.setItem('theme', 'dark')

  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const container = mount()

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('dark')
  expect(rootElement.classList.contains('dark')).toBe(true)
  expect(reportedTheme(container)).toBe('dark')
  expect(setItem).not.toHaveBeenCalled()
  expect(announced).toEqual([])
})

test('toggles, saves and announces a theme the user picks', async () => {
  const container = mount()

  click(container, 'toggle')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('dark')
  expect(rootElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem('theme')).toBe('dark')
  expect(reportedTheme(container)).toBe('dark')

  click(container, 'toggle')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('light')
  expect(rootElement.classList.contains('dark')).toBe(false)
  expect(localStorage.getItem('theme')).toBe('light')

  click(container, 'ocean')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('ocean')
  expect(reportedTheme(container)).toBe('ocean')

  click(container, 'ocean')

  expect(announced).toEqual(['dark', 'light', 'ocean'])
})

test('follows root changes made outside the hook', async () => {
  const container = mount()

  rootElement.dataset.theme = 'dark'

  await flushRootObserver()

  expect(reportedTheme(container)).toBe('dark')

  rootElement.removeAttribute('data-theme')

  await flushRootObserver()

  expect(reportedTheme(container)).toBe('light')
})

test('renders the default theme on the server so hydration matches', () => {
  rootElement.dataset.theme = 'dark'

  expect(renderToString(createElement(ThemeProbe, {}))).toContain('<output>light</output>')
  expect(renderToString(createElement(ThemeProbe, { defaultTheme: 'dark' }))).toContain('<output>dark</output>')
})

test('starts the reveal overlay from the current page color', () => {
  stubMotion(false)

  vi.stubGlobal('requestAnimationFrame', () => 0)

  document.body.style.backgroundColor = 'rgb(12, 34, 56)'

  const container = mount()

  click(container, 'toggle')

  const overlay = document.body.lastElementChild

  if (!(overlay instanceof HTMLDivElement)) throw new Error('Expected the reveal overlay')

  expect(overlay.getAttribute('aria-hidden')).toBe('true')
  expect(overlay.style.backgroundColor).toBe('rgb(12, 34, 56)')
  expect(rootElement.dataset.theme).toBe('dark')
})
