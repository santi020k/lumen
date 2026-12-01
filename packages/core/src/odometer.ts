/**
 * AnimatedNumber variants and the odometer split shared by the Astro, React, and Web Component
 * adapters. `count` eases the number up from `from`; `odometer` rolls each digit on a reel.
 */
export type LumenAnimatedNumberVariant = 'count' | 'odometer'

export const normalizeLumenAnimatedNumberVariant = (value: unknown): LumenAnimatedNumberVariant => (
  value === 'odometer' ? 'odometer' : 'count'
)

/** One reel per ASCII digit; separators, signs, affixes, and other scripts stay plain text. */
export type LumenOdometerPart =
  | { digit: number, index: number, kind: 'digit' } |
  { kind: 'text', value: string }

/** Digits beyond this many render as text, so untrusted values cannot create unbounded reels. */
export const lumenOdometerMaxReels = 24

/** Splits a formatted number into reels and text runs with one linear scan. */
export const splitLumenOdometer = (formatted: string): LumenOdometerPart[] => {
  const parts: LumenOdometerPart[] = []
  let text = ''
  let index = 0

  for (const character of formatted) {
    const code = character.charCodeAt(0)
    const isDigit = character.length === 1 && code >= 48 && code <= 57

    if (isDigit && index < lumenOdometerMaxReels) {
      if (text) parts.push({ kind: 'text', value: text })

      text = ''

      parts.push({ digit: code - 48, index, kind: 'digit' })

      index += 1
    } else {
      text += character
    }
  }

  if (text) parts.push({ kind: 'text', value: text })

  return parts
}
