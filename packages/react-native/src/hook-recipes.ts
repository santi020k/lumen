import type { LumenToastAnnouncement } from './additional-components.js'

export interface LumenHookSelectionOption<Value extends number | string> {
  disabled?: boolean
  label: string
  value: Value
}

/** A toast's single action; pressing it runs `onPress`, then LumenToastViewport dismisses the toast. */
export interface LumenHookToastAction {
  label: string
  onPress: () => void
}

export type LumenHookToastVariant = 'default' | 'destructive' | 'success' | 'warning'

export interface LumenHookToastDetail {
  /** Rendered by LumenToastViewport as a small secondary button. */
  action?: LumenHookToastAction
  /** How LumenToastViewport announces the toast; destructive toasts default to `assertive`, others to `polite`. */
  announce?: LumenToastAnnouncement
  description?: string
  duration?: number
  /** Creating a toast with the id of a queued toast replaces that toast and moves it to the newest place. */
  id?: string
  title: string
  variant?: LumenHookToastVariant
}

export interface LumenHookToastRecord extends LumenHookToastDetail {
  id: string
  /** How many times `create` has shown this queued toast, once it shows it again. Each repeat is announced. */
  shown?: number
}

export const normalizeLumenHookSelectionOptions = <Value extends number | string>(
  options: readonly (LumenHookSelectionOption<Value> | Value)[]
): readonly LumenHookSelectionOption<Value>[] =>
  options.map(option => (typeof option === 'object' ? option : { label: String(option), value: option }))

/** The longest delay `setTimeout` keeps; a longer one overflows and fires at once. */
export const lumenMaxTimerDelay = 2_147_483_647

export const getNextLumenThemeScheme = (scheme: 'dark' | 'light'): 'dark' | 'light' =>
  scheme === 'dark' ? 'light' : 'dark'

/** A new record from the detail's own fields only, so a record passed back in doesn't carry its `shown` count. */
export const createLumenHookToast = (id: string, detail: LumenHookToastDetail): LumenHookToastRecord => ({
  ...(detail.action === undefined ? {} : { action: detail.action }),
  ...(detail.announce === undefined ? {} : { announce: detail.announce }),
  ...(detail.description === undefined ? {} : { description: detail.description }),
  ...(detail.duration === undefined ? {} : { duration: detail.duration }),
  id,
  title: detail.title,
  variant: detail.variant ?? 'default'
})

/**
 * Adds a toast as the newest, keeping the newest `maxCount`. Showing a queued id again moves that toast to the
 * newest place, like the web, and counts the repeat in `shown`.
 */
export const queueLumenHookToast = (
  toasts: readonly LumenHookToastRecord[],
  toast: LumenHookToastRecord,
  maxCount: number
): LumenHookToastRecord[] => {
  const previous = toasts.find(entry => entry.id === toast.id)
  const next = previous ? { ...toast, shown: (previous.shown ?? 1) + 1 } : toast

  return [...toasts.filter(entry => entry.id !== toast.id), next].slice(-Math.max(1, maxCount))
}

/** The next generated toast id after `counter` that no queued toast uses, so a host-supplied id never collides. */
export const nextLumenHookToastId = (
  prefix: string,
  counter: number,
  toasts: readonly { id: string }[]
): { counter: number; id: string } => {
  const taken = new Set(toasts.map(toast => toast.id))
  let next = counter + 1

  while (taken.has(`${prefix}-${next}`)) next += 1

  return { counter: next, id: `${prefix}-${next}` }
}

/** The time left on a running timer, never below zero. */
export const resolveLumenHookToastRemaining = (deadline: number, now: number): number => Math.max(0, deadline - now)

export const updateLumenHookToast = (
  toast: LumenHookToastRecord,
  detail: Partial<LumenHookToastDetail>
): LumenHookToastRecord => ({ ...toast, ...detail, id: toast.id })
