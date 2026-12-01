'use client'

import {
  createLumenThrottledAnnouncer,
  focusLumenLoadMoreItem,
  type LumenLoadMoreDetail,
  type LumenLoadMoreSentinelObserver,
  type LumenLoadMoreState,
  type LumenSelectionCountLabel,
  type LumenThrottledAnnouncer,
  lumenLoadMoreAnnounceDelay,
  lumenLoadMoreDefaults,
  observeLumenLoadMoreSentinel,
  resolveLumenLoadMoreAnnouncement,
  resolveLumenLoadMoreButtonText,
  resolveLumenLoadMoreErrorMessage,
  resolveLumenLoadMoreState,
  resolveLumenMessageOverrides,
  resolveLumenPaginationHref
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, type MouseEvent, type RefObject, useEffect, useLayoutEffect, useRef } from 'react'

export interface LoadMoreProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** Announced after a load. Pass an object keyed by plural category, such as `{ one, other }`. */
  addedLabel?: LumenSelectionCountLabel
  /** Milliseconds between announcements. */
  announceDelay?: number
  /** Requests the next page when the end of the feed scrolls into view. The button stays as a fallback. */
  auto?: boolean
  /** Shown, and announced, once `hasMore` is false. */
  doneLabel?: string
  /** Marks the last load as failed. A string replaces the error copy. */
  error?: boolean | string
  /** Default error copy. */
  errorLabel?: string
  /** Move focus to the first new item after a load instead of keeping it on the button. */
  focusNewItems?: boolean
  /** Set to false once the feed has no more items. Defaults to true. */
  hasMore?: boolean
  /** No-script fallback: the button renders as a link to the next page until the app hydrates. */
  href?: string
  /** Button text. */
  label?: string
  /** Announced after a load when there is no `target` to count. */
  loadedLabel?: string
  /** True while the consumer fetches the next page. */
  loading?: boolean
  /** Button text while loading. */
  loadingLabel?: string
  /** Locale used for plural rules and number formatting. Defaults to the document language. */
  locale?: string
  /** Requests the next page. The consumer fetches, appends items, and updates `loading`, `hasMore`, and `error`. */
  onLoadMore?: (detail: LumenLoadMoreDetail) => void
  /** Button text after an error. */
  retryLabel?: string
  /** IntersectionObserver margin for `auto`. */
  rootMargin?: string
  /** Id of the feed container whose children are counted and focused. */
  target?: string
}

type LoadMoreCopyKey = 'doneLabel' | 'errorLabel' | 'label' | 'loadedLabel' | 'loadingLabel' | 'retryLabel'

type LoadMoreCopy = Readonly<Record<LoadMoreCopyKey, string>>

const copyDefaults: LoadMoreCopy = {
  doneLabel: lumenLoadMoreDefaults.doneLabel,
  errorLabel: lumenLoadMoreDefaults.errorLabel,
  label: lumenLoadMoreDefaults.label,
  loadedLabel: lumenLoadMoreDefaults.loadedLabel,
  loadingLabel: lumenLoadMoreDefaults.loadingLabel,
  retryLabel: lumenLoadMoreDefaults.retryLabel
}

const controlClassName = 'ui-button ui-button--outline ui-button--default-size ui-load-more__button'

const findTarget = (element: Element | null, id: string | undefined): HTMLElement | null => {
  const trimmed = id?.trim()

  return element && trimmed ? element.ownerDocument.getElementById(trimmed) : null
}

/** The visible message for a state: the error copy, the end-of-feed copy, or nothing. */
const resolveMessage = (state: LumenLoadMoreState, errorMessage: string, doneLabel: string): string => {
  const messages: Record<LumenLoadMoreState, string> = { done: doneLabel, error: errorMessage, idle: '', loading: '' }

  return messages[state]
}

/** Throttled polite announcements written to the status region. */
const useAnnouncer = (status: RefObject<HTMLSpanElement | null>, delay: number) => {
  const announcerRef = useRef<LumenThrottledAnnouncer | null>(null)

  useEffect(() => {
    const region = status.current

    if (!region) return

    const announcer = createLumenThrottledAnnouncer(region, delay)

    announcerRef.current = announcer

    return () => {
      announcer.destroy()

      announcerRef.current = null
    }
  }, [delay, status])

  return announcerRef
}

/** Keeps a ref pointed at the latest value without writing it during render. */
const useLatest = <Value,>(value: Value): RefObject<Value> => {
  const ref = useRef(value)

  useLayoutEffect(() => {
    ref.current = value
  })

  return ref
}

