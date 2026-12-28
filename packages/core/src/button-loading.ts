const loadingClass = 'ui-button--loading'
const spinnerClass = 'ui-spinner'

const findSpinner = (button: HTMLElement): Element | undefined =>
  [...button.children].find(child => child.classList.contains(spinnerClass))

/**
 * Applies Button's loading state to rendered `.ui-button` markup, such as an Astro Button that a
 * client script controls. Loading sets `aria-busy` and `aria-disabled` instead of the native
 * `disabled` attribute, so a focused button keeps keyboard focus, and adds the loading class and a
 * decorative spinner. Clearing it removes all four.
 *
 * The Astro runtime cancels activation of a `.ui-button` with `aria-disabled="true"`; without it,
 * also ignore activation in your own handler. Loading owns `aria-disabled`, so keep the native
 * `disabled` attribute for a button that stays unavailable. Don't call it on markup React renders,
 * and set the `loading` attribute on an Elements `lumen-button` instead.
 */
export const setLumenButtonLoading = (button: HTMLElement, loading: boolean): void => {
  button.classList.toggle(loadingClass, loading)

  const spinner = findSpinner(button)

  if (!loading) {
    button.removeAttribute('aria-busy')

    button.removeAttribute('aria-disabled')

    spinner?.remove()

    return
  }

  button.setAttribute('aria-busy', 'true')

  button.setAttribute('aria-disabled', 'true')

  if (spinner) return

  const created = button.ownerDocument.createElement('span')

  created.setAttribute('aria-hidden', 'true')

  created.className = spinnerClass

  button.prepend(created)
}

export type LumenAsyncButtonStatus = 'idle' | 'pending' | 'success' | 'error' | 'aborted'

/** Immutable snapshot of an async button. A new object is created on every change. */
export interface LumenAsyncButtonState {
  readonly status: LumenAsyncButtonStatus
  readonly pending: boolean
  /** The current or last attempt, starting at 1; 0 before the first run. */
  readonly attempt: number
  /** The last failure, or `undefined`. Never shown to people by default. */
  readonly error: unknown
  /** The latest announcement, for a status region the consumer renders itself. */
  readonly message: string
}

export type LumenAsyncButtonResult<T> =
  | { readonly status: 'success'; readonly value: T; readonly attempts: number }
  | { readonly status: 'error'; readonly error: unknown; readonly attempts: number }
  | { readonly status: 'aborted'; readonly attempts: number }

export type LumenAsyncButtonLabel<A extends unknown[]> = string | ((...args: A) => string)

/** Localized text. An empty string skips that announcement. */
export interface LumenAsyncButtonLabels<T> {
  /** Visible text that replaces `.ui-button__content` while pending; the original nodes return after. */
  busy?: string
  /** Announced when a run starts. Defaults to none, because `aria-busy` already exposes it. */
  pending?: LumenAsyncButtonLabel<[]>
  retrying?: LumenAsyncButtonLabel<[attempt: number, maxAttempts: number]>
  success?: LumenAsyncButtonLabel<[value: T]>
  /** Receives the failure so you can map known errors; avoid exposing raw messages. */
  error?: LumenAsyncButtonLabel<[error: unknown]>
  aborted?: LumenAsyncButtonLabel<[]>
}

export interface LumenAsyncButtonActionContext {
  /** Aborts when `abort()` or `dispose()` runs. Pass it to `fetch` and other cancellable work. */
  readonly signal: AbortSignal
  readonly attempt: number
}

export type LumenAsyncButtonAnnouncementKind = 'pending' | 'retrying' | 'success' | 'error' | 'aborted'

