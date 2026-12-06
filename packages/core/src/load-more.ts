import {
  createLumenThrottledAnnouncer,
  formatLumenSelectionCount,
  type LumenPluralCategory,
  type LumenSelectionCountLabel
} from './selection-bar.js'

/** `loading` while the consumer fetches, `error` until a retry, `done` once nothing is left. */
export type LumenLoadMoreState = 'done' | 'error' | 'idle' | 'loading'

/** Copy for LoadMore. `addedLabel` is pluralized; `{count}` is the locale-formatted item count. */
export interface LumenLoadMoreLabels {
  addedLabel: LumenSelectionCountLabel
  doneLabel: string
  errorLabel: string
  label: string
  loadedLabel: string
  loadingLabel: string
  retryLabel: string
}

export const lumenLoadMoreDefaults = {
  addedLabel: { one: '{count} item added', other: '{count} items added' },
  doneLabel: 'No more items',
  errorLabel: 'Could not load more items.',
  label: 'Load more',
  loadedLabel: 'More items loaded',
  loadingLabel: 'Loading…',
  retryLabel: 'Try again',
  /** Starts the next request shortly before the sentinel scrolls into view. */
  rootMargin: '0px 0px 200px 0px'
} as const

/** Milliseconds between announcements, matching other polite Lumen live regions. */
export const lumenLoadMoreAnnounceDelay = 150

/** Detail of the bubbling `ui:load-more` request event. */
export interface LumenLoadMoreDetail {
  /** True when the request retries a failed load. */
  retry: boolean
}

export interface LumenLoadMoreStatus {
  /** A truthy value, or a nonempty message, marks the last load as failed. */
  error?: boolean | string | undefined
  /** `false` once the feed has no more items. Defaults to `true`. */
  hasMore?: boolean | undefined
  loading?: boolean | undefined
}

const hasError = (error: LumenLoadMoreStatus['error']): boolean =>
  error === true || (typeof error === 'string' && error.trim() !== '')

/** Resolves the visible state. Precedence: loading, then error, then done, then idle. */
export const resolveLumenLoadMoreState = ({
  error,
  hasMore = true,
  loading = false
}: LumenLoadMoreStatus): LumenLoadMoreState => {
  if (loading) return 'loading'

  if (hasError(error)) return 'error'

  return hasMore ? 'idle' : 'done'
}

/** The error copy: a custom message when one is given, otherwise the default error label. */
export const resolveLumenLoadMoreErrorMessage = (
  error: LumenLoadMoreStatus['error'],
  errorLabel: string = lumenLoadMoreDefaults.errorLabel
): string => (typeof error === 'string' && error.trim() ? error.trim() : errorLabel)

/** Text for the load button in each state. `done` hides the button, so it keeps the idle copy. */
export const resolveLumenLoadMoreButtonText = (
  state: LumenLoadMoreState,
  labels: Pick<LumenLoadMoreLabels, 'label' | 'loadingLabel' | 'retryLabel'>
): string => {
  if (state === 'loading') return labels.loadingLabel

  return state === 'error' ? labels.retryLabel : labels.label
}

export interface LumenLoadMoreAnnouncementOptions {
  /** Items added by the finished load, or `undefined` when the feed cannot be counted. */
  added: number | undefined
  addedLabel?: LumenSelectionCountLabel
  doneLabel?: string
  /** Message announced for an `error` result. */
  errorMessage?: string
  loadedLabel?: string
  locale?: string | undefined
  /** The state the load finished in. */
  state: LumenLoadMoreState
}

const addedText = (options: LumenLoadMoreAnnouncementOptions): string | undefined => {
  const { added } = options

  if (added === undefined) return options.loadedLabel ?? lumenLoadMoreDefaults.loadedLabel

  if (!Number.isFinite(added) || added <= 0) return undefined

  return formatLumenSelectionCount(added, options.addedLabel ?? lumenLoadMoreDefaults.addedLabel, options.locale)
}

/**
 * The polite announcement for a finished load: the pluralized added count (or the generic loaded
 * message when the feed is not counted), followed by the done copy when the feed is exhausted.
 * Returns `undefined` when there is nothing to say.
 */
