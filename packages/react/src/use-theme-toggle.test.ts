// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { type ThemeToggleOptions, useThemeToggle } from './hooks.js'

const ThemeProbe = ({ options }: { options?: ThemeToggleOptions | undefined }) => {
  const { isDark, setTheme, theme, toggleTheme } = useThemeToggle(options)

  return createElement(
    'div',
    null,
    createElement('output', { 'data-dark': String(isDark) }, theme),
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

interface RecordedChange {
  previousTheme: unknown
  storageKey: unknown
  target: EventTarget | null
  theme: unknown
}

const rootElement = document.documentElement
const announced: RecordedChange[] = []
const mounted: Root[] = []

const recordThemeChange = (event: Event): void => {
  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
  const fields: object = typeof detail === 'object' && detail !== null ? detail : {}

  announced.push({
    previousTheme: 'previousTheme' in fields ? fields.previousTheme : undefined,
    storageKey: 'storageKey' in fields ? fields.storageKey : undefined,
    target: event.target,
    theme: 'theme' in fields ? fields.theme : undefined
  })
}

const announcedThemes = (): unknown[] => announced.map(change => change.theme)

const stubMotion = (reducedMotion: boolean): void => {
  vi.stubGlobal('matchMedia', (query: string) =>
    Object.assign(new EventTarget(), { matches: reducedMotion && query.includes('reduce'), media: query })
  )
}

const mount = (options?: ThemeToggleOptions): HTMLElement => {
  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  mounted.push(root)

  act(() => {
    root.render(createElement(ThemeProbe, { options }))
  })

  return container
}

const output = (container: HTMLElement): HTMLOutputElement => {
  const element = container.querySelector('output')

  if (!element) throw new Error('Missing theme output')

  return element
}

const reportedTheme = (container: HTMLElement): string | null => output(container).textContent

const button = (container: HTMLElement, action: string): HTMLButtonElement => {
  const element = container.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)

  if (!element) throw new Error(`Missing ${action} button`)

  return element
}

const click = (container: HTMLElement, action: string): void => {
  const target = button(container, action)

  act(() => {
    target.click()
  })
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

  window.addEventListener('ui:theme-change', recordThemeChange)
})

afterEach(() => {
  act(() => {
    for (const root of mounted.splice(0)) root.unmount()
  })

  window.removeEventListener('ui:theme-change', recordThemeChange)

  document.body.replaceChildren()

  document.body.removeAttribute('style')

  Reflect.deleteProperty(document, 'startViewTransition')

  rootElement.removeAttribute('data-ui-theme-dots')

  rootElement.removeAttribute('style')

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

  const container = mount({ darkTheme: 'night' })

  expect(reportedTheme(container)).toBe('night')
  expect(output(container).dataset.dark).toBe('true')
  expect(rootElement.hasAttribute('data-theme')).toBe(false)
})

test('reports the default without writing it when the root declares no theme', async () => {
  const setItem = vi.spyOn(Storage.prototype, 'setItem')

  expect(reportedTheme(mount())).toBe('light')
  expect(reportedTheme(mount({ lightTheme: 'paper-light' }))).toBe('paper-light')
  expect(reportedTheme(mount({ defaultTheme: 'dark' }))).toBe('dark')

  await flushRootObserver()

  expect(rootElement.hasAttribute('data-theme')).toBe(false)
  expect(rootElement.classList.contains('dark')).toBe(false)
  expect(setItem).not.toHaveBeenCalled()
  expect(announced).toEqual([])
})

test('system forgets the saved choice when toggling back to the system theme', () => {
  rootElement.dataset.theme = 'light'

  const container = mount({ system: true })

  click(container, 'toggle')

  expect(localStorage.getItem('lumen-theme')).toBe('dark')

  click(container, 'toggle')

  expect(reportedTheme(container)).toBe('light')
  expect(localStorage.getItem('lumen-theme')).toBeNull()
  expect(announcedThemes()).toEqual(['dark', 'light'])
})

test('restores a choice saved under lumen-theme without saving or announcing it again', async () => {
  localStorage.setItem('lumen-theme', 'dark')

  const setItem = vi.spyOn(Storage.prototype, 'setItem')
  const container = mount()

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('dark')
  expect(rootElement.classList.contains('dark')).toBe(true)
  expect(reportedTheme(container)).toBe('dark')
  expect(setItem).not.toHaveBeenCalled()
  expect(announced).toEqual([])
})

