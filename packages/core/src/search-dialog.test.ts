// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  bindLumenSearchDialog,
  createLumenSearchDialogController,
  isLumenSearchDialogEditableTarget,
  isLumenSearchDialogShortcut,
  type LumenSearchDialogController,
  type LumenSearchProvider,
  type LumenSearchResults,
  lumenSearchDialogDefaultLabels,
  lumenSearchDialogRequestEvent,
  normalizeLumenSearchResults,
  readLumenSearchDialogRequest,
  resolveLumenSearchDialogAttributes,
  resolveLumenSearchDialogKey,
  resolveLumenSearchDialogLabels,
  resolveLumenSearchDialogShortcutHint,
  resolveLumenSearchDialogStatusText,
  resolveLumenSearchResultHref
} from './search-dialog.js'

const base = 'https://example.com/docs/'

const markup = `
<a href="/search/" id="trigger" data-ui-search-dialog-trigger="site-search">
  <span>Search</span><kbd data-slot="search-dialog-shortcut" aria-hidden="true">Ctrl K</kbd>
</a>
<a href="/search/" id="other-trigger" data-ui-search-dialog-trigger="elsewhere">Other</a>
<textarea id="notes" aria-label="Notes"></textarea>
<dialog id="site-search" data-ui-search-dialog data-shortcut data-results-label="Found {count}">
  <h2 id="site-search-title">Search this site</h2>
  <label for="site-search-query">Search query</label>
  <input id="site-search-query" type="search" data-slot="search-dialog-field">
  <p role="status" data-slot="search-dialog-status"></p>
  <button type="button" data-slot="search-dialog-retry" hidden>Retry search</button>
  <ol data-slot="search-dialog-results"></ol>
</dialog>
<dialog id="other-dialog"><button type="button">Other</button></dialog>`

const keyInput = (key: string, overrides: Partial<KeyboardEventInit> = {}) => ({
  altKey: false,
  ctrlKey: false,
  defaultPrevented: false,
  isComposing: false,
  key,
  metaKey: false,
  repeat: false,
  shiftKey: false,
  ...overrides
})

const flush = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

const element = <T extends Element>(selector: string, guard: (value: Element) => value is T): T => {
  const found = document.querySelector(selector)

  if (!found || !guard(found)) throw new Error(`Missing ${selector}`)

  return found
}

const isDialog = (value: Element): value is HTMLDialogElement => value instanceof HTMLDialogElement
const isInput = (value: Element): value is HTMLInputElement => value instanceof HTMLInputElement
const isHtml = (value: Element): value is HTMLElement => value instanceof HTMLElement

const dialog = (): HTMLDialogElement => element('#site-search', isDialog)
const field = (): HTMLInputElement => element('#site-search-query', isInput)
const trigger = (): HTMLElement => element('#trigger', isHtml)
const status = (): string => element('[data-slot="search-dialog-status"]', isHtml).textContent ?? ''
const retry = (): HTMLElement => element('[data-slot="search-dialog-retry"]', isHtml)
const links = (): HTMLAnchorElement[] =>
  Array.from(document.querySelectorAll('[data-slot="search-dialog-result"]')).filter(
    (link): link is HTMLAnchorElement => link instanceof HTMLAnchorElement
  )

const openDialog = async (): Promise<void> => {
  dialog().showModal()

  await flush()
}

const type = async (value: string): Promise<void> => {
  field().value = value
  field().dispatchEvent(new Event('input', { bubbles: true }))

  await flush()
}

const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init })

  target.dispatchEvent(event)

  return event
}

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')
const controllers: LumenSearchDialogController[] = []

const create = (search?: LumenSearchProvider): LumenSearchDialogController => {
  const controller = createLumenSearchDialogController(dialog(), search ? { search: () => search } : {})

  controllers.push(controller)

  return controller
}

beforeEach(() => {
  document.body.innerHTML = markup

  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }

  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return

    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy()

  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  document.body.innerHTML = ''
})