export const resolveLumenLoadMoreAnnouncement = (options: LumenLoadMoreAnnouncementOptions): string | undefined => {
  const { state } = options

  if (state === 'loading') return undefined

  if (state === 'error') return options.errorMessage ?? lumenLoadMoreDefaults.errorLabel

  const parts = [
    addedText(options),
    state === 'done' ? (options.doneLabel ?? lumenLoadMoreDefaults.doneLabel) : undefined
  ].filter(part => part !== undefined)

  return parts.length ? parts.join(' ') : undefined
}

const pluralCategories: readonly LumenPluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other']

/** Reads a base `added-label` and `added-label-one`, ... forms; nothing authored keeps the default. */
export const readLumenLoadMoreAddedLabel = (
  read: (name: 'added-label' | `added-label-${LumenPluralCategory}`) => string | null | undefined
): LumenSelectionCountLabel => {
  const forms: Partial<Record<LumenPluralCategory, string>> = {}

  for (const category of pluralCategories) {
    const value = read(`added-label-${category}`)

    if (value?.trim()) forms[category] = value
  }

  const base = read('added-label')

  if (Object.keys(forms).length === 0) return base?.trim() ? base : { ...lumenLoadMoreDefaults.addedLabel }

  if (base?.trim()) forms.other ??= base

  return forms
}

/** Turns a plural count label into `added-label` / `added-label-{category}` attribute pairs. */
export const lumenLoadMoreAddedLabelAttributes = (
  label: LumenSelectionCountLabel | undefined,
  prefix = ''
): Record<string, string> => {
  if (label === undefined) return {}

  if (typeof label === 'string') return label.trim() ? { [`${prefix}added-label`]: label } : {}

  return Object.fromEntries(
    pluralCategories.flatMap(category => {
      const form = label[category]

      return typeof form === 'string' && form.trim() ? [[`${prefix}added-label-${category}`, form]] : []
    })
  )
}

/** Focuses an element, adding a temporary `tabindex="-1"` that is removed again on blur. */
const focusTemporarily = (element: HTMLElement): boolean => {
  const temporary = !element.hasAttribute('tabindex') && element.tabIndex < 0 && !element.isContentEditable

  const cleanup = (): void => {
    if (element.getAttribute('tabindex') === '-1') element.removeAttribute('tabindex')
  }

  if (temporary) {
    element.setAttribute('tabindex', '-1')

    element.addEventListener('blur', cleanup, { once: true })
  }

  element.focus()

  const focused = element.ownerDocument.activeElement === element

  if (temporary && !focused) {
    element.removeEventListener('blur', cleanup)

    cleanup()
  }

  return focused
}

/** Moves focus to the feed item at `index`, making it temporarily focusable when needed. */
export const focusLumenLoadMoreItem = (target: Element, index: number): boolean => {
  if (!Number.isInteger(index) || index < 0) return false

  const item = target.children.item(index)
  const view = target.ownerDocument.defaultView

  if (!item || !view || !(item instanceof view.HTMLElement)) return false

  return focusTemporarily(item)
}

export interface LumenLoadMoreSentinelObserver {
  disconnect: () => void
  /** Re-observes the sentinel so a still-visible sentinel requests again after a load. */
  refresh: () => void
}

export interface LumenLoadMoreSentinelOptions {
  rootMargin?: string | undefined
}

/**
 * Calls `onVisible` whenever the sentinel enters (or stays in, after `refresh`) the viewport.
 * Returns `undefined` without IntersectionObserver support, so the button remains the fallback.
 */
export const observeLumenLoadMoreSentinel = (
  sentinel: Element,
  onVisible: () => void,
  options: LumenLoadMoreSentinelOptions = {}
): LumenLoadMoreSentinelObserver | undefined => {
  const Observer =
    sentinel.ownerDocument.defaultView?.IntersectionObserver ??
    (typeof IntersectionObserver === 'undefined' ? undefined : IntersectionObserver)

  if (!Observer) return undefined

  const rootMargin = options.rootMargin?.trim() || lumenLoadMoreDefaults.rootMargin
  let observer: IntersectionObserver

  try {
    observer = new Observer(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) onVisible()
      },
      { rootMargin }
    )
  } catch {
    // An invalid author margin falls back to the default instead of disabling infinite loading.
    observer = new Observer(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) onVisible()
      },
      { rootMargin: lumenLoadMoreDefaults.rootMargin }
    )
  }

  observer.observe(sentinel)

  return {
    disconnect: () => {
      observer.disconnect()
    },
    refresh: () => {
      observer.unobserve(sentinel)

      observer.observe(sentinel)
    }
  }
}

