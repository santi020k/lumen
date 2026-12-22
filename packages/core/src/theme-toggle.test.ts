// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, test, vi } from 'vitest'

import {
  applyLumenRootTheme,
  commitLumenTheme,
  isLumenDarkTheme,
  type LumenThemeChangeDetail,
  lumenThemeChangeEventName,
  lumenThemeStorageKey,
  observeLumenRootTheme,
  readLumenRootTheme,
  readLumenStoredTheme,
  resolveLumenNextTheme,
  resolveLumenSystemTheme,
  resolveLumenThemeToggleOptions,
  restoreLumenStoredTheme
} from './theme-toggle.js'

const root = document.documentElement

const changes: { detail: LumenThemeChangeDetail | undefined; target: EventTarget | null }[] = []

const isThemeChangeDetail = (value: unknown): value is LumenThemeChangeDetail =>
  typeof value === 'object' &&
  value !== null &&
  'theme' in value &&
  typeof value.theme === 'string' &&
  'storageKey' in value &&
  typeof value.storageKey === 'string'

const recordChange = (event: Event): void => {
  const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

  changes.push({ detail: isThemeChangeDetail(detail) ? detail : undefined, target: event.target })
}

beforeEach(() => {
  root.removeAttribute('data-theme')

  root.removeAttribute('class')

  localStorage.clear()

  changes.length = 0

  window.addEventListener(lumenThemeChangeEventName, recordChange)
})

afterEach(() => {
  window.removeEventListener(lumenThemeChangeEventName, recordChange)

  document.body.replaceChildren()

  vi.restoreAllMocks()
})

describe('theme toggle options', () => {
  it('fill the shared defaults and keep what is given', () => {
    expect(lumenThemeStorageKey).toBe('lumen-theme')
    expect(lumenThemeChangeEventName).toBe('ui:theme-change')
    expect(resolveLumenThemeToggleOptions()).toEqual({
      darkTheme: 'dark',
      lightTheme: 'light',
      storageKey: 'lumen-theme',
      system: false
    })
    expect(
      resolveLumenThemeToggleOptions({
        darkTheme: 'paper-dark',
        lightTheme: 'paper-light',
        storageKey: 'site-theme',
        system: true
      })
    ).toEqual({ darkTheme: 'paper-dark', lightTheme: 'paper-light', storageKey: 'site-theme', system: true })
    expect(resolveLumenThemeToggleOptions({ darkTheme: '', storageKey: '' })).toEqual({
      darkTheme: 'dark',
      lightTheme: 'light',
      storageKey: 'lumen-theme',
      system: false
    })
  })
})

describe('dark themes', () => {
  it('match the rule Lumen CSS uses', () => {
    expect(isLumenDarkTheme('dark')).toBe(true)
    expect(isLumenDarkTheme('paper-dark')).toBe(true)
    expect(isLumenDarkTheme('night', 'night')).toBe(true)
    expect(isLumenDarkTheme('dark', 'night')).toBe(true)
    expect(isLumenDarkTheme('light')).toBe(false)
    expect(isLumenDarkTheme('darkroom')).toBe(false)
    expect(isLumenDarkTheme('')).toBe(false)
    expect(isLumenDarkTheme(undefined)).toBe(false)
  })

  it('decide the next theme', () => {
    const options = { darkTheme: 'dark', lightTheme: 'light' }

    expect(resolveLumenNextTheme(undefined, options)).toBe('dark')
    expect(resolveLumenNextTheme('light', options)).toBe('dark')
    expect(resolveLumenNextTheme('ocean', options)).toBe('dark')
    expect(resolveLumenNextTheme('dark', options)).toBe('light')
    expect(resolveLumenNextTheme('santi020k-dark', options)).toBe('light')
    expect(resolveLumenNextTheme('paper-dark', { darkTheme: 'paper-dark', lightTheme: 'paper-light' })).toBe(
      'paper-light'
    )
  })

  it('stay a linear check on long theme names', () => {
    const name = `${'a-'.repeat(50_000)}dark`

    expect(isLumenDarkTheme(name)).toBe(true)
    expect(isLumenDarkTheme(`${name}x`)).toBe(false)
  })
})

describe('root theme', () => {
  it('reads data-theme first, then the dark class', () => {
    expect(readLumenRootTheme(root)).toBeUndefined()

    root.classList.add('dark')

    expect(readLumenRootTheme(root)).toBe('dark')
    expect(readLumenRootTheme(root, 'night')).toBe('night')

    root.dataset.theme = 'ocean'

    expect(readLumenRootTheme(root)).toBe('ocean')
  })

  it('keeps the dark class in step when applied', () => {
    applyLumenRootTheme(root, 'paper-dark')

    expect(root.dataset.theme).toBe('paper-dark')
    expect(root.classList.contains('dark')).toBe(true)

    applyLumenRootTheme(root, 'paper-light')

    expect(root.classList.contains('dark')).toBe(false)
  })
})

