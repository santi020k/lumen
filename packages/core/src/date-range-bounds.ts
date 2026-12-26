type DateBound = 'max' | 'min'

interface AppliedDateBound {
  /** The value this module wrote last, so a later change by the page is recognized. */
  applied: string
  /** The limit the page set on the input itself. */
  authored: string
}

const appliedBounds = new WeakMap<HTMLInputElement, Partial<Record<DateBound, AppliedDateBound>>>()

const getTighterDate = (bound: DateBound, authored: string, other: string): string => {
  if (!authored || !other) return authored || other

  // ISO dates sort as text, so the later minimum and the earlier maximum are the tighter limits.
  if (bound === 'min') return authored > other ? authored : other

  return authored < other ? authored : other
}

const applyDateBound = (input: HTMLInputElement, bound: DateBound, other: string): void => {
  const bounds = appliedBounds.get(input) ?? {}
  const current = input[bound]
  const previous = bounds[bound]
  const authored = previous?.applied === current ? previous.authored : current
  const applied = getTighterDate(bound, authored, other)

  appliedBounds.set(input, { ...bounds, [bound]: { applied, authored } })

  // Writing an unchanged limit would still notify observers, such as the one that closes an open calendar.
  if (applied === current) return

  if (applied) input[bound] = applied
  else input.removeAttribute(bound)
}

/**
 * Keeps two date inputs in order: the end can't precede the start, and the start can't follow the end.
 * A `min` or `max` the page set on either input still applies, and returns once the other date is cleared.
 */
export const syncLumenDateRangeBounds = (start: HTMLInputElement, end: HTMLInputElement): void => {
  applyDateBound(end, 'min', start.value)

  applyDateBound(start, 'max', end.value)
}
