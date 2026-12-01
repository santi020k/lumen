/** Visual state: within the limit, at or below the first announcement threshold, or over the limit. */
export type LumenCharacterCountState = 'near' | 'over' | 'within'

/** A message per `Intl.PluralRules` category. `other` is required; `{count}` is replaced. */
export type LumenCharacterCountPluralTemplate = Readonly<Partial<Record<Intl.LDMLPluralRule, string>>> & {
  readonly other: string
}

/** A single `{count}` template for every plural category, or one template per category. */
export type LumenCharacterCountTemplate = LumenCharacterCountPluralTemplate | string

/** Remaining counts announced while typing. Crossing one announces once; zero means at the limit. */
export const lumenCharacterCountDefaultThresholds: readonly number[] = [20, 10, 0]

export const lumenCharacterCountDefaultRemainingLabel: LumenCharacterCountPluralTemplate = {
  one: '{count} character left',
  other: '{count} characters left'
}

export const lumenCharacterCountDefaultOverLabel: LumenCharacterCountPluralTemplate = {
  one: '{count} character over the limit',
  other: '{count} characters over the limit'
}

const countToken = '{count}'
const maxThresholds = 12
const maxLimit = 1_000_000_000
const pluralCategories: readonly Intl.LDMLPluralRule[] = ['zero', 'one', 'two', 'few', 'many', 'other']

export interface LumenCharacterCountOptions {
  /** Remaining counts that trigger a polite announcement. Elements and Astro data use `20 10 0`. */
  announceAt?: readonly number[] | string | null | undefined
  locale?: string | null | undefined
  /** Maximum number of user-perceived characters. Must be a positive integer. */
  max?: number | string | null | undefined
  /** Over-limit text. A JSON object string is accepted for serialized attributes. */
  overLabel?: LumenCharacterCountTemplate | null | undefined
  /** Remaining text. A JSON object string is accepted for serialized attributes. */
  remainingLabel?: LumenCharacterCountTemplate | null | undefined
}

export interface LumenCharacterCountConfig {
  announceAt: readonly number[]
  locale: string | undefined
  max: number | undefined
  overLabel: LumenCharacterCountPluralTemplate
  remainingLabel: LumenCharacterCountPluralTemplate
}

export interface LumenCharacterCountSnapshot {
  /** User-perceived characters (grapheme clusters, or code points without `Intl.Segmenter`). */
  count: number
  max: number | undefined
  /** Characters left; negative when over the limit. */
  remaining: number
  state: LumenCharacterCountState
  /** Visible and announced text. Empty when `max` is missing or invalid. */
  text: string
}

interface GraphemeSegmenter {
  segment: (input: string) => Iterable<unknown>
}

let graphemeSegmenter: GraphemeSegmenter | null | undefined

const getGraphemeSegmenter = (): GraphemeSegmenter | null => {
  if (graphemeSegmenter !== undefined) return graphemeSegmenter

  try {
    // Older engines (and some embedded runtimes) do not implement Intl.Segmenter.
    graphemeSegmenter =
      typeof Reflect.get(Intl, 'Segmenter') === 'function'
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        : null
  } catch {
    graphemeSegmenter = null
  }

  return graphemeSegmenter
}

/**
 * Counts user-perceived characters: grapheme clusters with `Intl.Segmenter`, otherwise Unicode code
 * points. An emoji with modifiers or a letter with combining marks counts once. This differs from the
 * native `maxlength`, which counts UTF-16 code units.
 */
export const countLumenCharacters = (value: string): number => {
  if (!value) return 0

  const segmenter = getGraphemeSegmenter()
  let count = 0

  if (segmenter) {
    for (const segment of segmenter.segment(value)) {
      if (segment !== undefined) count++
    }

    return count
  }

  for (const character of value) {
    if (character) count++
  }

  return count
}

const safeLocale = (locale: string | null | undefined): string | undefined => {
  if (!locale) return undefined

  try {
    return Intl.NumberFormat.supportedLocalesOf(locale).length > 0 ? locale : undefined
  } catch {
    return undefined
  }
}

const parseLimitText = (value: string | null | undefined): number => {
  const text = value?.trim() ?? ''

  return text.length > 0 && text.length <= 10 ? Number(text) : Number.NaN
}

/** A positive integer limit, or `undefined` for missing, fractional, negative, or huge values. */
export const resolveLumenCharacterCountMax = (value: number | string | null | undefined): number | undefined => {
  const parsed = typeof value === 'number' ? value : parseLimitText(value)

  return Number.isInteger(parsed) && parsed > 0 && parsed <= maxLimit ? parsed : undefined
}