describe('stored theme', () => {
  it('reads nothing when storage is empty or blocked', () => {
    expect(readLumenStoredTheme()).toBeUndefined()

    localStorage.setItem('lumen-theme', '')

    expect(readLumenStoredTheme()).toBeUndefined()

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    expect(readLumenStoredTheme()).toBeUndefined()
  })

  it('is restored without writing a default, saving again, or announcing', () => {
    root.dataset.theme = 'ocean'

    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    expect(restoreLumenStoredTheme(root)).toBeUndefined()
    expect(root.dataset.theme).toBe('ocean')

    localStorage.setItem('site-theme', 'paper-dark')

    setItem.mockClear()

    expect(restoreLumenStoredTheme(root, { storageKey: 'site-theme' })).toBe('paper-dark')
    expect(root.dataset.theme).toBe('paper-dark')
    expect(root.classList.contains('dark')).toBe(true)
    expect(restoreLumenStoredTheme(root, { storageKey: 'site-theme' })).toBeUndefined()
    expect(setItem).not.toHaveBeenCalled()
    expect(changes).toEqual([])
  })
})

describe('committing a theme', () => {
  it('applies, saves and announces it from the source, bubbling to window', () => {
    const button = document.createElement('button')

    document.body.append(button)

    const detail = commitLumenTheme(root, 'dark', { source: button })

    expect(detail).toEqual({ previousTheme: undefined, storageKey: 'lumen-theme', theme: 'dark' })
    expect(root.dataset.theme).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('lumen-theme')).toBe('dark')
    expect(changes).toEqual([{ detail, target: button }])
  })

  it('reaches window from a toggle inside a shadow root', () => {
    const host = document.createElement('div')
    const button = document.createElement('button')

    host.attachShadow({ mode: 'open' }).append(button)

    document.body.append(host)

    commitLumenTheme(root, 'dark', { source: button })

    expect(changes.map(change => change.detail?.theme)).toEqual(['dark'])
    expect(changes[0]?.target).toBe(host)
  })

  it('announces from the root by default and reports the previous theme', () => {
    root.dataset.theme = 'light'

    commitLumenTheme(root, 'paper-dark', { storageKey: 'site-theme' })

    expect(changes).toEqual([
      { detail: { previousTheme: 'light', storageKey: 'site-theme', theme: 'paper-dark' }, target: root }
    ])
    expect(localStorage.getItem('site-theme')).toBe('paper-dark')
  })

  it('does nothing when the root already has the theme', () => {
    root.dataset.theme = 'dark'

    expect(commitLumenTheme(root, 'dark')).toBeUndefined()
    expect(localStorage.getItem('lumen-theme')).toBeNull()
    expect(changes).toEqual([])
  })

  it('forgets the saved choice when a system toggle returns to the system preference', () => {
    const setMatchMedia = (matches: boolean): void => {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: () => ({ matches }),
        writable: true
      })
    }

    setMatchMedia(true)

    root.dataset.theme = 'dark'

    commitLumenTheme(root, 'light', { system: true })

    expect(localStorage.getItem('lumen-theme')).toBe('light')

    const detail = commitLumenTheme(root, 'dark', { system: true })

    expect(detail).toEqual({ followsSystem: true, previousTheme: 'light', storageKey: 'lumen-theme', theme: 'dark' })
    expect(localStorage.getItem('lumen-theme')).toBeNull()
    expect(resolveLumenSystemTheme({ darkTheme: 'paper-dark' })).toBe('paper-dark')

    // Without the option, a choice that matches the system is still saved.
    commitLumenTheme(root, 'light')
    commitLumenTheme(root, 'dark')

    expect(localStorage.getItem('lumen-theme')).toBe('dark')

    setMatchMedia(false)

    expect(resolveLumenSystemTheme()).toBe('light')

    Reflect.deleteProperty(window, 'matchMedia')

    expect(resolveLumenSystemTheme()).toBeUndefined()
  })

  it('still switches when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'QuotaExceededError')
    })

    expect(commitLumenTheme(root, 'dark')?.theme).toBe('dark')
    expect(root.dataset.theme).toBe('dark')
  })
})

test('observes data-theme and class changes on the root until stopped', async () => {
  const onChange = vi.fn()
  const stop = observeLumenRootTheme(root, onChange)

  root.dataset.theme = 'dark'

  await Promise.resolve()

  expect(onChange).toHaveBeenCalledTimes(1)

  root.classList.add('dark')
  root.setAttribute('lang', 'en')

  await Promise.resolve()

  expect(onChange).toHaveBeenCalledTimes(2)

  stop()

  root.dataset.theme = 'light'

  await Promise.resolve()

  expect(onChange).toHaveBeenCalledTimes(2)
})
