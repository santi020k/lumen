import {
  formatLumenLanguageLabel,
  getLumenLocalePair,
  type LumenLocaleOption,
  normalizeLumenLocales
} from '@santi020k/lumen-core/language'
import {
  type LumenAnimatedNumberVariant,
  type LumenOdometerPart,
  splitLumenOdometer
} from '@santi020k/lumen-core/odometer'
import type { LumenSecretValueLabels, LumenSecretValueState } from '@santi020k/lumen-core/secret-value'

import type { LumenToastAnnouncement } from './additional-components.js'
import type { LumenHookToastVariant } from './hook-recipes.js'

/* -------------------------------------------------------------------------------------------------
 * AnimatedNumber
 * ---------------------------------------------------------------------------------------------- */

/** A theme motion duration name; AnimatedNumber reads its length from the theme. */
export type LumenAnimatedNumberDuration = 'entrance' | 'fast' | 'scene' | 'slow' | 'standard'

const animatedNumberDurations: ReadonlySet<string> = new Set(['entrance', 'fast', 'scene', 'slow', 'standard'])

const isLumenAnimatedNumberDuration = (value: unknown): value is LumenAnimatedNumberDuration =>
  typeof value === 'string' && animatedNumberDurations.has(value)

/** The odometer rolls over the longer scene duration unless one is given; an unknown name uses the default. */
export const resolveLumenAnimatedNumberDuration = (
  duration: unknown,
  variant: LumenAnimatedNumberVariant
): LumenAnimatedNumberDuration => {
  if (isLumenAnimatedNumberDuration(duration)) return duration

  return variant === 'odometer' ? 'scene' : 'slow'
}

/** Fraction digits are floored and clamped to 0–20, like the web; anything that isn't finite uses 0. */
export const resolveLumenAnimatedNumberDecimals = (decimals: number): number =>
  Number.isFinite(decimals) ? Math.min(20, Math.max(0, Math.floor(decimals))) : 0

export interface LumenAnimatedNumberFormatOptions {
  decimals: number
  grouping: boolean
  locale: string | undefined
  prefix: string
  suffix: string
}

export type LumenAnimatedNumberFormatter = (value: number) => string

/**
 * Formats `prefix + number + suffix` with a fixed number of fraction digits, so every count frame uses the
 * same precision as the final value. A malformed locale falls back to the platform default.
 */
export const createLumenAnimatedNumberFormatter = ({
  decimals,
  grouping,
  locale,
  prefix,
  suffix
}: LumenAnimatedNumberFormatOptions): LumenAnimatedNumberFormatter => {
  const digits = resolveLumenAnimatedNumberDecimals(decimals)
  const options = { maximumFractionDigits: digits, minimumFractionDigits: digits, useGrouping: grouping }
  let formatter: Intl.NumberFormat

  try {
    formatter = new Intl.NumberFormat(locale, options)
  } catch {
    formatter = new Intl.NumberFormat(undefined, options)
  }

  return value => `${prefix}${formatter.format(value)}${suffix}`
}

/** The web count curve: ease-out cubic, `1 - (1 - p)^3`, with progress clamped to 0–1. */
export const easeLumenAnimatedNumber = (progress: number): number => {
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 1

  return 1 - (1 - clamped) ** 3
}

/** The value a count shows at `progress`; the last frame is exactly `to`. */
export const resolveLumenAnimatedNumberFrame = (from: number, to: number, progress: number): number =>
  progress >= 1 ? to : from + (to - from) * easeLumenAnimatedNumber(progress)

/** A count starts at `from`, or at the final value when either number isn't finite, so it never shows NaN. */
export const resolveLumenAnimatedNumberStart = (from: number, value: number): number =>
  Number.isFinite(from) && Number.isFinite(value) ? from : value

/** Odometer reels hold two turns of digits, 0–9 then 0–9, and rest on the second turn. */
export const lumenOdometerReelDigits: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Each reel starts rolling this many milliseconds after the previous one. */
export const lumenOdometerStagger = 70

