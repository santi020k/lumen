export interface LumenAmountOptions {
  locale?: string
  fractionDigits?: number
  allowNegative?: boolean
}

export interface LumenAmountChangeDetail {
  /** Editable ASCII decimal draft; intermediate '-' and trailing decimal points are retained. */
  draft: string
  /** Complete decimal string. Undefined for an empty or intermediate draft. */
  value: string | undefined
}

const amountLimit = 1024

const validateFractionDigits = (digits: number): void => {
  if (!Number.isInteger(digits) || digits < 0 || digits > 20) {
    throw new RangeError('Amount fractionDigits must be an integer from 0 to 20.')
  }
}

const bidiMarks = ['\u061c', '\u200e', '\u200f'] as const

/** Locale metadata shared by every precision; `Intl.NumberFormat` is immutable, so reuse is safe. */
interface AmountLocaleFormat {
  formatter: Intl.NumberFormat
  decimal: string
  group: string | undefined
  minus: string
  digits: readonly string[]
  /** Maps every accepted display character to its ASCII draft character; separators and marks map to ''. */
  characters: ReadonlyMap<string, string>
}

/** Bounds the metadata cache so arbitrary locale input cannot grow memory without limit. */
const localeFormatLimit = 32
const localeFormats = new Map<string, AmountLocaleFormat>()

const createLocaleFormat = (requested: string): AmountLocaleFormat => {
  let locale = requested
  let formatter: Intl.NumberFormat

  try {
    formatter = new Intl.NumberFormat(locale, { useGrouping: true, maximumFractionDigits: 0 })
  } catch {
    locale = 'en-US'

    formatter = new Intl.NumberFormat(locale, { useGrouping: true, maximumFractionDigits: 0 })
  }

  const decimal = new Intl.NumberFormat(locale).formatToParts(1.1).find(part => part.type === 'decimal')?.value ?? '.'
  const group = formatter.formatToParts(1000000).find(part => part.type === 'group')?.value
  const minus = formatter.formatToParts(-1).find(part => part.type === 'minusSign')?.value ?? '-'
  const digitFormatter = new Intl.NumberFormat(locale, { useGrouping: false })
  const digits = Array.from({ length: 10 }, (_, digit) => digitFormatter.format(digit))
  const characters = new Map<string, string>(digits.map((digit, index) => [digit, String(index)]))

  for (let index = 0; index < 10; index += 1) characters.set(String(index), String(index))

  characters.set(decimal, '.')

  characters.set(minus, '-')

  characters.set('-', '-')

  if (group) characters.set(group, '')

  for (const mark of bidiMarks) characters.set(mark, '')

  return { formatter, decimal, group, minus, digits, characters }
}

const localeFormat = (requested: string): AmountLocaleFormat => {
  const cached = localeFormats.get(requested)

  if (cached) {
    // Refresh recency so the least recently used locale is evicted first.
    localeFormats.delete(requested)

    localeFormats.set(requested, cached)

    return cached
  }

  const format = createLocaleFormat(requested)

  if (localeFormats.size >= localeFormatLimit) {
    const oldest = localeFormats.keys().next()

    if (!oldest.done) localeFormats.delete(oldest.value)
  }

  localeFormats.set(requested, format)

  return format
}

const amountFormat = (options: LumenAmountOptions) => {
  const fractionDigits = options.fractionDigits ?? 2

  validateFractionDigits(fractionDigits)

  const { formatter, decimal, group, minus, digits } = localeFormat(options.locale ?? 'en-US')

  return { formatter, decimal, group, minus, digits, fractionDigits }
}

const validDraft = (draft: string, options: LumenAmountOptions): boolean => {
  if (draft.length > amountLimit) return false

  const { fractionDigits } = amountFormat(options)
  const negative = draft.startsWith('-')

  if (negative && !options.allowNegative) return false

  const unsigned = negative ? draft.slice(1) : draft
  const pieces = unsigned.split('.')

  if (pieces.length > 2 || (pieces.length === 2 && fractionDigits === 0)) return false

  const fraction = pieces[1] ?? ''

  return pieces.every(piece => /^[0-9]*$/u.test(piece)) && fraction.length <= fractionDigits
}