test('ignores the old theme key unless it is the storage key', async () => {
  localStorage.setItem('theme', 'dark')

  mount()

  await flushRootObserver()

  expect(rootElement.hasAttribute('data-theme')).toBe(false)

  mount({ storageKey: 'theme' })

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('dark')
})

test('toggles, saves and announces a theme from the button the visitor used', async () => {
  const container = mount()
  const toggle = button(container, 'toggle')

  click(container, 'toggle')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('dark')
  expect(rootElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem('lumen-theme')).toBe('dark')
  expect(reportedTheme(container)).toBe('dark')
  expect(output(container).dataset.dark).toBe('true')
  expect(announced).toEqual([{ previousTheme: undefined, storageKey: 'lumen-theme', target: toggle, theme: 'dark' }])

  click(container, 'toggle')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('light')
  expect(rootElement.classList.contains('dark')).toBe(false)
  expect(localStorage.getItem('lumen-theme')).toBe('light')
  expect(announced.at(-1)).toMatchObject({ previousTheme: 'dark', theme: 'light' })
})

test('announces setTheme from the root and skips a theme the root already has', async () => {
  const container = mount()

  click(container, 'ocean')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('ocean')
  expect(reportedTheme(container)).toBe('ocean')
  expect(output(container).dataset.dark).toBe('false')

  click(container, 'ocean')

  expect(announcedThemes()).toEqual(['ocean'])
  expect(announced[0]?.target).toBe(rootElement)
})

test('switches between the configured themes and treats -dark themes as dark', async () => {
  const container = mount({ darkTheme: 'paper-dark', lightTheme: 'paper-light', storageKey: 'site-theme' })

  click(container, 'toggle')

  await flushRootObserver()

  expect(rootElement.dataset.theme).toBe('paper-dark')
  expect(rootElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem('site-theme')).toBe('paper-dark')
  expect(localStorage.getItem('lumen-theme')).toBeNull()
  expect(announced.at(-1)?.storageKey).toBe('site-theme')

  rootElement.dataset.theme = 'santi020k-dark'

  await flushRootObserver()

  click(container, 'toggle')

  expect(rootElement.dataset.theme).toBe('paper-light')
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

  expect(renderToString(createElement(ThemeProbe, {}))).toContain('>light</output>')
  expect(renderToString(createElement(ThemeProbe, { options: { defaultTheme: 'dark' } }))).toContain('>dark</output>')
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

test('spreads the theme with a view transition when asked for dots', async () => {
  stubMotion(false)

  const transitions = stubViewTransitions()
  const container = mount({ transition: 'dots' })

  click(container, 'toggle')

  // A second press while the dots run is ignored.
  click(container, 'toggle')

  expect(transitions.start).toHaveBeenCalledOnce()
  expect(rootElement.hasAttribute('data-ui-theme-dots')).toBe(true)
  expect(announced).toEqual([])

  act(() => {
    transitions.update()
  })

  await flushRootObserver()

  expect(reportedTheme(container)).toBe('dark')
  expect(localStorage.getItem('lumen-theme')).toBe('dark')
  expect(announced).toEqual([
    { previousTheme: undefined, storageKey: 'lumen-theme', target: button(container, 'toggle'), theme: 'dark' }
  ])

  transitions.finish()

  await flushRootObserver()

  expect(rootElement.hasAttribute('data-ui-theme-dots')).toBe(false)
  expect(announced).toHaveLength(1)
})

test('switches at once with dots when the browser has no view transitions', () => {
  stubMotion(false)

  const container = mount({ transition: 'dots' })

  click(container, 'toggle')

  expect(rootElement.dataset.theme).toBe('dark')
  expect(announcedThemes()).toEqual(['dark'])
})

test('switches at once without a transition', () => {
  stubMotion(false)

  const { start } = stubViewTransitions()
  const container = mount({ transition: 'none' })

  click(container, 'toggle')

  expect(rootElement.dataset.theme).toBe('dark')
  expect(document.body.lastElementChild).toBe(container)
  expect(start).not.toHaveBeenCalled()
})