export interface LumenAsyncButtonOptions<T> {
  /** The work. Synchronous throws and rejections both become an `error` result. */
  action: (context: LumenAsyncButtonActionContext) => T | PromiseLike<T>
  /**
   * Rendered `.ui-button` markup or an Elements `lumen-button`. Omit it for React, and pass
   * `loading={state.pending}` from `subscribe`/`getState` instead.
   */
  button?: HTMLElement
  /** Run on the button's clicks. Defaults to `true` with a button; use `false` for a submit button. */
  listen?: boolean
  /** A polite live region (`role="status"`) whose text receives announcements. */
  status?: HTMLElement
  /** Also receives every announcement, for a toast or a framework-owned region. */
  announce?: (message: string, kind: LumenAsyncButtonAnnouncementKind) => void
  labels?: LumenAsyncButtonLabels<T>
  /** Automatic retries after a failure. Defaults to 0. */
  retries?: number
  /** Milliseconds before each retry, or a function of the failed attempt. Defaults to 0. */
  retryDelay?: number | ((attempt: number) => number)
  /** Return `false` for failures that must not repeat, such as a rejected payment. */
  shouldRetry?: (error: unknown, attempt: number) => boolean
  /** Restore the `disabled` and `aria-disabled` values the button had before the run. Defaults to `true`. */
  restoreDisabled?: boolean
  onSuccess?: (value: T) => void
  onError?: (error: unknown) => void
  /** Disposes the controller when it aborts, for example on page navigation. */
  signal?: AbortSignal
  /** Receives errors thrown by listeners, labels and callbacks. Defaults to `reportError`. */
  onCallbackError?: (error: unknown) => void
}

export interface LumenAsyncButtonController<T> {
  /** Starts a run. A call while one is pending returns that run. Never rejects. */
  run: () => Promise<LumenAsyncButtonResult<T>>
  /** Aborts the pending run and restores the button immediately. Returns whether one was pending. */
  abort: () => boolean
  /** Aborts silently, restores the button and removes listeners. Later runs resolve as aborted. */
  dispose: () => void
  getState: () => LumenAsyncButtonState
  /** Compatible with React's `useSyncExternalStore`. Returns an unsubscribe function. */
  subscribe: (listener: () => void) => () => void
}

interface ButtonSnapshot {
  readonly disabled: boolean
  readonly ariaDisabled: string | null
  readonly hadFocus: boolean
  readonly content: { readonly element: Element; readonly nodes: readonly Node[] } | undefined
}

interface PendingRun<T> {
  readonly controller: AbortController
  readonly snapshot: ButtonSnapshot | undefined
  readonly promise: Promise<LumenAsyncButtonResult<T>>
  attempt: number
}

type Outcome<V> =
  | { readonly status: 'aborted' }
  | { readonly status: 'settled'; readonly value: V }
  | { readonly status: 'failed'; readonly error: unknown }

const defaultLabels = {
  pending: '',
  retrying: (attempt: number, maxAttempts: number) => `Retrying, attempt ${attempt} of ${maxAttempts}.`,
  success: 'Done.',
  error: 'Something went wrong. Try again.',
  aborted: 'Cancelled.'
} as const

const idleState: LumenAsyncButtonState = Object.freeze({
  status: 'idle',
  pending: false,
  attempt: 0,
  error: undefined,
  message: ''
})

const defaultCallbackError = (error: unknown): void => {
  if (typeof globalThis.reportError === 'function') {
    globalThis.reportError(error)

    return
  }

  queueMicrotask(() => {
    throw error
  })
}

/** Settles with the work's value or failure, or as aborted; it never rejects. */
const settleOrAbort = <V>(work: () => V | PromiseLike<V>, signal: AbortSignal): Promise<Outcome<V>> =>
  new Promise<Outcome<V>>(resolve => {
    if (signal.aborted) {
      resolve({ status: 'aborted' })

      return
    }

    const onAbort = (): void => {
      resolve({ status: 'aborted' })
    }

    signal.addEventListener('abort', onAbort, { once: true })

    const settle = async (): Promise<void> => {
      let outcome: Outcome<V>

      try {
        // Start the work in a later microtask and turn a synchronous throw into a failure.
        await Promise.resolve()

        if (signal.aborted) return

        outcome = { status: 'settled', value: await work() }
      } catch (error) {
        outcome = { status: 'failed', error }
      }

      signal.removeEventListener('abort', onAbort)

      resolve(outcome)
    }

    void settle()
  })

const waitOrAbort = (milliseconds: number, signal: AbortSignal): Promise<boolean> =>
  new Promise<boolean>(resolve => {
    if (signal.aborted) {
      resolve(false)

      return
    }

    const onAbort = (): void => {
      clearTimeout(timer)

      resolve(false)
    }

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)

      resolve(true)
    }, milliseconds)

    signal.addEventListener('abort', onAbort, { once: true })
  })

const toCount = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

