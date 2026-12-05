// @vitest-environment jsdom
import { bindLumenSearchDialog, type LumenSearchProvider, type LumenSearchResults } from '@santi020k/lumen-core'
import { afterEach, beforeAll, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  defineLumenSearchDialog,
  defineLumenSearchDialogTrigger,
  LumenSearchDialogElement,
  LumenSearchDialogTriggerElement
} from './search-dialog.js'

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

const flush = async (): Promise<void> => {
  await new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

const host = (): LumenSearchDialogElement => {
  const element = document.querySelector('lumen-search-dialog')

  if (!(element instanceof LumenSearchDialogElement)) throw new Error('Missing lumen-search-dialog')

  return element
}

const dialog = (): HTMLDialogElement => {
  const element = host().querySelector('dialog')

  if (!(element instanceof HTMLDialogElement)) throw new Error('Missing native dialog')

  return element
}

const field = (): HTMLInputElement => {
  const element = dialog().querySelector('[data-slot="search-dialog-field"]')

  if (!(element instanceof HTMLInputElement)) throw new Error('Missing search field')

  return element
}

const link = (): HTMLAnchorElement => {
  const element = document.querySelector('[data-slot="search-dialog-trigger"]')

  if (!(element instanceof HTMLAnchorElement)) throw new Error('Missing trigger link')

  return element
}

const results = (): string[] =>
  Array.from(dialog().querySelectorAll('[data-slot="search-dialog-result"]'), item => item.textContent ?? '')

const status = (): string => dialog().querySelector('[role="status"]')?.textContent ?? ''

const type = async (value: string): Promise<void> => {
  field().value = value
  field().dispatchEvent(new Event('input', { bubbles: true }))

  await flush()
}

beforeAll(() => {
  defineLumenSearchDialog()
  defineLumenSearchDialogTrigger()
})

beforeEach(() => {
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
  document.body.innerHTML = ''
  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

describe('lumen-search-dialog', () => {
  it('renders the shared dialog markup with labels from attributes', () => {
    document.body.innerHTML = `
      <lumen-search-dialog id="site-search" title-label="Search docs" field-label="Find a page"
        results-label="{count} pages" shortcut="false"></lumen-search-dialog>`

    const native = dialog()

    expect(native.id).toBe('site-search-dialog')
    expect(native.classList.contains('ui-dialog')).toBe(true)
    expect(native.classList.contains('ui-search-dialog')).toBe(true)
    expect(native.hasAttribute('data-ui-search-dialog')).toBe(true)
    expect(native.hasAttribute('data-shortcut')).toBe(false)
    expect(native.getAttribute('aria-labelledby')).toBe('site-search-title')
    expect(native.getAttribute('aria-modal')).toBe('true')
    expect(native.getAttribute('data-results-label')).toBe('{count} pages')
    expect(native.querySelector('#site-search-title')?.textContent).toBe('Search docs')
    expect(native.querySelector('label')?.getAttribute('for')).toBe('site-search-query')
    expect(native.querySelector('label')?.textContent).toBe('Find a page')
    expect(field().id).toBe('site-search-query')
    expect(field().type).toBe('search')
    expect(native.querySelector('[data-slot="search-dialog-retry"]')?.hasAttribute('hidden')).toBe(true)
    expect(host().classList.contains('ui-dialog')).toBe(false)
  })

  it('updates labels and the shortcut when attributes change', async () => {
    document.body.innerHTML = '<lumen-search-dialog id="site-search"></lumen-search-dialog>'

    expect(dialog().hasAttribute('data-shortcut')).toBe(true)

    host().setAttribute('close-label', 'Done')
    host().setAttribute('shortcut', 'false')

    await flush()

    expect(dialog().querySelector('[data-slot="dialog-close"]')?.textContent).toBe('Done')
    expect(dialog().hasAttribute('data-shortcut')).toBe(false)
  })

  it('searches through the search property and drops stale responses', async () => {
    document.body.innerHTML = '<lumen-search-dialog id="site-search"></lumen-search-dialog>'

    const pending: ((value: LumenSearchResults) => void)[] = []
    const signals: AbortSignal[] = []

    host().search = (query, signal) =>
      new Promise<LumenSearchResults>(resolve => {
        signals.push(signal)
        pending.push(resolve)

        if (query === 'tokens') resolve([{ href: '/tokens/', title: 'Tokens' }])
      })

    host().show()

    await flush()

    await type('slow')
    await type('tokens')

    pending[0]?.([{ href: '/slow/', title: 'Slow' }])

    await flush()

    expect(signals[0]?.aborted).toBe(true)
    expect(results()).toEqual(['Tokens'])
    expect(status()).toBe('Results found: 1')
  })

  it('keeps a provider assigned before the element upgraded', async () => {
    document.body.innerHTML = '<lumen-search-dialog-early id="early"></lumen-search-dialog-early>'

    const element = document.querySelector('lumen-search-dialog-early')
    const search = vi.fn<LumenSearchProvider>(() => [{ href: '/early/', title: 'Early' }])

    if (!element) throw new Error('Missing pending element')

    // Before the definition exists, the assignment creates an own property on a plain HTMLElement.
    Reflect.set(element, 'search', search)

    customElements.define('lumen-search-dialog-early', class extends LumenSearchDialogElement {})

    if (!(element instanceof LumenSearchDialogElement)) throw new Error('Expected an upgraded element')

    expect(Object.hasOwn(element, 'search')).toBe(false)
    expect(element.search).toBe(search)

    element.show()

    await flush()

    const input = element.querySelector('[data-slot="search-dialog-field"]')

    if (!(input instanceof HTMLInputElement)) throw new Error('Missing search field')

    input.value = 'early'
    input.dispatchEvent(new Event('input', { bubbles: true }))

    await flush()

    expect(search).toHaveBeenCalledWith('early', expect.any(AbortSignal))
  })

  it('answers request events when no provider is set and reconnects cleanly', async () => {
    document.body.innerHTML = '<lumen-search-dialog id="site-search"></lumen-search-dialog>'

    const unbind = bindLumenSearchDialog('site-search', query => [{ href: `/${query}/`, title: query }])
    const element = host()

    element.remove()
    document.body.append(element)

    element.show()

    await flush()

    await type('guide')

    expect(results()).toEqual(['guide'])

    unbind()
  })

  it('closes from the close button and on Escape in the field', async () => {
    document.body.innerHTML = '<lumen-search-dialog id="site-search"></lumen-search-dialog>'

    host().show()

    await flush()

    field().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))

    expect(dialog().open).toBe(false)

    host().show()

    await flush()

    const close = dialog().querySelector('[data-slot="dialog-close"]')

    if (!(close instanceof HTMLButtonElement)) throw new Error('Missing close button')

    close.click()

    expect(dialog().open).toBe(false)
  })
})

describe('lumen-search-dialog-trigger', () => {
  it('prepares an authored fallback link and enhances it once the dialog is ready', async () => {
    document.body.innerHTML = `
      <lumen-search-dialog-trigger target="site-search"><a href="/search/">Find</a></lumen-search-dialog-trigger>
      <lumen-search-dialog id="site-search"></lumen-search-dialog>`

    await flush()

    const trigger = link()

    expect(document.querySelector('lumen-search-dialog-trigger')).toBeInstanceOf(LumenSearchDialogTriggerElement)
    expect(trigger.getAttribute('href')).toBe('/search/')
    expect(trigger.classList.contains('ui-search-dialog-trigger')).toBe(true)
    expect(trigger.getAttribute('data-ui-search-dialog-trigger')).toBe('site-search')
    expect(trigger.textContent).toContain('Find')
    expect(trigger.querySelector('kbd')?.getAttribute('aria-hidden')).toBe('true')
    expect(trigger.getAttribute('role')).toBe('button')
    expect(trigger.getAttribute('aria-controls')).toBe('site-search-dialog')

    trigger.click()

    await flush()

    expect(dialog().open).toBe(true)
    expect(document.activeElement).toBe(field())
  })

  it('creates a link from href and label, and falls back to a link when the dialog leaves', () => {
    document.body.innerHTML = `
      <lumen-search-dialog id="site-search"></lumen-search-dialog>
      <lumen-search-dialog-trigger target="site-search" href="/find/" label="Find"></lumen-search-dialog-trigger>`

    expect(link().getAttribute('href')).toBe('/find/')
    expect(link().textContent).toContain('Find')
    expect(link().getAttribute('role')).toBe('button')

    host().remove()

    expect(link().hasAttribute('role')).toBe(false)
  })
})