/** The reel row that shows `digit` at rest: the digit on the reel's second turn. */
export const resolveLumenOdometerRestRow = (digit: number): number => digit + 10

export type LumenOdometerReelPlan =
  | { kind: 'text'; key: string; value: string }
  | { digit: number; fromRow: number; index: number; key: string; kind: 'digit'; toRow: number }

/** How many digits of a formatted number get reels. */
const countLumenOdometerReels = (parts: readonly LumenOdometerPart[]): number =>
  parts.reduce((count, part) => (part.kind === 'digit' ? count + 1 : count), 0)

/**
 * Plans each reel's roll. With no previous digits every reel rolls up from row 0, as on first appearance;
 * afterwards a reel rolls from the row it rests on to its new digit, and a new reel rolls from 0. Reels are
 * keyed by place value, counted from the right, so 999 to 1,000 keeps the ones, tens and hundreds reels and
 * adds a thousands reel. The stagger still runs left to right, by `index`.
 */
export const planLumenOdometerReels = (
  formatted: string,
  previousDigits: ReadonlyMap<number, number> | undefined
): LumenOdometerReelPlan[] => {
  const parts = splitLumenOdometer(formatted)
  const reels = countLumenOdometerReels(parts)

  return parts.map((part, position): LumenOdometerReelPlan => {
    if (part.kind === 'text') return { key: `text:${String(position)}`, kind: 'text', value: part.value }

    const place = reels - 1 - part.index
    const previous = previousDigits?.get(place)

    return {
      digit: part.digit,
      fromRow: previous === undefined ? 0 : resolveLumenOdometerRestRow(previous),
      index: part.index,
      key: `reel:${String(place)}`,
      kind: 'digit',
      toRow: resolveLumenOdometerRestRow(part.digit)
    }
  })
}

/** The digit each reel shows, by place value counted from the right, so the next value can roll on from it. */
export const readLumenOdometerDigits = (formatted: string): Map<number, number> => {
  const parts = splitLumenOdometer(formatted)
  const reels = countLumenOdometerReels(parts)
  const digits = new Map<number, number>()

  for (const part of parts) if (part.kind === 'digit') digits.set(reels - 1 - part.index, part.digit)

  return digits
}

/* -------------------------------------------------------------------------------------------------
 * LanguageToggle
 * ---------------------------------------------------------------------------------------------- */

export const lumenLanguageToggleLabelTemplate = 'Change language from {current} to {next}'

export interface LumenLanguageToggleState {
  current: LumenLocaleOption
  /** The accessible name: the template with the current and next locale labels. */
  label: string
  locales: readonly LumenLocaleOption[]
  next: LumenLocaleOption
}

/**
 * Normalizes locales like the web (trimmed, blank and repeated values dropped, defaults when empty) and
 * pairs the current value with the next locale. An unknown value reads as the first locale.
 */
export const resolveLumenLanguageToggle = (
  locales: readonly LumenLocaleOption[] | undefined,
  value: string | undefined,
  template: string = lumenLanguageToggleLabelTemplate
): LumenLanguageToggleState => {
  const normalized = normalizeLumenLocales(locales)
  const { current, next } = getLumenLocalePair(normalized, value)

  return { current, label: formatLumenLanguageLabel(template, current, next), locales: normalized, next }
}

/* -------------------------------------------------------------------------------------------------
 * Toolbar
 * ---------------------------------------------------------------------------------------------- */

const firstEnabled = (disabled: readonly boolean[]): number | null => {
  const index = disabled.indexOf(false)

  return index < 0 ? null : index
}

const lastEnabled = (disabled: readonly boolean[]): number | null => {
  const index = disabled.lastIndexOf(false)

  return index < 0 ? null : index
}

const stepEnabled = (index: number, direction: 1 | -1, disabled: readonly boolean[]): number | null => {
  const count = disabled.length

  if (index < 0 || index >= count) return direction === 1 ? firstEnabled(disabled) : lastEnabled(disabled)

  for (let offset = 1; offset <= count; offset += 1) {
    const next = (((index + direction * offset) % count) + count) % count

    if (disabled[next] === false) return next
  }

  return null
}

