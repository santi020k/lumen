import { getLumenAmountValue, type LumenAmountRange } from '@santi020k/lumen-core'

const describeBound = (bound: string): string => JSON.stringify(bound.length > 64 ? `${bound.slice(0, 64)}…` : bound)

/**
 * Rejects AmountField bounds at render time so an invalid `min` or `max` fails the build with a clear
 * message instead of leaving the field without enhancement in the browser.
 */
export const assertLumenAmountFieldBounds = (range: LumenAmountRange): void => {
  for (const [name, bound] of [
    ['min', range.min],
    ['max', range.max]
  ] as const) {
    if (bound === undefined || bound === '' || getLumenAmountValue(bound) !== undefined) continue

    throw new RangeError(
      `AmountField received an invalid ${name} ${describeBound(bound)}. Use a complete ASCII decimal string such as "1000.50", without grouping separators or exponents.`
    )
  }
}