describe('SearchDialog helpers', () => {
  it('trims labels and keeps defaults for blank values', () => {
    expect(resolveLumenSearchDialogLabels({ empty: '  Nothing here ', title: '   ', field: null })).toEqual({
      ...lumenSearchDialogDefaultLabels,
      empty: 'Nothing here'
    })
  })

  it('resolves status text and the result count', () => {
    const labels = resolveLumenSearchDialogLabels()

    expect(resolveLumenSearchDialogStatusText('idle', 0, labels)).toBe('')
    expect(resolveLumenSearchDialogStatusText('loading', 0, labels)).toBe('Searching…')
    expect(resolveLumenSearchDialogStatusText('results', 3, labels)).toBe('Results found: 3')
    expect(resolveLumenSearchDialogStatusText('results', 2, { ...labels, results: '{count} of {count}' })).toBe(
      '2 of 2'
    )
    expect(resolveLumenSearchDialogStatusText('empty', 0, labels)).toBe('No results found.')
    expect(resolveLumenSearchDialogStatusText('error', 0, labels)).toBe('Search could not be loaded.')
  })

  it('renders root attributes with an optional shortcut', () => {
    const labels = resolveLumenSearchDialogLabels()

    expect(resolveLumenSearchDialogAttributes('find', labels, true)).toMatchObject({
      'aria-labelledby': 'find-title',
      'data-shortcut': '',
      'data-ui-search-dialog': ''
    })
    expect(resolveLumenSearchDialogAttributes('find', labels, false)).not.toHaveProperty('data-shortcut')
  })

  it('treats query and meta as literal text, even when they contain replacement tokens', () => {
    const labels = resolveLumenSearchDialogLabels({ empty: 'No {query}', failure: '{query} / {query}' })
    expect(resolveLumenSearchDialogStatusText('empty', 0, labels, '$&{query}')).toBe('No $&{query}')
    expect(resolveLumenSearchDialogStatusText('error', 0, labels, '<b>')).toBe('<b> / <b>')
    expect(normalizeLumenSearchResults([{ href: '/a', meta: '  <em> ', title: 'A' }], base)[0]?.meta).toBe('<em>')
  })

  it('keeps only http and https result links', () => {
    expect(resolveLumenSearchResultHref('/guide/', base)).toBe('https://example.com/guide/')
    expect(resolveLumenSearchResultHref(' https://lumen.dev/a ', base)).toBe('https://lumen.dev/a')
    expect(resolveLumenSearchResultHref('javascript:alert(1)', base)).toBeUndefined()
    expect(resolveLumenSearchResultHref('data:text/html,hi', base)).toBeUndefined()
    expect(resolveLumenSearchResultHref('https://user:secret@example.com/', base)).toBeUndefined()
    expect(resolveLumenSearchResultHref('java\nscript:alert(1)', base)).toBeUndefined()
    expect(resolveLumenSearchResultHref('/a\\b', base)).toBeUndefined()
    expect(resolveLumenSearchResultHref(42, base)).toBeUndefined()
    expect(resolveLumenSearchResultHref('', base)).toBeUndefined()
  })

  it('rejects adversarial-length links in linear time', () => {
    const started = performance.now()

    expect(resolveLumenSearchResultHref(`${'a'.repeat(100_000)} ${'a'.repeat(100_000)}`, base)).toBeUndefined()
    expect(resolveLumenSearchResultHref(`/${'%'.repeat(200_000)}`, base)).toContain('%')
    expect(performance.now() - started).toBeLessThan(1000)
  })

  it('normalizes results, dropping unsafe, untitled and duplicate entries', () => {
    expect(
      normalizeLumenSearchResults(
        [
          { description: ' First ', href: '/a', title: ' A ' },
          { href: 'https://example.com/a', title: 'Duplicate' },
          { href: 'javascript:alert(1)', title: 'Unsafe' },
          { href: '/b', title: '   ' },
          { href: '/c' },
          null,
          'text',
          { description: 42, href: '/d', title: 'D' }
        ],
        base
      )
    ).toEqual([
      { description: 'First', href: 'https://example.com/a', title: 'A' },
      { href: 'https://example.com/d', title: 'D' }
    ])
    expect(normalizeLumenSearchResults({ href: '/a', title: 'A' }, base)).toEqual([])
  })

  it('resolves the keyboard model', () => {
    expect(resolveLumenSearchDialogKey(keyInput('Enter'), { count: 2, index: -1 })).toEqual({
      index: 0,
      type: 'follow'
    })
    expect(resolveLumenSearchDialogKey(keyInput('Enter'), { count: 2, index: 1 })).toBeUndefined()
    expect(resolveLumenSearchDialogKey(keyInput('ArrowDown'), { count: 2, index: -1 })).toEqual({
      index: 0,
      type: 'focus'
    })
    expect(resolveLumenSearchDialogKey(keyInput('ArrowUp'), { count: 3, index: -1 })).toEqual({
      index: 2,
      type: 'focus'
    })
    expect(resolveLumenSearchDialogKey(keyInput('ArrowDown'), { count: 3, index: 2 })).toEqual({
      index: 0,
      type: 'focus'
    })
    expect(resolveLumenSearchDialogKey(keyInput('ArrowUp'), { count: 3, index: 0 })).toEqual({
      index: 2,
      type: 'focus'
    })
    expect(resolveLumenSearchDialogKey(keyInput('ArrowDown'), { count: 0, index: -1 })).toBeUndefined()
    expect(
      resolveLumenSearchDialogKey(keyInput('ArrowDown', { shiftKey: true }), { count: 2, index: -1 })
    ).toBeUndefined()
    expect(
      resolveLumenSearchDialogKey(keyInput('Enter', { isComposing: true }), { count: 2, index: -1 })
    ).toBeUndefined()
    expect(resolveLumenSearchDialogKey(keyInput('Tab'), { count: 2, index: -1 })).toBeUndefined()
  })

  it('matches Ctrl+K and Command+K only', () => {
    expect(isLumenSearchDialogShortcut(keyInput('k', { ctrlKey: true }))).toBe(true)
    expect(isLumenSearchDialogShortcut(keyInput('K', { metaKey: true }))).toBe(true)
    expect(isLumenSearchDialogShortcut(keyInput('k', { ctrlKey: true, metaKey: true }))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('k', { ctrlKey: true, shiftKey: true }))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('k', { altKey: true, ctrlKey: true }))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('k', { ctrlKey: true, repeat: true }))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('k', { ctrlKey: true, isComposing: true }))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('k'))).toBe(false)
    expect(isLumenSearchDialogShortcut(keyInput('j', { ctrlKey: true }))).toBe(false)
  })

  it('recognizes editable shortcut targets', () => {
    document.body.innerHTML = `
      <input id="input"><textarea id="area"></textarea><div contenteditable id="rich"><b id="bold">B</b></div>
      <div contenteditable="false" id="off"></div><button type="button" id="button">Go</button>`

    for (const id of ['input', 'area', 'rich', 'bold']) {
      expect(isLumenSearchDialogEditableTarget(document.getElementById(id))).toBe(true)
    }

    for (const id of ['off', 'button']) {
      expect(isLumenSearchDialogEditableTarget(document.getElementById(id))).toBe(false)
    }

    expect(isLumenSearchDialogEditableTarget(null)).toBe(false)
    expect(isLumenSearchDialogEditableTarget(window)).toBe(false)
  })

  it('picks the shortcut hint for the platform', () => {
    expect(resolveLumenSearchDialogShortcutHint('MacIntel')).toBe('⌘K')
    expect(resolveLumenSearchDialogShortcutHint('iPhone')).toBe('⌘K')
    expect(resolveLumenSearchDialogShortcutHint('Win32')).toBe('Ctrl K')
    expect(resolveLumenSearchDialogShortcutHint('')).toBe('Ctrl K')
  })
})

