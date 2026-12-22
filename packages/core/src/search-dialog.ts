import { hasUnsafeUrlCharacter } from './url-safety.js'

/** One search result. Only `http:` and `https:` links are shown. */
export interface LumenSearchResult {
  description?: string | undefined
  href: string
  /** Short context line, such as the category or slash command. */
  meta?: string | undefined
  title: string
}

export type LumenSearchResults = readonly LumenSearchResult[]

/**
 * Returns the results for a query. A newer query, closing the dialog, or removing it aborts
 * `signal`, so pass it to `fetch` to cancel stale requests. Throwing or rejecting shows the failure
 * status with a retry button.
 */
export type LumenSearchProvider = (
  query: string,
  signal: AbortSignal
) => LumenSearchResults | Promise<LumenSearchResults>

/** What the dialog shows below the field. */
export type LumenSearchDialogStatus = 'empty' | 'error' | 'idle' | 'loading' | 'results'

export interface LumenSearchDialogLabels {
  close: string
  empty: string
  failure: string
  /** Accessible name of the search field. */
  field: string
  loading: string
  /** Status once results load; `{count}` becomes the number of results. */
  results: string
  retry: string
  title: string
}

export type LumenSearchDialogLabelInput = Partial<Record<keyof LumenSearchDialogLabels, string | null | undefined>>

export const lumenSearchDialogDefaultLabels: Readonly<LumenSearchDialogLabels> = {
  close: 'Close',
  empty: 'No results found.',
  failure: 'Search could not be loaded.',
  field: 'Search query',
  loading: 'Searching…',
  results: 'Results found: {count}',
  retry: 'Retry search',
  title: 'Search this site'
}

/** Default text of a SearchDialogTrigger without custom content. */
export const lumenSearchDialogTriggerLabel = 'Search'

/** Classes of the SearchDialogTrigger link, which looks like an outline Button. */
export const lumenSearchDialogTriggerClassName =
  'ui-button ui-button--outline ui-button--default-size ui-search-dialog-trigger'

/** Keyboard shortcut announced on an enhanced trigger. Both modifiers open the dialog. */
export const lumenSearchDialogKeyShortcuts = 'Control+K Meta+K'

/** Cancelable, bubbling event a dialog without a provider dispatches for each query. */
export const lumenSearchDialogRequestEvent = 'ui:search-dialog-request'

const labelKeys = ['close', 'empty', 'failure', 'field', 'loading', 'results', 'retry', 'title'] as const

/** Trims authored labels; a missing or blank label keeps its default. */
export const resolveLumenSearchDialogLabels = (labels?: LumenSearchDialogLabelInput): LumenSearchDialogLabels => {
  const resolved: LumenSearchDialogLabels = { ...lumenSearchDialogDefaultLabels }

  for (const key of labelKeys) {
    const value = labels?.[key]
    const text = typeof value === 'string' ? value.trim() : ''

    if (text) resolved[key] = text
  }

  return resolved
}

/** Status labels the dialog root carries so every adapter's controller reads the same copy. */
export const lumenSearchDialogStatusLabelAttributes = {
  empty: 'data-empty-label',
  failure: 'data-failure-label',
  loading: 'data-loading-label',
  results: 'data-results-label'
} as const

type StatusLabels = Pick<LumenSearchDialogLabels, keyof typeof lumenSearchDialogStatusLabelAttributes>

/** Text for the live status region; `idle` is empty so nothing is announced. */
export const resolveLumenSearchDialogStatusText = (
  status: LumenSearchDialogStatus,
  count: number,
  labels: StatusLabels,
  query = ''
): string => {
  switch (status) {
    case 'empty':
      return labels.empty.split('{query}').join(query)
    case 'error':
      return labels.failure.split('{query}').join(query)
    case 'loading':
      return labels.loading
    case 'results':
      return labels.results.split('{count}').join(String(count))
    default:
      return ''
  }
}

/** Element ids derived from a SearchDialog id. */
export const resolveLumenSearchDialogIds = (id: string): { field: string; title: string } => ({
  field: `${id}-query`,
  title: `${id}-title`
})

export interface LumenSearchDialogAttributes {
  'aria-labelledby': string
  'data-empty-label': string
  'data-failure-label': string
  'data-loading-label': string
  'data-results-label': string
  'data-shortcut'?: ''
  'data-slot': 'search-dialog'
  'data-ui-search-dialog': ''
}