/**
 * The toolbar control that a key moves focus to, or `null` when the key does nothing. Right and Down go
 * forward and Left and Up go back in either orientation; right-to-left layouts swap Left and Right.
 * Movement wraps, Home and End jump to the ends, and disabled controls are skipped.
 */
export const resolveLumenToolbarTarget = (
  key: string,
  index: number,
  disabled: readonly boolean[],
  rtl: boolean
): number | null => {
  if (key === 'Home') return firstEnabled(disabled)

  if (key === 'End') return lastEnabled(disabled)

  if (key === 'ArrowDown') return stepEnabled(index, 1, disabled)

  if (key === 'ArrowUp') return stepEnabled(index, -1, disabled)

  if (key === 'ArrowRight') return stepEnabled(index, rtl ? -1 : 1, disabled)

  if (key === 'ArrowLeft') return stepEnabled(index, rtl ? 1 : -1, disabled)

  return null
}

/**
 * The control that holds the toolbar's single tab stop: the remembered control while it stays enabled,
 * otherwise the first enabled control.
 */
export const resolveLumenToolbarTabStop = (current: number, disabled: readonly boolean[]): number | null =>
  disabled[current] === false ? current : firstEnabled(disabled)

/* -------------------------------------------------------------------------------------------------
 * SecretValue
 * ---------------------------------------------------------------------------------------------- */

export interface LumenSecretValueModel {
  /** A value kept after hiding, only with `cacheOnHide`. */
  cache: string | undefined
  /** The loaded value while revealed. A supplied `value` is never stored here. */
  loaded: string | undefined
  /** Increments on every reveal and hide, so a load that settles afterwards is ignored. */
  operation: number
  state: LumenSecretValueState
}

export type LumenSecretValueEvent =
  | { cacheOnHide: boolean; type: 'hide' }
  | { cacheOnHide: boolean; operation: number; type: 'loaded'; value: unknown }
  | { operation: number; type: 'failed' }
  | { supplied: boolean; type: 'reveal' }
  | { type: 'reset' }
  | { type: 'unmount' }

export const lumenSecretValueInitialModel: LumenSecretValueModel = Object.freeze({
  cache: undefined,
  loaded: undefined,
  operation: 0,
  state: 'hidden'
})

/**
 * SecretValue's state machine. Reveal shows a supplied value, then a cached one, and otherwise starts a load.
 * A load that settles after a hide or another reveal is dropped and returns the same model. A load that
 * doesn't produce a string fails, and so does every rejection of the current load. Hiding drops the loaded
 * value and, unless `cacheOnHide`, the cache; a reset (a new `label`, the source's identity) and unmounting
 * always drop both.
 */
export const reduceLumenSecretValue = (
  model: LumenSecretValueModel,
  event: LumenSecretValueEvent
): LumenSecretValueModel => {
  switch (event.type) {
    case 'reveal': {
      const operation = model.operation + 1

      if (event.supplied) return { ...model, loaded: undefined, operation, state: 'revealed' }

      if (model.cache !== undefined) return { ...model, loaded: model.cache, operation, state: 'revealed' }

      return { ...model, loaded: undefined, operation, state: 'loading' }
    }

    case 'loaded': {
      if (event.operation !== model.operation || model.state !== 'loading') return model

      if (typeof event.value !== 'string') return { ...model, state: 'error' }

      return {
        cache: event.cacheOnHide ? event.value : undefined,
        loaded: event.value,
        operation: model.operation,
        state: 'revealed'
      }
    }

    case 'failed':
      return event.operation === model.operation && model.state === 'loading' ? { ...model, state: 'error' } : model

    case 'hide':
      return {
        cache: event.cacheOnHide ? model.cache : undefined,
        loaded: undefined,
        operation: model.operation + 1,
        state: 'hidden'
      }

    case 'reset':
    case 'unmount':
      return { cache: undefined, loaded: undefined, operation: model.operation + 1, state: 'hidden' }
  }
}

