import type { LumenTheme } from './theme.js'

/** Whole-star rating; zero denotes unrated. Limit work for untrusted input. */
export const resolveLumenRating = (value: number, max = 5): { max: number; value: number } => {
  const resolvedMax = Number.isFinite(max) ? Math.min(100, Math.max(1, Math.trunc(max))) : 5

  return {
    max: resolvedMax,
    value: Number.isFinite(value) ? Math.min(resolvedMax, Math.max(0, Math.trunc(value))) : 0
  }
}

/** Stars are 24pt solid glyphs, like web `.ui-rating__star`. */
export const lumenRatingStarSize = 24

/**
 * How a rating draws its scale. `stars` (default) fills stars up to the score; `hearts` fills hearts up to the
 * score in the danger tone; `numbers` draws numbered chips and fills only the chosen one.
 */
export type LumenRatingAppearance = 'hearts' | 'numbers' | 'stars'

/** Glyph color for `stars` and `hearts`: the warning or danger tone up to the score, the line color after it. */
export const resolveLumenRatingGlyphColor = (
  colors: Pick<LumenTheme['colors'], 'danger' | 'line' | 'warning'>,
  appearance: LumenRatingAppearance,
  active: boolean
): string => {
  if (!active) return colors.line

  return appearance === 'hearts' ? colors.danger : colors.warning
}

export interface LumenRatingNumberRecipe {
  backgroundColor: string
  borderColor: string
  color: string
}

/** A `numbers` chip: the chosen number fills with the solid brand; the others keep the surface and a strong edge. */
export const resolveLumenRatingNumber = (theme: LumenTheme, selected: boolean): LumenRatingNumberRecipe =>
  selected
    ? { backgroundColor: theme.colors.brandSolid, borderColor: theme.colors.brandSolid, color: theme.colors.onBrand }
    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.line, color: theme.colors.inkSoft }

/** Stars up to the score fill with the warning tone; the rest of the scale fills with the quiet line color. */
export const resolveLumenRatingStarColor = (
  colors: Pick<LumenTheme['colors'], 'line' | 'warning'>,
  active: boolean
): string => (active ? colors.warning : colors.line)
