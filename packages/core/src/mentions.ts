export interface LumenMentionMatch {
  /** Text typed after the trigger. */
  query: string
  /** Index of the trigger in the text. */
  start: number
}

const mentionCharacter = /^[\p{L}\p{M}\p{N}_-]$/u
const emailCharacter = /^[\w.%+-]$/

/** Reads the character that ends at `index`, keeping a surrogate pair together. */
const getCharacterBefore = (text: string, index: number): string => {
  const unit = text.charCodeAt(index - 1)
  const isLowSurrogate = unit >= 0xdc_00 && unit <= 0xdf_ff

  return text.slice(isLowSurrogate && index > 1 ? index - 2 : index - 1, index)
}

/**
 * Finds the mention being typed at the caret: the trigger followed by letters, digits, marks, `_` or
 * `-` in any script. Returns undefined when there is none, or when the trigger sits inside an email
 * address such as `ana@example`.
 */
export const matchLumenMention = (text: string, caret: number, trigger: string): LumenMentionMatch | undefined => {
  if (!trigger) return undefined

  const end = Math.min(Math.max(0, caret), text.length)
  let nameStart = end

  while (nameStart > 0) {
    const character = getCharacterBefore(text, nameStart)

    if (!mentionCharacter.test(character)) break

    nameStart -= character.length
  }

  // A trigger made of letters can only start inside the run of name characters.
  const start = text.slice(0, end).indexOf(trigger, Math.max(0, nameStart - trigger.length))

  if (start < 0) return undefined

  if (trigger === '@' && start > 0 && emailCharacter.test(text.charAt(start - 1))) return undefined

  return { query: text.slice(start + trigger.length, end), start }
}

/** Replaces the mention at the caret with `value` and returns the new text and caret position. */
export const insertLumenMention = (
  text: string,
  caret: number,
  trigger: string,
  value: string
): { caret: number; text: string } => {
  const match = matchLumenMention(text, caret, trigger)
  const before = `${text.slice(0, match?.start ?? caret)}${match ? `${trigger}${value} ` : ''}`

  return { caret: before.length, text: before + text.slice(caret) }
}