export const getLumenAmountValue = (draft: string): string | undefined => {
  if (!/^-?[0-9]+(?:\.[0-9]+)?$/u.test(draft) || draft.length > amountLimit) return undefined

  return draft
}

export const formatLumenAmountDraft = (draft: string, options: LumenAmountOptions = {}): string => {
  if (!validDraft(draft, options))
    throw new RangeError('Amount value must be an ASCII decimal draft within the configured precision.')

  if (draft === '') return ''

  const { formatter, decimal, minus, digits } = amountFormat(options)
  const negative = draft.startsWith('-')
  const unsigned = negative ? draft.slice(1) : draft
  const [integer = '', fraction] = unsigned.split('.')
  const formattedInteger = integer ? formatter.format(BigInt(integer)) : ''
  const localizedFraction = Array.from(fraction ?? '', digit => digits[Number(digit)] ?? digit).join('')

  // Use an unsigned formatter so intermediate negative drafts never acquire a rounded sign.
  return `${negative ? minus : ''}${formattedInteger}${fraction === undefined ? '' : decimal + localizedFraction}`
}

/** Strict grouping for paste; ordinary editing can temporarily disturb existing group separators. */
const normalizeLeadingDecimal = (draft: string): string => {
  if (draft.startsWith('.')) return `0${draft}`

  return draft.startsWith('-.') ? `-0${draft.slice(1)}` : draft
}

/** Maps every accepted display character to its ASCII draft character; separators and marks map to ''. */
const amountCharacters = (options: LumenAmountOptions): ReadonlyMap<string, string> => {
  // Keep rejecting an invalid precision before any character is translated.
  validateFractionDigits(options.fractionDigits ?? 2)

  return localeFormat(options.locale ?? 'en-US').characters
}

const translateAmountCharacters = (source: string, options: LumenAmountOptions): string | undefined => {
  const characters = amountCharacters(options)
  let draft = ''

  for (const character of source.trim()) {
    const translated = characters.get(character)

    if (translated === undefined) return undefined

    draft += translated
  }

  return draft
}

const normalizeGroupingInteger = (integer: string, minus: string, digits: readonly string[]): string => {
  let normalized = ''

  for (const character of integer) {
    if (character === '\u061c' || character === '\u200e' || character === '\u200f') continue

    if (character === '-') {
      normalized += minus
    } else if (character >= '0' && character <= '9') {
      normalized += digits[Number(character)] ?? character
    } else {
      normalized += character
    }
  }

  return normalized
}

const validGrouping = (source: string, draft: string, options: LumenAmountOptions): boolean => {
  const { decimal, digits, group, minus } = amountFormat(options)

  if (!group || !source.includes(group)) return true

  const [integer = '', fraction = ''] = source.trim().split(decimal)
  const normalizedInteger = normalizeGroupingInteger(integer, minus, digits)

  return !fraction.includes(group) && normalizedInteger === formatLumenAmountDraft(draft, options).split(decimal)[0]
}

export const parseLumenAmountDraft = (
  source: string,
  options: LumenAmountOptions = {},
  strictGrouping = true
): string | undefined => {
  if (source.length > amountLimit) return undefined

  const translated = translateAmountCharacters(source, options)

  if (translated === undefined || !validDraft(translated, options)) return undefined

  const draft = normalizeLeadingDecimal(translated)

  if (strictGrouping && !validGrouping(source, draft, options)) return undefined

  return draft
}

export interface LumenAmountRange {
  /** Inclusive lower bound as a complete ASCII decimal string. */
  min?: string | undefined
  /** Inclusive upper bound as a complete ASCII decimal string. */
  max?: string | undefined
}

export type LumenAmountRangeState = 'rangeUnderflow' | 'rangeOverflow'

interface AmountMagnitude {
  negative: boolean
  integer: string
  fraction: string
}

