// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'

import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'
import { cleanupLoadMore, initLoadMore } from './runtime/features/load-more.js'
import { runtimeFeatures } from './runtime/features.js'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

type ObserverCallback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = []
  readonly callback: ObserverCallback
  disconnected = false

  constructor(callback: ObserverCallback) {
    this.callback = callback

    MockIntersectionObserver.instances.push(this)
  }

  observe(): void {
    this.disconnected = false
  }

  unobserve(): void {
    // The mock does not track individual targets.
  }

  disconnect(): void {
    this.disconnected = true
  }

  trigger(): void {
    this.callback([{ isIntersecting: true }])
  }
}

// Mirrors the LoadMore.astro output so the runtime is exercised against the real contract.
const rendered = (
  attributes = '',
  control = '<button class="ui-button ui-button--outline ui-load-more__button" data-slot="load-more-button" type="button">'
): string => `
<ul id="feed"><li>One</li><li>Two</li></ul>
<div class="ui-load-more" data-slot="load-more" data-ui-load-more data-state="idle" data-target="feed" data-label="Load more posts" ${attributes}>
  <span class="ui-load-more__sentinel" data-slot="load-more-sentinel" aria-hidden="true"></span>
  ${control}<span aria-hidden="true" class="ui-spinner" data-slot="load-more-spinner" hidden></span><span class="ui-button__content" data-slot="load-more-label">Load more posts</span>${control.startsWith('<a') ? '</a>' : '</button>'}
  <p class="ui-load-more__message" data-slot="load-more-message" data-state="idle" hidden></p>
  <span class="ui-load-more__status" data-slot="load-more-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

const query = <Type extends Element>(selector: string, type: new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const root = (): HTMLElement => query('[data-ui-load-more]', HTMLDivElement)
const feed = (): HTMLElement => query('#feed', HTMLUListElement)
const control = (): HTMLElement => query('[data-slot="load-more-button"]', HTMLElement)
const status = (): string => document.querySelector('[data-slot="load-more-status"]')?.textContent ?? ''

const append = (count: number): void => {
  for (let index = 0; index < count; index++) {
    const item = document.createElement('li')

    item.textContent = `Post ${String(index + 3)}`

    feed().append(item)
  }
}

const finish = async (update: (element: HTMLElement) => void): Promise<void> => {
  update(root())

  // The controller observes the root attributes; let the observer deliver the change.
  await Promise.resolve()

  vi.advanceTimersByTime(200)
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanupLoadMore()

  vi.useRealTimers()

  vi.unstubAllGlobals()

  MockIntersectionObserver.instances = []

  document.body.replaceChildren()
})

describe('LoadMore', () => {
  it('renders a native button, a hidden message, a polite status, and a no-script link fallback', async () => {
    const source = await read('./components/LoadMore.astro')

    expect(source).toContain('data-ui-load-more\n')
    expect(source).toContain('data-slot="load-more-sentinel" aria-hidden="true"')
    expect(source).toContain('type="button"')
    expect(source).toContain('href={safeHref}')
    expect(source).toContain('resolveLumenPaginationHref(href)')
    expect(source).toContain("aria-disabled={state === 'loading' ? 'true' : undefined}")
    expect(source).toContain("hidden={state === 'done'}")
    expect(source).toContain('data-slot="load-more-status" role="status" aria-live="polite" aria-atomic="true"')
    // Loading keeps the button focusable instead of disabling it.
    expect(source).not.toMatch(/(?<![\w-])disabled=\{/u)
  })

  it('registers a lazy runtime feature', () => {
    expect(runtimeFeatures.find(feature => feature.name === 'load-more')?.selector).toBe('[data-ui-load-more]')
  })

  it('click requests more, keeps focus on the button, and announces the added count', async () => {
    document.body.innerHTML = rendered()

    initLoadMore(document)

    const onRequest = vi.fn()

    document.addEventListener('ui:load-more', onRequest)

    control().focus()

    control().click()

    expect(onRequest).toHaveBeenCalledTimes(1)
    expect(root().dataset.state).toBe('loading')
    expect(root().hasAttribute('data-loading')).toBe(true)
    expect(control().getAttribute('aria-disabled')).toBe('true')
    expect(control().textContent).toBe('Loading…')

    append(4)

    await finish(element => {
      element.removeAttribute('data-loading')
    })

    expect(root().dataset.state).toBe('idle')
    expect(status()).toBe('4 items added')
    expect(document.activeElement).toBe(control())
    expect(control().textContent).toBe('Load more posts')

    document.removeEventListener('ui:load-more', onRequest)
  })

  it('moves focus to the first new item with data-focus-new-items', async () => {
    document.body.innerHTML = rendered('data-focus-new-items')

    initLoadMore(document)

    control().click()

    append(2)

    await finish(element => {
      element.removeAttribute('data-loading')
    })

    expect(document.activeElement).toBe(feed().children.item(2))
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1')
  })

  it('shows an error with a retry that reports retry: true', async () => {
    document.body.innerHTML = rendered()

    initLoadMore(document)

    const retries: boolean[] = []

    root().addEventListener('ui:load-more', event => {
      if (!(event instanceof CustomEvent)) return

      const detail: unknown = event.detail

      if (typeof detail === 'object' && detail !== null && 'retry' in detail) retries.push(detail.retry === true)
    })

    control().click()

    await finish(element => {
      element.removeAttribute('data-loading')

      element.setAttribute('data-error', '')
    })

    const message = query('[data-slot="load-more-message"]', HTMLParagraphElement)

    expect(root().dataset.state).toBe('error')
    expect(message.hidden).toBe(false)
    expect(message.textContent).toBe('Could not load more items.')
    expect(control().textContent).toBe('Try again')
    expect(status()).toBe('Could not load more items.')

    control().click()

    expect(retries).toEqual([false, true])
  })

  it('done hides the button and moves focus to the end message', async () => {
    document.body.innerHTML = rendered()

    initLoadMore(document)

    control().focus()

    control().click()

    await finish(element => {
      element.removeAttribute('data-loading')

      element.setAttribute('data-has-more', 'false')
    })

    const message = query('[data-slot="load-more-message"]', HTMLParagraphElement)

    expect(control().hidden).toBe(true)
    expect(message.textContent).toBe('No more items')
    expect(document.activeElement).toBe(message)
  })

  it('intercepts the fallback link with script', () => {
    document.body.innerHTML = rendered(
      '',
      '<a class="ui-button ui-load-more__button" data-slot="load-more-button" href="?page=2">'
    )

    initLoadMore(document)

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    control().dispatchEvent(click)

    expect(click.defaultPrevented).toBe(true)
    expect(root().dataset.state).toBe('loading')
  })

  it('auto mode requests once per load, never retries an error, and disconnects on cleanup', async () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    document.body.innerHTML = rendered('data-auto')

    initLoadMore(document)

    const onRequest = vi.fn()

    root().addEventListener('ui:load-more', onRequest)

    const observer = MockIntersectionObserver.instances[0]

    observer?.trigger()

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)

    await finish(element => {
      element.removeAttribute('data-loading')

      element.setAttribute('data-error', '')
    })

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)

    cleanupLoadMore()

    expect(observer?.disconnected).toBe(true)
  })

  it('skips markup owned by another adapter', () => {
    document.body.innerHTML = rendered('data-ui-owner="react"')

    initLoadMore(document)

    control().click()

    expect(root().dataset.state).toBe('idle')
  })
})