describe('createLumenSearchDialogController', () => {
  it('turns matching fallback links into dialog triggers and back', () => {
    const controller = create(() => [])

    expect(dialog().hasAttribute('data-ready')).toBe(true)
    expect(trigger().getAttribute('role')).toBe('button')
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger().getAttribute('aria-controls')).toBe('site-search')
    expect(trigger().getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
    expect(trigger().hasAttribute('data-shortcut')).toBe(true)
    expect(document.getElementById('other-trigger')?.hasAttribute('role')).toBe(false)

    controller.destroy()

    expect(dialog().hasAttribute('data-ready')).toBe(false)
    expect(trigger().hasAttribute('role')).toBe(false)
    expect(trigger().hasAttribute('data-ready')).toBe(false)
  })

  it('stops announcing the shortcut when it is turned off', async () => {
    create(() => [])

    dialog().removeAttribute('data-shortcut')

    await flush()

    expect(trigger().hasAttribute('aria-keyshortcuts')).toBe(false)
    expect(press(document.body, 'k', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(dialog().open).toBe(false)
  })

  it('opens from a plain trigger click and leaves modified clicks to the link', async () => {
    create(() => [])

    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })

    trigger().dispatchEvent(modified)

    expect(modified.defaultPrevented).toBe(false)
    expect(dialog().open).toBe(false)

    const plain = new MouseEvent('click', { bubbles: true, cancelable: true })

    trigger().dispatchEvent(plain)

    await flush()

    expect(plain.defaultPrevented).toBe(true)
    expect(dialog().open).toBe(true)
    expect(document.activeElement).toBe(field())
  })

  it('opens from Space on the trigger', () => {
    create(() => [])

    expect(press(trigger(), ' ').defaultPrevented).toBe(true)
    expect(dialog().open).toBe(true)
  })

  it('renders sanitized results and announces the count', async () => {
    const search = vi.fn<LumenSearchProvider>(() => [
      { description: 'Start here', href: '/guide/', title: 'Guide' },
      { href: 'javascript:alert(1)', title: 'Unsafe' },
      { href: '/guide/', title: 'Duplicate' },
      { href: '/api/', title: 'API' }
    ])

    create(search)
    await openDialog()

    await type('  guide ')

    expect(search).toHaveBeenCalledWith('guide', expect.any(AbortSignal))
    expect(links().map(link => link.getAttribute('href'))).toEqual([
      new URL('/guide/', document.baseURI).href,
      new URL('/api/', document.baseURI).href
    ])
    expect(links()[0]?.textContent).toBe('GuideStart here')
    expect(status()).toBe('Found 2')
    expect(dialog().dataset.status).toBe('results')
  })

  it('aborts the previous request and drops its late response', async () => {
    const signals: AbortSignal[] = []
    const pending: ((results: LumenSearchResults) => void)[] = []

    create(
      (query, signal) =>
        new Promise<LumenSearchResults>(resolve => {
          signals.push(signal)
          pending.push(results => {
            resolve(results)
          })

          if (query === 'fast') resolve([{ href: '/fast/', title: 'Fast' }])
        })
    )
    await openDialog()

    await type('slow')

    expect(status()).toBe('Searching…')

    await type('fast')

    expect(signals[0]?.aborted).toBe(true)
    expect(signals[1]?.aborted).toBe(false)

    pending[0]?.([{ href: '/slow/', title: 'Slow' }])

    await flush()

    expect(links().map(link => link.textContent)).toEqual(['Fast'])
  })

  it('shows the failure status with a retry that searches again', async () => {
    let fail = true

    create(() => {
      if (fail) throw new Error('offline')

      return [{ href: '/back/', title: 'Back online' }]
    })
    await openDialog()

    await type('docs')

    expect(status()).toBe('Search could not be loaded.')
    expect(retry().hidden).toBe(false)

    fail = false
    retry().click()

    await flush()

    expect(document.activeElement).toBe(field())
    expect(retry().hidden).toBe(true)
    expect(links()).toHaveLength(1)
  })

  it('announces an empty result and clears the status for an empty query', async () => {
    create(() => [])
    await openDialog()

    await type('nothing')

    expect(status()).toBe('No results found.')

    await type('   ')

    expect(status()).toBe('')
    expect(dialog().dataset.status).toBe('idle')
  })

  it('moves focus with the arrow keys and follows the first result on Enter', async () => {
    create(() => [
      { href: '#one', title: 'One' },
      { href: '#two', title: 'Two' }
    ])
    await openDialog()

    await type('one')

    press(field(), 'ArrowUp')

    expect(document.activeElement).toBe(links()[1])

    press(links()[1] ?? field(), 'ArrowDown')

    expect(document.activeElement).toBe(links()[0])

    const followed = vi.fn((event: Event) => {
      event.preventDefault()
    })

    links()[0]?.addEventListener('click', followed)

    expect(press(field(), 'Enter').defaultPrevented).toBe(true)
    expect(followed).toHaveBeenCalledOnce()

    await flush()

    expect(dialog().open).toBe(false)
  })

  it('keeps the dialog open after a modified result click', async () => {
    create(() => [{ href: '#one', title: 'One' }])
    await openDialog()

    await type('one')

    links()[0]?.addEventListener('click', event => {
      event.preventDefault()
    })
    links()[0]?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }))

    await flush()

    expect(dialog().open).toBe(true)
  })

  it('closes on Escape from the field and returns focus to the trigger', async () => {
    create(() => [])

    trigger().focus()
    trigger().click()

    await flush()

    field().focus()
    expect(press(field(), 'Escape').defaultPrevented).toBe(true)
    expect(dialog().open).toBe(false)

    // The controller sees the close in a mutation observer callback, then waits one more task so
    // other close handlers can take focus first; only then does it return focus to the trigger.
    await flush()
    await flush()

    expect(document.activeElement).toBe(trigger())
  })

  it('ignores the shortcut in editable targets and while another dialog is open', async () => {
    create(() => [])

    const notes = element('#notes', isHtml)

    expect(press(notes, 'k', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(dialog().open).toBe(false)

    element('#other-dialog', isDialog).showModal()

    expect(press(document.body, 'k', { metaKey: true }).defaultPrevented).toBe(false)
    expect(dialog().open).toBe(false)

    element('#other-dialog', isDialog).close()

    expect(press(document.body, 'k', { metaKey: true }).defaultPrevented).toBe(true)
    expect(dialog().open).toBe(true)

    await flush()

    notes.focus()

    expect(press(document.body, 'k', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(field())
  })

  it('starts a fresh request each time the dialog opens', async () => {
    const search = vi.fn<LumenSearchProvider>(() => [{ href: '/a/', title: 'A' }])

    create(search)
    await openDialog()

    await type('a')

    dialog().close()

    await flush()

    expect(status()).toBe('')

    await openDialog()

    expect(search).toHaveBeenCalledTimes(2)
    expect(links()).toHaveLength(1)
  })

  it('asks the page with a request event when no provider is set', async () => {
    create()
    await openDialog()

    await type('missing')

    expect(status()).toBe('Search could not be loaded.')

    const unbind = bindLumenSearchDialog('site-search', query => [{ href: `/${query}/`, title: query }])

    retry().click()

    await flush()

    expect(links().map(link => link.textContent)).toEqual(['missing'])

    unbind()

    const cancel = (event: Event): void => {
      expect(readLumenSearchDialogRequest(event)?.query).toBe('handled')
      event.preventDefault()
    }

    document.addEventListener(lumenSearchDialogRequestEvent, cancel)

    await type('handled')

    document.removeEventListener(lumenSearchDialogRequestEvent, cancel)

    expect(dialog().dataset.status).toBe('idle')
  })

  it('reads only well-formed request details', () => {
    expect(readLumenSearchDialogRequest(new Event(lumenSearchDialogRequestEvent))).toBeUndefined()
    expect(
      readLumenSearchDialogRequest(new CustomEvent(lumenSearchDialogRequestEvent, { detail: { query: 'a' } }))
    ).toBeUndefined()
  })

  it('ignores responses after destroy', async () => {
    let resolveLate: (results: LumenSearchResults) => void = () => undefined
    const controller = create(
      () =>
        new Promise<LumenSearchResults>(resolve => {
          resolveLate = resolve
        })
    )

    await openDialog()

    await type('late')

    controller.destroy()
    resolveLate([{ href: '/late/', title: 'Late' }])

    await flush()

    expect(links()).toHaveLength(0)
  })
})