/** Attribute names the controller reads, without the `data-` prefix Astro markup uses. */
export type LumenLoadMoreAttribute =
  | 'added-label'
  | `added-label-${LumenPluralCategory}`
  | 'auto'
  | 'done-label'
  | 'error'
  | 'error-label'
  | 'focus-new-items'
  | 'has-more'
  | 'label'
  | 'loaded-label'
  | 'loading'
  | 'loading-label'
  | 'retry-label'
  | 'root-margin'
  | 'target'

const observedAttributes: readonly LumenLoadMoreAttribute[] = [
  'added-label',
  ...pluralCategories.map((category): LumenLoadMoreAttribute => `added-label-${category}`),
  'auto',
  'done-label',
  'error',
  'error-label',
  'focus-new-items',
  'has-more',
  'label',
  'loaded-label',
  'loading',
  'loading-label',
  'retry-label',
  'root-margin',
  'target'
]

export interface LumenLoadMoreControllerOptions {
  /** Milliseconds between announcements. */
  announceDelay?: number
  /** Watch the `data-*` attributes with a MutationObserver. Defaults to true; disable when calling `sync` yourself. */
  observe?: boolean
  /** Reads a state or copy attribute. Defaults to `data-{name}` on the root. */
  read?: (name: LumenLoadMoreAttribute) => string | null
  /** Marks the loading state. Defaults to toggling `data-loading` on the root. */
  write?: (name: 'loading', value: boolean) => void
}

export interface LumenLoadMoreController {
  /** Removes listeners, the sentinel observer, and pending announcements. */
  destroy: () => void
  /** Emits a load request as if the button were activated. */
  request: () => void
  /** Re-reads the state and copy attributes. */
  sync: () => void
}

const isEnabled = (value: string | null): boolean => value !== null && value !== 'false'

type LoadMoreRead = (name: LumenLoadMoreAttribute) => string | null

interface LoadMoreParts {
  button: HTMLElement | undefined
  buttonText: HTMLElement | undefined
  message: HTMLElement | undefined
  sentinel: HTMLElement | undefined
  spinner: HTMLElement | undefined
  status: HTMLElement | undefined
}

interface LoadMoreCopy extends LumenLoadMoreLabels {
  errorMessage: string
}

const findLoadMoreParts = (root: HTMLElement): LoadMoreParts => {
  const owned = Array.from(root.querySelectorAll<HTMLElement>('[data-slot^="load-more-"]')).filter(
    element => element.closest('[data-ui-load-more]') === root
  )

  const part = (slot: string): HTMLElement | undefined =>
    owned.find(element => element.dataset.slot === `load-more-${slot}`)

  return {
    button: part('button'),
    buttonText: part('label'),
    message: part('message'),
    sentinel: part('sentinel'),
    spinner: part('spinner'),
    status: part('status')
  }
}

const readText = (read: LoadMoreRead, name: LumenLoadMoreAttribute, fallback: string): string =>
  read(name)?.trim() || fallback

const readErrorValue = (value: string | null): boolean | string | undefined =>
  value === 'true' ? true : (value ?? undefined)

const readLoadMoreCopy = (read: LoadMoreRead): LoadMoreCopy => {
  const errorLabel = readText(read, 'error-label', lumenLoadMoreDefaults.errorLabel)

  return {
    addedLabel: readLumenLoadMoreAddedLabel(read),
    doneLabel: readText(read, 'done-label', lumenLoadMoreDefaults.doneLabel),
    errorLabel,
    errorMessage: resolveLumenLoadMoreErrorMessage(readErrorValue(read('error')), errorLabel),
    label: readText(read, 'label', lumenLoadMoreDefaults.label),
    loadedLabel: readText(read, 'loaded-label', lumenLoadMoreDefaults.loadedLabel),
    loadingLabel: readText(read, 'loading-label', lumenLoadMoreDefaults.loadingLabel),
    retryLabel: readText(read, 'retry-label', lumenLoadMoreDefaults.retryLabel)
  }
}

const readLoadMoreState = (read: LoadMoreRead): LumenLoadMoreState =>
  resolveLumenLoadMoreState({
    error: isEnabled(read('error')),
    hasMore: read('has-more') !== 'false',
    loading: isEnabled(read('loading'))
  })

