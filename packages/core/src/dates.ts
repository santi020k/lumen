// cspell:words siguiente Elegir fecha Selecciona intervalo fechas válido Mois précédent suivant Choisir Sélectionnez plage dates valide anterior próximo Escolher Selecione datas
// cspell:words الشهر السابق التالي اختيار تاريخ اختر نطاق تواريخ صالحًا
import { lumenLocales, resolveLumenLocale } from './locale.js'

/** Parse a complete Gregorian calendar date without accepting Date's day overflow. */
export const parseLumenDate = (value: unknown): Date | null => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return null

  const date = new Date(`${value}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null
}

export const isLumenDateBoundsValid = (min?: string, max?: string): boolean =>
  (min === undefined || parseLumenDate(min) !== null) &&
  (max === undefined || parseLumenDate(max) !== null) &&
  !(min && max && min > max)

const isDateRangeRecord = (range: unknown): range is { start: string; end: string } =>
  typeof range === 'object' &&
  range !== null &&
  'start' in range &&
  'end' in range &&
  typeof range.start === 'string' &&
  typeof range.end === 'string'

export const isLumenDateRangeValid = (range: unknown, min?: string, max?: string): boolean => {
  if (!isDateRangeRecord(range)) return false

  return (
    parseLumenDate(range.start) !== null &&
    parseLumenDate(range.end) !== null &&
    isLumenDateBoundsValid(min, max) &&
    range.start <= range.end &&
    !(min && range.start < min) &&
    !(max && range.end > max)
  )
}

export const resolveLumenDateLocale = resolveLumenLocale

export interface LumenDateLabels {
  previousMonth: string
  nextMonth: string
  chooseDate: string
  invalidRange: string
}

export const lumenDateLocales = lumenLocales
export type LumenDateLocale = (typeof lumenDateLocales)[number]

const dateLabels: Record<LumenDateLocale, Readonly<LumenDateLabels>> = {
  en: {
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    chooseDate: 'Choose date',
    invalidRange: 'Select a valid date range.'
  },
  es: {
    previousMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    chooseDate: 'Elegir fecha',
    invalidRange: 'Selecciona un intervalo de fechas válido.'
  },
  fr: {
    previousMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
    chooseDate: 'Choisir une date',
    invalidRange: 'Sélectionnez une plage de dates valide.'
  },
  pt: {
    previousMonth: 'Mês anterior',
    nextMonth: 'Próximo mês',
    chooseDate: 'Escolher data',
    invalidRange: 'Selecione um intervalo de datas válido.'
  },
  ar: {
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    chooseDate: 'اختيار تاريخ',
    invalidRange: 'اختر نطاق تواريخ صالحًا.'
  }
}

/** Regional tags use their language pack; callers retain ownership of product-specific copy. */
export const resolveLumenDateLabels = (locale?: string, overrides: Partial<LumenDateLabels> = {}): LumenDateLabels => {
  const language = new Intl.Locale(resolveLumenDateLocale(locale)).language
  const matched = lumenDateLocales.find(candidate => candidate === language) ?? 'en'
  const labels = { ...dateLabels[matched] }

  for (const key of ['previousMonth', 'nextMonth', 'chooseDate', 'invalidRange'] as const) {
    const value = overrides[key]

    if (typeof value === 'string' && value.trim()) labels[key] = value
  }

  return labels
}
