export interface LumenSettingsRowIds {
  /** Normalized id of the control the label points at, when one was supplied. */
  controlId: string | undefined
  /** Id of the description element. Reference it from the control's `aria-describedby`. */
  descriptionId: string
  /** Id of the visible label. Reference it from `aria-labelledby` on controls that `<label for>` cannot name. */
  labelId: string
}

const maxIdLength = 256
const isWhitespace = (character: string): boolean => character.trim() === ''

/**
 * Normalizes a consumer-supplied element id. Returns undefined for values that are not
 * strings, are empty after trimming, are unreasonably long, or contain whitespace, which
 * HTML ids cannot hold. Uses a single linear scan.
 */
export const normalizeLumenElementId = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || value.length > maxIdLength) return undefined

  const trimmed = value.trim()

  if (trimmed.length === 0) return undefined

  for (const character of trimmed) {
    if (isWhitespace(character)) return undefined
  }

  return trimmed
}

/**
 * Derives the label and description ids for a SettingsRow. They come from `controlId`
 * when it is valid, so consumers can reference `${controlId}-label` and
 * `${controlId}-description`; otherwise they come from the fallback prefix.
 */
export const resolveLumenSettingsRowIds = (controlId: unknown, fallbackPrefix: string): LumenSettingsRowIds => {
  const normalizedControlId = normalizeLumenElementId(controlId)
  const prefix = normalizedControlId ?? normalizeLumenElementId(fallbackPrefix) ?? 'ui-settings-row'

  return {
    controlId: normalizedControlId,
    descriptionId: `${prefix}-description`,
    labelId: `${prefix}-label`
  }
}