/** Visible message copy: the error, the end of the feed, or nothing. */
const resolveMessageCopy = (state: LumenLoadMoreState, copy: LoadMoreCopy): string => {
  if (state === 'error') return copy.errorMessage

  return state === 'done' ? copy.doneLabel : ''
}

const setText = (element: HTMLElement, text: string): void => {
  if (element.textContent !== text) element.textContent = text
}

const setBusyAttribute = (element: HTMLElement, busy: boolean): void => {
  if (busy) element.setAttribute('aria-busy', 'true')
  else element.removeAttribute('aria-busy')
}

const paintButton = (parts: LoadMoreParts, state: LumenLoadMoreState, copy: LoadMoreCopy): void => {
  const { button } = parts

  if (!button) return

  button.hidden = state === 'done'

  if (state === 'loading') button.setAttribute('aria-disabled', 'true')
  else button.removeAttribute('aria-disabled')

  setText(parts.buttonText ?? button, resolveLumenLoadMoreButtonText(state, copy))
}

const paintMessage = (message: HTMLElement | undefined, state: LumenLoadMoreState, copy: LoadMoreCopy): void => {
  if (!message) return

  const text = resolveMessageCopy(state, copy)

  message.hidden = text === ''

  message.dataset.state = state

  setText(message, text)
}

const paintLoadMore = (parts: LoadMoreParts, state: LumenLoadMoreState, copy: LoadMoreCopy): void => {
  paintButton(parts, state, copy)

  if (parts.spinner) parts.spinner.hidden = state !== 'loading'

  paintMessage(parts.message, state, copy)
}

const findLoadMoreTarget = (root: HTMLElement, read: LoadMoreRead): HTMLElement | null => {
  const id = read('target')?.trim()

  return id ? root.ownerDocument.getElementById(id) : null
}

const countAdded = (feed: HTMLElement | null, before: number | undefined): number | undefined =>
  feed && before !== undefined ? Math.max(0, feed.children.length - before) : undefined

const isFocused = (element: HTMLElement | undefined): boolean =>
  element ? element.ownerDocument.activeElement === element : false

const isOwnedControl = (root: HTMLElement, target: EventTarget | null): Element | undefined => {
  const control = target instanceof Element ? target.closest('[data-slot="load-more-button"]') : null

  return control?.closest('[data-ui-load-more]') === root ? control : undefined
}

const defaultRead =
  (root: HTMLElement): LoadMoreRead =>
  name =>
    root.getAttribute(`data-${name}`)

const defaultWrite =
  (root: HTMLElement) =>
  (_name: 'loading', value: boolean): void => {
    root.toggleAttribute('data-loading', value)
  }

/**
 * Enhances rendered LoadMore markup. Activating the button, or the sentinel scrolling into view in
 * `auto` mode, marks the root as loading and dispatches a bubbling, cancelable `ui:load-more`
 * event with `{ retry }`. The consumer appends items, then clears loading and sets `has-more="false"`
 * or `error` as needed. When a load finishes, the added item count is announced politely and focus
 * stays on the button or, with `focus-new-items`, moves to the first new item.
 */
