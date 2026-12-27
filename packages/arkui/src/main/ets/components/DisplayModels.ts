/** Steps, change summary, and floating badge resolvers. The ArkTS components only draw what these return. */

export interface LumenStepsItem {
  /** Optional host identity. Repeated IDs retain every step. */
  id?: string
  title: string
  body?: string
}

export enum LumenStepsLayout {
  List,
  Rail
}

export interface LumenStepsRow {
  /** Duplicate-safe reactive key. */
  key: string
  index: number
  number: number
  last: boolean
  step: LumenStepsItem
}

export interface LumenChangeSummaryItem {
  id: string
  label: string
  before: string
  after: string
  /** The host decides equality and whether the proposal is meaningful. */
  changed: boolean
}

export interface LumenChangeSummaryLabels {
  beforeLabel: string
  afterLabel: string
  changedLabel: string
  unchangedLabel: string
}

export interface LumenChangeSummaryRow {
  /** Duplicate-safe reactive key; repeated ids are kept as separate rows. */
  key: string
  first: boolean
  item: LumenChangeSummaryItem
}

export const lumenStepsMaxStart = 1_000_000
export const lumenFloatingBadgeDefaultMax = 99

export const lumenChangeSummaryDefaultLabels: LumenChangeSummaryLabels = {
  beforeLabel: 'Before',
  afterLabel: 'After',
  changedLabel: 'Changed',
  unchangedLabel: 'Unchanged'
}

/** Fractions round down; nonfinite values and values beyond one million either way fall back to 1. */
export const lumenStepsStart = (value: number): number => {
  if (!Number.isFinite(value)) return 1
  const start = Math.floor(value)
  return Math.abs(start) > lumenStepsMaxStart ? 1 : start
}

/** The default announced title, such as "4. Install". Hosts can localize it with `formatTitle`. */
export const lumenStepsTitleLabel = (stepNumber: number, title: string): string => `${String(stepNumber)}. ${title}`

/** ArkUI reuses rows by key. Include displayed fields so edits with the same ID refresh. */
export const lumenStepsRows = (steps: LumenStepsItem[], start: number): LumenStepsRow[] => {
  const first = lumenStepsStart(start)
  return steps.map((step, index) => ({
    key: JSON.stringify([index, first, index === steps.length - 1, step.id, step.title, step.body]),
    index,
    number: first + index,
    last: index === steps.length - 1,
    step
  }))
}

/** Only text bodies are drawn by default; whitespace-only bodies draw nothing. */
export const lumenStepsHasBody = (step: LumenStepsItem): boolean =>
  step.body !== undefined && step.body.trim().length > 0

/** A row reads as one element: the field, its state, then both values with their labels. */
export const lumenChangeSummaryRowLabel = (item: LumenChangeSummaryItem, labels: LumenChangeSummaryLabels): string =>
  [
    item.label,
    item.changed ? labels.changedLabel : labels.unchangedLabel,
    `${labels.beforeLabel} ${item.before}`,
    `${labels.afterLabel} ${item.after}`
  ].join(', ')

/** Rows are content, so repeated or empty ids are kept; keys stay unique. */
export const lumenChangeSummaryRows = (items: LumenChangeSummaryItem[]): LumenChangeSummaryRow[] =>
  items.map((item, index) => ({
    key: JSON.stringify([index, item.id, item.changed, item.label, item.before, item.after]),
    first: index === 0,
    item
  }))

/**
 * The visible count, or undefined when the badge hides. Counts round down and anything below 1 is 0, which hides
 * unless `showZero`; counts above `max` read `max+`. An invalid `max` uses 99. `formatNumber` localizes digits.
 */
export const lumenFloatingBadgeText = (
  count: number,
  max: number = lumenFloatingBadgeDefaultMax,
  showZero = false,
  formatNumber: (value: number) => string = (value: number) => String(value)
): string | undefined => {
  const value = Number.isFinite(count) && count >= 1 ? Math.floor(count) : 0
  const limit = Number.isInteger(max) && max > 0 ? max : lumenFloatingBadgeDefaultMax
  if (value === 0 && !showZero) return undefined
  return value > limit ? `${formatNumber(limit)}+` : formatNumber(value)
}

/** Decorative unless a nonblank label names it. */
export const lumenFloatingBadgeAccessibilityLevel = (label: string): 'yes' | 'no-hide-descendants' =>
  label.trim().length > 0 ? 'yes' : 'no-hide-descendants'
