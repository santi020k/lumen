// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { createLumenThemeScript, type LumenThemeScriptOptions } from './theme-script.js'
import {
  commitLumenTheme,
  type LumenThemeChangeDetail,
  lumenThemeChangeEventName,
  restoreLumenStoredTheme,
  themeScriptMarker
} from './theme-toggle.js'

const root = document.documentElement

interface FakeMediaQuery {
  addEventListener: (type: string, listener: () => void) => void
  matches: boolean
}

let mediaListeners: (() => void)[] = []
let mediaQuery: FakeMediaQuery
// Every run leaves document listeners and observers behind; each test removes its own.
let cleanups: (() => void)[] = []
const announced: unknown[] = []

/**
 * The page's own window, where an inline script runs. Vitest copies its globals onto the test
 * realm, but a property jsdom doesn't define, such as `matchMedia`, has to be set on both.
 */
const pageWindow = (): object => {
  const dom: unknown = Reflect.get(globalThis, 'jsdom')
  const view: unknown = typeof dom === 'object' && dom !== null ? Reflect.get(dom, 'window') : undefined

  if (typeof view !== 'object' || view === null) throw new Error('The jsdom window is unavailable.')

  return view
}

const setMatchMedia = (value: unknown): void => {
  for (const target of [window, pageWindow()]) {
    Object.defineProperty(target, 'matchMedia', { configurable: true, value, writable: true })
  }
}

const setSystemDark = (matches: boolean): void => {
  mediaQuery.matches = matches

  for (const listener of mediaListeners) listener()
}

/** Runs the script the way a browser does: as an inline script element in the page's head. */
const run = (options?: LumenThemeScriptOptions): void => {
  const script = document.createElement('script')

  script.textContent = createLumenThemeScript(options)

  document.head.append(script)

  script.remove()
}

const themeColor = (): string | null =>
  document.head.querySelector('meta[name="theme-color"]:not([media])')?.getAttribute('content') ?? null

const flushObservers = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

const recordAnnouncement = (event: Event): void => {
  announced.push(event instanceof CustomEvent ? event.detail : undefined)
}

const isDetail = (value: unknown): value is LumenThemeChangeDetail =>
  typeof value === 'object' && value !== null && 'theme' in value

beforeEach(() => {
  root.removeAttribute('data-theme')

  root.removeAttribute('class')

  localStorage.clear()

  announced.length = 0

  mediaListeners = []

  mediaQuery = {
    addEventListener: (_type, listener) => {
      mediaListeners.push(listener)
    },
    matches: false
  }

  setMatchMedia(() => mediaQuery)

  const addEventListener = document.addEventListener.bind(document)

  vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
    addEventListener(type, listener, options)

    cleanups.push(() => {
      document.removeEventListener(type, listener, options)
    })
  })

  const BaseObserver = MutationObserver
  const page = pageWindow()

  class TrackedObserver extends BaseObserver {
    constructor(callback: MutationCallback) {
      super(callback)

      cleanups.push(() => {
        this.disconnect()
      })
    }
  }

  // The script reads the page's own MutationObserver, which vi.stubGlobal doesn't reach.
  Object.defineProperty(page, 'MutationObserver', { configurable: true, value: TrackedObserver, writable: true })

  cleanups.push(() => {
    Object.defineProperty(page, 'MutationObserver', { configurable: true, value: BaseObserver, writable: true })
  })

  window.addEventListener(lumenThemeChangeEventName, recordAnnouncement)
})

afterEach(() => {
  for (const cleanup of cleanups) cleanup()

  cleanups = []

  Reflect.deleteProperty(root, Symbol.for(themeScriptMarker))

  window.removeEventListener(lumenThemeChangeEventName, recordAnnouncement)

  document.head.replaceChildren()

  setMatchMedia(undefined)

  vi.restoreAllMocks()
})

