// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenLoadMoreController,
  focusLumenLoadMoreItem,
  type LumenLoadMoreController,
  type LumenLoadMoreDetail,
  lumenLoadMoreAddedLabelAttributes,
  lumenLoadMoreDefaults,
  observeLumenLoadMoreSentinel,
  readLumenLoadMoreAddedLabel,
  resolveLumenLoadMoreAnnouncement,
  resolveLumenLoadMoreButtonText,
  resolveLumenLoadMoreErrorMessage,
  resolveLumenLoadMoreState
} from './load-more.js'

type ObserverCallback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = []
  readonly callback: ObserverCallback
  readonly options: IntersectionObserverInit | undefined
  readonly observed = new Set<Element>()
  disconnected = false

  constructor(callback: ObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback

    this.options = options

    MockIntersectionObserver.instances.push(this)
  }

  observe(element: Element): void {
    this.observed.add(element)
  }

  unobserve(element: Element): void {
    this.observed.delete(element)
  }

  disconnect(): void {
    this.disconnected = true

    this.observed.clear()
  }

  trigger(isIntersecting = true): void {
    this.callback([{ isIntersecting }])
  }
}

const isDetail = (value: unknown): value is LumenLoadMoreDetail =>
  typeof value === 'object' && value !== null && 'retry' in value && typeof value.retry === 'boolean'

const markup = (attributes = ''): string => `
<ul id="feed"><li>One</li><li>Two</li></ul>
<div class="ui-load-more" data-slot="load-more" data-ui-load-more data-state="idle" data-target="feed" ${attributes}>
  <span class="ui-load-more__sentinel" data-slot="load-more-sentinel" aria-hidden="true"></span>
  <button class="ui-button ui-load-more__button" data-slot="load-more-button" type="button"><span aria-hidden="true" class="ui-spinner" data-slot="load-more-spinner" hidden></span><span class="ui-button__content" data-slot="load-more-label">Load more</span></button>
  <p class="ui-load-more__message" data-slot="load-more-message" hidden></p>
  <span class="ui-load-more__status" data-slot="load-more-status" role="status" aria-live="polite" aria-atomic="true"></span>
</div>`

const element = <Type extends Element>(selector: string, type: new () => Type): Type => {
  const found = document.querySelector(selector)

  if (!(found instanceof type)) throw new Error(`Expected ${selector}`)

  return found
}

const root = (): HTMLElement => element('[data-ui-load-more]', HTMLDivElement)
const button = (): HTMLButtonElement => element('[data-slot="load-more-button"]', HTMLButtonElement)
const message = (): HTMLElement => element('[data-slot="load-more-message"]', HTMLParagraphElement)
const status = (): string => document.querySelector('[data-slot="load-more-status"]')?.textContent ?? ''
const feed = (): HTMLElement => element('#feed', HTMLUListElement)

const append = (count: number): void => {
  for (let index = 0; index < count; index++) {
    const item = document.createElement('li')

    item.textContent = `New ${String(index + 1)}`

    feed().append(item)
  }
}

