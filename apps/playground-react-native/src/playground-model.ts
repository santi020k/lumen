import {
  type ComponentCategory,
  componentCategories,
  componentNames,
  playgroundLumenVersion
} from './playground-catalog.generated'

export type AppDestination = 'components' | 'examples' | 'home' | 'settings'

export type ExamplePattern = 'health' | 'motion' | 'profile' | 'release' | 'workspace'

/** How the Components destination opens: the searchable catalog or the curated embed showcase. */
export type ComponentsView = 'catalog' | 'showcase'

export { type ComponentCategory, componentCategories, componentNames, playgroundLumenVersion }

export const playgroundGeneration = `Lumen ${Number.parseInt(playgroundLumenVersion, 10)}`

export const getComponentCategory = (name: string): ComponentCategory | undefined =>
  componentCategories.find(category => category.names.includes(name))?.value

/** Discovery order of the first listed component, so demos follow the category order. */
export const getComponentCatalogIndex = (names: readonly string[]): number => {
  const indexes = names.map(name => componentNames.indexOf(name)).filter(index => index >= 0)

  return indexes.length > 0 ? Math.min(...indexes) : componentNames.length
}

const normalizeComponentQuery = (value: string): string => value.toLowerCase().replace(/[\s_-]+/g, '')

/** Resolve an explicit detail link without confusing a partial search with a selection. */
export const getComponentName = (value: string): string | undefined => {
  const normalized = normalizeComponentQuery(value)

  return componentNames.find(name => normalizeComponentQuery(name) === normalized)
}

export const getVisibleComponentNames = (
  query: string,
  category: ComponentCategory | 'all',
  embedded: boolean
): string[] => {
  const normalizedQuery = normalizeComponentQuery(query)

  return componentNames.filter(name => {
    const matchesCategory = category === 'all' || getComponentCategory(name) === category

    const matchesQuery =
      embedded && normalizedQuery.length > 0
        ? normalizeComponentQuery(name) === normalizedQuery
        : normalizeComponentQuery(name).includes(normalizedQuery)

    return matchesCategory && matchesQuery
  })
}

export const isAppDestination = (value: string): value is AppDestination =>
  value === 'components' || value === 'examples' || value === 'home' || value === 'settings'

export const isComponentCategory = (value: string): value is ComponentCategory =>
  componentCategories.some(category => category.value === value)

export const isExamplePattern = (value: string): value is ExamplePattern =>
  value === 'health' || value === 'motion' || value === 'profile' || value === 'release' || value === 'workspace'

/**
 * Embedded previews without a deterministic component or category open on a curated showcase
 * instead of the first catalog fixture. A `component` or `category` launch keeps the catalog.
 */
export const getInitialComponentsView = ({
  category,
  component,
  embedded
}: {
  category: string
  component: string
  embedded: boolean
}): ComponentsView =>
  embedded && normalizeComponentQuery(component).length === 0 && !isComponentCategory(category) ? 'showcase' : 'catalog'

/** Keep phone destinations reachable below content; reserve a readable rail from tablet widths. */
export const getPlaygroundShellLayout = (width: number): { layout: 'bar' | 'rail'; railWidth: number } => {
  if (width < 768) return { layout: 'bar', railWidth: 0 }

  return { layout: 'rail', railWidth: width >= 1200 ? 224 : 208 }
}
