// @vitest-environment jsdom
import type { LumenSearchProvider, LumenSearchResults } from '@santi020k/lumen-core'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { SearchDialog, SearchDialogTrigger } from './index.js'

const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

const flush = async (): Promise<void> => {
  await act(async () => {
    await new Promise(resolve => {
      setTimeout(resolve, 0)
    })
  })
}

const query = <T extends Element>(selector: string, guard: (value: Element) => value is T): T => {
  const found = container.querySelector(selector)

  if (!found || !guard(found)) throw new Error(`Missing ${selector}`)

  return found
}

const isDialog = (value: Element): value is HTMLDialogElement => value instanceof HTMLDialogElement
const isInput = (value: Element): value is HTMLInputElement => value instanceof HTMLInputElement
const isAnchor = (value: Element): value is HTMLAnchorElement => value instanceof HTMLAnchorElement
const isHtml = (value: Element): value is HTMLElement => value instanceof HTMLElement

const dialog = (): HTMLDialogElement => query('dialog', isDialog)
const field = (): HTMLInputElement => query('[data-slot="search-dialog-field"]', isInput)
const trigger = (): HTMLAnchorElement => query('[data-slot="search-dialog-trigger"]', isAnchor)
const status = (): string => query('[data-slot="search-dialog-status"]', isHtml).textContent ?? ''
const links = (): HTMLAnchorElement[] =>
  Array.from(container.querySelectorAll('[data-slot="search-dialog-result"]')).filter(isAnchor)

const render = async (search?: LumenSearchProvider, shortcut = true): Promise<void> => {
  await act(async () => {
    root.render(
      <>
        <SearchDialogTrigger fallbackHref="/search/" target="site-search" />
        <SearchDialog id="site-search" search={search} shortcut={shortcut} />
      </>
    )
  })
}

const type = async (value: string): Promise<void> => {
  await act(async () => {
    field().value = value
    field().dispatchEvent(new Event('input', { bubbles: true }))
  })

  await flush()
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }

  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return

    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }

  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  vi.unstubAllGlobals()
})

describe('SearchDialog', () => {
  it('server-renders a fallback link and a labelled dialog', () => {
    const html = renderToStaticMarkup(
      <>
        <SearchDialogTrigger fallbackHref="/search/" label="Find" target="docs" />
        <SearchDialog id="docs" labels={{ title: 'Search docs' }} search={() => []} />
      </>
    )

    expect(html).toContain('href="/search/"')
    expect(html).toContain('data-ui-search-dialog-trigger="docs"')
    expect(html).toContain('<span>Find</span>')
    expect(html).not.toContain('role="button"')
    expect(html).toContain('data-ui-search-dialog=""')
    expect(html).toContain('data-shortcut=""')
    expect(html).toContain('aria-labelledby="docs-title"')
    expect(html).toContain('Search docs')
    expect(html).toContain('id="docs-query"')
    expect(html).toContain('role="status"')
  })

  it('enhances the trigger once the dialog mounts and opens the dialog from it', async () => {
    await render(() => [])

    expect(trigger().getAttribute('role')).toBe('button')
    expect(trigger().getAttribute('aria-controls')).toBe('site-search')
    expect(dialog().dataset.uiOwner).toBe('react')

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    await act(async () => {
      trigger().dispatchEvent(click)
    })

    await flush()

    expect(click.defaultPrevented).toBe(true)
    expect(dialog().open).toBe(true)
    expect(document.activeElement).toBe(field())
  })

  it('renders provider results and drops stale responses', async () => {
    const pending: ((results: LumenSearchResults) => void)[] = []
    const signals: AbortSignal[] = []

    await render(
      (value, signal) =>
        new Promise<LumenSearchResults>(resolve => {
          signals.push(signal)
          pending.push(resolve)

          if (value === 'tokens') resolve([{ description: 'Design tokens', href: '/tokens/', title: 'Tokens' }])
        })
    )

    await act(async () => {
      trigger().click()
    })

    await flush()

    await type('slow')
    await type('tokens')

    expect(signals[0]?.aborted).toBe(true)

    await act(async () => {
      pending[0]?.([{ href: '/slow/', title: 'Slow' }])
    })

    await flush()

    expect(links().map(link => link.textContent)).toEqual(['TokensDesign tokens'])
    expect(status()).toBe('Results found: 1')
  })

  it('closes through React state on Escape and when a result is followed', async () => {
    await render(() => [{ href: '#tokens', title: 'Tokens' }])

    await act(async () => {
      trigger().click()
    })

    await flush()

    await act(async () => {
      field().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' }))
    })

    await flush()

    expect(dialog().open).toBe(false)

    await act(async () => {
      trigger().click()
    })

    await flush()

    await type('tokens')

    await act(async () => {
      links()[0]?.addEventListener('click', event => {
        event.preventDefault()
      })
      links()[0]?.click()
    })

    await flush()

    expect(dialog().open).toBe(false)
  })

  it('opens with the shortcut unless it is turned off', async () => {
    await render(() => [], false)

    await act(async () => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ctrlKey: true, key: 'k' })
      )
    })

    expect(dialog().open).toBe(false)
    expect(trigger().hasAttribute('aria-keyshortcuts')).toBe(false)

    await render(() => [], true)

    await flush()

    expect(trigger().getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')

    await act(async () => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ctrlKey: true, key: 'k' })
      )
    })

    await flush()

    expect(dialog().open).toBe(true)
  })

  it('returns the trigger to a plain link when the dialog unmounts', async () => {
    await render(() => [])

    await act(async () => {
      root.render(<SearchDialogTrigger fallbackHref="/search/" target="site-search" />)
    })

    expect(trigger().hasAttribute('role')).toBe(false)
    expect(trigger().getAttribute('href')).toBe('/search/')
  })
})
