import { type ComponentCategory, componentCategories } from './playground-model'

import type { PlaygroundLocale } from './studio-model'

// cspell:words Acciones Avisos Formularios Fundamentos Navegación componente componentes debajo encima promedio Empatada detrás Categoría grande
const spanishLabels: Record<ComponentCategory, string> = {
  actions: 'Acciones',
  ai: 'IA',
  data: 'Datos',
  feedback: 'Avisos',
  forms: 'Formularios',
  foundations: 'Fundamentos',
  navigation: 'Navegación'
}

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
  categories: readonly HealthCategorySource[] = componentCategories,
  locale: PlaygroundLocale = 'en'
): HealthCategoryMetric[] => {
  const total = categories.reduce((sum, category) => sum + category.names.length, 0)

  return categories.map(category => ({
    count: category.names.length,
    description: category.description,
    label: locale === 'es' ? spanishLabels[category.value] : category.label,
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

/** Whole numbers without decimals, others to one decimal place: "20", "4.7". */
export const formatHealthNumber = (value: number, locale: PlaygroundLocale = 'en'): string =>
  value.toLocaleString(locale === 'es' ? 'es-CO' : 'en-US', { maximumFractionDigits: 1, useGrouping: false })

/** A component count with its unit: "1 component", "12 components", "2.5 components". */
export const formatComponentCount = (count: number, locale: PlaygroundLocale = 'en'): string => {
  const unit = locale === 'es' ? 'componente' : 'component'
  return `${formatHealthNumber(count, locale)} ${unit}${count === 1 ? '' : 's'}`
}

/**
 * The selected category against the mean, with units and the mean itself, such as
 * "3.3 components above the average of 4.7".
 */
export const formatHealthDifference = (
  { average, differenceFromAverage }: HealthCategoryComparison,
  locale: PlaygroundLocale = 'en'
): string => {
  const mean = formatHealthNumber(average, locale)

  if (differenceFromAverage === 0) return locale === 'es' ? `En el promedio de ${mean}` : `At the average of ${mean}`

  const amount = formatComponentCount(Math.abs(differenceFromAverage), locale)
  if (locale === 'es') return `${amount} por ${differenceFromAverage > 0 ? 'encima' : 'debajo'} del promedio de ${mean}`

  return `${amount} ${differenceFromAverage > 0 ? 'above' : 'below'} the average of ${mean}`
}

/** The selected category against the largest one, naming that leader whenever it is another category. */
export const formatHealthLeader = (
  { largest, selected }: HealthCategoryComparison,
  locale: PlaygroundLocale = 'en'
): string => {
  const gap = largest.count - selected.count

  if (locale === 'es') {
    if (largest.value === selected.value) return 'Categoría más grande'
    if (gap === 0) return `Empatada con ${largest.label}, la más grande`
    return `${formatComponentCount(gap, locale)} detrás de ${largest.label}, la más grande`
  }
  if (largest.value === selected.value) return 'Largest category'
  if (gap === 0) return `Tied with ${largest.label}, the largest`

  return `${formatComponentCount(gap)} behind ${largest.label}, the largest`
}

/** The category the dashboard opens on: the largest one, so the first detail is the most telling. */
export const getDefaultHealthCategory = (metrics: readonly HealthCategoryMetric[]): ComponentCategory | undefined =>
  [...metrics].sort((first, second) => second.count - first.count)[0]?.value