describe('load more helpers', () => {
  it('resolves state with loading, error, done, idle precedence', () => {
    expect(resolveLumenLoadMoreState({})).toBe('idle')
    expect(resolveLumenLoadMoreState({ hasMore: false })).toBe('done')
    expect(resolveLumenLoadMoreState({ error: true, hasMore: false })).toBe('error')
    expect(resolveLumenLoadMoreState({ error: 'Network down', loading: true })).toBe('loading')
    expect(resolveLumenLoadMoreState({ error: '   ' })).toBe('idle')
    expect(resolveLumenLoadMoreState({ error: false })).toBe('idle')
  })

  it('uses a custom error message or the default label', () => {
    expect(resolveLumenLoadMoreErrorMessage(' Offline ')).toBe('Offline')
    expect(resolveLumenLoadMoreErrorMessage(true)).toBe(lumenLoadMoreDefaults.errorLabel)
    expect(resolveLumenLoadMoreErrorMessage(true, 'Failed')).toBe('Failed')
  })

  it('labels the button for each state', () => {
    const labels = { label: 'More', loadingLabel: 'Wait', retryLabel: 'Retry' }

    expect(resolveLumenLoadMoreButtonText('idle', labels)).toBe('More')
    expect(resolveLumenLoadMoreButtonText('loading', labels)).toBe('Wait')
    expect(resolveLumenLoadMoreButtonText('error', labels)).toBe('Retry')
    expect(resolveLumenLoadMoreButtonText('done', labels)).toBe('More')
  })

  it('announces pluralized counts, the loaded fallback, the end, and errors', () => {
    expect(resolveLumenLoadMoreAnnouncement({ added: 1, locale: 'en', state: 'idle' })).toBe('1 item added')
    expect(resolveLumenLoadMoreAnnouncement({ added: 1200, locale: 'en', state: 'idle' })).toBe('1,200 items added')
    expect(resolveLumenLoadMoreAnnouncement({ added: undefined, state: 'idle' })).toBe('More items loaded')
    expect(resolveLumenLoadMoreAnnouncement({ added: 3, locale: 'en', state: 'done' })).toBe(
      '3 items added No more items'
    )
    expect(resolveLumenLoadMoreAnnouncement({ added: 0, state: 'done' })).toBe('No more items')
    expect(resolveLumenLoadMoreAnnouncement({ added: 0, state: 'idle' })).toBeUndefined()
    expect(resolveLumenLoadMoreAnnouncement({ added: 2, errorMessage: 'Offline', state: 'error' })).toBe('Offline')
    expect(resolveLumenLoadMoreAnnouncement({ added: 2, state: 'loading' })).toBeUndefined()
    expect(
      resolveLumenLoadMoreAnnouncement({ added: 2, addedLabel: '{count} new posts', locale: 'en', state: 'idle' })
    ).toBe('2 new posts')
  })

  it('reads added label attributes and keeps the default when none are authored', () => {
    const attributes: Record<string, string> = { 'added-label': '{count} posts', 'added-label-one': '{count} post' }

    expect(readLumenLoadMoreAddedLabel(name => attributes[name])).toEqual({
      one: '{count} post',
      other: '{count} posts'
    })
    expect(readLumenLoadMoreAddedLabel(() => null)).toEqual(lumenLoadMoreDefaults.addedLabel)
    expect(readLumenLoadMoreAddedLabel(name => (name === 'added-label' ? 'Loaded {count}' : null))).toBe(
      'Loaded {count}'
    )
    expect(lumenLoadMoreAddedLabelAttributes({ one: '{count} post', other: ' ' }, 'data-')).toEqual({
      'data-added-label-one': '{count} post'
    })
    expect(lumenLoadMoreAddedLabelAttributes('{count} posts')).toEqual({ 'added-label': '{count} posts' })
    expect(lumenLoadMoreAddedLabelAttributes(undefined)).toEqual({})
  })

  it('focuses a feed item with a temporary tabindex and rejects missing items', () => {
    document.body.innerHTML = '<ul id="feed"><li>One</li><li><a href="#x">Two</a></li></ul>'

    const item = feed().children.item(0)

    expect(focusLumenLoadMoreItem(feed(), 0)).toBe(true)
    expect(document.activeElement).toBe(item)
    expect(item?.getAttribute('tabindex')).toBe('-1')

    if (item instanceof HTMLElement) item.blur()

    expect(item?.hasAttribute('tabindex')).toBe(false)
    expect(focusLumenLoadMoreItem(feed(), 5)).toBe(false)
    expect(focusLumenLoadMoreItem(feed(), -1)).toBe(false)
    expect(focusLumenLoadMoreItem(feed(), 0.5)).toBe(false)
  })
})