/** Marks the feed busy while the consumer loads it. */
const useBusyTarget = (
  rootRef: RefObject<HTMLDivElement | null>,
  target: string | undefined,
  loading: boolean
): void => {
  useEffect(() => {
    const feed = findTarget(rootRef.current, target)

    if (!feed || !loading) return

    feed.setAttribute('aria-busy', 'true')

    return () => {
      feed.removeAttribute('aria-busy')
    }
  }, [loading, rootRef, target])
}

interface LoadMoreRefs {
  announcerRef: RefObject<LumenThrottledAnnouncer | null>
  buttonRef: RefObject<HTMLElement | null>
  countAtRequestRef: RefObject<number | undefined>
  messageRef: RefObject<HTMLParagraphElement | null>
  observerRef: RefObject<LumenLoadMoreSentinelObserver | null>
  pendingRef: RefObject<boolean>
  rootRef: RefObject<HTMLDivElement | null>
}

interface LoadMoreFinish {
  addedLabel: LumenSelectionCountLabel
  copy: LoadMoreCopy
  errorMessage: string
  focusNewItems: boolean
  locale: string | undefined
  state: LumenLoadMoreState
  target: string | undefined
}

const focusElement = (element: HTMLElement | null): void => {
  if (!element) return

  element.tabIndex = -1

  element.focus()
}

const countAdded = (feed: HTMLElement | null, before: number | undefined): number | undefined =>
  feed && before !== undefined ? Math.max(0, feed.children.length - before) : undefined

const announceFinish = (
  announcer: LumenThrottledAnnouncer | null,
  added: number | undefined,
  options: LoadMoreFinish
): void => {
  const announcement = resolveLumenLoadMoreAnnouncement({
    added,
    addedLabel: options.addedLabel,
    doneLabel: options.copy.doneLabel,
    errorMessage: options.errorMessage,
    loadedLabel: options.copy.loadedLabel,
    state: options.state,
    ...(options.locale === undefined ? {} : { locale: options.locale })
  })

  if (announcement) announcer?.announce(announcement)
}

/** Announces a finished load and moves focus to the first new item when asked to. Returns true when focus moved. */
const finishLoad = (
  { announcerRef, countAtRequestRef, observerRef, rootRef }: LoadMoreRefs,
  options: LoadMoreFinish
): boolean => {
  const feed = findTarget(rootRef.current, options.target)
  const before = countAtRequestRef.current
  const added = countAdded(feed, before)

  countAtRequestRef.current = undefined

  announceFinish(announcerRef.current, added, options)

  const wantsFocus = options.state !== 'error' && options.focusNewItems && (added ?? 0) > 0

  if (wantsFocus && feed && before !== undefined) return focusLumenLoadMoreItem(feed, before)

  if (options.state === 'idle') observerRef.current?.refresh()

  return false
}

/** Reacts to state changes after the consumer re-renders: announcements, focus, and the request guard. */
const useStateTransitions = (refs: LoadMoreRefs, options: LoadMoreFinish): void => {
  const previousRef = useRef<LumenLoadMoreState | null>(null)

  useLayoutEffect(() => {
    const { buttonRef, messageRef, pendingRef } = refs
    const previous = previousRef.current
    const button = buttonRef.current
    const buttonFocused = button !== null && button.ownerDocument.activeElement === button

    previousRef.current = options.state

    // The guard only spans the gap between a request and the consumer's next render.
    pendingRef.current = false

    if (previous === options.state) return

    const focusMoved = previous === 'loading' && finishLoad(refs, options)
    const hidesFocusedButton = options.state === 'done' && previous !== null && buttonFocused

    if (!focusMoved && hidesFocusedButton) focusElement(messageRef.current)
  })
}

/** Infinite mode: the sentinel requests in the idle state only, so errors wait for a manual retry. */
const useSentinel = (
  sentinelRef: RefObject<HTMLSpanElement | null>,
  observerRef: RefObject<LumenLoadMoreSentinelObserver | null>,
  onVisible: () => void,
  { auto, rootMargin }: { auto: boolean; rootMargin: string | undefined }
): void => {
  const onVisibleRef = useLatest(onVisible)

  useEffect(() => {
    const sentinel = sentinelRef.current

    if (!auto || !sentinel) return

    const observer = observeLumenLoadMoreSentinel(
      sentinel,
      () => {
        onVisibleRef.current()
      },
      rootMargin === undefined ? {} : { rootMargin }
    )

    observerRef.current = observer ?? null

    return () => {
      observer?.disconnect()

      observerRef.current = null
    }
  }, [auto, observerRef, onVisibleRef, rootMargin, sentinelRef])
}

/**
 * "Load more" control for a feed. It never fetches: activating the button, or the end of the feed
 * scrolling into view with `auto`, calls `onLoadMore`, and the consumer updates `loading`,
 * `hasMore`, and `error`. When a load finishes, the added item count is announced politely and
 * focus stays on the button or, with `focusNewItems`, moves to the first new item.
 */
