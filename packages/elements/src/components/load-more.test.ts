// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

import { defineLumenLoadMore, LumenLoadMoreElement } from './load-more.js'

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

const mount = (attributes = ''): LumenLoadMoreElement => {
  document.body.innerHTML = `<ul id="feed"><li>One</li><li>Two</li></ul><lumen-load-more target="feed" ${attributes}></lumen-load-more>`

  const element = document.body.lastElementChild

  if (!(element instanceof LumenLoadMoreElement)) throw new Error('Expected a mounted element')

  return element
}

const button = (root: ParentNode): HTMLButtonElement => {
  const element = root.querySelector('[data-slot="load-more-button"]')

  if (!(element instanceof HTMLButtonElement)) throw new Error('Expected the load more button')

  return element
}

const message = (root: ParentNode): HTMLElement => {
  const element = root.querySelector('[data-slot="load-more-message"]')

  if (!(element instanceof HTMLElement)) throw new Error('Expected the load more message')

  return element
}

const status = (root: ParentNode): string => root.querySelector('[data-slot="load-more-status"]')?.textContent ?? ''

const append = (count: number): void => {
  const feed = document.getElementById('feed')

  for (let index = 0; index < count; index++) {
    const item = document.createElement('li')

    item.textContent = `New ${String(index + 1)}`

    feed?.append(item)
  }
}

beforeAll(() => {
  defineLumenLoadMore()
})

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.replaceChildren()

  vi.useRealTimers()

  vi.unstubAllGlobals()

  MockIntersectionObserver.instances = []
})

describe('lumen-load-more', () => {
  test('renders a native button, hidden message, and polite status', () => {
    const element = mount('label="Show more posts"')

    expect(element.classList.contains('ui-load-more')).toBe(true)
    expect(element.hasAttribute('data-ui-load-more')).toBe(true)
    expect(element.dataset.state).toBe('idle')
    expect(button(element).type).toBe('button')
    expect(button(element).textContent).toBe('Show more posts')
    expect(message(element).hidden).toBe(true)
    expect(element.querySelector('[data-slot="load-more-status"]')?.getAttribute('aria-live')).toBe('polite')
    expect(element.querySelector('[data-slot="load-more-sentinel"]')?.getAttribute('aria-hidden')).toBe('true')
  })

  test('requests, sets loading, and announces pluralized additions', () => {
    const element = mount('added-label-one="{count} post added" added-label-other="{count} posts added"')
    const requests: unknown[] = []

    element.addEventListener('ui:load-more', event => {
      if (event instanceof CustomEvent) requests.push(event.detail)
    })

    button(element).focus()

    button(element).click()

    expect(requests).toEqual([{ retry: false }])
    expect(element.loading).toBe(true)
    expect(element.state).toBe('loading')
    expect(button(element).getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById('feed')?.getAttribute('aria-busy')).toBe('true')

    append(1)

    element.loading = false

    vi.advanceTimersByTime(200)

    expect(status(element)).toBe('1 post added')
    expect(document.activeElement).toBe(button(element))
    expect(document.getElementById('feed')?.hasAttribute('aria-busy')).toBe(false)
  })

  test('focus-new-items moves focus to the first new item', () => {
    const element = mount('focus-new-items')

    element.request()

    append(2)

    element.loading = false

    expect(document.activeElement?.textContent).toBe('New 1')
  })

  test('error shows a retry, and done hides the button and keeps focus on the message', () => {
    const element = mount()
    const retries: unknown[] = []

    element.addEventListener('ui:load-more', event => {
      if (event instanceof CustomEvent) retries.push(event.detail)
    })

    button(element).click()

    element.setAttribute('error', 'Offline.')

    element.loading = false

    expect(element.state).toBe('error')
    expect(message(element).textContent).toBe('Offline.')
    expect(button(element).textContent).toBe('Try again')

    button(element).focus()

    button(element).click()

    expect(retries).toEqual([{ retry: false }, { retry: true }])

    element.removeAttribute('error')

    element.hasMore = false

    element.loading = false

    expect(element.state).toBe('done')
    expect(button(element).hidden).toBe(true)
    expect(document.activeElement).toBe(message(element))
  })

  test('auto mode observes the sentinel and disconnects when removed', () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    const element = mount('auto')
    const onRequest = vi.fn()

    element.addEventListener('ui:load-more', onRequest)

    const observer = MockIntersectionObserver.instances[0]

    observer?.trigger()

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)

    element.setAttribute('error', '')

    element.loading = false

    observer?.trigger()

    expect(onRequest).toHaveBeenCalledTimes(1)

    element.remove()

    expect(observer?.disconnected).toBe(true)
  })
})