describe('observeLumenLoadMoreSentinel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()

    MockIntersectionObserver.instances = []

    document.body.replaceChildren()
  })

  it('returns undefined without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined)

    const sentinel = document.createElement('span')

    expect(observeLumenLoadMoreSentinel(sentinel, () => undefined)).toBeUndefined()
  })

  it('calls back only while intersecting, re-observes on refresh, and disconnects', () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    const sentinel = document.createElement('span')
    const onVisible = vi.fn()
    const observer = observeLumenLoadMoreSentinel(sentinel, onVisible, { rootMargin: '0px 0px 50px 0px' })
    const instance = MockIntersectionObserver.instances[0]

    expect(instance?.options?.rootMargin).toBe('0px 0px 50px 0px')
    expect(instance?.observed.has(sentinel)).toBe(true)

    instance?.trigger(false)

    expect(onVisible).not.toHaveBeenCalled()

    instance?.trigger(true)

    expect(onVisible).toHaveBeenCalledTimes(1)

    observer?.refresh()

    expect(instance?.observed.has(sentinel)).toBe(true)

    observer?.disconnect()

    expect(instance?.disconnected).toBe(true)
  })

  it('defaults the root margin', () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    observeLumenLoadMoreSentinel(document.createElement('span'), () => undefined, { rootMargin: ' ' })

    expect(MockIntersectionObserver.instances[0]?.options?.rootMargin).toBe(lumenLoadMoreDefaults.rootMargin)
  })
})