/**
 * Whether an `AppState` value means the app left the foreground. `unknown` and `extension` aren't, so a
 * platform that never reports `active` can't hold a value back forever.
 */
export const isLumenAppStateInactive = (state: string | null | undefined): boolean =>
  state === 'background' || state === 'inactive'

/** The display's native accessible name: the field name, then the value or "Value hidden". */
export const resolveLumenSecretValueDisplayLabel = (label: string, text: string): string =>
  [label.trim(), text].filter(part => part !== '').join(', ')

/** The toggle's accessible name: "Show API key" while hidden, "Hide API key" otherwise. */
export const resolveLumenSecretValueToggleLabel = (
  labels: Pick<LumenSecretValueLabels, 'hide' | 'show'>,
  label: string,
  state: LumenSecretValueState
): string => `${state === 'hidden' ? labels.show : labels.hide} ${label}`.trim()

/* -------------------------------------------------------------------------------------------------
 * ChangeSummary
 * ---------------------------------------------------------------------------------------------- */

/** One reviewed field. The host decides whether it `changed`; Lumen never diffs values. */
export interface LumenChangeSummaryItem {
  after: string
  before: string
  changed: boolean
  id: string
  label: string
}

export interface LumenChangeSummaryRowLabels {
  afterLabel: string
  beforeLabel: string
  changedLabel: string
  unchangedLabel: string
}

/** A row reads as one element: the field, its state, then both values with their labels. */
export const formatLumenChangeSummaryRow = (
  item: LumenChangeSummaryItem,
  labels: LumenChangeSummaryRowLabels
): string =>
  [
    item.label,
    item.changed ? labels.changedLabel : labels.unchangedLabel,
    `${labels.beforeLabel} ${item.before}`,
    `${labels.afterLabel} ${item.after}`
  ].join(', ')

/* -------------------------------------------------------------------------------------------------
 * ToastViewport
 * ---------------------------------------------------------------------------------------------- */

export type LumenToastPlacement =
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'top-left'
  | 'top-right'

export const lumenToastViewportDefaults = {
  dismissLabel: 'Dismiss notification',
  label: 'Notifications',
  maxCount: 3,
  placement: 'bottom-center',
  title: 'Notification'
} as const satisfies {
  dismissLabel: string
  label: string
  maxCount: number
  placement: LumenToastPlacement
  title: string
}

/** Web metrics: toasts sit 16 inside the safe area, at most 384 wide, 8 apart, and close over 240 ms. */
export const lumenToastViewportMetrics = {
  compactWidth: 600,
  enterDistance: 12,
  exitDistance: 8,
  exitDuration: 240,
  exitScale: 0.98,
  gap: 8,
  inset: 16,
  maxWidth: 384
} as const

/** Destructive toasts interrupt by default; everything else waits its turn. */
export const resolveLumenToastAnnounce = (
  variant: LumenHookToastVariant | undefined,
  announce: LumenToastAnnouncement | undefined
): LumenToastAnnouncement => announce ?? (variant === 'destructive' ? 'assertive' : 'polite')

/** What a toast shows, to tell a repeat from an update. */
export interface LumenToastShowing {
  closing: boolean
  message: string
  shown: number
}

/**
 * Whether a toast was shown again with the text it already shows: `create` repeated its id, or reopened it
 * while it was closing. Its text doesn't change, so its live region stays quiet and the viewport announces it.
 */
export const isLumenToastRepeat = (previous: LumenToastShowing, next: LumenToastShowing): boolean =>
  next.message === previous.message && ((previous.closing && !next.closing) || next.shown > previous.shown)

/** A blank title reads "Notification", so every toast has a name. */
export const resolveLumenToastTitle = (title: string): string =>
  title.trim() === '' ? lumenToastViewportDefaults.title : title

/** Whole numbers of at least 1; anything else shows the default three. */
export const resolveLumenToastViewportMaxCount = (maxCount: number): number =>
  Number.isFinite(maxCount) && maxCount >= 1 ? Math.floor(maxCount) : lumenToastViewportDefaults.maxCount