const amountMagnitude = (value: string): AmountMagnitude => {
  const negative = value.startsWith('-')
  const [rawInteger = '', rawFraction = ''] = (negative ? value.slice(1) : value).split('.')
  let start = 0
  let end = rawFraction.length

  while (start < rawInteger.length - 1 && rawInteger.charAt(start) === '0') start += 1

  while (end > 0 && rawFraction.charAt(end - 1) === '0') end -= 1

  const integer = rawInteger.slice(start)
  const fraction = rawFraction.slice(0, end)

  return { negative: negative && (integer !== '0' || fraction !== ''), integer, fraction }
}

/** Compares complete ASCII decimal strings exactly, without floating-point conversion. */
const compareAmounts = (left: string, right: string): number => {
  const a = amountMagnitude(left)
  const b = amountMagnitude(right)

  if (a.negative !== b.negative) return a.negative ? -1 : 1

  let magnitude = 0

  if (a.integer.length !== b.integer.length) {
    magnitude = a.integer.length < b.integer.length ? -1 : 1
  } else if (a.integer === b.integer) {
    const length = Math.max(a.fraction.length, b.fraction.length)
    const aFraction = a.fraction.padEnd(length, '0')
    const bFraction = b.fraction.padEnd(length, '0')

    if (aFraction !== bFraction) magnitude = aFraction < bFraction ? -1 : 1
  } else {
    magnitude = a.integer < b.integer ? -1 : 1
  }

  return a.negative ? -magnitude : magnitude
}

/**
 * Compares two complete ASCII decimal strings exactly. Returns -1, 0 or 1, or undefined when either
 * side is not a complete decimal accepted by `getLumenAmountValue`.
 */
export const compareLumenAmountValues = (left: string, right: string): -1 | 0 | 1 | undefined => {
  if (getLumenAmountValue(left) === undefined || getLumenAmountValue(right) === undefined) return undefined

  const result = compareAmounts(left, right)

  if (result < 0) return -1

  return result > 0 ? 1 : 0
}

const amountBound = (bound: string | undefined, name: 'min' | 'max'): string | undefined => {
  if (bound === undefined || bound === '') return undefined

  if (getLumenAmountValue(bound) === undefined)
    throw new RangeError(`Amount ${name} must be a complete ASCII decimal string.`)

  return bound
}

/**
 * Returns the native-style range state of a complete amount. Incomplete or empty drafts have no range state.
 * Throws RangeError when a bound is not a complete ASCII decimal string.
 */
export const getLumenAmountRangeState = (
  value: string | undefined,
  range: LumenAmountRange = {}
): LumenAmountRangeState | undefined => {
  const min = amountBound(range.min, 'min')
  const max = amountBound(range.max, 'max')

  if (value === undefined || getLumenAmountValue(value) === undefined) return undefined

  if (min !== undefined && compareAmounts(value, min) < 0) return 'rangeUnderflow'

  if (max !== undefined && compareAmounts(value, max) > 0) return 'rangeOverflow'

  return undefined
}

export interface LumenAmountFieldController {
  destroy: () => void
  /** Rebind reset handling after moving the existing control to another document or shadow root. */
  refresh: () => void
  setValue: (draft: string) => void
}

/** Counts draft characters (digits, sign and decimal separator) that precede `end` in display text. */
const draftIndexBefore = (text: string, end: number, characters: ReadonlyMap<string, string>): number => {
  let count = 0

  for (let index = 0; index < end && index < text.length; index += 1) {
    if (characters.get(text.charAt(index))) count += 1
  }

  return count
}

/** Follows the zero inserted before a leading decimal separator. */
const normalizedDraftIndex = (translated: string, index: number): number => {
  if (translated.startsWith('.')) return index >= 1 ? index + 1 : index

  if (translated.startsWith('-.')) return index >= 2 ? index + 1 : index

  return index
}

/** Converts a draft index into the significant-character index of its display, which omits leading integer zeros. */
const displayIndex = (draft: string, index: number): number => {
  const sign = draft.startsWith('-') ? 1 : 0
  const decimalAt = draft.indexOf('.')
  const integerEnd = decimalAt === -1 ? draft.length : decimalAt
  let zeros = 0

  while (sign + zeros < integerEnd - 1 && draft.charAt(sign + zeros) === '0') zeros += 1

  return index - Math.min(Math.max(index - sign, 0), zeros)
}

