/**
 * SecretValue shares one behavior contract across Astro, Elements, and React.
 * While masked, the value element is emptied, so neither the accessibility tree nor text
 * selection can reach a requested value. An opt-in `<template data-slot="secret-value-source">`
 * (Astro `embedValue`) keeps its value in page source and the DOM, and `cacheOnHide` keeps a
 * requested value in memory after hiding so the next reveal skips the request.
 */
export type LumenSecretValueState = 'error' | 'hidden' | 'loading' | 'revealed'

export interface LumenSecretValueLabels {
  /** Visible copy action text. The accessible name appends the field label. */
  copy: string
  copied: string
  copyError: string
  error: string
  /** Screen-reader text for the mask and the announcement after an automatic hide. */
  hidden: string
  hide: string
  loading: string
  retry: string
  show: string
}

export const lumenSecretValueLabels: Readonly<LumenSecretValueLabels> = {
  copied: 'Copied',
  copy: 'Copy',
  copyError: 'Could not copy',
  error: 'Could not load the value.',
  hidden: 'Value hidden',
  hide: 'Hide',
  loading: 'Loading value',
  retry: 'Try again',
  show: 'Show'
}

export const lumenSecretValueLabelAttributes = {
  copied: 'copied-label',
  copy: 'copy-label',
  copyError: 'copy-error-label',
  error: 'error-label',
  hidden: 'hidden-label',
  hide: 'hide-label',
  loading: 'loading-label',
  retry: 'retry-label',
  show: 'show-label'
} as const satisfies Record<keyof LumenSecretValueLabels, string>

const lumenSecretValueLabelKeys = [
  'copied',
  'copy',
  'copyError',
  'error',
  'hidden',
  'hide',
  'loading',
  'retry',
  'show'
] as const satisfies readonly (keyof LumenSecretValueLabels)[]

const lumenSecretValueDefaultMaskLength = 8
const lumenSecretValueMaxMaskLength = 64

export interface LumenSecretValueMaskOptions {
  mask?: string | null | undefined
  maskLength?: number | string | null | undefined
}

const maskCharacter = '•'

/** The mask length is fixed by the author so it never discloses the length of the secret. */
export const createLumenSecretValueMask = ({ mask, maskLength }: LumenSecretValueMaskOptions = {}): string => {
  if (typeof mask === 'string' && mask.trim() !== '') return mask

  const parsed = typeof maskLength === 'string' ? Number(maskLength) : maskLength

  const length =
    typeof parsed === 'number' && Number.isInteger(parsed) && parsed > 0
      ? Math.min(parsed, lumenSecretValueMaxMaskLength)
      : lumenSecretValueDefaultMaskLength

  return maskCharacter.repeat(length)
}

/** Negative, fractional, or malformed durations disable automatic hiding. */
export const resolveLumenSecretValueAutoHide = (value: unknown): number | undefined => {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  return typeof parsed === 'number' && Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : undefined
}

export const resolveLumenSecretValueLabels = (
  labels: Partial<LumenSecretValueLabels> | undefined
): LumenSecretValueLabels => {
  const resolved = { ...lumenSecretValueLabels }

  for (const key of lumenSecretValueLabelKeys) {
    const label = labels?.[key]

    if (typeof label === 'string' && label.trim() !== '') resolved[key] = label
  }

  return resolved
}

/** Reads authored label attributes, such as `show-label`, through the supplied accessor. */
export const readLumenSecretValueLabels = (read: (attribute: string) => string | null): LumenSecretValueLabels => {
  const authored: Partial<LumenSecretValueLabels> = {}

  for (const key of lumenSecretValueLabelKeys) {
    const value = read(lumenSecretValueLabelAttributes[key])

    if (value !== null) authored[key] = value
  }

  return resolveLumenSecretValueLabels(authored)
}

export const getLumenSecretValueCopyLabel = (labels: Pick<LumenSecretValueLabels, 'copy'>, label: string): string =>
  `${labels.copy} ${label}`.trim()

export interface LumenSecretValueRequestDetail {
  /**
   * Supplies the secret for this reveal. Call it synchronously while the event is dispatched.
   * Only the first response is used.
   */
  respondWith: (value: Promise<string> | string) => void
}

export interface LumenSecretValueChangeDetail {
  state: LumenSecretValueState
}