/** The ids that must close so at most `maxCount` stay open, oldest first. */
export const resolveLumenToastOverflow = (ids: readonly string[], maxCount: number): string[] =>
  ids.slice(0, Math.max(0, ids.length - resolveLumenToastViewportMaxCount(maxCount)))

export interface LumenToastViewportInsets {
  bottom: number
  left: number
  right: number
  top: number
}

export interface LumenToastViewportFrame {
  bottom?: number
  left: number
  /** Newer toasts sit nearer the placement's edge. */
  newestFirst: boolean
  top?: number
  width: number
}

const finiteInset = (value: number | undefined): number =>
  value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0

/** Safe-area insets with missing, negative or non-finite edges read as 0. */
export const resolveLumenToastViewportInsets = (
  insets: Partial<LumenToastViewportInsets> | undefined
): LumenToastViewportInsets => ({
  bottom: finiteInset(insets?.bottom),
  left: finiteInset(insets?.left),
  right: finiteInset(insets?.right),
  top: finiteInset(insets?.top)
})

/**
 * Places the toast stack in a container `width` wide. Toasts are at most 384 wide, 16 inside the safe area;
 * below 600 wide the left and right placements stretch across the container. Placements are physical, so a
 * right-to-left layout doesn't mirror them.
 */
export const resolveLumenToastViewportFrame = (
  placement: LumenToastPlacement,
  width: number,
  insets: LumenToastViewportInsets
): LumenToastViewportFrame => {
  const { inset, maxWidth } = lumenToastViewportMetrics
  const available = Math.max(0, (Number.isFinite(width) ? width : 0) - insets.left - insets.right - inset * 2)
  const [vertical, horizontal] = placement.split('-')
  const stretched = horizontal !== 'center' && width < lumenToastViewportMetrics.compactWidth
  const toastWidth = stretched ? available : Math.min(maxWidth, available)
  let left = insets.left + inset

  if (horizontal === 'center') left = insets.left + inset + (available - toastWidth) / 2
  else if (horizontal === 'right') left = insets.left + inset + available - toastWidth

  return vertical === 'top'
    ? { left, newestFirst: true, top: insets.top + inset, width: toastWidth }
    : { bottom: insets.bottom + inset, left, newestFirst: false, width: toastWidth }
}

export interface LumenToastViewportEntry<Toast extends { id: string }> {
  closing: boolean
  id: string
  toast: Toast
}

/**
 * Follows the queue: every queued toast is open, in queue order. A toast that left the queue stays at its
 * place while it closes, and a closing toast that returns to the queue opens again.
 */
export const mergeLumenToastViewportEntries = <Toast extends { id: string }>(
  entries: readonly LumenToastViewportEntry<Toast>[],
  toasts: readonly Toast[]
): LumenToastViewportEntry<Toast>[] => {
  const queued = new Set(toasts.map(toast => toast.id))
  const merged: LumenToastViewportEntry<Toast>[] = toasts.map(toast => ({ closing: false, id: toast.id, toast }))

  entries.forEach((entry, position) => {
    if (queued.has(entry.id)) return

    merged.splice(Math.min(position, merged.length), 0, { ...entry, closing: true })
  })

  return merged
}

/** Removes a toast once it has finished closing; an open toast with the same id stays. */
export const removeLumenToastViewportEntry = <Toast extends { id: string }>(
  entries: readonly LumenToastViewportEntry<Toast>[],
  id: string
): LumenToastViewportEntry<Toast>[] => entries.filter(entry => !(entry.closing && entry.id === id))

/* -------------------------------------------------------------------------------------------------
 * ListBox
 * ---------------------------------------------------------------------------------------------- */

export interface LumenListBoxOption {
  description?: string
  disabled?: boolean
  label: string
  /** Consecutive options with the same section share one header. */
  section?: string
  value: string
}

export interface LumenListBoxItem {
  description: string | undefined
  disabled: boolean
  /** Position among the kept options, used by the keyboard model. */
  index: number
  label: string
  section: string | undefined
  value: string
}

export interface LumenListBoxGroup {
  items: LumenListBoxItem[]
  key: string
  label: string | undefined
}