/** Accepts an array or a space or comma separated list. Invalid entries are dropped; empty means none. */
export const resolveLumenCharacterCountThresholds = (
  value: readonly number[] | string | null | undefined
): readonly number[] => {
  if (value === null || value === undefined) return lumenCharacterCountDefaultThresholds

  const entries: readonly unknown[] =
    typeof value === 'string'
      ? value
          .slice(0, 200)
          .split(/[\s,]+/)
          .filter(Boolean)
          .map(Number)
      : value

  const thresholds = new Set<number>()

  for (const entry of entries) {
    if (typeof entry === 'number' && Number.isInteger(entry) && entry >= 0 && entry <= maxLimit) thresholds.add(entry)

    if (thresholds.size >= maxThresholds) break
  }

  return [...thresholds].sort((first, second) => second - first)
}

const isPluralTemplate = (value: unknown): value is LumenCharacterCountPluralTemplate => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false

  const entries = Object.entries(value)

  if (!entries.some(([key, message]) => key === 'other' && typeof message === 'string')) return false

  return entries.every(
    ([key, message]) => pluralCategories.some(category => category === key) && typeof message === 'string'
  )
}

/**
 * Resolves a template. Strings starting with `{"` are read as a serialized plural object, so
 * attributes can carry one; anything else is a single template for every plural category.
 */
export const resolveLumenCharacterCountTemplate = (
  value: LumenCharacterCountTemplate | null | undefined,
  fallback: LumenCharacterCountPluralTemplate
): LumenCharacterCountPluralTemplate => {
  if (value === null || value === undefined) return fallback

  if (typeof value !== 'string') return isPluralTemplate(value) ? value : fallback

  if (!value.trim()) return fallback

  if (value.startsWith('{"') && value.length <= 4096) {
    try {
      const parsed: unknown = JSON.parse(value)

      if (isPluralTemplate(parsed)) return parsed
    } catch {
      // Not JSON: fall through and use the text as a single template.
    }
  }

  return { other: value }
}

export const resolveLumenCharacterCountConfig = (options: LumenCharacterCountOptions): LumenCharacterCountConfig => ({
  announceAt: resolveLumenCharacterCountThresholds(options.announceAt),
  locale: safeLocale(options.locale),
  max: resolveLumenCharacterCountMax(options.max),
  overLabel: resolveLumenCharacterCountTemplate(options.overLabel, lumenCharacterCountDefaultOverLabel),
  remainingLabel: resolveLumenCharacterCountTemplate(options.remainingLabel, lumenCharacterCountDefaultRemainingLabel)
})

/** Replaces every `{count}` with the locale-formatted count, picking the template by plural category. */
export const formatLumenCharacterCountTemplate = (
  template: LumenCharacterCountPluralTemplate,
  count: number,
  locale?: string
): string => {
  const resolved = safeLocale(locale)
  const category = new Intl.PluralRules(resolved).select(count)
  const message = template[category] ?? template.other

  return message.split(countToken).join(new Intl.NumberFormat(resolved).format(count))
}

/** The highest announcement threshold below the limit; at or below it the counter is `near`. */
const getNearThreshold = (config: LumenCharacterCountConfig): number | undefined =>
  config.max === undefined ? undefined : config.announceAt.find(threshold => threshold < (config.max ?? 0))

export const getLumenCharacterCountSnapshot = (
  config: LumenCharacterCountConfig,
  value: string
): LumenCharacterCountSnapshot => {
  const count = countLumenCharacters(value)

  if (config.max === undefined) return { count, max: undefined, remaining: 0, state: 'within', text: '' }

  const remaining = config.max - count
  const near = getNearThreshold(config)

  if (remaining < 0) {
    return {
      count,
      max: config.max,
      remaining,
      state: 'over',
      text: formatLumenCharacterCountTemplate(config.overLabel, -remaining, config.locale)
    }
  }

  return {
    count,
    max: config.max,
    remaining,
    state: near !== undefined && remaining <= near ? 'near' : 'within',
    text: formatLumenCharacterCountTemplate(config.remainingLabel, remaining, config.locale)
  }
}

/**
 * Returns text to announce politely, or `undefined`. Typing past a threshold, going over the limit,
 * or coming back within it announces once; other keystrokes and deletions stay silent.
 */
