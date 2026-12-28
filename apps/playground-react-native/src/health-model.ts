import { type ComponentCategory, componentCategories } from './playground-model'

interface HealthCategorySource {
  description: string
  label: string
  names: readonly string[]
  value: ComponentCategory
}

export interface HealthCategoryMetric {
  count: number
  description: string
  label: string
  /** Share of the whole catalog as a whole percentage. */
  share: number
  value: ComponentCategory
}

export interface HealthCategoryComparison {
  /** Mean components per category, rounded to one decimal. */
  average: number
  /** Selected count minus the mean, rounded to one decimal. */
  differenceFromAverage: number
  largest: HealthCategoryMetric
  /** 1 for the largest category; ties keep catalog order. */
  rank: number
  selected: HealthCategoryMetric
  total: number
}

const roundToTenth = (value: number): number => Math.round(value * 10) / 10

/** Per-category counts and shares read from the live generated catalog. */
export const getHealthCategoryMetrics = (
  categories: readonly HealthCategorySource[] = componentCategories
): HealthCategoryMetric[] => {
  const total = categories.reduce((sum, category) => sum + category.names.length, 0)

  return categories.map(category => ({
    count: category.names.length,
    description: category.description,
    label: category.label,
    share: total > 0 ? Math.round((category.names.length / total) * 100) : 0,
    value: category.value
  }))
}

/** Compare one category with the catalog mean and its largest category, for the touch-selected detail. */
export const compareHealthCategory = (
  metrics: readonly HealthCategoryMetric[],
  value: ComponentCategory
): HealthCategoryComparison | undefined => {
  const selected = metrics.find(metric => metric.value === value)

  if (!selected) return undefined

  const total = metrics.reduce((sum, metric) => sum + metric.count, 0)
  const mean = total / metrics.length
  const ranked = [...metrics].sort((first, second) => second.count - first.count)

  return {
    average: roundToTenth(mean),
    differenceFromAverage: roundToTenth(selected.count - mean),
    largest: ranked[0] ?? selected,
    rank: ranked.findIndex(metric => metric.value === value) + 1,
    selected,
    total
  }
}

/** The category the dashboard opens on: the largest one, so the first detail is the most telling. */
export const getDefaultHealthCategory = (metrics: readonly HealthCategoryMetric[]): ComponentCategory | undefined =>
  [...metrics].sort((first, second) => second.count - first.count)[0]?.value
