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

/** How the catalog lists components: grouped names, or a live gallery of interactive highlights. */
export type ComponentsBrowseMode = 'gallery' | 'list'

export const isComponentsBrowseMode = (value: string): value is ComponentsBrowseMode =>
  value === 'gallery' || value === 'list'

/**
 * Interactive highlights the gallery mounts live for each category. Each name keeps its catalog
 * category, and the full catalog stays one action away from every group.
 */
export const galleryHighlights: Readonly<Record<ComponentCategory, readonly string[]>> = {
  actions: ['Button', 'Chip', 'Toggle group'],
  ai: ['Message', 'Prompt suggestions', 'Approval card'],
  data: ['Stat', 'Bar chart', 'List row', 'Disclosure'],
  feedback: ['Badge', 'Alert', 'Progress', 'Empty state'],
  forms: ['Text field', 'Toggle', 'Checkbox', 'Radio group', 'Segmented control', 'Tabs', 'Slider', 'Rating'],
  foundations: ['Icon button', 'Illustration', 'Dot shape'],
  navigation: ['Sheet', 'Navigation bar', 'Breadcrumb']
}

/** Gallery highlights in catalog order, for one category or all of them. */
export const getGalleryComponentNames = (category: ComponentCategory | 'all'): string[] =>
  componentCategories
    .filter(definition => category === 'all' || definition.value === category)
    .flatMap(definition => definition.names.filter(name => galleryHighlights[definition.value].includes(name)))

/** A stable automation ID segment for a component name, such as `toggle-group`. */
export const getComponentSlug = (name: string): string => name.trim().toLowerCase().split(' ').join('-')

/** Keep phone destinations reachable below content; reserve a readable rail from tablet widths. */
export const getPlaygroundShellLayout = (width: number): { layout: 'bar' | 'rail'; railWidth: number } => {
  if (width < 768) return { layout: 'bar', railWidth: 0 }

  return { layout: 'rail', railWidth: width >= 1200 ? 224 : 208 }
}