export const LoadMore = ({
  addedLabel,
  announceDelay,
  auto,
  className,
  doneLabel,
  error,
  errorLabel,
  focusNewItems,
  hasMore,
  href,
  label,
  loadedLabel,
  loading,
  loadingLabel,
  locale,
  onLoadMore,
  retryLabel,
  ref,
  rootMargin,
  target,
  ...props
}: LoadMoreProps) => {
  const copy = resolveLumenMessageOverrides(copyDefaults, {
    doneLabel,
    errorLabel,
    label,
    loadedLabel,
    loadingLabel,
    retryLabel
  })

  const state = resolveLumenLoadMoreState({ error, hasMore, loading })
  const errorMessage = resolveLumenLoadMoreErrorMessage(error, copy.errorLabel)
  const message = resolveMessage(state, errorMessage, copy.doneLabel)
  const safeHref = href === undefined ? undefined : resolveLumenPaginationHref(href)
  const isAuto = auto === true
  const statusRef = useRef<HTMLSpanElement | null>(null)
  const sentinelRef = useRef<HTMLSpanElement | null>(null)
  const announcerRef = useAnnouncer(statusRef, announceDelay ?? lumenLoadMoreAnnounceDelay)
  const buttonRef = useRef<HTMLElement | null>(null)
  const countAtRequestRef = useRef<number | undefined>(undefined)
  const messageRef = useRef<HTMLParagraphElement | null>(null)
  const observerRef = useRef<LumenLoadMoreSentinelObserver | null>(null)
  const pendingRef = useRef(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useLatest(state)

  const request = (retry: boolean): void => {
    if (pendingRef.current || stateRef.current === 'loading' || stateRef.current === 'done') return

    const feed = findTarget(rootRef.current, target)

    countAtRequestRef.current = feed ? feed.children.length : undefined

    pendingRef.current = true

    // Release the guard even when the consumer ignores the request and never re-renders.
    rootRef.current?.ownerDocument.defaultView?.setTimeout(() => {
      pendingRef.current = false
    }, 0)

    onLoadMore?.({ retry })
  }

  useBusyTarget(rootRef, target, state === 'loading')

  useStateTransitions(
    { announcerRef, buttonRef, countAtRequestRef, messageRef, observerRef, pendingRef, rootRef },
    {
      addedLabel: addedLabel ?? lumenLoadMoreDefaults.addedLabel,
      copy,
      errorMessage,
      focusNewItems: focusNewItems === true,
      locale,
      state,
      target
    }
  )

  useSentinel(
    sentinelRef,
    observerRef,
    () => {
      if (stateRef.current === 'idle') request(false)
    },
    { auto: isAuto, rootMargin }
  )

  const handleClick = (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>): void => {
    // The href is a no-script fallback; once hydrated the page stays and the consumer appends items.
    if (event.currentTarget instanceof HTMLAnchorElement) event.preventDefault()

    if (state !== 'loading') request(state === 'error')
  }

  const content = (
    <>
      <span aria-hidden="true" className="ui-spinner" data-slot="load-more-spinner" hidden={state !== 'loading'} />
      <span className="ui-button__content" data-slot="load-more-label">
        {resolveLumenLoadMoreButtonText(state, copy)}
      </span>
    </>
  )

  const controlProps = {
    'aria-disabled': state === 'loading' ? true : undefined,
    className: controlClassName,
    'data-slot': 'load-more-button',
    hidden: state === 'done',
    onClick: handleClick,
    ref: (node: HTMLElement | null) => {
      buttonRef.current = node
    }
  } as const

  return (
    <div
      aria-busy={state === 'loading' || undefined}
      className={composeClassName('ui-load-more', className)}
      data-auto={isAuto ? '' : undefined}
      data-focus-new-items={focusNewItems === true ? '' : undefined}
      data-slot="load-more"
      data-state={state}
      data-target={target}
      data-ui-load-more=""
      data-ui-owner="react"
      ref={element => {
        rootRef.current = element

        if (typeof ref === 'function') return ref(element)

        if (ref) ref.current = element
      }}
      {...props}
    >
      <span aria-hidden="true" className="ui-load-more__sentinel" data-slot="load-more-sentinel" ref={sentinelRef} />
      {safeHref === undefined ? (
        <button type="button" {...controlProps}>
          {content}
        </button>
      ) : (
        <a href={safeHref} {...controlProps}>
          {content}
        </a>
      )}
      <p
        className="ui-load-more__message"
        data-slot="load-more-message"
        data-state={state}
        hidden={message === ''}
        ref={messageRef}
      >
        {message}
      </p>
      <span
        aria-atomic="true"
        aria-live="polite"
        className="ui-load-more__status"
        data-slot="load-more-status"
        ref={statusRef}
        role="status"
      />
    </div>
  )
}