const applyLoading = (button: HTMLElement, loading: boolean): void => {
  if (button.localName === 'lumen-button') {
    button.toggleAttribute('loading', loading)

    return
  }

  setLumenButtonLoading(button, loading)
}

/**
 * Runs an asynchronous action from a Lumen Button. It ignores duplicate presses, shows the loading
 * state through `setLumenButtonLoading` (or the `loading` attribute of a `lumen-button`), retries
 * when asked, aborts on request or disposal, restores focus and the disabled state, and announces
 * the outcome once with localized labels. Failures, synchronous or not, resolve as results.
 */
export const createLumenAsyncButton = <T>(options: LumenAsyncButtonOptions<T>): LumenAsyncButtonController<T> => {
  const { action, button, status: region, labels = {}, restoreDisabled = true } = options
  const maxAttempts = 1 + toCount(options.retries)
  const listeners = new Set<() => void>()
  let state = idleState
  let current: PendingRun<T> | undefined
  let disposed = false

  const report = (error: unknown): void => {
    const reporter = options.onCallbackError ?? defaultCallbackError

    try {
      reporter(error)
    } catch {
      // A failing error reporter has nowhere left to report to.
    }
  }

  const guard = (callback: () => void): void => {
    try {
      callback()
    } catch (error) {
      report(error)
    }
  }

  const label = <A extends unknown[]>(
    value: LumenAsyncButtonLabel<A> | undefined,
    fallback: LumenAsyncButtonLabel<A>,
    ...args: A
  ): string => {
    const chosen = value ?? fallback

    if (typeof chosen === 'string') return chosen

    try {
      return chosen(...args)
    } catch (error) {
      report(error)

      return ''
    }
  }

  const setState = (next: Partial<LumenAsyncButtonState>): void => {
    state = Object.freeze({ ...state, ...next })

    for (const listener of [...listeners]) guard(listener)
  }

  const announce = (message: string, kind: LumenAsyncButtonAnnouncementKind): void => {
    if (!message) return

    if (region) {
      guard(() => {
        region.textContent = message
      })
    }

    const { announce: announcer } = options

    if (announcer)
      guard(() => {
        announcer(message, kind)
      })
  }

  const enterLoading = (): ButtonSnapshot | undefined => {
    if (!button) return undefined

    const disabled = button.hasAttribute('disabled')
    const ariaDisabled = button.getAttribute('aria-disabled')
    const hadFocus = button.ownerDocument.activeElement === button
    let content: ButtonSnapshot['content']

    guard(() => {
      applyLoading(button, true)
    })

    if (labels.busy) {
      const element = button.querySelector(':scope > .ui-button__content')

      if (element) {
        content = { element, nodes: [...element.childNodes] }

        element.textContent = labels.busy
      }
    }

    return { disabled, ariaDisabled, hadFocus, content }
  }

  const exitLoading = (snapshot: ButtonSnapshot | undefined): void => {
    if (!button || !snapshot) return

    guard(() => {
      applyLoading(button, false)
    })

    if (snapshot.content) {
      const { element, nodes } = snapshot.content

      guard(() => {
        element.replaceChildren(...nodes)
      })
    }

    if (restoreDisabled) {
      button.toggleAttribute('disabled', snapshot.disabled)

      if (snapshot.ariaDisabled === null) button.removeAttribute('aria-disabled')
      else button.setAttribute('aria-disabled', snapshot.ariaDisabled)
    }

    const active = button.ownerDocument.activeElement

    // Only return focus that was lost with the page, never take it from where someone moved it.
    if (snapshot.hadFocus && button.isConnected && (!active || active === button.ownerDocument.body)) {
      guard(() => {
        button.focus({ preventScroll: true })
      })
    }
  }

  const retryDelay = (attempt: number): number => {
    const { retryDelay: delay } = options

    if (typeof delay !== 'function') return toCount(delay)

    try {
      return toCount(delay(attempt))
    } catch (error) {
      report(error)

      return 0
    }
  }

  const shouldRetry = (error: unknown, attempt: number): boolean => {
    const { shouldRetry: predicate } = options

    if (!predicate) return true

    try {
      return predicate(error, attempt)
    } catch (callbackError) {
      report(callbackError)

      return false
    }
  }

  const execute = async (run: PendingRun<T>): Promise<LumenAsyncButtonResult<T>> => {
    const { signal } = run.controller

    for (let attempt = 1; ; attempt += 1) {
      run.attempt = attempt

      if (attempt > 1) {
        const message = label(labels.retrying, defaultLabels.retrying, attempt, maxAttempts)

        setState({ attempt, message })

        announce(message, 'retrying')
      }

      const outcome = await settleOrAbort(() => action({ signal, attempt }), signal)

      if (outcome.status === 'aborted') return { status: 'aborted', attempts: attempt }

      if (outcome.status === 'settled') return { status: 'success', value: outcome.value, attempts: attempt }

      const { error } = outcome

      if (signal.aborted) return { status: 'aborted', attempts: attempt }

      if (attempt >= maxAttempts || !shouldRetry(error, attempt)) {
        return { status: 'error', error, attempts: attempt }
      }

      if (!(await waitOrAbort(retryDelay(attempt), signal))) return { status: 'aborted', attempts: attempt }
    }
  }

  const finish = (run: PendingRun<T>, result: LumenAsyncButtonResult<T>): LumenAsyncButtonResult<T> => {
    // `abort()` and `dispose()` already settled a run they cancelled.
    if (current !== run) return { status: 'aborted', attempts: run.attempt }

    current = undefined

    exitLoading(run.snapshot)

    if (result.status === 'success') {
      const message = label(labels.success, defaultLabels.success, result.value)

      setState({ status: 'success', pending: false, attempt: result.attempts, error: undefined, message })

      announce(message, 'success')

      const { onSuccess } = options

      if (onSuccess)
        guard(() => {
          onSuccess(result.value)
        })
    } else if (result.status === 'error') {
      const message = label(labels.error, defaultLabels.error, result.error)

      setState({ status: 'error', pending: false, attempt: result.attempts, error: result.error, message })

      announce(message, 'error')

      const { onError } = options

      if (onError)
        guard(() => {
          onError(result.error)
        })
    } else {
      const message = label(labels.aborted, defaultLabels.aborted)

      setState({ status: 'aborted', pending: false, attempt: result.attempts, error: undefined, message })

      announce(message, 'aborted')
    }

    return result
  }

  const run = (): Promise<LumenAsyncButtonResult<T>> => {
    if (disposed) return Promise.resolve({ status: 'aborted', attempts: 0 })

    if (current) return current.promise

    const controller = new AbortController()
    const snapshot = enterLoading()
    let started: PendingRun<T> | undefined

    // The action starts on a microtask so `current` guards even a re-entrant synchronous press.
    const promise = Promise.resolve().then(async (): Promise<LumenAsyncButtonResult<T>> => {
      if (!started) return { status: 'aborted', attempts: 0 }

      const pendingRun = started

      return finish(pendingRun, await execute(pendingRun))
    })

    started = { controller, snapshot, promise, attempt: 1 }

    current = started

    const message = label(labels.pending, defaultLabels.pending)

    setState({ status: 'pending', pending: true, attempt: 1, error: undefined, message })

    announce(message, 'pending')

    return promise
  }

  const cancel = (silent: boolean): boolean => {
    const pendingRun = current

    if (!pendingRun) return false

    current = undefined

    pendingRun.controller.abort()

    exitLoading(pendingRun.snapshot)

    const message = silent ? '' : label(labels.aborted, defaultLabels.aborted)

    setState({ status: 'aborted', pending: false, attempt: pendingRun.attempt, error: undefined, message })

    announce(message, 'aborted')

    return true
  }

  const onClick = (event: Event): void => {
    if (current || button?.getAttribute('aria-disabled') === 'true') {
      event.preventDefault()

      return
    }

    void run()
  }

  const listening = Boolean(button) && options.listen !== false

  if (listening) button?.addEventListener('click', onClick)

  const dispose = (): void => {
    if (disposed) return

    disposed = true

    if (listening) button?.removeEventListener('click', onClick)

    options.signal?.removeEventListener('abort', dispose)

    cancel(true)

    listeners.clear()
  }

  if (options.signal?.aborted) dispose()
  else options.signal?.addEventListener('abort', dispose, { once: true })

  return {
    run,
    abort: () => cancel(false),
    dispose,
    getState: () => state,
    subscribe: listener => {
      if (disposed) return () => undefined

      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    }
  }
}
