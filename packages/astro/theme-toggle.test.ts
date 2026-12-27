// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { initThemeToggles } from './runtime/features/theme-toggle.js'
import { runtimeFeatures } from './runtime/features.js'

interface ToggleFixture {
  controlled?: boolean
  darkTheme?: string
  lightTheme?: string
  storageKey?: string
  system?: boolean
  transition?: string
}

interface RecordedChange {
  previousTheme: unknown
  storageKey: unknown
  target: EventTarget | null
  theme: unknown
}

const rootElement = document.documentElement
const announced: RecordedChange[] = []
let frames: FrameRequestCallback[] = []
// Removes every window listener a test adds, even when an assertion fails first.
let listeners = new AbortController()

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

const stubMotion = (reducedMotion: boolean): void => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion && query.includes('reduce'), media: query }))
}

// Mirrors the ThemeToggle.astro output so the runtime is exercised against the rendered contract.
const renderToggle = ({
  controlled = false,
  darkTheme = 'dark',
  lightTheme = 'light',
  storageKey = 'lumen-theme',
  system = false,
  transition
}: ToggleFixture = {}): HTMLButtonElement => {
  const toggle = document.createElement('button')

  toggle.className = 'ui-theme-toggle'

  toggle.type = 'button'

  toggle.dataset.darkTheme = darkTheme

  toggle.dataset.lightTheme = lightTheme

  toggle.dataset.slot = 'theme-toggle'

  toggle.dataset.storageKey = storageKey

  if (controlled) toggle.dataset.uiControlled = ''

  if (system) toggle.dataset.system = ''

  if (transition) toggle.dataset.transition = transition

  toggle.dataset.uiThemeToggle = ''

  toggle.textContent = 'Toggle color theme'

  document.body.append(toggle)

  return toggle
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

/** MutationObserver callbacks run as microtasks, so let them deliver before asserting. */
const flushRootObserver = async (): Promise<void> => {
  await Promise.resolve()
}

beforeEach(() => {
  frames = []

  stubMotion(true)

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))

  rootElement.removeAttribute('data-theme')

  rootElement.removeAttribute('class')

  localStorage.clear()

  announced.length = 0

  listeners = new AbortController()

  window.addEventListener('ui:theme-change', recordThemeChange, { signal: listeners.signal })
})

afterEach(() => {
  listeners.abort()

  document.body.replaceChildren()

  document.body.removeAttribute('style')

  Reflect.deleteProperty(document, 'startViewTransition')

  rootElement.removeAttribute('data-ui-theme-dots')

  rootElement.removeAttribute('style')

  rootElement.removeAttribute('data-theme')

  rootElement.removeAttribute('class')

  vi.useRealTimers()

  vi.restoreAllMocks()

  vi.unstubAllGlobals()
})