/** Places a caret after `index` significant display characters, skipping group separators and bidi marks. */
const displayCaret = (formatted: string, index: number, characters: ReadonlyMap<string, string>): number => {
  if (index <= 0) return 0

  let seen = 0

  for (let position = 0; position < formatted.length; position += 1) {
    if (characters.get(formatted.charAt(position))) seen += 1

    if (seen === index) return position + 1
  }

  return formatted.length
}

const eventInputType = (event: Event): string =>
  'inputType' in event && typeof event.inputType === 'string' ? event.inputType : ''
const eventData = (event: Event): string | undefined =>
  'data' in event && typeof event.data === 'string' ? event.data : undefined
const replaceToken = (message: string, token: string, value: string): string => message.split(token).join(value)

interface AmountEdit {
  draft: string
  /** Caret position in draft characters. */
  index: number
}

export const createLumenAmountFieldController = (
  root: HTMLElement,
  onChange?: (detail: LumenAmountChangeDetail) => void
): LumenAmountFieldController => {
  const input = root.querySelector<HTMLInputElement>('[data-ui-amount-input]')
  const submission = root.querySelector<HTMLInputElement>('[data-ui-amount-value]')

  if (!input || !submission) throw new Error('AmountField requires visible and submission inputs.')

  const options: LumenAmountOptions = {
    locale: root.getAttribute('locale') ?? 'en-US',
    fractionDigits: Number(root.getAttribute('fraction-digits') ?? 2),
    allowNegative: root.hasAttribute('allow-negative')
  }

  const range: LumenAmountRange = {
    min: amountBound(root.getAttribute('min') ?? undefined, 'min'),
    max: amountBound(root.getAttribute('max') ?? undefined, 'max')
  }

  const initial = root.getAttribute('default-value') ?? root.getAttribute('value') ?? ''
  const characters = amountCharacters(options)
  const { decimal } = amountFormat(options)
  let draft = root.getAttribute('value') ?? initial
  let rendered = ''
  let composing = false
  let destroyed = false
  let resetTimer: ReturnType<typeof setTimeout> | undefined

  const displayBound = (bound: string): string => {
    const fraction = bound.split('.')[1] ?? ''

    try {
      return formatLumenAmountDraft(bound, {
        ...options,
        allowNegative: true,
        fractionDigits: Math.max(options.fractionDigits ?? 2, fraction.length)
      })
    } catch {
      return bound
    }
  }

  const validityMessage = (): string => {
    const value = getLumenAmountValue(draft)

    if (draft !== '' && value === undefined) return root.getAttribute('invalid-message') ?? 'Enter a complete amount.'

    const state = getLumenAmountRangeState(value, range)

    if (state === 'rangeUnderflow' && range.min !== undefined) {
      return replaceToken(
        root.getAttribute('range-underflow-message') ?? 'Enter an amount of at least {min}.',
        '{min}',
        displayBound(range.min)
      )
    }

    if (state === 'rangeOverflow' && range.max !== undefined) {
      return replaceToken(
        root.getAttribute('range-overflow-message') ?? 'Enter an amount of at most {max}.',
        '{max}',
        displayBound(range.max)
      )
    }

    return ''
  }

  const mirrorConstraints = () => {
    submission.required = input.required

    for (const [name, bound] of [
      ['min', range.min],
      ['max', range.max]
    ] as const) {
      if (bound === undefined) submission.removeAttribute(name)
      else submission.setAttribute(name, bound)
    }
  }

  const sync = (formatted = formatLumenAmountDraft(draft, options)) => {
    input.value = formatted

    rendered = formatted

    submission.value = getLumenAmountValue(draft) ?? ''

    mirrorConstraints()

    input.setCustomValidity(validityMessage())
  }

  const placeCaret = (index: number) => {
    const caret = displayCaret(input.value, displayIndex(draft, index), characters)

    input.setSelectionRange(caret, caret)
  }

  const emitChange = () => {
    const detail: LumenAmountChangeDetail = { draft, value: getLumenAmountValue(draft) }
    const EventType = root.ownerDocument.defaultView?.CustomEvent

    if (EventType)
      root.dispatchEvent(new EventType<LumenAmountChangeDetail>('ui:amount-change', { bubbles: true, detail }))

    onChange?.(detail)
  }

  const reject = (raw: string, caret: number, event: Event) => {
    const previous = rendered
    const decimalAt = previous.indexOf(decimal)

    sync()

    // A repeated decimal separator moves past the existing one instead of reporting an error.
    if (
      eventInputType(event) === 'insertText' &&
      eventData(event) === decimal &&
      draft.includes('.') &&
      decimalAt !== -1
    ) {
      const position = decimalAt + decimal.length

      input.setSelectionRange(position, position)

      return
    }

    const restored = Math.max(0, Math.min(input.value.length, caret - Math.max(0, raw.length - previous.length)))

    input.setSelectionRange(restored, restored)

    input.setCustomValidity(
      root.getAttribute('invalid-message') ?? 'Enter a valid amount using the displayed locale and precision.'
    )
  }

  /** Deleting only a group separator removes the adjacent digit, matching the visible intent of the keypress. */
  const separatorDeletion = (raw: string, inputType: string, index: number): AmountEdit | undefined => {
    const backward = inputType === 'deleteContentBackward'

    if ((!backward && inputType !== 'deleteContentForward') || raw.length >= rendered.length) return undefined

    const next = backward
      ? draft.slice(0, Math.max(0, index - 1)) + draft.slice(index)
      : draft.slice(0, index) + draft.slice(index + 1)

    if (next === draft || !validDraft(next, options)) return undefined

    return { draft: next, index: backward ? Math.max(0, index - 1) : index }
  }

  const nextEdit = (raw: string, caret: number, inputType: string, parsed: string, translated: string): AmountEdit => {
    const index = normalizedDraftIndex(translated, draftIndexBefore(raw, caret, characters))
    const deletion = parsed === draft && raw !== rendered ? separatorDeletion(raw, inputType, index) : undefined

    return deletion ?? { draft: parsed, index }
  }

  const update = (event: Event) => {
    if (composing || input.matches(':disabled') || input.readOnly) return

    const raw = input.value
    const caret = input.selectionStart ?? raw.length
    const inputType = eventInputType(event)
    const parsed = parseLumenAmountDraft(raw, options, inputType === 'insertFromPaste')
    const translated = translateAmountCharacters(raw, options)

    if (parsed === undefined || translated === undefined) {
      reject(raw, caret, event)

      return
    }

    const edit = nextEdit(raw, caret, inputType, parsed, translated)

    draft = edit.draft

    sync()

    placeCaret(edit.index)

    emitChange()
  }

  const startComposition = () => {
    composing = true
  }

  const endComposition = (event: Event) => {
    composing = false

    update(event)
  }

  const reset = (event: Event) => {
    if (event.target !== input.form) return

    clearTimeout(resetTimer)

    resetTimer = setTimeout(() => {
      if (destroyed || event.defaultPrevented || event.target !== input.form) return

      draft = root.getAttribute('default-value') ?? initial

      sync()

      onChange?.({ draft, value: getLumenAmountValue(draft) })
    })
  }

  sync()

  input.addEventListener('input', update)

  input.addEventListener('compositionstart', startComposition)

  input.addEventListener('compositionend', endComposition)

  let eventRoot: Node | undefined

  const refresh = () => {
    const current = input.getRootNode()

    if (destroyed || current === eventRoot) return

    clearTimeout(resetTimer)

    eventRoot?.removeEventListener('reset', reset, { capture: true })

    eventRoot = current

    eventRoot.addEventListener('reset', reset, { capture: true })
  }

  refresh()

  return {
    refresh,
    setValue: value => {
      const formatted = formatLumenAmountDraft(value, options)

      draft = value

      sync(formatted)
    },
    destroy: () => {
      destroyed = true

      clearTimeout(resetTimer)

      input.removeEventListener('input', update)

      input.removeEventListener('compositionstart', startComposition)

      input.removeEventListener('compositionend', endComposition)

      eventRoot?.removeEventListener('reset', reset, { capture: true })
    }
  }
}