export const createLumenLoadMoreController = (
  root: HTMLElement,
  options: LumenLoadMoreControllerOptions = {}
): LumenLoadMoreController => {
  const abort = new AbortController()
  const read = options.read ?? defaultRead(root)
  const write = options.write ?? defaultWrite(root)
  const parts = findLoadMoreParts(root)
  const delay = options.announceDelay ?? lumenLoadMoreAnnounceDelay
  const announcer = parts.status ? createLumenThrottledAnnouncer(parts.status, delay) : undefined
  let state: LumenLoadMoreState | undefined
  let countAtRequest: number | undefined
  let suppressFinish = false
  let busyTarget: HTMLElement | undefined
  let sentinelObserver: LumenLoadMoreSentinelObserver | undefined
  let sentinelKey: string | undefined
  const locale = (): string | undefined =>
    root.dataset.locale?.trim() || root.closest<HTMLElement>('[lang]')?.lang || undefined

  const setBusy = (loading: boolean): void => {
    const feed = findLoadMoreTarget(root, read)

    setBusyAttribute(root, loading)

    if (busyTarget && busyTarget !== feed) busyTarget.removeAttribute('aria-busy')

    busyTarget = feed ?? undefined

    if (feed) setBusyAttribute(feed, loading)
  }

  const focusMessage = (): void => {
    // A hidden button would drop focus to the page; the done message keeps it in place.
    if (parts.message) focusTemporarily(parts.message)
  }

  const canFocusNewItems = (next: LumenLoadMoreState, added: number | undefined): boolean =>
    next !== 'error' && added !== undefined && added > 0 && isEnabled(read('focus-new-items'))

  const finish = (next: LumenLoadMoreState, copy: LoadMoreCopy, buttonFocused: boolean): void => {
    const feed = findLoadMoreTarget(root, read)
    const before = countAtRequest
    const added = countAdded(feed, before)

    countAtRequest = undefined

    const announcement = resolveLumenLoadMoreAnnouncement({ ...copy, added, locale: locale(), state: next })

    if (announcement) announcer?.announce(announcement)

    if (feed && before !== undefined && canFocusNewItems(next, added)) focusLumenLoadMoreItem(feed, before)
    else if (next === 'done' && buttonFocused) focusMessage()
  }

  const settle = (next: LumenLoadMoreState, copy: LoadMoreCopy, buttonFocused: boolean): void => {
    if (suppressFinish) {
      countAtRequest = undefined

      return
    }

    finish(next, copy, buttonFocused)

    // A sentinel that is still visible after a short page keeps loading.
    if (next === 'idle') sentinelObserver?.refresh()
  }

  const render = (): void => {
    const next = readLoadMoreState(read)
    const previous = state
    const buttonFocused = isFocused(parts.button)
    const copy = readLoadMoreCopy(read)

    state = next

    root.dataset.state = next

    setBusy(next === 'loading')

    paintLoadMore(parts, next, copy)

    if (previous === next) return

    if (previous === 'loading') settle(next, copy, buttonFocused)
    else if (previous !== undefined && next === 'done' && buttonFocused) focusMessage()
  }

  const cancel = (): void => {
    suppressFinish = true

    write('loading', false)

    render()

    suppressFinish = false
  }

  const request = (retry: boolean): void => {
    if (state === 'loading' || state === 'done') return

    const feed = findLoadMoreTarget(root, read)

    countAtRequest = feed ? feed.children.length : undefined

    // Loading is marked first, so a consumer that appends synchronously can clear it in its handler.
    write('loading', true)

    render()

    const event = new CustomEvent<LumenLoadMoreDetail>('ui:load-more', {
      bubbles: true,
      cancelable: true,
      detail: { retry }
    })

    if (!root.dispatchEvent(event)) cancel()
  }

  const syncSentinel = (): void => {
    const sentinel = isEnabled(read('auto')) ? parts.sentinel : undefined
    const key = sentinel ? (read('root-margin')?.trim() ?? '') : undefined

    if (key === sentinelKey) return

    sentinelObserver?.disconnect()

    sentinelKey = key

    // Automatic loading never retries a failure or continues past the end.
    sentinelObserver = sentinel
      ? observeLumenLoadMoreSentinel(
          sentinel,
          () => {
            if (state === 'idle') request(false)
          },
          { rootMargin: key }
        )
      : undefined
  }

  const update = (): void => {
    render()

    syncSentinel()
  }

  root.addEventListener(
    'click',
    event => {
      const control = isOwnedControl(root, event.target)

      if (!control) return

      // The href is a no-script fallback; with script the page stays and the consumer appends items.
      if (control instanceof HTMLAnchorElement) event.preventDefault()

      if (control.getAttribute('aria-disabled') !== 'true') request(state === 'error')
    },
    { signal: abort.signal }
  )

  update()

  const observer =
    options.observe === false || typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(update)

  observer?.observe(root, {
    attributeFilter: [...observedAttributes.map(name => `data-${name}`), 'data-locale', 'lang'],
    attributes: true
  })

  return {
    destroy: () => {
      abort.abort()

      observer?.disconnect()

      sentinelObserver?.disconnect()

      sentinelObserver = undefined

      sentinelKey = undefined

      announcer?.destroy()

      busyTarget?.removeAttribute('aria-busy')

      busyTarget = undefined
    },
    request: () => {
      request(state === 'error')
    },
    sync: update
  }
}
