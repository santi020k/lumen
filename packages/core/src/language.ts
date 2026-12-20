import { resolveLumenPaginationHref } from './pagination.js'

export interface LumenLocaleOption {
  /** A real destination for this translation. Supplying destinations switches to navigation. */
  href?: string | undefined
  label: string
  value: string
}

const isLocaleList = (value: unknown): value is readonly LumenLocaleOption[] => Array.isArray(value)

const lumenDefaultLocale: LumenLocaleOption = { label: 'English', value: 'en' }

export const lumenDefaultLocales: readonly LumenLocaleOption[] = [lumenDefaultLocale, { label: 'Español', value: 'es' }]

export const normalizeLumenLocales = (
  locales: readonly LumenLocaleOption[] | undefined
): readonly LumenLocaleOption[] => {
  if (!isLocaleList(locales) || !locales.length) return lumenDefaultLocales

  const normalized: LumenLocaleOption[] = []
  const values = new Set<string>()

  for (const locale of locales) {
    if (typeof locale?.label !== 'string' || typeof locale.value !== 'string') continue

    const label = locale.label.trim()
    const value = locale.value.trim()

    if (!label || !value || values.has(value)) continue

    const href = resolveLumenPaginationHref(locale.href)

    normalized.push(href ? { href, label, value } : { label, value })

    values.add(value)
  }

  return normalized.length > 0 ? normalized : lumenDefaultLocales
}

export const getLumenLocalePair = (
  locales: readonly LumenLocaleOption[],
  value: string | undefined
): { current: LumenLocaleOption; next: LumenLocaleOption } => {
  const currentIndex = Math.max(
    0,
    locales.findIndex(locale => locale.value === value)
  )
  const current = locales[currentIndex] ?? lumenDefaultLocale
  const next = locales[(currentIndex + 1) % locales.length] ?? current

  return { current, next }
}

export const formatLumenLanguageLabel = (
  template: string,
  current: LumenLocaleOption,
  next: LumenLocaleOption
): string =>
  template.replaceAll(/\{current\}|\{next\}/gu, token => (token === '{current}' ? current.label : next.label))

export interface LumenLanguageLink extends LumenLocaleOption {
  current: boolean
  href: string
}

/** Undefined preserves the in-place button. An empty list never falls back to mutating the page. */
export const resolveLumenLanguageLinks = (
  locales: readonly LumenLocaleOption[] | undefined,
  value?: string,
  variant?: 'default' | 'segmented'
): LumenLanguageLink[] | undefined => {
  if (!isLocaleList(locales) || !locales.some(locale => locale?.href !== undefined)) return undefined

  const normalized = normalizeLumenLocales(locales)
  const { current } = getLumenLocalePair(normalized, value)
  const links = normalized.flatMap(locale =>
    locale.href ? [{ ...locale, current: locale.value === current.value, href: locale.href }] : []
  )

  if (variant === 'segmented') return links

  const index = normalized.indexOf(current)
  const next = normalized
    .slice(index + 1)
    .concat(normalized.slice(0, index))
    .find(locale => locale.href)
  const link = links.find(locale => locale.value === next?.value)

  return link ? [link] : []
}
