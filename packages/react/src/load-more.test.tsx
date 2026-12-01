// @vitest-environment jsdom
import { act, createRef, type ReactNode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import type { LumenLoadMoreDetail } from '@santi020k/lumen-core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { LoadMore, type LoadMoreProps } from './load-more.js'

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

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

let root: Root | undefined
let host: HTMLElement

beforeEach(() => {
  host = document.createElement('div')

  document.body.append(host)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined

  document.body.replaceChildren()

  vi.useRealTimers()

  vi.unstubAllGlobals()

  MockIntersectionObserver.instances = []
})

const mount = (node: ReactNode): void => {
  act(() => {
    root = createRoot(host)

    root.render(node)
  })
}

const control = (): HTMLElement => {
  const element = host.querySelector('[data-slot="load-more-button"]')

  if (!(element instanceof HTMLElement)) throw new Error('Expected the load more control')

  return element
}

const message = (): HTMLElement => {
  const element = host.querySelector('[data-slot="load-more-message"]')

  if (!(element instanceof HTMLElement)) throw new Error('Expected the load more message')

  return element
}

const status = (): string => host.querySelector('[data-slot="load-more-status"]')?.textContent ?? ''

interface FeedHandle {
  finish: (added: number, options?: { error?: boolean | string, hasMore?: boolean }) => void
  requests: LumenLoadMoreDetail[]
}

/** A consumer-owned feed: it flips `loading` on request and appends items when told to. */
interface FeedProps { auto?: boolean, focusNewItems?: boolean }

const createFeed = (props: FeedProps = {}): { handle: FeedHandle, node: ReactNode } => {
  const handle: FeedHandle = { finish: () => undefined, requests: [] }

  const Feed = () => {
    const [count, setCount] = useState(2)
    const [loading, setLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [error, setError] = useState<boolean | string>(false)

    handle.finish = (added, options = {}) => {
      setCount(value => value + added)

      setLoading(false)

      setHasMore(options.hasMore ?? true)

      setError(options.error ?? false)
    }

    return (
      <>
        <ul id="feed">
          {Array.from({ length: count }, (_, index) => <li key={index}>{`Post ${String(index + 1)}`}</li>)}
        </ul>
        <LoadMore
          announceDelay={0}
          auto={props.auto ?? false}
          error={error}
          focusNewItems={props.focusNewItems ?? false}
          hasMore={hasMore}
          loading={loading}
          onLoadMore={detail => {
            handle.requests.push(detail)

            setError(false)

            setLoading(true)
          }}
          target="feed"
        />
      </>
    )
  }

  return { handle, node: <Feed /> }
}

describe('LoadMore server markup', () => {
  test('renders the idle contract with a native button and a polite status', () => {
    const html = renderToStaticMarkup(<LoadMore target="feed" />)

    expect(html).toContain('data-ui-load-more=""')
    expect(html).toContain('data-state="idle"')
    expect(html).toContain('data-target="feed"')
    expect(html).toContain('<button type="button"')
    expect(html).toContain('Load more')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
    expect(html).not.toContain('disabled=""')
  })

  test('renders loading as aria-disabled and busy, never disabled', () => {
    const html = renderToStaticMarkup(<LoadMore loading />)

    expect(html).toContain('data-state="loading"')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-disabled="true"')
    expect(html).toContain('Loading…')
    expect(html).not.toContain('disabled=""')
  })

  test('renders the error copy with a retry and the done copy without the button', () => {
    const failed = renderToStaticMarkup(<LoadMore error="Offline." />)

    expect(failed).toContain('data-state="error"')
    expect(failed).toContain('Offline.')
    expect(failed).toContain('Try again')

    const done = renderToStaticMarkup(<LoadMore doneLabel="You are all caught up" hasMore={false} />)

    expect(done).toContain('data-state="done"')
    expect(done).toMatch(/<button[^>]*hidden=""/u)
    expect(done).toContain('You are all caught up')
  })

  test('renders a safe no-script link fallback and drops unsafe links', () => {
    // An unsafe destination arrives as data, the way an untrusted CMS value would.
    const unsafe: LoadMoreProps = { href: ['javascript', 'alert(1)'].join(':') }

    expect(renderToStaticMarkup(<LoadMore href="?page=2" />)).toContain('<a href="?page=2"')
    expect(renderToStaticMarkup(<LoadMore {...unsafe} />)).toContain('<button type="button"')
  })
})

describe('LoadMore interactions', () => {
  test('requests, keeps focus on the button, and announces the added count', () => {
    vi.useFakeTimers()

    const { handle, node } = createFeed()

    mount(node)

    control().focus()

    act(() => {
      control().click()
    })

    expect(handle.requests).toEqual([{ retry: false }])
    expect(control().getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById('feed')?.getAttribute('aria-busy')).toBe('true')

    act(() => {
      control().click()
    })

    expect(handle.requests).toHaveLength(1)

    act(() => {
      handle.finish(3)
    })

    act(() => {
      vi.advanceTimersByTime(10)
    })

    expect(status()).toBe('3 items added')
    expect(document.activeElement).toBe(control())
    expect(document.getElementById('feed')?.hasAttribute('aria-busy')).toBe(false)
  })

  test('moves focus to the first new item with focusNewItems', () => {
    const { handle, node } = createFeed({ focusNewItems: true })

    mount(node)

    act(() => {
      control().click()
    })

    act(() => {
      handle.finish(2)
    })

    expect(document.activeElement?.textContent).toBe('Post 3')
  })

  test('retries after an error and reports retry: true', () => {
    vi.useFakeTimers()

    const { handle, node } = createFeed()

    mount(node)

    act(() => {
      control().click()
    })

    act(() => {
      handle.finish(0, { error: 'Network unavailable.' })
    })

    act(() => {
      vi.advanceTimersByTime(10)
    })

    expect(message().textContent).toBe('Network unavailable.')
    expect(control().textContent).toBe('Try again')
    expect(status()).toBe('Network unavailable.')

    act(() => {
      control().click()
    })

    expect(handle.requests).toEqual([{ retry: false }, { retry: true }])
  })

  test('done hides the button and moves focus to the end message', () => {
    const { handle, node } = createFeed()

    mount(node)

    control().focus()

    act(() => {
      control().click()
    })

    act(() => {
      handle.finish(1, { hasMore: false })
    })

    expect(control().hidden).toBe(true)
    expect(message().textContent).toBe('No more items')
    expect(document.activeElement).toBe(message())
  })

  test('prevents navigation for the fallback link once hydrated', () => {
    const onLoadMore = vi.fn()

    mount(<LoadMore href="?page=2" onLoadMore={onLoadMore} />)

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })

    act(() => {
      control().dispatchEvent(click)
    })

    expect(click.defaultPrevented).toBe(true)
    expect(onLoadMore).toHaveBeenCalledWith({ retry: false })
  })

  test('auto mode requests from the sentinel, never retries errors, and disconnects on unmount', () => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

    const { handle, node } = createFeed({ auto: true })

    mount(node)

    const observer = MockIntersectionObserver.instances[0]

    act(() => {
      observer?.trigger()

      observer?.trigger()
    })

    expect(handle.requests).toHaveLength(1)

    act(() => {
      handle.finish(0, { error: true })
    })

    act(() => {
      observer?.trigger()
    })

    expect(handle.requests).toHaveLength(1)

    act(() => {
      root?.unmount()
    })

    root = undefined

    expect(observer?.disconnected).toBe(true)
  })
})

describe('LoadMore refs and attributes', () => {
  test('a consumer ref receives the root without replacing the internal one', () => {
    const feed = document.createElement('ul')

    feed.id = 'feed'

    document.body.append(feed)

    const ref = createRef<HTMLDivElement>()

    mount(<LoadMore loading ref={ref} target="feed" />)

    expect(ref.current).toBe(host.querySelector('[data-ui-load-more]'))
    expect(feed.getAttribute('aria-busy')).toBe('true')
  })

  test('a callback ref receives the root and is released on unmount', () => {
    const received: (HTMLDivElement | null)[] = []

    mount(
      <LoadMore
        ref={node => {
          received.push(node)
        }}
      />
    )

    expect(received[0]).toBe(host.querySelector('[data-ui-load-more]'))

    act(() => {
      root?.unmount()
    })

    root = undefined

    expect(received.at(-1)).toBeNull()
  })

  test('locale formats copy without declaring the content language', () => {
    expect(renderToStaticMarkup(<LoadMore locale="ar" />)).not.toContain('lang=')
  })
})