/** Strings become options whose label is the value; an option repeating an earlier value is left out. */
export const normalizeLumenListBoxOptions = (options: readonly (LumenListBoxOption | string)[]): LumenListBoxItem[] => {
  const seen = new Set<string>()
  const items: LumenListBoxItem[] = []

  for (const option of options) {
    const entry = typeof option === 'string' ? { label: option, value: option } : option

    if (seen.has(entry.value)) continue

    seen.add(entry.value)

    items.push({
      description: entry.description,
      disabled: entry.disabled === true,
      index: items.length,
      label: entry.label,
      section: entry.section?.trim() ? entry.section : undefined,
      value: entry.value
    })
  }

  return items
}

/** Groups consecutive options that share a section; options without one form unlabeled groups. */
export const groupLumenListBoxOptions = (items: readonly LumenListBoxItem[]): LumenListBoxGroup[] => {
  const groups: LumenListBoxGroup[] = []

  for (const item of items) {
    const last = groups.at(-1)

    if (last && last.label === item.section) last.items.push(item)
    else groups.push({ items: [item], key: `group:${String(groups.length)}`, label: item.section })
  }

  return groups
}

/** A value as the selected list; single selection keeps only the first value. */
export const normalizeLumenListBoxValue = (
  value: string | readonly string[] | undefined,
  multiple: boolean
): string[] => {
  if (value === undefined) return []

  const values = typeof value === 'string' ? [value] : [...new Set(value)]

  return multiple ? values : values.slice(0, 1)
}

/** Single selection always selects the pressed option and can't clear it; multiple selection toggles it. */
export const resolveLumenListBoxSelection = (
  current: readonly string[],
  value: string,
  multiple: boolean
): string[] => {
  if (!multiple) return [value]

  return current.includes(value) ? current.filter(entry => entry !== value) : [...current, value]
}

/**
 * The highlighted option: the remembered one while it stays enabled, then the first selected enabled option,
 * then the first enabled option, or -1 when none is enabled.
 */
export const resolveLumenListBoxActiveIndex = (
  items: readonly LumenListBoxItem[],
  active: number,
  selected: ReadonlySet<string>
): number => {
  if (items[active]?.disabled === false) return active

  const selectedIndex = items.findIndex(item => !item.disabled && selected.has(item.value))

  return selectedIndex >= 0 ? selectedIndex : items.findIndex(item => !item.disabled)
}

export type LumenListBoxKeyAction = { index: number; kind: 'move' } | { index: number; kind: 'select' }

/**
 * The list box keyboard model: Up and Down move the highlight with wrapping and skip disabled options,
 * Home and End jump to the ends, and Space or Enter select the highlighted option.
 */
export const resolveLumenListBoxKey = (
  key: string,
  active: number,
  items: readonly LumenListBoxItem[]
): LumenListBoxKeyAction | null => {
  const disabled = items.map(item => item.disabled)
  let target: number | null = null

  if (key === 'ArrowDown') target = stepEnabled(active, 1, disabled)
  else if (key === 'ArrowUp') target = stepEnabled(active, -1, disabled)
  else if (key === 'Home') target = firstEnabled(disabled)
  else if (key === 'End') target = lastEnabled(disabled)
  else if (key === ' ' || key === 'Spacebar' || key === 'Enter')
    return items[active]?.disabled === false ? { index: active, kind: 'select' } : null

  return target === null ? null : { index: target, kind: 'move' }
}

/** Type-ahead waits this long for the next character before starting over. */
export const lumenListBoxTypeaheadDelay = 700

/** The first enabled option whose label starts with the typed text, ignoring case, or -1. */
export const resolveLumenListBoxTypeahead = (items: readonly LumenListBoxItem[], query: string): number => {
  const needle = query.toLowerCase()

  return needle ? items.findIndex(item => !item.disabled && item.label.toLowerCase().startsWith(needle)) : -1
}

export const lumenListBoxDefaults = {
  emptyMessage: 'No options available',
  loadingMessage: 'Loading options',
  maxHeight: 288
} as const