/** Attributes for the native `<dialog>` of a SearchDialog, rendered on the server and the client. */
export const resolveLumenSearchDialogAttributes = (
  id: string,
  labels: LumenSearchDialogLabels,
  shortcut: boolean
): LumenSearchDialogAttributes => {
  const attributes: LumenSearchDialogAttributes = {
    'aria-labelledby': resolveLumenSearchDialogIds(id).title,
    'data-empty-label': labels.empty,
    'data-failure-label': labels.failure,
    'data-loading-label': labels.loading,
    'data-results-label': labels.results,
    'data-slot': 'search-dialog',
    'data-ui-search-dialog': ''
  }

  if (shortcut) attributes['data-shortcut'] = ''

  return attributes
}

/**
 * Resolves a result href against `base`. Returns undefined unless it is an `http:` or `https:` URL
 * without credentials, so `javascript:` and similar links never render.
 */
export const resolveLumenSearchResultHref = (value: unknown, base: string): string | undefined => {
  if (typeof value !== 'string') return undefined

  const candidate = value.trim()

  if (!candidate || hasUnsafeUrlCharacter(candidate)) return undefined

  let url: URL

  try {
    url = new URL(candidate, base)
  } catch {
    return undefined
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined

  if (url.username || url.password) return undefined

  return url.href
}

/**
 * Keeps results with a title and a safe href, resolved against `base`. Later results that point to
 * an href already listed are dropped.
 */
export const normalizeLumenSearchResults = (value: unknown, base: string): LumenSearchResult[] => {
  if (!Array.isArray(value)) return []

  const items: readonly unknown[] = value
  const seen = new Set<string>()
  const results: LumenSearchResult[] = []

  for (const item of items) {
    if (typeof item !== 'object' || item === null || !('title' in item) || typeof item.title !== 'string') continue

    const title = item.title.trim()
    const href = 'href' in item ? resolveLumenSearchResultHref(item.href, base) : undefined

    if (!title || href === undefined || seen.has(href)) continue

    seen.add(href)

    const description = 'description' in item && typeof item.description === 'string' ? item.description.trim() : ''
    const meta = 'meta' in item && typeof item.meta === 'string' ? item.meta.trim() : ''

    results.push({ ...(description && { description }), href, ...(meta && { meta }), title })
  }

  return results
}

type KeyInput = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'defaultPrevented' | 'isComposing' | 'key' | 'metaKey' | 'shiftKey'
>

export type LumenSearchDialogKeyAction = { index: number; type: 'focus' } | { index: number; type: 'follow' }

/**
 * Keyboard model inside the dialog. `index` is -1 for the search field, or the focused result.
 * ArrowDown and ArrowUp move between the field and results and wrap among results; Enter in the
 * field follows the first result.
 */
export const resolveLumenSearchDialogKey = (
  event: KeyInput,
  position: { count: number; index: number }
): LumenSearchDialogKeyAction | undefined => {
  const { count, index } = position

  if (event.defaultPrevented || event.isComposing || count < 1 || index < -1 || index >= count) return undefined

  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return undefined

  if (event.key === 'Enter') return index === -1 ? { index: 0, type: 'follow' } : undefined

  if (event.key === 'ArrowDown') return { index: index === -1 ? 0 : (index + 1) % count, type: 'focus' }

  if (event.key === 'ArrowUp') return { index: index === -1 ? count - 1 : (index - 1 + count) % count, type: 'focus' }

  return undefined
}

/** True for Ctrl+K or Command+K without other modifiers. */
export const isLumenSearchDialogShortcut = (
  event: Pick<
    KeyboardEvent,
    'altKey' | 'ctrlKey' | 'defaultPrevented' | 'isComposing' | 'key' | 'metaKey' | 'repeat' | 'shiftKey'
  >
): boolean =>
  !event.defaultPrevented &&
  !event.repeat &&
  !event.isComposing &&
  !event.altKey &&
  !event.shiftKey &&
  event.ctrlKey !== event.metaKey &&
  event.key.toLowerCase() === 'k'

const isElement = (value: unknown): value is Element =>
  typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === 1 && 'closest' in value

/** True when the shortcut target edits text, so Ctrl+K and Command+K keep their editor meaning there. */
export const isLumenSearchDialogEditableTarget = (target: EventTarget | null): boolean => {
  if (!isElement(target)) return false

  if (target.closest('input, textarea, select, [role="textbox"], [role="combobox"]')) return true

  const editable = target.closest('[contenteditable]')

  return editable !== null && editable.getAttribute('contenteditable') !== 'false'
}

/** Shortcut hint for a platform string, such as `navigator.platform` or a user agent. */
export const resolveLumenSearchDialogShortcutHint = (platform: string): string =>
  ['Mac', 'iPhone', 'iPad', 'iPod'].some(name => platform.includes(name)) ? '⌘K' : 'Ctrl K'

const isDialog = (element: Element | null): element is HTMLDialogElement =>
  element?.localName === 'dialog' && element.namespaceURI === 'http://www.w3.org/1999/xhtml'

/**
 * Finds the `<dialog>` a trigger opens. `data-ui-search-dialog-trigger` names the dialog id, or the
 * id of an element that contains it, such as `<lumen-search-dialog>`.
 */
export const resolveLumenSearchDialogTarget = (trigger: Element): HTMLDialogElement | undefined => {
  const id = trigger.getAttribute('data-ui-search-dialog-trigger')
  const target = id ? trigger.ownerDocument.getElementById(id) : null

  if (!target) return undefined

  const dialog = isDialog(target) ? target : target.querySelector('dialog[data-ui-search-dialog]')

  return isDialog(dialog) && dialog.hasAttribute('data-ui-search-dialog') ? dialog : undefined
}

const triggerAttributes = ['aria-controls', 'aria-haspopup', 'aria-keyshortcuts', 'data-ready', 'data-shortcut', 'role']

/**
 * Turns a fallback link into a dialog trigger once its dialog is enhanced, and back into a plain
 * link when the dialog is missing or removed. Safe to call repeatedly.
 */
export const syncLumenSearchDialogTrigger = (trigger: Element): void => {
  const dialog = resolveLumenSearchDialogTarget(trigger)

  if (!dialog?.hasAttribute('data-ready')) {
    for (const name of triggerAttributes) trigger.removeAttribute(name)

    return
  }

  trigger.setAttribute('role', 'button')
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.setAttribute('data-ready', '')

  if (dialog.id) trigger.setAttribute('aria-controls', dialog.id)
  else trigger.removeAttribute('aria-controls')

  if (!dialog.hasAttribute('data-shortcut')) {
    trigger.removeAttribute('data-shortcut')
    trigger.removeAttribute('aria-keyshortcuts')

    return
  }

  trigger.setAttribute('data-shortcut', '')
  trigger.setAttribute('aria-keyshortcuts', lumenSearchDialogKeyShortcuts)

  const hint = trigger.querySelector('[data-slot="search-dialog-shortcut"]')
  const agent = trigger.ownerDocument.defaultView?.navigator
  const text = resolveLumenSearchDialogShortcutHint(agent?.platform || agent?.userAgent || '')

  if (hint && hint.textContent !== text) hint.textContent = text
}

export interface LumenSearchDialogRequestDetail {
  query: string
  /** Supply the results for this query. Call it synchronously during dispatch; only the first response is used. */
  respondWith: (results: LumenSearchResults | Promise<LumenSearchResults>) => void
  signal: AbortSignal
}

const isAbortSignal = (value: unknown): value is AbortSignal =>
  typeof value === 'object' &&
  value !== null &&
  'aborted' in value &&
  typeof value.aborted === 'boolean' &&
  'addEventListener' in value &&
  typeof value.addEventListener === 'function'

const isRequestDetail = (value: unknown): value is LumenSearchDialogRequestDetail =>
  typeof value === 'object' &&
  value !== null &&
  'query' in value &&
  typeof value.query === 'string' &&
  'signal' in value &&
  isAbortSignal(value.signal) &&
  'respondWith' in value &&
  typeof value.respondWith === 'function'

/** Returns the detail of a `ui:search-dialog-request` event, or undefined for any other event. */
export const readLumenSearchDialogRequest = (event: Event): LumenSearchDialogRequestDetail | undefined => {
  // CustomEvent defines `detail`. Checking the property, not the constructor, also accepts events from other frames.
  if (!('detail' in event)) return undefined

  const detail: unknown = event.detail

  return isRequestDetail(detail) ? detail : undefined
}

/**
 * Answers the request events of the SearchDialog with `id` using `search`. Use it where the dialog
 * is rendered without a provider prop, such as Astro. Returns a function that removes the listener.
 */
export const bindLumenSearchDialog = (
  id: string,
  search: LumenSearchProvider,
  root: EventTarget = document
): (() => void) => {
  const listener = (event: Event): void => {
    if (!isElement(event.target) || event.target.id !== id) return

    const request = readLumenSearchDialogRequest(event)

    if (!request) return

    // A provider that throws synchronously still settles as a failed request.
    request.respondWith(
      Promise.resolve().then(() => (request.signal.aborted ? [] : search(request.query, request.signal)))
    )
  }

  root.addEventListener(lumenSearchDialogRequestEvent, listener)

  return () => {
    root.removeEventListener(lumenSearchDialogRequestEvent, listener)
  }
}

export interface LumenSearchDialogControllerOptions {
  /** Element that owns the id triggers point to and receives request events. Defaults to the dialog. */
  host?: HTMLElement | undefined
  /** Hides the dialog. Defaults to `dialog.close()`. */
  hide?: (() => void) | undefined
  /** Returns the current provider. Without one, the dialog dispatches `ui:search-dialog-request`. */
  search?: (() => LumenSearchProvider | undefined) | undefined
  /** Shows the dialog. Defaults to `dialog.showModal()`. */
  show?: ((returnTarget: HTMLElement | undefined) => void) | undefined
}

export interface LumenSearchDialogController {
  /** Closes the dialog. */
  close: () => void
  /** Removes listeners, aborts the current request, and returns triggers to plain links. */
  destroy: () => void
  /** Opens the dialog; focus returns to `returnTarget` when it closes, if nothing else took it. */
  open: (returnTarget?: HTMLElement) => void
  /** Runs the current query again, for example after the provider changes. */
  refresh: () => void
  readonly status: LumenSearchDialogStatus
}

type SearchResponse =
  | { kind: 'canceled' }
  | { kind: 'response'; value: LumenSearchResults | Promise<LumenSearchResults> }
  | { kind: 'unanswered' }

type Settled = { ok: false } | { ok: true; value: unknown }

const settle = async (value: LumenSearchResults | Promise<LumenSearchResults>): Promise<Settled> => {
  try {
    const resolved: unknown = await value

    return { ok: true, value: resolved }
  } catch {
    return { ok: false }
  }
}

// Client routers cancel the click to navigate in place, so a canceled click still closes the dialog;
// a modified click opens another tab and keeps it open.
const isPlainActivation = (event: MouseEvent): boolean =>
  event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey

const isInput = (element: Element | null): element is HTMLInputElement =>
  element?.localName === 'input' && element.namespaceURI === 'http://www.w3.org/1999/xhtml'

const isHtmlElement = (element: Element | null): element is HTMLElement =>
  element !== null && element.namespaceURI === 'http://www.w3.org/1999/xhtml'

const appendText = (parent: HTMLElement, className: string, text: string): void => {
  const span = parent.ownerDocument.createElement('span')

  span.className = className
  span.textContent = text

  parent.append(span)
}

/**
 * Enhances a SearchDialog: request sequencing and abort, result sanitizing, the live status, the
 * keyboard model, the Ctrl+K or Command+K shortcut, trigger links, and closing after a result is
 * followed. Adapters own the lifecycle and may route opening and closing through their own state.
 */
export const createLumenSearchDialogController = (
  dialog: HTMLElement,
  options: LumenSearchDialogControllerOptions = {}
): LumenSearchDialogController => {
  const modal = isDialog(dialog) ? dialog : undefined
  const isOpen = (): boolean => !modal || modal.open
  const host = options.host ?? dialog
  const doc = dialog.ownerDocument
  const view = doc.defaultView
  const listeners = new AbortController()
  const { signal } = listeners

  let status: LumenSearchDialogStatus = 'idle'
  let request: AbortController | undefined
  let generation = 0
  let returnTarget: HTMLElement | undefined
  let wasOpen = isOpen()
  let destroyed = false
  let activeIndex = -1
  let commands = false
  let currentQuery = ''

  const part = (slot: string): HTMLElement | undefined => {
    const element = dialog.querySelector(`[data-slot="${slot}"]`)

    return isHtmlElement(element) ? element : undefined
  }

  const field = (): HTMLInputElement | undefined => {
    const element = dialog.querySelector('[data-slot="search-dialog-field"]')

    return isInput(element) ? element : undefined
  }

  const resultLinks = (): HTMLElement[] =>
    Array.from(dialog.querySelectorAll('[data-slot="search-dialog-result"]')).filter(isHtmlElement)

  const listbox = field()?.getAttribute('role') === 'combobox'
  const minimum = Number(dialog.getAttribute('data-min-query-length')) || 1

  const readStatusLabels = (): StatusLabels =>
    resolveLumenSearchDialogLabels({
      empty:
        (commands && dialog.getAttribute('data-empty-commands-label')) ||
        dialog.getAttribute(lumenSearchDialogStatusLabelAttributes.empty),
      failure: dialog.getAttribute(lumenSearchDialogStatusLabelAttributes.failure),
      loading: dialog.getAttribute(lumenSearchDialogStatusLabelAttributes.loading),
      results:
        (commands && dialog.getAttribute('data-command-results-label')) ||
        dialog.getAttribute(lumenSearchDialogStatusLabelAttributes.results)
    })

  const isTrigger = (element: Element): boolean =>
    host.id !== '' && element.getAttribute('data-ui-search-dialog-trigger') === host.id

  const syncTriggers = (): void => {
    for (const trigger of doc.querySelectorAll('[data-ui-search-dialog-trigger]')) {
      if (isTrigger(trigger)) syncLumenSearchDialogTrigger(trigger)
    }
  }

  const setStatus = (next: LumenSearchDialogStatus, count = 0, hint = ''): void => {
    status = next

    dialog.setAttribute('data-status', next)

    const region = part('search-dialog-status')
    const retry = part('search-dialog-retry')
    const group = part('search-dialog-commands')
    const empty = part('search-dialog-empty')
    const list = part('search-dialog-results')

    if (region) {
      region.textContent = hint || resolveLumenSearchDialogStatusText(next, count, readStatusLabels(), currentQuery)
    }
    if (retry) retry.hidden = next !== 'error'
    if (empty) empty.hidden = next !== 'empty' || commands
    if (group) {
      group.hidden = !commands || next !== 'results'
      if (group.hidden) list?.removeAttribute('aria-labelledby')
      else list?.setAttribute('aria-labelledby', group.id)
    }
    if (listbox) field()?.setAttribute('aria-expanded', String(next === 'results'))
  }

  const activate = (links: HTMLElement[], index: number): void => {
    const option = links[index]

    if (!option) return

    const moving = activeIndex !== -1
    links[activeIndex]?.setAttribute('aria-selected', 'false')
    activeIndex = index
    option.setAttribute('aria-selected', 'true')
    field()?.setAttribute('aria-activedescendant', option.id)
    if (moving) option.scrollIntoView?.({ block: 'nearest' })
  }

  const render = (results: readonly LumenSearchResult[]): void => {
    const list = part('search-dialog-results')

    if (!list) return

    activeIndex = -1
    if (listbox) field()?.removeAttribute('aria-activedescendant')

    const items = results.map((result, index) => {
      const item = doc.createElement('li')
      const link = doc.createElement('a')

      item.className = 'ui-search-dialog__item'
      link.className = 'ui-search-dialog__result'
      link.href = result.href
      link.setAttribute('data-slot', 'search-dialog-result')

      if (listbox) {
        item.setAttribute('role', 'presentation')
        link.id = `${host.id}-option-${index}`
        link.tabIndex = -1
        link.setAttribute('role', 'option')
        link.setAttribute('aria-selected', 'false')
      }

      if (result.meta) appendText(link, 'ui-search-dialog__result-meta', result.meta)
      appendText(link, 'ui-search-dialog__result-title', result.title)

      if (result.description) appendText(link, 'ui-search-dialog__result-description', result.description)

      item.append(link)

      return item
    })

    list.replaceChildren(...items)

    if (listbox && items.length) {
      list.scrollTop = 0
      activate(resultLinks(), 0)
    }
  }

  const requestResults = (query: string, requestSignal: AbortSignal): SearchResponse => {
    const provider = options.search?.()

    // Called a microtask later so a synchronous throw settles as a failure; a superseded query is skipped.
    if (provider) {
      return {
        kind: 'response',
        value: Promise.resolve().then(() => (requestSignal.aborted ? [] : provider(query, requestSignal)))
      }
    }

    const responses: (LumenSearchResults | Promise<LumenSearchResults>)[] = []
    const EventConstructor = view?.CustomEvent ?? CustomEvent

    const detail: LumenSearchDialogRequestDetail = {
      query,
      respondWith: value => {
        if (responses.length === 0) responses.push(value)
      },
      signal: requestSignal
    }

    const accepted = host.dispatchEvent(
      new EventConstructor(lumenSearchDialogRequestEvent, { bubbles: true, cancelable: true, detail })
    )
    const [response] = responses

    if (!accepted) return { kind: 'canceled' }

    return response === undefined ? { kind: 'unanswered' } : { kind: 'response', value: response }
  }

  const complete = async (
    current: number,
    pending: AbortController,
    value: LumenSearchResults | Promise<LumenSearchResults>
  ): Promise<void> => {
    const outcome = await settle(value)

    if (destroyed || current !== generation || pending.signal.aborted || !isOpen()) return

    request = undefined

    if (!outcome.ok) {
      setStatus('error')

      return
    }

    const results = normalizeLumenSearchResults(outcome.value, doc.baseURI)

    render(results)

    setStatus(results.length > 0 ? 'results' : 'empty', results.length)
  }

  const reportError = (error: unknown): void => {
    if (typeof view?.reportError === 'function') view.reportError(error)
  }

  const cancel = (): void => {
    generation += 1

    request?.abort()

    request = undefined
  }

  const dismiss = (): void => {
    cancel()
    render([])
    setStatus('idle')
  }

  const run = (): void => {
    cancel()
    render([])

    const value = field()?.value ?? ''
    const clear = part('search-dialog-clear')

    if (clear) clear.hidden = !value
    const query = value.trim()
    currentQuery = query
    commands = dialog.hasAttribute('data-commands') && (!query || query.startsWith('/'))

    if (destroyed || !isOpen()) return

    if (!commands && query.length < minimum) {
      const hint = dialog.getAttribute('data-minimum-label') ?? ''

      const prompt = hint
        .split('{min}')
        .join(String(minimum))
        .split('{remaining}')
        .join(String(minimum - query.length))

      setStatus('idle', 0, prompt)

      return
    }

    const current = generation
    const pending = new AbortController()

    request = pending

    setStatus('loading')

    const response = requestResults(query, pending.signal)

    if (current !== generation) return

    if (response.kind !== 'response') {
      request = undefined

      setStatus(response.kind === 'canceled' ? 'idle' : 'error')

      return
    }

    complete(current, pending, response.value).catch(reportError)
  }

  const show = (target: HTMLElement | undefined): void => {
    if (destroyed || modal?.open) return

    if (!modal) {
      field()?.focus()

      return
    }

    returnTarget = target

    if (options.show) {
      options.show(target)

      return
    }

    try {
      modal.showModal()
    } catch {
      /* disconnected or already shown */
    }
  }

  const hide = (): void => {
    if (!isOpen()) return

    if (options.hide) options.hide()
    else if (modal) modal.close()
    else dismiss()
  }

  const restoreFocus = (): void => {
    const target = returnTarget

    returnTarget = undefined

    if (!target?.isConnected || isOpen()) return

    const active = doc.activeElement

    if (active && active !== doc.body && !dialog.contains(active)) return

    target.focus({ preventScroll: true })
  }

  const activeElement = (): HTMLElement | undefined => {
    const active = doc.activeElement

    return isHtmlElement(active) && active !== doc.body ? active : undefined
  }

  const triggerFrom = (target: EventTarget | null): HTMLElement | undefined => {
    if (!isElement(target)) return undefined

    const trigger = target.closest('[data-ui-search-dialog-trigger][data-ready]')

    return isHtmlElement(trigger) && isTrigger(trigger) ? trigger : undefined
  }

  const hasOtherOpenDialog = (): boolean =>
    Array.from(doc.querySelectorAll('dialog[open]')).some(element => element !== dialog)

  const onOpenChange = (): void => {
    if (isOpen() === wasOpen) return

    if (isOpen()) {
      field()?.focus()

      wasOpen = true
      run()

      return
    }

    wasOpen = false
    dismiss()

    view?.setTimeout(restoreFocus, 0)
  }

  const Observer = view?.MutationObserver ?? MutationObserver
  const observer = new Observer(records => {
    if (records.some(record => record.attributeName === 'data-shortcut')) syncTriggers()

    onOpenChange()
  })

  observer.observe(dialog, { attributeFilter: ['data-shortcut', 'open'], attributes: true })

  if (listbox || !modal) {
    const body = part('dialog-body') ?? dialog
    const dismissOutside = (event: Event): void => {
      if (isOpen() && isElement(event.target) && !body.contains(event.target) && !triggerFrom(event.target)) dismiss()
    }

    doc.addEventListener('click', dismissOutside, { signal })
    doc.addEventListener('focusin', dismissOutside, { signal })
    dialog.addEventListener(
      'focusin',
      event => {
        if (event.target === field() && wasOpen && status === 'idle') run()
      },
      { signal }
    )
  }

  // Capture runs before client routers, which would otherwise follow the fallback link.
  doc.addEventListener(
    'click',
    event => {
      const trigger = triggerFrom(event.target)

      if (!trigger || event.defaultPrevented || !isPlainActivation(event)) return

      event.preventDefault()

      show(trigger)
    },
    { capture: true, signal }
  )

  doc.addEventListener(
    'keydown',
    event => {
      if (event.key !== ' ' || event.defaultPrevented) return

      const trigger = triggerFrom(event.target)

      if (!trigger) return

      event.preventDefault()

      show(trigger)
    },
    { capture: true, signal }
  )

  doc.addEventListener(
    'keydown',
    event => {
      if (!modal || !dialog.hasAttribute('data-shortcut') || !isLumenSearchDialogShortcut(event)) return

      if (modal.open) {
        event.preventDefault()

        if (dialog.hasAttribute('data-toggle-shortcut')) hide()
        else field()?.focus()

        return
      }

      if (isLumenSearchDialogEditableTarget(event.target) || hasOtherOpenDialog()) return

      event.preventDefault()

      show(activeElement())
    },
    { signal }
  )

  dialog.addEventListener(
    'input',
    event => {
      if (event.target !== field() || ('isComposing' in event && event.isComposing)) return

      run()
    },
    { signal }
  )

  dialog.addEventListener(
    'compositionend',
    event => {
      if (event.target === field()) run()
    },
    { signal }
  )

  dialog.addEventListener(
    'keydown',
    event => {
      const input = field()

      if (event.key === 'Escape' && event.target === input && !event.isComposing && !event.defaultPrevented) {
        event.preventDefault()

        hide()

        return
      }

      const links = resultLinks()

      if (listbox && event.target === input) {
        if (
          event.defaultPrevented ||
          event.isComposing ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return

        if (event.key === 'Enter' && links[activeIndex]) {
          event.preventDefault()
          links[activeIndex]?.click()

          return
        }

        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

        const action = resolveLumenSearchDialogKey(event, { count: links.length, index: activeIndex })

        event.preventDefault()

        if (action) activate(links, action.index)
        else if (status === 'idle') run()

        return
      }

      const index = event.target === input ? -1 : links.findIndex(link => link === event.target)

      if (index < -1 || (index === -1 && event.target !== input)) return

      const action = resolveLumenSearchDialogKey(event, { count: links.length, index })
      const link = action ? links[action.index] : undefined

      if (!action || !link) return

      event.preventDefault()

      if (action.type === 'follow') link.click()
      else link.focus()
    },
    { signal }
  )

  dialog.addEventListener(
    'click',
    event => {
      if (!isElement(event.target)) return

      if (event.target.closest('[data-slot="search-dialog-retry"], [data-slot="search-dialog-clear"]')) {
        const input = field()

        if (input && event.target.closest('[data-slot="search-dialog-clear"]')) input.value = ''
        run()
        input?.focus()

        return
      }

      if (!event.target.closest('[data-slot="search-dialog-result"]') || !isPlainActivation(event)) return

      view?.setTimeout(hide, 0)
    },
    { signal }
  )

  dialog.setAttribute('data-ready', '')

  setStatus('idle')

  syncTriggers()

  if (modal?.open || (!modal && field() === doc.activeElement)) run()

  return {
    close: hide,
    destroy: () => {
      if (destroyed) return

      destroyed = true

      cancel()

      listeners.abort()

      observer.disconnect()

      dialog.removeAttribute('data-ready')
      dialog.removeAttribute('data-status')

      syncTriggers()
    },
    open: target => {
      show(target)
    },
    refresh: () => {
      if (isOpen()) run()
    },
    get status() {
      return status
    }
  }
}
