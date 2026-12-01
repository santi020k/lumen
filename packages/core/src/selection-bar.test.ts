// @vitest-environment jsdom
// cspell:words pliki plików plik pliku
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenSelectionBarController,
  createLumenThrottledAnnouncer,
  formatLumenSelectionCount,
  type LumenSelectionBarController,
  normalizeLumenSelectionCount,
  readLumenSelectionCountLabel,
  resolveLumenSelectionAnnouncement
} from './selection-bar.js'

describe('selection count helpers', () => {
  it.each([
    [3, 3],
    ['4', 4],
    [2.7, 2],
    [-1, 0],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
    ['', 0],
    ['abc', 0],
    [null, 0],
    [{}, 0]
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeLumenSelectionCount(input)).toBe(expected)
  })

  it('pluralizes with Intl.PluralRules and formats the count for the locale', () => {
    const label = { one: '{count} photo selected', other: '{count} photos selected' }

    expect(formatLumenSelectionCount(1, label, 'en')).toBe('1 photo selected')
    expect(formatLumenSelectionCount(3, label, 'en')).toBe('3 photos selected')
    expect(formatLumenSelectionCount(1200, label, 'en')).toBe('1,200 photos selected')
    expect(formatLumenSelectionCount(1200, label, 'de')).toBe('1.200 photos selected')
    expect(formatLumenSelectionCount(3, undefined, 'en')).toBe('3 selected')
  })

  it('uses locale categories such as few and many, falling back to other', () => {
    const label = { few: '{count} pliki', many: '{count} plików', one: '{count} plik', other: '{count} pliku' }

    expect(formatLumenSelectionCount(1, label, 'pl')).toBe('1 plik')
    expect(formatLumenSelectionCount(3, label, 'pl')).toBe('3 pliki')
    expect(formatLumenSelectionCount(5, label, 'pl')).toBe('5 plików')
    expect(formatLumenSelectionCount(2, { one: 'one', other: '{count} items' }, 'en')).toBe('2 items')
    expect(formatLumenSelectionCount(0, { other: '{count} items', zero: 'Nothing selected' }, 'en')).toBe(
      'Nothing selected'
    )
    expect(formatLumenSelectionCount(2, { one: 'one' }, 'en')).toBe('2 selected')
  })

  it('falls back to English for an invalid locale', () => {
    expect(formatLumenSelectionCount(2, '{count} selected', 'not a locale!')).toBe('2 selected')
  })

  it('reads attribute forms and a base label', () => {
    const attributes: Record<string, string> = { base: 'Selected: {count}', one: '{count} file' }

    expect(readLumenSelectionCountLabel(name => attributes[name])).toEqual({
      one: '{count} file',
      other: 'Selected: {count}'
    })
    expect(readLumenSelectionCountLabel(() => null)).toBe('{count} selected')
    expect(readLumenSelectionCountLabel(name => (name === 'base' ? 'X {count}' : undefined))).toBe('X {count}')
  })

  it('announces changes, the cleared message at 0, and nothing for no change', () => {
    expect(resolveLumenSelectionAnnouncement(1, 2, '2 selected', 'Cleared')).toBe('2 selected')
    expect(resolveLumenSelectionAnnouncement(2, 0, '0 selected', 'Cleared')).toBe('Cleared')
    expect(resolveLumenSelectionAnnouncement(2, 2, '2 selected', 'Cleared')).toBeUndefined()
  })
})

describe('createLumenThrottledAnnouncer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('writes at most one message per delay, and the latest wins', () => {
    const region = document.createElement('span')
    const announcer = createLumenThrottledAnnouncer(region, 500)

    announcer.announce('1 selected')
    announcer.announce('2 selected')
    announcer.announce('3 selected')

    expect(region.textContent).toBe('')

    vi.advanceTimersByTime(500)

    expect(region.textContent).toBe('3 selected')

    announcer.announce('4 selected')
    vi.advanceTimersByTime(499)

    expect(region.textContent).toBe('3 selected')

    vi.advanceTimersByTime(1)

    expect(region.textContent).toBe('4 selected')
  })

  it('destroy drops a queued message and clears the region', () => {
    const region = document.createElement('span')
    const announcer = createLumenThrottledAnnouncer(region, Number.NaN)

    announcer.announce('1 selected')
    announcer.destroy()
    vi.advanceTimersByTime(5000)

    expect(region.textContent).toBe('')
  })
})

