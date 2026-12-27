import { util } from '@kit.ArkTS'
import { resourceManager } from '@kit.LocalizationKit'
import { CatalogCategory, catalogCategories } from './CatalogCategories'
import { LumenFormOption } from '@santi020k/lumen-arkui'
import { arkuiCatalogOptions } from '../examples/ArkUICatalog'

// Shared keys, routes and pure helpers for the playground shell.

export class PlaygroundKeys {
  static readonly theme: string = 'lumenPlaygroundTheme'
  static readonly scheme: string = 'lumenPlaygroundScheme'
  static readonly font: string = 'lumenPlaygroundFont'
  static readonly language: string = 'lumenPlaygroundLanguage'
  static readonly systemLanguage: string = 'lumenPlaygroundSystemLanguage'
  static readonly reducedMotion: string = 'lumenPlaygroundReducedMotion'
  static readonly favorites: string = 'lumenPlaygroundFavorites'
  static readonly recentItems: string = 'lumenPlaygroundRecentItems'
  static readonly stack: string = 'lumenPlaygroundStack'
}

export class PlaygroundRoutes {
  static readonly dots: string = 'dots'
  static readonly motion: string = 'motion'
  static readonly photos: string = 'photos'
  static readonly data: string = 'data'
  static readonly appearance: string = 'appearance'
  static readonly catalog: string = 'catalog'
  static readonly component: string = 'component'
  static readonly settings: string = 'settings'
  static readonly verification: string = 'verification'
}

export interface CatalogEntry {
  id: string
  label: string
}

export const catalogEntries: CatalogEntry[] = arkuiCatalogOptions.map((option: LumenFormOption): CatalogEntry => {
  return { id: option.value, label: option.label }
})

/** ArkUI components added in 7.2, opened from the Home page's curated section. */
export const newIn72: string[] = ['floating-badge', 'steps', 'change-summary']

export const recentLimit: number = 6

export const catalogLabel = (id: string): string => {
  const entry = catalogEntries.find((candidate: CatalogEntry) => candidate.id === id)

  return entry === undefined ? id : entry.label
}

export const allCategory: string = 'all'
export const otherCategory: string = 'other'

const categorized = (id: string): boolean =>
  catalogCategories.some((category: CatalogCategory) => category.componentIds.includes(id))

/** Catalog entries in one category, in catalog order. 'all' returns everything. */
export const categoryEntries = (categoryId: string): CatalogEntry[] => {
  if (categoryId === allCategory) return catalogEntries
  if (categoryId === otherCategory) return catalogEntries.filter((entry: CatalogEntry) => !categorized(entry.id))

  const category = catalogCategories.find((candidate: CatalogCategory) => candidate.id === categoryId)

  if (category === undefined) return catalogEntries

  return catalogEntries.filter((entry: CatalogEntry) => category.componentIds.includes(entry.id))
}

/** Category ids that hold at least one ArkUI example, led by 'all' and ending with 'other' when needed. */
export const visibleCategoryIds = (): string[] => {
  const ids: string[] = [allCategory]

  catalogCategories.forEach((category: CatalogCategory) => {
    if (categoryEntries(category.id).length > 0) ids.push(category.id)
  })
  if (categoryEntries(otherCategory).length > 0) ids.push(otherCategory)

  return ids
}

let chineseLabels: Record<string, string> = {}

export const configureCatalogLabels = (manager: resourceManager.ResourceManager | undefined): void => {
  if (manager === undefined) return
  try {
    const bytes = manager.getRawFileContentSync('catalog-zh.json')
    chineseLabels = JSON.parse(util.TextDecoder.create('utf-8').decodeToString(bytes))
  } catch (error) {
    console.warn('Could not read catalog translations. Search by ArkUI name remains available.')
  }
}

export const localizedCatalogLabel = (name: string, language: string): string => {
  const translation = chineseLabels[name]
  return language === 'zh' && translation ? translation + ' · ' + name : name
}

const searchKey = (value: string): string => value.toLowerCase().split('-').join('').split(' ').join('')

/**
 * Case, space and hyphen insensitive substring match on the label or id, limited to one category. An empty
 * query returns the whole category.
 */
export const filterCatalog = (query: string, categoryId: string = allCategory): CatalogEntry[] => {
  const needle = searchKey(query.trim())
  const entries = categoryEntries(categoryId)

  if (needle.length === 0) return entries

  return entries.filter((entry: CatalogEntry) =>
    searchKey(entry.label).includes(needle) || searchKey(entry.id).includes(needle) ||
      (chineseLabels[entry.label] ?? '').includes(needle))
}

/** Lists are stored as comma-separated ids so PersistentStorage only holds a string. */
export const splitIds = (value: string): string[] =>
  value.split(',').filter((id: string) => id.length > 0 && catalogEntries.some((entry: CatalogEntry) => entry.id === id))

export const toggleId = (value: string, id: string): string => {
  const ids = splitIds(value)

  return ids.includes(id) ? ids.filter((candidate: string) => candidate !== id).join(',') : ids.concat([id]).join(',')
}

/** Moves the id to the front and keeps at most `recentLimit` entries. */
export const pushRecent = (value: string, id: string): string =>
  [id].concat(splitIds(value).filter((candidate: string) => candidate !== id)).slice(0, recentLimit).join(',')

/** The next reading in a fixed cycle keeps the data studio deterministic for device captures. */
const readingCycle: number[] = [42, 55, 48, 63, 58, 71, 66, 74, 61, 69]

export const initialReadings = (): number[] => readingCycle.slice(0, 6)

export const nextReadings = (readings: number[], step: number): number[] =>
  readings.concat([readingCycle[step % readingCycle.length]]).slice(-8)
