import { resolveLumenLocale } from './locale.js'
import { formatLumenMessageTemplate } from './message-template.js'

export type LumenPluralCategory = 'few' | 'many' | 'one' | 'other' | 'two' | 'zero'

/**
 * Count copy for a SelectionBar. A string applies to every count; an object picks the form for the
 * locale's plural category and falls back to `other`. `{count}` is the locale-formatted count.
 */
export type LumenSelectionCountLabel = Partial<Record<LumenPluralCategory, string>> | string

export type LumenSelectionBarPlacement = 'container' | 'viewport'

export const lumenSelectionBarDefaults = {
  clearLabel: 'Clear selection',
  clearedLabel: 'Selection cleared',
  countLabel: '{count} selected',
  regionLabel: 'Selection actions'
} as const

/** Milliseconds between count announcements; the latest count is always announced last. */
export const lumenSelectionBarAnnounceDelay = 750

const pluralCategories: readonly LumenPluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other']

const isPluralCategory = (value: string): value is LumenPluralCategory =>
  pluralCategories.some(category => category === value)

/** Coerces untrusted input to a nonnegative whole count; anything else is 0. */
export const normalizeLumenSelectionCount = (value: unknown): number => {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value

  return typeof number === 'number' && Number.isFinite(number) && number > 0 ? Math.floor(number) : 0
}

const resolveLocale = (locale?: string): string => {
  const resolved = resolveLumenLocale(locale)

  try {
    return Intl.PluralRules.supportedLocalesOf([resolved])[0] ?? 'en'
  } catch {
    return 'en'
  }
}

/** Formats the visible count, choosing the plural form with `Intl.PluralRules`. */
export const formatLumenSelectionCount = (
  count: number,
  label: LumenSelectionCountLabel = lumenSelectionBarDefaults.countLabel,
  locale?: string
): string => {
  const value = normalizeLumenSelectionCount(count)
  const resolvedLocale = resolveLocale(locale)
  let template: string | undefined

  if (typeof label === 'string') template = label
  else {
    const category = new Intl.PluralRules(resolvedLocale).select(value)
    // An explicit zero form wins for 0 even where the locale has no zero category, as in English.
    const exact = value === 0 ? label.zero : undefined

    template = exact ?? (isPluralCategory(category) ? label[category] : undefined) ?? label.other
  }

  return formatLumenMessageTemplate(template?.trim() ? template : lumenSelectionBarDefaults.countLabel, {
    count: new Intl.NumberFormat(resolvedLocale).format(value)
  })
}

/** Reads `label`, `label-zero`, `label-one`, ... attributes (or `data-label-*`) into a count label. */
export const readLumenSelectionCountLabel = (
  read: (name: string) => string | null | undefined
): LumenSelectionCountLabel => {
  const forms: Partial<Record<LumenPluralCategory, string>> = {}

  for (const category of pluralCategories) {
    const value = read(category)

    if (value?.trim()) forms[category] = value
  }

  const base = read('base')

  if (Object.keys(forms).length === 0) return base?.trim() ? base : lumenSelectionBarDefaults.countLabel

  if (base?.trim()) forms.other ??= base

  return forms
}

export interface LumenThrottledAnnouncer {
  /** Queues a message; at most one is written per delay, and the latest always wins. */
  announce: (message: string) => void
  /** Drops any queued message and clears the region. */
  destroy: () => void
}

/** Writes polite announcements to a live region without flooding it during rapid changes. */
export const createLumenThrottledAnnouncer = (
  region: HTMLElement,
  delay: number = lumenSelectionBarAnnounceDelay
): LumenThrottledAnnouncer => {
  const view = region.ownerDocument.defaultView
  const wait = Number.isFinite(delay) && delay >= 0 ? delay : lumenSelectionBarAnnounceDelay
  let pending: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const flush = (): void => {
    timer = undefined

    if (pending === undefined) return

    region.textContent = pending

    pending = undefined
  }

  return {
    announce: message => {
      pending = message

      timer ??= (view ?? globalThis).setTimeout(flush, wait)
    },
    destroy: () => {
      if (timer !== undefined) (view ?? globalThis).clearTimeout(timer)

      timer = undefined

      pending = undefined

      region.textContent = ''
    }
  }
}

/** The announcement for a count change, or `undefined` when nothing should be said. */
export const resolveLumenSelectionAnnouncement = (
  previous: number,
  next: number,
  countText: string,
  clearedLabel: string
): string | undefined => {
  if (previous === next) return undefined

  return next === 0 ? clearedLabel : countText
}