const render = (count: number, attributes = ''): HTMLElement => {
  document.body.innerHTML = `
    <button id="before">Select</button>
    <div data-ui-selection-bar data-count="${String(count)}" ${attributes}>
      <div data-slot="selection-bar-panel" role="group" aria-label="Selection actions" ${count === 0 ? 'hidden' : ''}>
        <p data-slot="selection-bar-count"></p>
        <div data-slot="selection-bar-actions"><button id="action">Delete</button></div>
        <button data-slot="selection-bar-clear">Clear selection</button>
      </div>
      <span data-slot="selection-bar-status" role="status" aria-live="polite"></span>
    </div>`

  const root = document.querySelector('[data-ui-selection-bar]')

  if (!(root instanceof HTMLElement)) throw new Error('Expected a selection bar')

  return root
}

const flush = async (): Promise<void> => {
  await Promise.resolve()
}

describe('createLumenSelectionBarController', () => {
  let controller: LumenSelectionBarController | undefined

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    controller?.destroy()

    controller = undefined

    vi.useRealTimers()

    document.body.replaceChildren()
  })

  const panel = (root: HTMLElement): HTMLElement => {
    const element = root.querySelector('[data-slot="selection-bar-panel"]')

    if (!(element instanceof HTMLElement)) throw new Error('Expected a panel')

    return element
  }

  const status = (root: HTMLElement): string =>
    root.querySelector('[data-slot="selection-bar-status"]')?.textContent ?? ''

  it('hides the panel at 0 and shows the pluralized count otherwise, without an initial announcement', async () => {
    const root = render(0, 'data-label-one="{count} photo selected" data-label-other="{count} photos selected"')

    controller = createLumenSelectionBarController(root, { announceDelay: 100 })

    expect(panel(root).hidden).toBe(true)
    expect(root.dataset.state).toBe('closed')

    root.dataset.count = '1'
    await flush()

    expect(panel(root).hidden).toBe(false)
    expect(root.dataset.state).toBe('open')
    expect(root.querySelector('[data-slot="selection-bar-count"]')?.textContent).toBe('1 photo selected')
    expect(status(root)).toBe('')

    root.dataset.count = '2'
    await flush()
    root.dataset.count = '3'
    await flush()
    vi.advanceTimersByTime(100)

    expect(status(root)).toBe('3 photos selected')

    root.dataset.count = '0'
    await flush()
    vi.advanceTimersByTime(100)

    expect(panel(root).hidden).toBe(true)
    expect(status(root)).toBe('Selection cleared')
  })

  it('formats with data-locale before the ancestor language and follows its changes', async () => {
    const root = render(1200, 'data-label="{count} selected" data-locale="de"')
    const count = (): string => root.querySelector('[data-slot="selection-bar-count"]')?.textContent ?? ''

    document.body.lang = 'en'

    controller = createLumenSelectionBarController(root)

    expect(count()).toBe('1.200 selected')

    root.dataset.locale = 'en'
    await flush()

    expect(count()).toBe('1,200 selected')

    document.body.removeAttribute('lang')
  })

  it('the clear button dispatches ui:selection-clear with the count', () => {
    const root = render(2)
    const listener = vi.fn()

    root.addEventListener('ui:selection-clear', listener)

    controller = createLumenSelectionBarController(root)

    root.querySelector<HTMLButtonElement>('[data-slot="selection-bar-clear"]')?.click()

    expect(listener).toHaveBeenCalledOnce()
    expect(listener.mock.calls[0]?.[0]).toMatchObject({ detail: { count: 2 } })
  })

  it('Escape clears only when clear-on-escape is set and focus is inside the panel', () => {
    const listener = vi.fn()
    const plain = render(2)

    plain.addEventListener('ui:selection-clear', listener)

    controller = createLumenSelectionBarController(plain)

    document
      .getElementById('action')
      ?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

    expect(listener).not.toHaveBeenCalled()

    controller.destroy()

    const enabled = render(2, 'data-clear-on-escape')

    enabled.addEventListener('ui:selection-clear', listener)

    controller = createLumenSelectionBarController(enabled)

    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

    document.getElementById('action')?.dispatchEvent(event)

    expect(listener).toHaveBeenCalledOnce()
    expect(event.defaultPrevented).toBe(true)
  })

  it('returns focus to where it came from when the bar hides around it', async () => {
    const root = render(2)

    controller = createLumenSelectionBarController(root)

    const before = document.getElementById('before')
    const action = document.getElementById('action')

    before?.focus()
    action?.focus()

    root.dataset.count = '0'
    await flush()

    expect(document.activeElement).toBe(before)
  })

  it('destroy stops observing and drops queued announcements', async () => {
    const root = render(1)

    controller = createLumenSelectionBarController(root, { announceDelay: 100 })

    root.dataset.count = '2'
    await flush()
    controller.destroy()
    vi.advanceTimersByTime(100)
    root.dataset.count = '0'
    await flush()

    expect(status(root)).toBe('')
    expect(panel(root).hidden).toBe(false)

    controller = undefined
  })
})
