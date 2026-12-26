import { normalizeLumenProgress } from './loading.js'

/** The outline DotProgress fills when no SVG is given, in a 24 by 24 view box. */
export const lumenDotProgressDefaultPath = 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'

export interface LumenDotProgressInput {
  max?: unknown
  /** Amount on its way that hasn't arrived. It never counts toward `value`. */
  pending?: unknown
  value?: unknown
}

export interface LumenDotProgressModel {
  max: number
  /** Never more than what is left. */
  pending: number
  /** Pending share of the maximum, from 0 to 100. */
  pendingPercentage: number
  percentage: number
  value: number
}

/** Bounds the three amounts, so a pending amount can't pass the maximum. */
export const createLumenDotProgressModel = ({ max, pending, value }: LumenDotProgressInput): LumenDotProgressModel => {
  const progress = normalizeLumenProgress(max, value)
  const rest = normalizeLumenProgress(progress.max, pending)
  const waiting = Math.min(rest.value, progress.max - progress.value)

  return { ...progress, pending: waiting, pendingPercentage: (waiting / progress.max) * 100 }
}

/**
 * How many of a shape's dots are filled and how many are waiting. A started goal shows at least one
 * dot, and an unfinished one always leaves at least one empty.
 */
export const countLumenDotProgress = (
  model: Pick<LumenDotProgressModel, 'max' | 'pending' | 'value'>,
  dots: number
): { filled: number; waiting: number } => {
  const share = (amount: number): number => {
    if (amount <= 0) return 0

    return amount >= model.max ? dots : Math.min(dots - 1, Math.max(1, Math.round((amount / model.max) * dots)))
  }
  const filled = share(model.value)

  return { filled, waiting: Math.max(0, share(model.value + model.pending) - filled) }
}