export const getLumenCharacterCountAnnouncement = (
  config: LumenCharacterCountConfig,
  previous: LumenCharacterCountSnapshot | undefined,
  next: LumenCharacterCountSnapshot
): string | undefined => {
  const limit = next.max

  if (!previous || config.max === undefined || limit === undefined || previous.max !== limit) return undefined

  const wasOver = previous.state === 'over'
  const isOver = next.state === 'over'

  if (wasOver !== isOver) return next.text

  if (isOver) return undefined

  const crossed = config.announceAt.some(
    threshold => threshold < limit && previous.remaining > threshold && next.remaining <= threshold
  )

  return crossed ? next.text : undefined
}

export type LumenCharacterCountControl = HTMLInputElement | HTMLTextAreaElement

const isTextControl = (element: Element | null): element is LumenCharacterCountControl =>
  element !== null &&
  element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
  (element.localName === 'textarea' || element.localName === 'input')

const isIdRoot = (node: Node): node is Document | DocumentFragment => node.nodeType === 9 || node.nodeType === 11
const isElementNode = (node: Node): node is Element => node.nodeType === 1

// Looks up the ID in the counter's own tree, so shadow roots and detached fragments work.
const findById = (reference: Element, id: string): Element | null => {
  const tree = reference.getRootNode()

  if (isIdRoot(tree)) return tree.getElementById(id)

  if (!isElementNode(tree)) return null

  return tree.id === id ? tree : (Array.from(tree.querySelectorAll('[id]')).find(element => element.id === id) ?? null)
}

/**
 * Finds the paired control: the element with `controlId` in the same document or shadow root (or the
 * first input or textarea inside it, for wrapper elements), else the control of the enclosing Field.
 */
const resolveControlById = (root: Element, controlId: string): LumenCharacterCountControl | null => {
  const target = findById(root, controlId)

  if (isTextControl(target)) return target

  const nested = target?.querySelector('textarea, input') ?? null

  return isTextControl(nested) ? nested : null
}

export const resolveLumenCharacterCountControl = (
  root: Element,
  controlId?: string | null
): LumenCharacterCountControl | null => {
  if (controlId) return resolveControlById(root, controlId)

  const field = root.closest('[data-ui-field], .ui-field')
  const fieldControlId = field?.getAttribute('data-ui-field-control')

  if (fieldControlId) return resolveControlById(root, fieldControlId)

  const nested = field?.querySelector('textarea, input:not([type="hidden"])') ?? null

  return isTextControl(nested) ? nested : null
}

/** Adds an ID token to `aria-describedby` once. */
export const addLumenDescribedBy = (control: Element, id: string): void => {
  const tokens = control.getAttribute('aria-describedby')?.split(' ').filter(Boolean) ?? []

  if (!tokens.includes(id)) control.setAttribute('aria-describedby', [...tokens, id].join(' '))
}

/** Removes an ID token from `aria-describedby`, dropping the attribute when nothing remains. */
export const removeLumenDescribedBy = (control: Element, id: string): void => {
  const tokens =
    control
      .getAttribute('aria-describedby')
      ?.split(' ')
      .filter(token => token && token !== id) ?? []

  if (tokens.length) control.setAttribute('aria-describedby', tokens.join(' '))
  else control.removeAttribute('aria-describedby')
}

/**
 * Sets live-region text so a repeated message is still announced: identical text would not mutate
 * the DOM, so it alternates a trailing no-break space.
 */
export const getLumenCharacterCountLiveText = (current: string, message: string): string =>
  current === message ? `${message}\u00A0` : message

export interface LumenCharacterCountControllerOptions extends LumenCharacterCountOptions {
  controlId?: string | null | undefined
}

export interface LumenCharacterCountController {
  readonly control: LumenCharacterCountControl | null
  destroy: () => void
  /** Recounts after a programmatic value change, which fires no input event. */
  refresh: () => void
  readonly snapshot: LumenCharacterCountSnapshot
  update: (options: LumenCharacterCountControllerOptions) => void
}

let generatedId = 0

const ensureId = (element: HTMLElement): string => {
  if (element.id) return element.id

  let id: string

  do {
    id = `ui-character-count-${++generatedId}`
  } while (element.ownerDocument.getElementById(id))

  element.id = id

  return id
}

/**
 * Binds a rendered CharacterCount root (`[data-slot="character-count-value"]` and
 * `[data-slot="character-count-announcer"]`) to its control. It never truncates or validates input.
 */
