/** Shared option model; host applications own filtering and localized labels. */
export interface LumenFormOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface LumenSliderState {
  min: number
  max: number
  step: number
  value: number
}

export interface LumenRangeValue {
  lower: number
  upper: number
}

export interface LumenRatingState {
  max: number
  value: number
}

export const lumenFormEditable = (disabled: boolean, readOnly: boolean): boolean => !disabled && !readOnly

export const lumenFormMessage = (description: string, errorMessage: string): string =>
  errorMessage.length > 0 ? errorMessage : description

export const lumenFormLabel = (label: string, required: boolean, requiredLabel: string): string =>
  required ? `${label} (${requiredLabel})` : label

/** Reject ambiguous identities instead of letting native keyed controls share state. */
export const lumenFormOptions = (options: LumenFormOption[]): LumenFormOption[] => {
  const seen = new Set<string>()

  for (const option of options) {
    if (option.value.trim().length === 0 || option.label.trim().length === 0 || seen.has(option.value)) {
      throw new RangeError('Form options require unique nonblank values and nonblank labels.')
    }

    seen.add(option.value)
  }

  return options
}

export const lumenFormSelection = (
  current: string,
  proposed: string,
  options: LumenFormOption[],
  disabled: boolean,
  readOnly: boolean
): boolean => {
  if (!lumenFormEditable(disabled, readOnly) || current === proposed) return false

  const option = lumenFormOptions(options).find(candidate => candidate.value === proposed)

  return option !== undefined && !(option.disabled ?? false)
}

/** Retain selections omitted from the current search page; never mutate caller-owned arrays. */
export const lumenMultiSelection = (values: string[], value: string, selected: boolean): string[] => {
  const unique = Array.from(new Set(values))

  if (selected) return unique.includes(value) ? unique : unique.concat(value)

  return unique.filter(candidate => candidate !== value)
}

/** Invalid numeric configuration fails before reaching native slider constructors. */
export const lumenSliderState = (value: number, min: number, max: number, step: number): LumenSliderState => {
  const span = max - min

  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max || !Number.isFinite(span)) {
    throw new RangeError('Slider bounds must be finite, increasing, and have a finite span.')
  }

  const increment = step === 0 ? span / 100 : step

  if (!Number.isFinite(increment) || increment <= 0 || !Number.isFinite(span / increment)) {
    throw new RangeError('Slider step must be finite, positive, and representable within its bounds.')
  }

  const safeStep = Math.min(increment, span)
  const finiteValue = Number.isFinite(value) ? value : min
  const bounded = Math.min(max, Math.max(min, finiteValue))
  const snapped = bounded === max ? max : min + Math.round((bounded - min) / safeStep) * safeStep

  return { min, max, step: safeStep, value: Math.min(max, Math.max(min, snapped)) }
}

export const lumenRangeValue = (
  lower: number,
  upper: number,
  min: number,
  max: number,
  step: number
): LumenRangeValue => {
  const first = lumenSliderState(lower, min, max, step).value
  const last = lumenSliderState(Number.isFinite(upper) ? upper : max, min, max, step).value

  return { lower: Math.min(first, last), upper: Math.max(first, last) }
}

export const lumenRangeProposal = (
  current: LumenRangeValue,
  proposal: number,
  lowerEndpoint: boolean,
  min: number,
  max: number,
  step: number
): LumenRangeValue => {
  const value = lumenSliderState(proposal, min, max, step).value

  return lowerEndpoint
    ? { lower: Math.min(value, current.upper), upper: current.upper }
    : { lower: current.lower, upper: Math.max(value, current.lower) }
}

export const lumenRatingState = (value: number, max: number): LumenRatingState => {
  const safeMax = Number.isFinite(max) ? Math.min(100, Math.max(1, Math.trunc(max))) : 5

  return { max: safeMax, value: Number.isFinite(value) ? Math.min(safeMax, Math.max(0, Math.trunc(value))) : 0 }
}

export const lumenRatingOptions = (max: number): number[] => {
  const count = lumenRatingState(0, max).max
  const values: number[] = []

  for (let index = 0; index <= count; index += 1) values.push(index)

  return values
}

/** Decimal Unicode digit support shared by OTP and localized number drafts. */
export const lumenNumericDigit = (character: string): number | undefined => {
  if (!/^\p{Decimal_Number}$/u.test(character)) return undefined

  const code = character.codePointAt(0)

  if (code === undefined) return undefined

  let first = code

  while (/^\p{Decimal_Number}$/u.test(String.fromCodePoint(first - 1))) first -= 1

  return (code - first) % 10
}

export const lumenOTPLength = (length: number): number => {
  if (!Number.isInteger(length) || length < 1 || length > 12) {
    throw new RangeError('OTP length must be an integer between 1 and 12.')
  }

  return length
}

/** Paste is normalized atomically; unrelated text and overflow leave the controlled value intact. */
export const lumenNormalizeOTP = (proposal: string, length: number): string | undefined => {
  lumenOTPLength(length)

  if (proposal.length > 128) return undefined

  let digits = ''

  for (const character of proposal) {
    const digit = lumenNumericDigit(character)

    if (digit !== undefined) digits += String(digit)
    else if (character !== '-' && character.trim() !== '') return undefined

    if (digits.length > length) return undefined
  }

  return digits
}

export const lumenOTPInsert = (
  value: string,
  insertion: string,
  start: number,
  end: number,
  length: number
): string | undefined => {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > value.length)
    return undefined

  const normalized = lumenNormalizeOTP(insertion, length)

  if (normalized === undefined) return undefined

  return lumenNormalizeOTP(value.slice(0, start) + normalized + value.slice(end), length)
}