describe('ThemeToggle runtime', () => {
  it('registers a lazily loaded runtime feature for the toggle hook', () => {
    const feature = runtimeFeatures.find(candidate => candidate.name === 'theme-toggle')

    expect(feature?.selector).toBe('[data-ui-theme-toggle]')
  })

  it('leaves a theme the page set alone when nothing was saved', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    rootElement.dataset.theme = 'dark'

    const toggle = renderToggle()

    initThemeToggles(document)

    await flushRootObserver()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(rootElement.classList.contains('dark')).toBe(false)
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('dark')
    expect(setItem).not.toHaveBeenCalled()
    expect(announced).toEqual([])
  })

  it('keeps a dark class the page set beside a custom theme', async () => {
    rootElement.dataset.theme = 'classic'

    rootElement.classList.add('dark')

    renderToggle()

    initThemeToggles(document)

    await flushRootObserver()

    expect(rootElement.dataset.theme).toBe('classic')
    expect(rootElement.classList.contains('dark')).toBe(true)
    expect(announced).toEqual([])
  })

  it('reports the light theme without writing it when the root declares none', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const toggle = renderToggle({ darkTheme: 'paper-dark', lightTheme: 'paper-light' })

    initThemeToggles(document)

    await flushRootObserver()

    expect(rootElement.hasAttribute('data-theme')).toBe(false)
    expect(rootElement.classList.contains('dark')).toBe(false)
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(toggle.dataset.uiTheme).toBe('paper-light')
    expect(setItem).not.toHaveBeenCalled()
    expect(announced).toEqual([])
  })

  it('restores a saved choice without saving or announcing it again', async () => {
    localStorage.setItem('lumen-theme', 'paper-dark')

    rootElement.dataset.theme = 'light'

    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const toggle = renderToggle()

    initThemeToggles(document)

    await flushRootObserver()

    expect(rootElement.dataset.theme).toBe('paper-dark')
    expect(rootElement.classList.contains('dark')).toBe(true)
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('paper-dark')
    expect(setItem).not.toHaveBeenCalled()
    expect(announced).toEqual([])
  })

  it('restores only the choice saved under the toggle storage key', () => {
    localStorage.setItem('lumen-theme', 'light')

    localStorage.setItem('docs-theme', 'dark')

    renderToggle({ storageKey: 'docs-theme' })

    initThemeToggles(document)

    expect(rootElement.dataset.theme).toBe('dark')
  })

  it('reads a dark class as the toggle dark theme', () => {
    rootElement.classList.add('dark')

    const toggle = renderToggle({ darkTheme: 'night' })

    initThemeToggles(document)

    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('night')
    expect(rootElement.hasAttribute('data-theme')).toBe(false)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('light')
    expect(rootElement.classList.contains('dark')).toBe(false)
    expect(announced).toEqual([{ previousTheme: 'night', storageKey: 'lumen-theme', target: toggle, theme: 'light' }])
  })

  it('toggles, saves and announces a theme under the default storage key', () => {
    const toggle = renderToggle()

    initThemeToggles(document)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(rootElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('lumen-theme')).toBe('dark')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('dark')
    expect(announced).toEqual([{ previousTheme: undefined, storageKey: 'lumen-theme', target: toggle, theme: 'dark' }])

    toggle.click()

    expect(rootElement.dataset.theme).toBe('light')
    expect(rootElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('lumen-theme')).toBe('light')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(announced.at(-1)).toEqual({
      previousTheme: 'dark',
      storageKey: 'lumen-theme',
      target: toggle,
      theme: 'light'
    })
  })

  it('saves under a custom data-storage-key and announces that key', () => {
    const toggle = renderToggle({ storageKey: 'docs-theme' })

    initThemeToggles(document)

    toggle.click()

    expect(localStorage.getItem('docs-theme')).toBe('dark')
    expect(localStorage.getItem('lumen-theme')).toBeNull()
    expect(announced).toEqual([{ previousTheme: undefined, storageKey: 'docs-theme', target: toggle, theme: 'dark' }])
  })

  it('bubbles ui:theme-change from the toggle to window', () => {
    const toggle = renderToggle()
    const bubbles: boolean[] = []

    window.addEventListener(
      'ui:theme-change',
      event => {
        bubbles.push(event.bubbles)
      },
      { once: true, signal: listeners.signal }
    )

    initThemeToggles(document)

    toggle.click()

    expect(bubbles).toEqual([true])
    expect(announced[0]?.target).toBe(toggle)
  })

  it('switches any -dark theme to the light theme', () => {
    rootElement.dataset.theme = 'paper-dark'

    const toggle = renderToggle()

    initThemeToggles(document)

    expect(toggle.getAttribute('aria-pressed')).toBe('true')

    toggle.click()

    expect(rootElement.dataset.theme).toBe('light')
    expect(rootElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('lumen-theme')).toBe('light')
    expect(announced).toEqual([
      { previousTheme: 'paper-dark', storageKey: 'lumen-theme', target: toggle, theme: 'light' }
    ])
  })

  it('switches between a custom light and dark theme pair', () => {
    rootElement.dataset.theme = 'paper-light'

    const toggle = renderToggle({ darkTheme: 'paper-dark', lightTheme: 'paper-light' })

    initThemeToggles(document)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('paper-dark')
    expect(rootElement.classList.contains('dark')).toBe(true)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('paper-light')
    expect(rootElement.classList.contains('dark')).toBe(false)
  })

  it('forgets the saved choice when a system toggle returns to the system theme', () => {
    rootElement.dataset.theme = 'light'

    const toggle = renderToggle({ system: true })

    initThemeToggles(document)

    toggle.click()

    expect(localStorage.getItem('lumen-theme')).toBe('dark')

    toggle.click()

    expect(rootElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('lumen-theme')).toBeNull()
  })

  it('keeps controlled toggles from restoring, switching or saving the theme', async () => {
    localStorage.setItem('lumen-theme', 'dark')

    rootElement.dataset.theme = 'light'

    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const toggle = renderToggle({ controlled: true })

    initThemeToggles(document)

    toggle.click()

    await flushRootObserver()

    expect(rootElement.dataset.theme).toBe('light')
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(setItem).not.toHaveBeenCalled()
    expect(announced).toEqual([])

    // The owner switches the theme; the controlled toggle still reflects it.
    rootElement.dataset.theme = 'lumen-dark'

    await flushRootObserver()

    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('lumen-dark')
  })

  it('follows a root change made by another adapter or script', async () => {
    const toggle = renderToggle()

    initThemeToggles(document)

    expect(toggle.getAttribute('aria-pressed')).toBe('false')

    rootElement.dataset.theme = 'santi020k-dark'

    await flushRootObserver()

    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('santi020k-dark')

    rootElement.removeAttribute('data-theme')

    await flushRootObserver()

    expect(toggle.getAttribute('aria-pressed')).toBe('false')
    expect(toggle.dataset.uiTheme).toBe('light')

    rootElement.classList.add('dark')

    await flushRootObserver()

    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(toggle.dataset.uiTheme).toBe('dark')
  })

  it('updates the pressed state before ui:theme-change listeners run', () => {
    const toggle = renderToggle()
    const pressedWhenAnnounced: (string | null)[] = []
    const announcer = document.createElement('div')

    document.body.append(announcer)

    window.addEventListener(
      'ui:theme-change',
      () => {
        pressedWhenAnnounced.push(toggle.getAttribute('aria-pressed'))
      },
      { signal: listeners.signal }
    )

    initThemeToggles(document)

    // Another adapter commits a theme and announces it in the same task.
    rootElement.dataset.theme = 'dark'

    announcer.dispatchEvent(
      new CustomEvent('ui:theme-change', {
        bubbles: true,
        detail: { previousTheme: undefined, storageKey: 'lumen-theme', theme: 'dark' }
      })
    )

    toggle.click()

    expect(pressedWhenAnnounced).toEqual(['true', 'false'])
  })

  it('binds each toggle once and watches the root once across repeated initialization', async () => {
    const toggle = renderToggle()

    initThemeToggles(document)

    initThemeToggles(document)

    initThemeToggles(toggle)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(announced).toHaveLength(1)

    await flushRootObserver()

    const setAttribute = vi.spyOn(toggle, 'setAttribute')

    rootElement.dataset.theme = 'light'

    await flushRootObserver()

    expect(setAttribute.mock.calls.filter(([name]) => name === 'aria-pressed')).toHaveLength(1)
    expect(toggle.getAttribute('aria-pressed')).toBe('false')
  })

  it('syncs every toggle on the page, including ones added after the first initialization', () => {
    const first = renderToggle()

    initThemeToggles(document)

    const second = renderToggle({ controlled: true })

    initThemeToggles(second)

    first.click()

    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(second.getAttribute('aria-pressed')).toBe('true')
  })

  it('reveals the new theme behind an overlay of the page color captured before the switch', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    stubMotion(false)

    document.body.style.backgroundColor = 'rgb(255, 255, 255)'

    const pageColor = getComputedStyle(document.body).backgroundColor
    const toggle = renderToggle()

    // A theme stylesheet would repaint the page as soon as the root changes.
    window.addEventListener(
      'ui:theme-change',
      () => {
        document.body.style.backgroundColor = 'rgb(0, 0, 0)'
      },
      { once: true, signal: listeners.signal }
    )

    initThemeToggles(document)

    toggle.click()

    const overlay = document.querySelector<HTMLElement>('[data-ui-theme-transition]')

    expect(rootElement.dataset.theme).toBe('dark')
    expect(overlay?.getAttribute('aria-hidden')).toBe('true')
    expect(overlay?.style.backgroundColor).toBe(pageColor)
    expect(overlay?.style.backgroundColor).not.toBe('rgb(0, 0, 0)')
    expect(toggle.dataset.uiThemeAnimating).toBe('true')

    // A second press while the reveal runs is ignored.
    toggle.click()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(announced).toHaveLength(1)

    // Two frames start the reveal; the fallback timer ends it when no transitionend arrives.
    for (const frame of frames.splice(0)) frame(0)

    for (const frame of frames.splice(0)) frame(0)

    expect(overlay?.isConnected).toBe(true)

    vi.advanceTimersByTime(750)

    expect(overlay?.isConnected).toBe(false)
    expect(toggle.dataset.uiThemeAnimating).toBeUndefined()

    toggle.click()

    expect(rootElement.dataset.theme).toBe('light')
  })

  it('spreads the theme with a view transition when the toggle asks for dots', async () => {
    stubMotion(false)

    const transitions = stubViewTransitions()
    const toggle = renderToggle({ transition: 'dots' })

    initThemeToggles(document)

    toggle.focus()

    toggle.click()

    // A second press while the dots run is ignored.
    toggle.click()

    expect(transitions.start).toHaveBeenCalledOnce()
    expect(rootElement.hasAttribute('data-ui-theme-dots')).toBe(true)
    expect(announced).toEqual([])

    transitions.update()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('lumen-theme')).toBe('dark')
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(toggle)
    expect(document.querySelector('[data-ui-theme-transition]')).toBeNull()
    expect(announced).toEqual([{ previousTheme: undefined, storageKey: 'lumen-theme', target: toggle, theme: 'dark' }])

    transitions.finish()

    await flushRootObserver()

    expect(rootElement.hasAttribute('data-ui-theme-dots')).toBe(false)
    expect(announced).toHaveLength(1)
  })

  it('switches at once with dots when the browser has no view transitions', () => {
    stubMotion(false)

    const toggle = renderToggle({ transition: 'dots' })

    initThemeToggles(document)

    toggle.click()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(announced).toHaveLength(1)
  })

  it('switches at once without a transition, and keeps the circle for an unknown one', () => {
    stubMotion(false)

    const { start } = stubViewTransitions()
    const plain = renderToggle({ transition: 'none' })
    const unknown = renderToggle({ transition: 'squares' })

    initThemeToggles(document)

    plain.click()

    expect(rootElement.dataset.theme).toBe('dark')
    expect(document.querySelector('[data-ui-theme-transition]')).toBeNull()

    unknown.click()

    expect(rootElement.dataset.theme).toBe('light')
    expect(document.querySelector('[data-ui-theme-transition]')).not.toBeNull()
    expect(start).not.toHaveBeenCalled()
  })

  it('leaves the theme of a controlled toggle to its owner with every transition', () => {
    stubMotion(false)

    const { start } = stubViewTransitions()
    const toggles = ['dots', 'none'].map(transition => renderToggle({ controlled: true, transition }))

    initThemeToggles(document)

    for (const toggle of toggles) toggle.click()

    expect(start).not.toHaveBeenCalled()
    expect(rootElement.hasAttribute('data-theme')).toBe(false)
    expect(announced).toEqual([])
  })
})