const lumenSecretValueRequestEvent = 'ui:secret-value-request'
const lumenSecretValueChangeEvent = 'ui:secret-value-change'

export interface LumenSecretValueController {
  destroy: () => void
  hide: () => void
  reveal: () => Promise<void>
  readonly state: LumenSecretValueState
}

const isTemplate = (element: Element | undefined): element is HTMLTemplateElement =>
  element?.namespaceURI === 'http://www.w3.org/1999/xhtml' && element.localName === 'template'

const setHidden = (element: HTMLElement | undefined, hidden: boolean): void => {
  if (element) element.hidden = hidden
}

const setText = (element: HTMLElement | undefined, text: string): void => {
  if (element) element.textContent = text
}

type SecretValueRequest =
  | { kind: 'canceled' }
  | { kind: 'response'; value: Promise<string> | string }
  | { kind: 'unanswered' }

/** Dispatches the cancelable request; only the first synchronous response is used. */
const requestLumenSecretValue = (root: HTMLElement): SecretValueRequest => {
  const responses: (Promise<string> | string)[] = []
  const EventConstructor = root.ownerDocument.defaultView?.CustomEvent ?? CustomEvent

  const detail: LumenSecretValueRequestDetail = {
    respondWith: value => {
      if (responses.length === 0) responses.push(value)
    }
  }

  const event = new EventConstructor(lumenSecretValueRequestEvent, { bubbles: true, cancelable: true, detail })
  const accepted = root.dispatchEvent(event)
  const [response] = responses

  if (!accepted) return { kind: 'canceled' }

  return response === undefined ? { kind: 'unanswered' } : { kind: 'response', value: response }
}

/** Resolves a response to a string, discarding rejection reasons that may contain sensitive output. */
const settleLumenSecretValue = async (value: Promise<string> | string): Promise<string | undefined> => {
  try {
    const settled: unknown = await value

    return typeof settled === 'string' ? settled : undefined
  } catch {
    return undefined
  }
}

/**
 * Enhances `[data-ui-secret-value]` markup. A value comes from an explicitly authored
 * `<template data-slot="secret-value-source">` or from a host listening for the
 * cancelable `ui:secret-value-request` event. Values are never logged or put in events.
 */