export interface LumenSelectionBarControllerOptions {
  /** Milliseconds between announcements. */
  announceDelay?: number
}

export interface LumenSelectionBarController {
  /** Removes listeners and pending announcements. */
  destroy: () => void
  /** Re-reads `data-count` and the copy attributes. */
  sync: () => void
}

const readCount = (root: HTMLElement): number => normalizeLumenSelectionCount(root.dataset.count)

/**
 * Enhances rendered SelectionBar markup. Set `data-count` on the root to change the count: the panel
 * is hidden (and so removed from the accessibility tree) at 0, the count text follows the plural
 * form, and changes are announced politely. The clear button and, with `data-clear-on-escape`,
 * Escape inside the panel dispatch a `ui:selection-clear` event; the consumer owns the selection.
 */
export const createLumenSelectionBarController = (
  root: HTMLElement,
  options: LumenSelectionBarControllerOptions = {}
): LumenSelectionBarController => {
  const document = root.ownerDocument
  const abort = new AbortController()
  const { signal } = abort
  const owns = (element: Element): boolean => element.closest('[data-ui-selection-bar]') === root

  const part = (slot: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)).find(owns)

  const panel = part('selection-bar-panel')
  const countText = part('selection-bar-count')
  const status = part('selection-bar-status')
  const announcer = status ? createLumenThrottledAnnouncer(status, options.announceDelay) : undefined
  let count = readCount(root)
  let returnFocus: HTMLElement | undefined

  const label = (): LumenSelectionCountLabel =>
    readLumenSelectionCountLabel(name =>
      name === 'base' ? root.dataset.label : root.getAttribute(`data-label-${name}`)
    )

  const locale = (): string | undefined =>
    root.dataset.locale?.trim() || root.closest<HTMLElement>('[lang]')?.lang || undefined
  const clearedLabel = (): string => root.dataset.clearedLabel?.trim() || lumenSelectionBarDefaults.clearedLabel

  const show = (next: number): void => {
    const focusInside = panel?.contains(document.activeElement) === true

    if (panel) panel.hidden = next === 0

    root.dataset.state = next === 0 ? 'closed' : 'open'

    // Hiding the panel drops focus to the page; send it back to where it came from instead.
    if (next === 0 && focusInside && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
  }

  const render = (announce: boolean): void => {
    const next = readCount(root)
    const text = formatLumenSelectionCount(next, label(), locale())

    if (countText && countText.textContent !== text) countText.textContent = text

    show(next)

    const message = announce ? resolveLumenSelectionAnnouncement(count, next, text, clearedLabel()) : undefined

    if (message) announcer?.announce(message)

    count = next
  }

  const clear = (): void => {
    root.dispatchEvent(new CustomEvent('ui:selection-clear', { bubbles: true, detail: { count } }))
  }

  root.addEventListener(
    'click',
    event => {
      const target = event.target instanceof Element ? event.target.closest('[data-slot="selection-bar-clear"]') : null

      if (target && owns(target)) clear()
    },
    { signal }
  )

  root.addEventListener(
    'keydown',
    event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return

      if (!root.hasAttribute('data-clear-on-escape') || root.dataset.clearOnEscape === 'false') return

      if (!(event.target instanceof Node) || !panel?.contains(event.target)) return

      event.preventDefault()

      clear()
    },
    { signal }
  )

  // Remember where focus came from so it can return there when the bar hides around it.
  root.addEventListener(
    'focusin',
    event => {
      const previous = event.relatedTarget

      if (previous instanceof HTMLElement && !root.contains(previous)) returnFocus = previous
    },
    { signal }
  )

  render(false)

  const observer =
    typeof MutationObserver === 'undefined'
      ? undefined
      : new MutationObserver(() => {
          render(true)
        })

  observer?.observe(root, {
    attributeFilter: [
      'data-count',
      'data-label',
      'data-label-zero',
      'data-label-one',
      'data-label-two',
      'data-label-few',
      'data-label-many',
      'data-label-other',
      'data-locale',
      'lang'
    ],
    attributes: true
  })

  return {
    destroy: () => {
      abort.abort()

      observer?.disconnect()

      announcer?.destroy()

      returnFocus = undefined
    },
    sync: () => {
      render(true)
    }
  }
}
