import { LumenSpacing } from '../tokens/Tokens.generated'

import { lumenFieldDescription, resolveLumenFieldError } from './Styles'

const defaultTextareaLines = 4
const minTextareaLines = 2
const maxTextareaLines = 12
const textareaLineHeight = 22

/** Clamps finite integer line counts to 2..12, defaulting nonfinite input to 4 lines (112 vp). */
export const lumenTextareaMinHeight = (lines: number = defaultTextareaLines): number => {
  const safeLines = Number.isFinite(lines) ?
    Math.min(maxTextareaLines, Math.max(minTextareaLines, Math.trunc(lines))) :
    defaultTextareaLines

  return safeLines * textareaLineHeight + LumenSpacing.md * 2
}

/** Shows `errorMessage` when present; otherwise falls back to `description`. */
export const lumenTextareaSupportingText = (description: string, errorMessage: string): string => (
  resolveLumenFieldError(false, errorMessage) ? errorMessage : description
)

/**
 * Accessibility description for a multiline field: its visible label paired with the active
 * supporting or validation message.
 */
export const lumenTextareaDescription = (
  label: string,
  description: string,
  errorMessage: string
): string => lumenFieldDescription(label, lumenTextareaSupportingText(description, errorMessage))