export const createLumenSecretValueController = (root: HTMLElement): LumenSecretValueController => {
  const owned = (slot: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(
      element => element.closest('[data-ui-secret-value]') === root
    )

  // Toggle and retry use behavior hooks because Lumen Buttons keep their own `button` slot.
  const control = (name: 'retry' | 'toggle'): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-ui-secret-value-${name}]`)).find(
      element => element.closest('[data-ui-secret-value]') === root
    )

  const attribute = (name: string): string | null =>
    root.getAttribute(name) ?? root.getAttribute(`data-ui-secret-value-${name}`)
  const abort = new AbortController()
  const session = { destroyed: false, operation: 0 }
  let state: LumenSecretValueState = 'hidden'
  let cached: string | undefined
  let hideTimer: ReturnType<typeof globalThis.setTimeout> | undefined
  const labels = (): LumenSecretValueLabels => readLumenSecretValueLabels(attribute)
  const isCurrent = (operation: number): boolean => operation === session.operation && !session.destroyed

  const cacheOnHide = (): boolean => {
    const value = attribute('cache-on-hide')

    return value !== null && value !== 'false'
  }

  const announce = (message: string): void => {
    setText(owned('secret-value-status'), message)
  }

  const renderControls = (next: LumenSecretValueState, copy: LumenSecretValueLabels): void => {
    const expanded = next !== 'hidden'

    control('toggle')?.setAttribute('aria-expanded', String(expanded))

    setText(owned('secret-value-toggle-label'), expanded ? copy.hide : copy.show)

    setHidden(owned('secret-value-copy'), next !== 'revealed')

    setHidden(owned('secret-value-error'), next !== 'error')

    setText(owned('secret-value-error-message'), next === 'error' ? copy.error : '')

    setText(owned('secret-value-retry-label'), copy.retry)
  }

  const renderDisplay = (next: LumenSecretValueState, copy: LumenSecretValueLabels): void => {
    const hiddenText = owned('secret-value-hidden-text')
    const text = owned('secret-value-text')

    setHidden(owned('secret-value-mask'), next === 'revealed')

    setHidden(hiddenText, next === 'revealed')

    setText(hiddenText, copy.hidden)

    setHidden(owned('secret-value-spinner'), next !== 'loading')

    setHidden(text, next !== 'revealed')

    if (next !== 'revealed') setText(text, '')
  }

  const render = (next: LumenSecretValueState): void => {
    const previous = state
    const copy = labels()

    state = next

    root.dataset.state = next

    if (next === 'loading') root.setAttribute('aria-busy', 'true')
    else root.removeAttribute('aria-busy')

    renderDisplay(next, copy)

    renderControls(next, copy)

    if (previous === next) return

    const EventConstructor = root.ownerDocument.defaultView?.CustomEvent ?? CustomEvent

    root.dispatchEvent(
      new EventConstructor<LumenSecretValueChangeDetail>(lumenSecretValueChangeEvent, {
        bubbles: true,
        detail: { state: next }
      })
    )
  }

  const clearTimer = (): void => {
    globalThis.clearTimeout(hideTimer)

    hideTimer = undefined
  }

  const hide = (automatic = false): void => {
    session.operation += 1

    // Keep focus on a persistent control when the copy action disappears.
    if (owned('secret-value-copy')?.contains(root.ownerDocument.activeElement))
      control('toggle')?.focus({ preventScroll: true })

    clearTimer()

    if (!cacheOnHide()) cached = undefined

    render('hidden')

    announce(automatic ? labels().hidden : '')
  }

  const show = (value: string): void => {
    setText(owned('secret-value-text'), value)

    render('revealed')

    announce('')

    clearTimer()

    const autoHide = resolveLumenSecretValueAutoHide(attribute('auto-hide-after'))

    if (autoHide === undefined) return

    hideTimer = globalThis.setTimeout(() => {
      if (!session.destroyed && state === 'revealed') hide(true)
    }, autoHide)
  }

  const fail = (): void => {
    render('error')

    announce('')
  }

  const localValue = (): string | undefined => {
    if (cached !== undefined) return cached

    const source = owned('secret-value-source')

    return isTemplate(source) ? source.content.textContent : undefined
  }

  const load = async (operation: number, value: Promise<string> | string): Promise<void> => {
    if (typeof value !== 'string') {
      render('loading')

      announce(labels().loading)
    }

    const settled = await settleLumenSecretValue(value)

    if (!isCurrent(operation)) return

    if (settled === undefined) {
      fail()

      return
    }

    if (cacheOnHide()) cached = settled

    show(settled)
  }

  const revealOperation = async (operation: number): Promise<void> => {
    const local = localValue()

    if (local !== undefined) {
      show(local)

      return
    }

    const request = requestLumenSecretValue(root)

    if (!isCurrent(operation)) return

    if (request.kind === 'canceled') render('hidden')
    else if (request.kind === 'unanswered') fail()
    else await load(operation, request.value)
  }

  const reveal = async (): Promise<void> => {
    if (session.destroyed) return

    await revealOperation(++session.operation)
  }

  // An unexpected rejection is surfaced through the platform's reportError where available. Only the current
  // request moves to the documented error state, which offers a retry; a superseded one leaves the UI alone.
  const requestReveal = (): void => {
    if (session.destroyed) return

    const operation = ++session.operation

    revealOperation(operation).catch((error: unknown) => {
      if (isCurrent(operation)) fail()

      const view = root.ownerDocument.defaultView

      if (typeof view?.reportError === 'function') view.reportError(error)
    })
  }

  control('toggle')?.addEventListener(
    'click',
    () => {
      if (state === 'hidden') requestReveal()
      else hide()
    },
    { signal: abort.signal }
  )

  control('retry')?.addEventListener(
    'click',
    () => {
      // Keep focus on a persistent control before the error region disappears.
      control('toggle')?.focus({ preventScroll: true })

      requestReveal()
    },
    { signal: abort.signal }
  )

  render('hidden')

  announce('')

  return {
    destroy: () => {
      session.destroyed = true

      session.operation += 1

      clearTimer()

      cached = undefined

      abort.abort()

      setText(owned('secret-value-text'), '')
    },
    hide: () => {
      hide()
    },
    reveal,
    get state() {
      return state
    }
  }
}