describe('createLumenThemeScript', () => {
  it('follows the system scheme when nothing is saved', () => {
    mediaQuery.matches = true

    run()

    expect(root.dataset.theme).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
  })

  it('keeps following the system scheme and announces it until the visitor chooses', () => {
    run()

    expect(root.dataset.theme).toBe('light')

    setSystemDark(true)

    expect(root.dataset.theme).toBe('dark')
    expect(announced).toEqual([
      { followsSystem: true, previousTheme: 'light', storageKey: 'lumen-theme', theme: 'dark' }
    ])

    // Once a choice is saved, system changes leave the root alone.
    localStorage.setItem('lumen-theme', 'dark')

    setSystemDark(false)

    expect(root.dataset.theme).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
    expect(announced).toHaveLength(1)
  })

  it('restores a saved motion pause before first paint only when it is asked to', () => {
    localStorage.setItem('lumen-motion', 'paused')

    run()

    expect(root.hasAttribute('data-ui-motion')).toBe(false)

    root.dataset.uiMotion = 'calm'

    run({ motionStorageKey: 'lumen-motion' })

    expect(root.dataset.uiMotion).toBe('reduce')
    expect(root.dataset.uiMotionPrevious).toBe('calm')

    // A second run, for example after a client-side navigation, keeps the intensity to go back to.
    run({ motionStorageKey: 'lumen-motion' })

    expect(root.dataset.uiMotionPrevious).toBe('calm')

    root.removeAttribute('data-ui-motion')

    root.removeAttribute('data-ui-motion-previous')
  })

  it('prefers a saved choice under the shared storage key', () => {
    mediaQuery.matches = true

    localStorage.setItem('lumen-theme', 'light')

    run()

    expect(root.dataset.theme).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
  })

  it('reads custom keys and themes and treats any -dark theme as dark', () => {
    localStorage.setItem('site-theme', 'paper-dark')

    run({ darkTheme: 'paper-dark', lightTheme: 'paper', storageKey: 'site-theme' })

    expect(root.dataset.theme).toBe('paper-dark')
    expect(root.classList.contains('dark')).toBe(true)
  })

  it('ignores saved values outside the accepted themes', () => {
    localStorage.setItem('lumen-theme', 'unknown')

    run()

    expect(root.dataset.theme).toBe('light')

    localStorage.setItem('lumen-theme', 'sepia')

    run({ themes: ['sepia'] })

    expect(root.dataset.theme).toBe('sepia')
  })

  it('keeps a rejected theme out when a toggle mounts and still restores other storage keys', () => {
    localStorage.setItem('lumen-theme', 'retired-dark')
    localStorage.setItem('other-theme', 'paper-dark')

    run()

    expect(restoreLumenStoredTheme(root)).toBeUndefined()
    expect(root.dataset.theme).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('lumen-theme')).toBe('retired-dark')
    expect(restoreLumenStoredTheme(root, { storageKey: 'other-theme' })).toBe('paper-dark')
  })

  it('keeps the alias and later choices across toggle mounts and swaps when storage is read-only', () => {
    localStorage.setItem('lumen-theme', 'old-light')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('read-only')
    })

    run({ aliases: { 'old-light': 'light' } })

    expect(restoreLumenStoredTheme(root)).toBeUndefined()
    expect(root.dataset.theme).toBe('light')

    commitLumenTheme(root, 'dark')
    document.dispatchEvent(new Event('astro:after-swap'))

    expect(restoreLumenStoredTheme(root)).toBeUndefined()
    expect(root.dataset.theme).toBe('dark')
    expect(localStorage.getItem('lumen-theme')).toBe('old-light')
  })

  it('resumes following the system even when a stale preference cannot be removed', () => {
    localStorage.setItem('lumen-theme', 'dark')
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('read-only')
    })

    run()
    commitLumenTheme(root, 'light', { system: true })
    document.dispatchEvent(new Event('astro:after-swap'))

    expect(root.dataset.theme).toBe('light')

    setSystemDark(true)
    expect(root.dataset.theme).toBe('dark')
    setSystemDark(false)
    expect(root.dataset.theme).toBe('light')
  })

  it('rewrites values saved by an older version through aliases, ignoring prototype keys', () => {
    localStorage.setItem('theme', 'site-dark')

    run({ aliases: { 'site-dark': 'santi020k-dark' }, storageKey: 'theme' })

    expect(root.dataset.theme).toBe('santi020k-dark')
    expect(localStorage.getItem('theme')).toBe('santi020k-dark')

    for (const saved of ['__proto__', 'constructor', 'toString']) {
      localStorage.setItem('lumen-theme', saved)

      run({ aliases: { 'site-dark': 'dark' } })

      expect(root.dataset.theme).toBe('light')
    }
  })

  it('uses a pinned default theme instead of the system scheme', () => {
    mediaQuery.matches = true

    run({ defaultTheme: 'light' })

    expect(root.dataset.theme).toBe('light')
    expect(mediaListeners).toHaveLength(0)
  })

  it('remembers a toggle choice for the page when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    run()

    expect(root.dataset.theme).toBe('light')

    commitLumenTheme(root, 'dark')
    setSystemDark(false)

    root.removeAttribute('data-theme')

    document.dispatchEvent(new Event('astro:after-swap'))

    expect(root.dataset.theme).toBe('dark')
  })

  it('follows the system again after a system toggle returns to it', () => {
    run()

    commitLumenTheme(root, 'dark', { system: true })

    expect(localStorage.getItem('lumen-theme')).toBe('dark')

    commitLumenTheme(root, 'light', { system: true })

    expect(localStorage.getItem('lumen-theme')).toBeNull()

    setSystemDark(true)

    expect(root.dataset.theme).toBe('dark')
    expect(announced.filter(isDetail).map(detail => [detail.theme, detail.followsSystem])).toEqual([
      ['dark', undefined],
      ['light', true],
      ['dark', true]
    ])
  })

  it('works without matchMedia', () => {
    setMatchMedia(undefined)

    run()

    expect(root.dataset.theme).toBe('light')
  })

  it('keeps the page theme-color meta tag in step with the root', async () => {
    const pageMeta = document.createElement('meta')

    pageMeta.name = 'theme-color'
    pageMeta.content = '#abcdef'
    document.head.append(pageMeta)

    mediaQuery.matches = true

    run({ themeColor: { dark: '#111111', light: '#ffffff' } })

    expect(themeColor()).toBe('#111111')
    expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)

    root.dataset.theme = 'light'
    root.classList.remove('dark')

    await flushObservers()

    expect(themeColor()).toBe('#ffffff')
  })

  it('adds a theme-color meta tag when the page has none, and leaves media-specific ones alone', () => {
    const scheme = document.createElement('meta')

    scheme.name = 'theme-color'
    scheme.setAttribute('media', '(prefers-color-scheme: dark)')
    scheme.content = '#000000'
    document.head.append(scheme)

    run({ themeColor: { dark: '#111111', light: '#ffffff' } })

    expect(themeColor()).toBe('#ffffff')
    expect(scheme.content).toBe('#000000')
  })

  it('leaves theme-color alone without both colors', () => {
    run({ themeColor: { dark: '', light: '#ffffff' } })

    expect(document.querySelector('meta[name="theme-color"]')).toBeNull()
  })

  it('themes the incoming page before an Astro swap and restores it after', () => {
    localStorage.setItem('lumen-theme', 'dark')

    run()

    const incoming = document.implementation.createHTMLDocument('next')
    const beforeSwap = Object.assign(new Event('astro:before-swap'), { newDocument: incoming })

    document.dispatchEvent(beforeSwap)

    expect(incoming.documentElement.dataset.theme).toBe('dark')
    expect(incoming.documentElement.classList.contains('dark')).toBe(true)

    root.removeAttribute('data-theme')
    root.classList.remove('dark')

    document.dispatchEvent(new Event('astro:after-swap'))

    expect(root.dataset.theme).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
  })

  it('keeps every option inert inside an inline script element', () => {
    const script = createLumenThemeScript({
      aliases: { '</script><script>alert(1)</script>': 'dark' },
      darkTheme: 'ni\u2028ght',
      lightTheme: 'd\u2029ay',
      storageKey: '</SCRIPT>',
      themeColor: { dark: '<!--', light: '#fff' }
    })

    expect(script).not.toMatch(/<\/script/iu)
    expect(script).not.toContain('<!--')
    expect(script).not.toContain('\u2028')
    expect(script).not.toContain('\u2029')
  })

  it('drops unusable option values and falls back to the defaults', () => {
    const script = createLumenThemeScript({
      aliases: { empty: '', ok: 'dark' },
      darkTheme: '   ',
      storageKey: '',
      themes: ['', 'sepia', 'sepia']
    })

    expect(script).toContain('"k":"lumen-theme"')
    expect(script).toContain('"d":"dark"')
    expect(script).toContain('"t":["light","dark","sepia"]')
    expect(script).toContain('"a":{"ok":"dark"}')
  })

  it('grows linearly with long option values', () => {
    const long = 'a'.repeat(100_000)
    const script = createLumenThemeScript({ aliases: { [long]: long }, storageKey: long, themes: [long] })

    expect(script.length).toBeLessThan(450_000)
  })
})