describe('createLumenLoadMoreController', () => {
  let controller: LumenLoadMoreController | undefined

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    controller?.destroy()

    controller = undefined

    vi.useRealTimers()

    vi.unstubAllGlobals()

    MockIntersectionObserver.instances = []

    document.body.replaceChildren()
  })

  const mount = (attributes = ''): LumenLoadMoreController => {
    document.body.innerHTML = markup(attributes)

    controller = createLumenLoadMoreController(root())

    return controller
  }

  it('requests on click, marks loading without disabling the button, and announces added items', async () => {
    mount()

    const requests: LumenLoadMoreDetail[] = []

    root().addEventListener('ui:load-more', event => {
      if (event instanceof CustomEvent && isDetail(event.detail)) requests.push(event.detail)
    })

    button().focus()

    button().click()

    expect(requests).toEqual([{ retry: false }])
    expect(root().dataset.state).toBe('loading')
    expect(root().hasAttribute('data-loading')).toBe(true)
    expect(root().getAttribute('aria-busy')).toBe('true')
    expect(feed().getAttribute('aria-busy')).toBe('true')
    expect(button().getAttribute('aria-disabled')).toBe('true')
    expect(button().disabled).toBe(false)
    expect(button().textContent).toBe('Loading…')
    expect(document.querySelector<HTMLElement>('[data-slot="load-more-spinner"]')?.hidden).toBe(false)

    // A second activation while loading is ignored.
    button().click()

    expect(requests).toHaveLength(1)

    append(3)

    root().removeAttribute('data-loading')

    await vi.waitFor(() => {
      expect(root().dataset.state).toBe('idle')
    })

    vi.advanceTimersByTime(200)

    expect(status()).toBe('3 items added')
    expect(feed().hasAttribute('aria-busy')).toBe(false)
    expect(button().textContent).toBe('Load more')
    expect(document.activeElement).toBe(button())
  })

  it('moves focus to the first new item with focus-new-items', () => {
    mount('data-focus-new-items')

    button().focus()

    button().click()

    append(2)

    root().removeAttribute('data-loading')

    controller?.sync()

    expect(document.activeElement).toBe(feed().children.item(2))
  })

  it('shows an error with retry, and the retry request reports retry: true', () => {
    mount()

    const requests: LumenLoadMoreDetail[] = []

    root().addEventListener('ui:load-more', event => {
      if (event instanceof CustomEvent && isDetail(event.detail)) requests.push(event.detail)
    })

    button().click()

    root().removeAttribute('data-loading')

    root().setAttribute('data-error', 'Network unavailable.')

    controller?.sync()

    vi.advanceTimersByTime(200)

    expect(root().dataset.state).toBe('error')
    expect(message().hidden).toBe(false)
    expect(message().textContent).toBe('Network unavailable.')
    expect(button().textContent).toBe('Try again')
    expect(status()).toBe('Network unavailable.')

    button().click()

    expect(requests).toEqual([{ retry: false }, { retry: true }])
  })

  it('hides the button when done and moves focus to the done message', () => {
    mount()

    button().focus()

    button().click()

    append(1)

    root().removeAttribute('data-loading')

    root().setAttribute('data-has-more', 'false')

    controller?.sync()

    vi.advanceTimersByTime(200)

    expect(root().dataset.state).toBe('done')
    expect(button().hidden).toBe(true)
    expect(message().textContent).toBe('No more items')
    expect(document.activeElement).toBe(message())
    expect(status()).toBe('1 item added No more items')
  })

  it('a canceled request leaves the state idle', () => {
    mount()

    root().addEventListener('ui:load-more', event => {
      event.preventDefault()
    })

    button().click()

    vi.advanceTimersByTime(200)

    expect(root().dataset.state).toBe('idle')
    expect(root().hasAttribute('data-loading')).toBe(false)
    expect(status()).toBe('')
  })

  it('a consumer that appends synchronously can finish inside its handler', () => {
    mount()

    root().addEventListener('ui:load-more', () => {
      append(2)

      root().removeAttribute('data-loading')

      controller?.sync()
    })

    button().click()

    vi.advanceTimersByTime(200)

    expect(root().dataset.state).toBe('idle')
    expect(status()).toBe('2 items added')
  })

  it('intercepts the no-script fallback link', () => {
    document.body.innerHTML = markup()
      .replace(
        '<button class="ui-button ui-load-more__button" data-slot="load-more-button" type="button">',
        '<a class="ui-button ui-load-more__button" data-slot="load-more-button" href="?page=2">'
      )
      .replace('</button>', '</a>')

    controller = createLumenLoadMoreController(root())

    const link = element('[data-slot="load-more-button"]', HTMLAnchorElement)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    link.dispatchEvent(click)

    expect(click.defaultPrevented).toBe(true)
    expect(root().dataset.state).toBe('loading')
  })

  it('announces the loaded fallback without a target', () => {
    document.body.innerHTML = markup().replace('data-target="feed"', '')

    controller = createLumenLoadMoreController(root())

    button().click()

    root().removeAttribute('data-loading')

    controller.sync()

    vi.advanceTimersByTime(200)

    expect(status()).toBe('More items loaded')
  })

  it('auto mode requests when the sentinel is visible, never retries errors, and disconnects', () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    mount('data-auto data-root-margin="0px 0px 80px 0px"')

    const onRequest = vi.fn()

    root().addEventListener('ui:load-more', onRequest)

    const observer = MockIntersectionObserver.instances[0]

    expect(observer?.options?.rootMargin).toBe('0px 0px 80px 0px')

    observer?.trigger()

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)

    root().removeAttribute('data-loading')

    root().setAttribute('data-error', '')

    controller?.sync()

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)
    expect(button().hidden).toBe(false)

    controller?.destroy()

    controller = undefined

    expect(observer?.disconnected).toBe(true)
  })

  it('reads and writes through custom attribute hooks', () => {
    document.body.innerHTML = markup()

    const host = root()

    controller = createLumenLoadMoreController(host, {
      observe: false,
      read: name => host.getAttribute(name),
      write: (_name, value) => {
        host.toggleAttribute('loading', value)
      }
    })

    host.setAttribute('label', 'Show more posts')

    controller.sync()

    expect(button().textContent).toBe('Show more posts')

    button().click()

    expect(host.hasAttribute('loading')).toBe(true)
    expect(host.dataset.state).toBe('loading')
  })
})