export const createLumenCharacterCountController = (
  root: HTMLElement,
  options: LumenCharacterCountControllerOptions
): LumenCharacterCountController => {
  const owned = (selector: string): HTMLElement | undefined =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
      element => element.closest('[data-ui-character-count]') === root
    )

  const value = owned('[data-slot="character-count-value"]')
  const announcer = owned('[data-slot="character-count-announcer"]')
  const describedId = value ? ensureId(value) : undefined
  const ownerDocument = root.ownerDocument
  let config = resolveLumenCharacterCountConfig(options)
  let controlId = options.controlId ?? undefined
  let control: LumenCharacterCountControl | null = null
  let snapshot = getLumenCharacterCountSnapshot(config, '')
  // Compared against for announcements; held still while an IME composition is in progress.
  let announced: LumenCharacterCountSnapshot | undefined
  let composing = false
  let destroyed = false
  let resetTimer: ReturnType<typeof setTimeout> | undefined

  const paint = (): void => {
    if (value && value.textContent !== snapshot.text) value.textContent = snapshot.text

    root.dataset.state = snapshot.state

    if (!control) return

    if (snapshot.state === 'over') control.dataset.uiCharacterCountOver = 'true'
    else delete control.dataset.uiCharacterCountOver
  }

  const announce = (): void => {
    const message = getLumenCharacterCountAnnouncement(config, announced, snapshot)

    announced = snapshot

    if (message === undefined || !announcer) return

    announcer.textContent = getLumenCharacterCountLiveText(announcer.textContent, message)
  }

  const render = (shouldAnnounce: boolean): void => {
    snapshot = getLumenCharacterCountSnapshot(config, control?.value ?? '')

    paint()

    if (shouldAnnounce && !composing) announce()
  }

  const onInput = (): void => {
    render(true)
  }

  const onCompositionStart = (): void => {
    composing = true
  }

  const onCompositionEnd = (): void => {
    composing = false

    render(true)
  }

  const onReset = (event: Event): void => {
    if (event.target !== control?.form) return

    // A reset event fires before the browser restores default values.
    clearTimeout(resetTimer)

    resetTimer = setTimeout(() => {
      if (!destroyed) render(true)
    }, 0)
  }

  const detach = (): void => {
    if (!control) return

    control.removeEventListener('input', onInput)

    control.removeEventListener('change', onInput)

    control.removeEventListener('compositionstart', onCompositionStart)

    control.removeEventListener('compositionend', onCompositionEnd)

    delete control.dataset.uiCharacterCountOver

    if (describedId) removeLumenDescribedBy(control, describedId)

    control = null
  }

  /** Binds the current control and reports whether one was found. */
  const attach = (): boolean => {
    const next = resolveLumenCharacterCountControl(root, controlId)

    if (next === control) return control !== null

    detach()

    control = next

    if (control) {
      control.addEventListener('input', onInput)

      control.addEventListener('change', onInput)

      control.addEventListener('compositionstart', onCompositionStart)

      control.addEventListener('compositionend', onCompositionEnd)

      if (describedId) addLumenDescribedBy(control, describedId)
    }

    announced = undefined

    render(true)

    return control !== null
  }

  const onReady = (): void => {
    if (!destroyed && !control) attach()
  }

  ownerDocument.addEventListener('reset', onReset, true)

  // A counter parsed before its control finds it once the document has finished parsing.
  if (!attach() && ownerDocument.readyState === 'loading') {
    ownerDocument.addEventListener('DOMContentLoaded', onReady, { once: true })
  }

  return {
    get control() {
      return control
    },
    destroy: () => {
      if (destroyed) return

      destroyed = true

      clearTimeout(resetTimer)

      ownerDocument.removeEventListener('reset', onReset, true)

      ownerDocument.removeEventListener('DOMContentLoaded', onReady)

      detach()
    },
    refresh: () => {
      if (!destroyed) render(true)
    },
    get snapshot() {
      return snapshot
    },
    update: nextOptions => {
      if (destroyed) return

      const nextConfig = resolveLumenCharacterCountConfig(nextOptions)

      // A new limit is a new baseline: do not announce the jump itself.
      if (nextConfig.max !== config.max) announced = undefined

      config = nextConfig

      const nextControlId = nextOptions.controlId ?? undefined

      if (nextControlId !== controlId) {
        controlId = nextControlId

        attach()

        return
      }

      render(true)
    }
  }
}
