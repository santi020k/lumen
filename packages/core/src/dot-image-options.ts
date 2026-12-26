/** Options for DotImage, normalized the same way by every adapter. */

export const lumenDotImageVariants = ['photo', 'dots', 'theme'] as const

/** `photo` settles into the picture, `dots` stays a halftone in its colors, `theme` a halftone in one theme color. */
export type LumenDotImageVariant = (typeof lumenDotImageVariants)[number]

export const normalizeLumenDotImageVariant = (value: unknown): LumenDotImageVariant =>
  lumenDotImageVariants.find(variant => variant === value) ?? 'photo'
