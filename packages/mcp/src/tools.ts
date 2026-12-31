import { ambiguousComponentCandidates, resolveComponentAlias } from './aliases.js'
import { type BatchIcon, batchIconSummary, type ExampleIcon, readExampleIcons } from './batch-icons.js'
import {
  hasComponentFramework,
  type LumenCatalogManifest,
  type LumenComponentFramework,
  type LumenComponentPartSnapshot,
  type LumenComponentSnapshot,
  type LumenData,
  type LumenDioxusGroup,
  type LumenDioxusProp,
  type LumenDioxusSnapshot,
  type LumenFramework,
  type LumenFrameworkSnapshot,
  type LumenNativeComponentSnapshot,
  type LumenNativeImplementationSnapshot,
  type LumenNativePlatform,
  type LumenPropSnapshot,
  type LumenRecipeSnapshot,
  type LumenThemeNativeSnapshot,
  type LumenThemeSnapshot,
  type LumenTypeRoleSnapshot,
  loadLumenData,
  lumenComponentFrameworks,
  lumenNativePlatforms
} from './data.js'
import { mergeImportStatements, resolveImportStatements } from './imports.js'
import { nativeIconSetup } from './native-icons.js'
import { normalize } from './normalize.js'
import {
  type BatchTask,
  batchTask,
  formatBatchTask,
  type LumenTaskRecipe,
  resolveTaskRecipe,
  taskComponents,
  unknownTaskMessage
} from './tasks.js'
import { type LumenThemeSummary, resolveTheme, themeSummary } from './themes.js'
import { scanMarkup } from './validation-scan.js'
import { webBatchSetup } from './web-setup.js'

export interface CatalogChanges {
  added: string[]
  changed: string[]
  removed: string[]
  unchanged: string[]
}
export type ComponentDetailLevel = 'source' | 'summary' | 'usage'

export interface ComponentSummary {
  category: string
  collections: string[]
  description: string
  frameworks: LumenComponentFramework[]
  kebab: string
  name: string
  recipes: string[]
}

/** One lumen_list_components entry. frameworks appears only when the component is missing from some target. */
export interface ComponentListEntry {
  description: string
  frameworks?: LumenComponentFramework[]
  name: string
}

export interface ComponentCategoryGroup {
  category: string
  components: ComponentListEntry[]
}

/** A lumen_list_components or lumen_list_native_components category at names detail. */
export interface ComponentNameGroup {
  category: string
  names: string[]
}

export const componentListDetails = ['names', 'descriptions'] as const

export type ComponentListDetail = (typeof componentListDetails)[number]

/**
 * names, the default without a query or recipe, keeps the full catalog to about 3 KB for one framework;
 * descriptions adds each one-line description and the frameworks of partially available components.
 */
export type ComponentListing =
  | { categories: ComponentCategoryGroup[]; count: number; detail: 'descriptions' }
  | { categories: ComponentNameGroup[]; count: number; detail: 'names' }

export type FrameworkFilter = LumenFramework
/** Web frameworks plus `dioxus`, for discovery and component contracts. */
export type ComponentFrameworkFilter = LumenComponentFramework
export type NativePlatformFilter = LumenNativePlatform

export interface NativeComponentSummary {
  accessibility: string
  category: string
  id: string
  name: string
  platforms: LumenNativePlatform[]
  supportedPlatforms?: string[]
  summary: string
  tier: string
}

/** One lumen_list_native_components entry at descriptions detail; its category is the group's. */
export interface NativeComponentListEntry {
  accessibility: string
  id: string
  name: string
  /** Present only without a platform filter, and only when the component is missing from some platform. */
  platforms?: LumenNativePlatform[]
  summary: string
  supportedPlatforms?: string[]
  tier: string
}

export interface NativeComponentCategoryGroup {
  category: string
  components: NativeComponentListEntry[]
}

/**
 * names, the default without a query, lists one platform's catalog in about 2 KB; descriptions adds
 * each summary, accessibility note, tier and supported operating systems.
 */
export type NativeComponentListing =
  | { categories: ComponentNameGroup[]; count: number; detail: 'names' }
  | { categories: NativeComponentCategoryGroup[]; count: number; detail: 'descriptions' }

export interface LumenToolResult<Data = unknown> {
  data: Data
  isError?: boolean
  text: string
}

export interface SearchResult {
  category?: string
  description: string
  frameworks?: LumenComponentFramework[]
  kind: 'component' | 'native-component' | 'recipe' | 'rule' | 'token'
  matchedTerms: string[]
  name: string
  platforms?: LumenNativePlatform[]
  score: number
}

const tokenize = (value: string): string[] =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

const searchStopWords = new Set([
  'a',
  'accessibility',
  'accessible',
  'admin',
  'an',
  'and',
  'app',
  'application',
  'component',
  'for',
  'in',
  'lumen',
  'not',
  'of',
  'or',
  'the',
  'to',
  'ui',
  'with',
  'de',
  'del',
  'el',
  'la',
  'las',
  'los',
  'para',
  'un',
  'una',
  'y',
  'con',
  'accesible'
])

const searchTermAliases: Record<string, string[]> = {
  boton: ['button'],
  buscar: ['search'],
  calendario: ['calendar'],
  confirmar: ['confirm', 'confirmation'],
  contrasena: ['password'],
  eliminacion: ['delete', 'destructive'],
  eliminar: ['delete', 'destructive'],
  fecha: ['date'],
  fechas: ['date'],
  formulario: ['form'],
  modal: ['modal', 'dialog'],
  notificacion: ['toast', 'notification'],
  oscuro: ['dark', 'theme'],
  paginada: ['pagination', 'paginated'],
  rango: ['range'],
  registros: ['records', 'data-table'],
  seleccion: ['select'],
  selector: ['select', 'picker'],
  tabla: ['table'],
  booking: ['booking', 'schedule', 'calendar', 'appointment', 'date'],
  dark: ['dark', 'theme'],
  dashboard: ['dashboard', 'data-table', 'sidebar', 'chart', 'stat', 'metric'],
  mode: ['mode', 'theme'],
  paginated: ['paginated', 'pagination'],
  pagination: ['pagination', 'paginated'],
  sortable: ['sortable', 'sort']
}

/** Distinct terms a query is ranked on. Later terms are ignored, so each result's matchedTerms stays short. */
const maxSearchTerms = 32

/**
 * Most characters of a caller's query or name a result repeats. The MCP tools already reject longer
 * queries (500 characters) and names (80); this bounds results for direct callers too.
 */
const maxEchoedInputLength = 500

/** Each distinct term once, in query order, so a repeated word can't multiply the work or the result. */
const meaningfulSearchTerms = (value: string): string[] => {
  const terms = [...new Set(tokenize(value))]
  const meaningful = terms.filter(term => !searchStopWords.has(term))

  return (meaningful.length > 0 ? meaningful : terms).slice(0, maxSearchTerms)
}

/** A caller's query or name as a result repeats it. */
const echoed = (value: string): string =>
  value.length > maxEchoedInputLength ? `${value.slice(0, maxEchoedInputLength)}…` : value

const availableFrameworks = (component: LumenComponentSnapshot): LumenFramework[] =>
  (Object.entries(component.frameworks) as [LumenFramework, boolean][])
    .filter(([, available]) => available)
    .map(([framework]) => framework)

// Dioxus availability comes from the separate lumen-dioxus contract, after the web frameworks.
const availableComponentFrameworks = (component: LumenComponentSnapshot): LumenComponentFramework[] =>
  component.dioxus?.available ? [...availableFrameworks(component), 'dioxus'] : availableFrameworks(component)

const componentSummary = (component: LumenComponentSnapshot): ComponentSummary => ({
  category: component.category,
  collections: component.collections,
  description: component.description,
  frameworks: availableComponentFrameworks(component),
  kebab: component.kebab,
  name: component.name,
  recipes: component.recipes.map(recipe => recipe.name)
})

/** Display names for coverage text. ArkUI stays labeled as a pilot wherever its status is shown. */
const nativePlatformLabels: Record<LumenNativePlatform, string> = {
  compose: 'Compose',
  harmonyos: 'ArkUI (pilot)',
  'react-native': 'React Native',
  swiftui: 'SwiftUI'
}

const availableNativePlatforms = (component: LumenNativeComponentSnapshot): LumenNativePlatform[] =>
  Object.keys(component.implementations) as LumenNativePlatform[]

const nativeComponentSummary = (component: LumenNativeComponentSnapshot): NativeComponentSummary => ({
  accessibility: component.accessibility,
  category: component.category,
  id: component.id,
  name: component.name,
  platforms: availableNativePlatforms(component),
  ...(component.supportedPlatforms ? { supportedPlatforms: component.supportedPlatforms } : {}),
  summary: component.summary,
  tier: component.tier
})

export const resolveComponent = (
  name: string,
  data: LumenData = loadLumenData()
): LumenComponentSnapshot | undefined => {
  const target = normalize(name)

  return (
    data.components.find(component => component.name === name) ??
    data.components.find(component => component.kebab === target) ??
    data.components.find(component => normalize(component.name) === target)
  )
}

export const resolveRecipe = (name: string, data: LumenData = loadLumenData()): LumenRecipeSnapshot | undefined => {
  const target = normalize(name)

  return data.recipes.find(recipe => normalize(recipe.name) === target)
}

export const resolveNativeComponent = (
  name: string,
  data: LumenData = loadLumenData()
): LumenNativeComponentSnapshot | undefined => {
  const target = normalize(name)

  return data.nativeComponents.find(
    component =>
      component.name === name ||
      normalize(component.name) === target ||
      normalize(component.id) === target ||
      Object.values(component.implementations).some(
        implementation => normalize(implementation.exportName) === target || normalize(implementation.symbol) === target
      )
  )
}

const frameworkBehaviorSearchText = (behavior: LumenFrameworkSnapshot['behavior']) => [
  behavior?.description ?? '',
  behavior?.hook ?? '',
  behavior?.mode ?? '',
  behavior?.setup ?? ''
]

const frameworkDetailsSearchText = (framework: LumenFrameworkSnapshot) => [
  framework.packageName,
  ...frameworkBehaviorSearchText(framework.behavior),
  framework.example,
  framework.propsExtends ?? '',
  framework.props.map(prop => `${prop.name} ${prop.type}`).join(' '),
  framework.attributes?.join(' ') ?? '',
  framework.tagName ?? ''
]

const frameworkSearchText = (component: LumenComponentSnapshot, framework?: LumenFramework) =>
  (framework ? [Reflect.get(component.frameworkDetails, framework)] : Object.values(component.frameworkDetails))
    .flatMap(frameworkDetailsSearchText)
    .join(' ')

const apiReferenceForFramework = (component: LumenComponentSnapshot, framework?: LumenFramework) =>
  component.apiReference.filter(row => !framework || !row.frameworks || row.frameworks.includes(framework))

const componentSearchText = (component: LumenComponentSnapshot, framework?: LumenFramework) =>
  [
    component.name,
    component.kebab,
    component.description,
    component.category,
    component.collections.join(' '),
    component.recipes.map(recipe => recipe.name).join(' '),
    component.keywords.join(' '),
    component.dependencies.join(' '),
    component.guidance?.when ?? '',
    component.guidance?.distinction ?? '',
    apiReferenceForFramework(component, framework)
      .map(row => `${row.attribute} ${row.values} ${row.description}`)
      .join(' '),
    frameworkSearchText(component, framework)
  ].join(' ')

// Dioxus discovery reads the shared catalog fields and the lumen-dioxus contract, not web contracts.
const dioxusComponentSearchText = (component: LumenComponentSnapshot) =>
  [
    component.name,
    component.kebab,
    component.description,
    component.category,
    component.collections.join(' '),
    component.keywords.join(' '),
    component.guidance?.when ?? '',
    component.guidance?.distinction ?? '',
    component.dioxus?.description ?? '',
    component.dioxus?.props.map(prop => `${prop.name} ${prop.type} ${prop.description}`).join(' ') ?? '',
    component.dioxus?.notes.join(' ') ?? ''
  ].join(' ')

const componentTargetSearchText = (component: LumenComponentSnapshot, framework?: LumenComponentFramework) =>
  framework === 'dioxus' ? dioxusComponentSearchText(component) : componentSearchText(component, framework)

const nativeImplementationSearchText = (implementation: LumenNativeImplementationSnapshot) =>
  [
    implementation.exportName,
    implementation.symbol,
    implementation.packageName,
    implementation.importStatement,
    implementation.api.map(row => `${row.name} ${row.values} ${row.description}`).join(' '),
    implementation.example
  ].join(' ')

const nativeComponentSearchText = (component: LumenNativeComponentSnapshot, platform?: LumenNativePlatform) =>
  [
    component.name,
    component.id,
    component.summary,
    component.category,
    component.contract,
    component.guidance,
    component.accessibility,
    component.tier,
    platform ?? '',
    ...(platform
      ? [component.implementations[platform]].filter(
          (implementation): implementation is LumenNativeImplementationSnapshot => Boolean(implementation)
        )
      : Object.values(component.implementations)
    ).map(nativeImplementationSearchText)
  ].join(' ')

const scoreCandidate = (terms: string[], searchableText: string, primaryName = '') => {
  const normalizedText = normalize(searchableText)

  const matchedTerms = terms.filter(term =>
    ((Object.hasOwn(searchTermAliases, term) ? searchTermAliases[term] : undefined) ?? [term]).some(candidate =>
      normalizedText.includes(candidate)
    )
  )

  if (matchedTerms.length === 0) return { matchedTerms, score: 0 }

  const normalizedQuery = terms.join('-')
  const normalizedName = normalize(primaryName)
  const coverage = matchedTerms.length / terms.length

  let score = matchedTerms.reduce(
    (total, term) =>
      total +
      (((Object.hasOwn(searchTermAliases, term) ? searchTermAliases[term] : undefined) ?? [term]).some(candidate =>
        normalizedName.includes(candidate)
      )
        ? 20
        : 5),
    0
  )

  score += Math.round(coverage * 80)

  score -= (terms.length - matchedTerms.length) * 3

  if (
    terms.some(term =>
      ((Object.hasOwn(searchTermAliases, term) ? searchTermAliases[term] : undefined) ?? [term]).includes(
        normalizedName
      )
    )
  )
    score += 150

  if (normalizedText.includes(normalizedQuery)) score += 100

  if (normalizedName === normalizedQuery) score += 500

  return { matchedTerms, score }
}

const appendSearchResult = (
  results: SearchResult[],
  candidate: Omit<SearchResult, 'matchedTerms' | 'score'>,
  terms: string[],
  searchableText: string,
  scoreAdjustment = 0
) => {
  const match = scoreCandidate(terms, searchableText, candidate.kind === 'rule' ? '' : candidate.name)

  if (match.score > 0) {
    results.push({
      ...candidate,
      ...match,
      score: Math.max(1, match.score + scoreAdjustment)
    })
  }
}

const appendNativeComponentSearchResults = (
  results: SearchResult[],
  terms: string[],
  data: LumenData,
  platform?: LumenNativePlatform
): void => {
  for (const component of data.nativeComponents) {
    if (platform && !component.implementations[platform]) continue

    appendSearchResult(
      results,
      {
        category: component.category,
        description: component.summary,
        kind: 'native-component',
        name: component.name,
        platforms: availableNativePlatforms(component)
      },
      terms,
      nativeComponentSearchText(component, platform)
    )
  }
}

const collectComponentSearchResults = (
  terms: string[],
  data: LumenData,
  framework?: LumenComponentFramework,
  platform?: LumenNativePlatform,
  kind?: SearchResult['kind']
): SearchResult[] => {
  const results: SearchResult[] = []
  const includeWebComponents = !platform && kind !== 'native-component'

  if (includeWebComponents) {
    for (const component of data.components) {
      if (framework && !hasComponentFramework(component, framework)) continue

      appendSearchResult(
        results,
        {
          category: component.category,
          description: component.description,
          frameworks: availableComponentFrameworks(component),
          kind: 'component',
          name: component.name
        },
        terms,
        componentTargetSearchText(component, framework)
      )
    }
  }

  if (!framework && (Boolean(platform) || kind === 'native-component')) {
    appendNativeComponentSearchResults(results, terms, data, platform)
  }

  return results
}

const spacingValue = (tokens: LumenData['tokens'], token: string): number => {
  const value = tokens.spacing[token]

  if (value === undefined) throw new Error(`Missing spacing dimension for ${token}.`)

  return value
}

const typeRoleSize = (style: LumenTypeRoleSnapshot): string =>
  `${style.fontSize}px${style.maxFontSize === undefined ? '' : ` growing to ${style.maxFontSize}px`}, line height ${style.lineHeight}${style.heading ? ', heading face' : ''}`

const collectReferenceSearchResults = (terms: string[], data: LumenData): SearchResult[] => {
  const results: SearchResult[] = []

  for (const recipe of data.recipes) {
    appendSearchResult(
      results,
      {
        category: recipe.categories.join(', '),
        description: recipe.description,
        kind: 'recipe',
        name: recipe.name
      },
      terms,
      `${recipe.name} ${recipe.description} ${recipe.categories.join(' ')} ${(recipe.components ?? []).join(' ')}`
    )
  }

  for (const token of data.tokens.semantic) {
    appendSearchResult(
      results,
      {
        description: 'Lumen semantic design token.',
        kind: 'token',
        name: token
      },
      terms,
      token
    )
  }

  for (const [role, token] of Object.entries(data.tokens.spacingRoles)) {
    const description = `Content flow spacing role ${role}: ${spacingValue(data.tokens, token)}px; CSS --ui-space-${role}.`

    appendSearchResult(
      results,
      { description, kind: 'token', name: role },
      terms,
      `${description} layout gap padding rhythm`
    )
  }

  for (const [role, style] of Object.entries(data.tokens.typeScale)) {
    const description = `Type role ${role}: ${typeRoleSize(style)}; CSS --ui-text-${role}, Typography variant="${role}". ${style.use}`

    appendSearchResult(
      results,
      { description, kind: 'token', name: role },
      terms,
      `${description} typography font size text style heading`
    )
  }

  for (const line of data.rules.split('\n').filter(rule => rule.trim())) {
    appendSearchResult(
      results,
      {
        description: line.trim(),
        kind: 'rule',
        name: line.trim()
      },
      terms,
      line
    )
  }

  return results
}

const collectSearchResults = (
  terms: string[],
  data: LumenData,
  framework?: LumenComponentFramework,
  platform?: LumenNativePlatform,
  kind?: SearchResult['kind']
): SearchResult[] => [
  ...collectComponentSearchResults(terms, data, framework, platform, kind),
  ...(platform ? [] : collectReferenceSearchResults(terms, data))
]

/** A component found for a requested name, and that name when it came from another library or spelling. */
interface FoundComponent {
  component: LumenComponentSnapshot
  requested?: string
}

const findComponent = (name: string, data: LumenData): FoundComponent | undefined => {
  const component = resolveComponent(name, data)

  if (component) return { component }

  const alias = resolveComponentAlias(name, data)

  return alias ? { component: alias, requested: name } : undefined
}

// An unknown name costs the agent another call, so its result names the closest components instead.
const maxNameSuggestions = 3

// Candidates for a name that could mean several components come first, then the best search matches.
const suggestComponentNames = (name: string, data: LumenData, framework?: LumenComponentFramework): string[] => {
  const candidates = ambiguousComponentCandidates(name).filter(candidate => {
    const component = resolveComponent(candidate, data)

    return component !== undefined && (!framework || hasComponentFramework(component, framework))
  })
  const matches = collectComponentSearchResults(meaningfulSearchTerms(name), data, framework, undefined, 'component')
    .filter(result => result.kind === 'component')
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .map(result => result.name)

  return [...new Set([...candidates, ...matches])].slice(0, maxNameSuggestions)
}

const unknownComponent = (name: string, data: LumenData, framework?: LumenComponentFramework) => {
  const suggestions = suggestComponentNames(name, data, framework)
  const closest = suggestions.length > 0 ? ` Closest Lumen components: ${suggestions.join(', ')}.` : ''

  return {
    message: `Unknown component "${echoed(name)}".${closest} Use lumen_list_components to see available names.`,
    suggestions
  }
}

// The full catalog listing stays within a context budget; lumen_get_components keeps full descriptions.
const compactDescriptionLength = 72
// A clause break this far in keeps a meaningful summary; earlier breaks fall back to a word break.
const minimumClauseLength = 40

const trimTrailingPunctuation = (text: string): string => {
  let end = text.length

  while (end > 0 && ',;:'.includes(text.charAt(end - 1))) end -= 1

  return text.slice(0, end)
}

/** The first sentence, cut at a clause or word break when it is still long. Linear scans only. */
const compactDescription = (description: string): string => {
  const sentenceEnd = description.indexOf('. ')
  const sentence = sentenceEnd > 0 ? description.slice(0, sentenceEnd + 1) : description

  if (sentence.length <= compactDescriptionLength) return sentence

  const head = sentence.slice(0, compactDescriptionLength)
  const clause = head.lastIndexOf(', ')
  const word = head.lastIndexOf(' ')
  let cut = compactDescriptionLength - 1

  if (clause >= minimumClauseLength) cut = clause
  else if (word > 0) cut = word

  return `${trimTrailingPunctuation(head.slice(0, cut).trimEnd())}…`
}

const componentListEntry = (component: LumenComponentSnapshot, compact = false): ComponentListEntry => {
  const frameworks = availableComponentFrameworks(component)

  return {
    description: compact ? compactDescription(component.description) : component.description,
    ...(frameworks.length < lumenComponentFrameworks.length ? { frameworks } : {}),
    name: component.name
  }
}

// Catalog order is kept within each category, and categories appear in the order they first occur.
const groupByCategory = <Item extends { category: string }, Entry>(
  items: readonly Item[],
  toEntry: (item: Item) => Entry
): [string, Entry[]][] => {
  const groups = new Map<string, Entry[]>()

  for (const item of items) {
    groups.set(item.category, [...(groups.get(item.category) ?? []), toEntry(item)])
  }

  return [...groups]
}

const listingText = (listing: ComponentListing): string => {
  if (listing.detail === 'names') {
    const sections = listing.categories.map(group => `## ${group.category}\n${group.names.join(', ')}`)

    return `${listing.count} component(s) by category. For one-line descriptions, pass a query or detail "descriptions". Read contracts with lumen_get_components.\n\n${sections.join('\n\n')}`
  }

  const sections = listing.categories.map(group =>
    [
      `## ${group.category}`,
      ...group.components.map(entry => {
        const frameworks = entry.frameworks ? ` (only ${entry.frameworks.join(', ')})` : ''

        return `- ${entry.name} — ${entry.description}${frameworks}`
      })
    ].join('\n')
  )

  return `${listing.count} component(s). Read contracts with lumen_get_components.\n\n${sections.join('\n\n')}`
}

export const listComponents = (
  args: {
    detail?: ComponentListDetail | undefined
    framework?: ComponentFrameworkFilter | undefined
    query?: string | undefined
    recipe?: string | undefined
  } = {},
  data: LumenData = loadLumenData()
): LumenToolResult<ComponentListing> => {
  const query = args.query?.trim()
  const detail = args.detail ?? (query || args.recipe ? 'descriptions' : 'names')
  const queryTerms = query ? meaningfulSearchTerms(query) : []
  const recipe = args.recipe ? resolveRecipe(args.recipe, data) : undefined

  const recipeName = recipe?.name ?? (args.recipe ? normalize(args.recipe) : undefined)

  const matches = data.components.filter(component => {
    if (args.framework && !hasComponentFramework(component, args.framework)) return false

    if (recipeName && !component.recipes.some(componentRecipe => normalize(componentRecipe.name) === recipeName))
      return false

    if (
      query &&
      scoreCandidate(queryTerms, componentTargetSearchText(component, args.framework), component.name).score === 0
    )
      return false

    return true
  })

  if (matches.length === 0) {
    return {
      data: { categories: [], count: 0, detail },
      text: 'No components matched the given filters.'
    }
  }

  // A query or recipe narrows the list, so those matches keep their full descriptions.
  const compact = !query && !recipeName
  const listing: ComponentListing =
    detail === 'names'
      ? {
          categories: groupByCategory(matches, component => component.name).map(([category, names]) => ({
            category,
            names
          })),
          count: matches.length,
          detail
        }
      : {
          categories: groupByCategory(matches, component => componentListEntry(component, compact)).map(
            ([category, components]) => ({
              category,
              components
            })
          ),
          count: matches.length,
          detail
        }

  return { data: listing, text: listingText(listing) }
}

/**
 * A part as lookups return it. Related catalog components listed as parts, such as DialogTitle for
 * Dialog, add their description and, outside a batch, their stylesheet import.
 */
type WebPart = LumenComponentPartSnapshot & { description?: string; styleImport?: string }

/**
 * A web framework contract as the tools return it: complete import statements, and the style import
 * that lumen_get_setup also gives instead of the full-catalog stylesheet.
 */
type WebFrameworkDetail = Omit<LumenFrameworkSnapshot, 'parts' | 'styleImport'> & {
  parts?: WebPart[]
  styleImport?: string
  styleNote?: string
  /** React only: the component's small generated declaration file in the installed package. */
  typesFile?: string
}

const frameworkWithoutSource = (framework: WebFrameworkDetail) => {
  const { source: _source, ...usage } = framework

  return usage
}

const getFrameworkDetail = (
  details: Record<LumenFramework, LumenFrameworkSnapshot>,
  framework: LumenFramework
): LumenFrameworkSnapshot => {
  if (framework === 'astro') return details.astro

  if (framework === 'elements') return details.elements

  return details.react
}

const getRecipeInstall = (install: Record<LumenFramework, string>, framework: LumenFramework): string => {
  if (framework === 'astro') return install.astro

  if (framework === 'elements') return install.elements

  return install.react
}

const frameworkStyles = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  selected: LumenFrameworkSnapshot,
  data: LumenData
): Pick<WebFrameworkDetail, 'styleImport' | 'styleNote'> => {
  const { styles } = data.setup.targets[framework]
  const stylesheet = data.setup.componentStylesheets[component.name]

  if (styles.mode === 'selective' && styles.foundation && stylesheet) {
    return {
      styleImport: `import '${selected.packageName}/${stylesheet}'`,
      styleNote: `Import '${styles.foundation}' once at the application entry.`
    }
  }

  if (styles.mode === 'automatic') {
    return { styleNote: styles.notes[0] ?? 'Components import their own styles automatically.' }
  }

  return { styleImport: selected.styleImport }
}

const componentStylesheetPrefix = 'styles/components/'

/**
 * lumen-react names each `dist/types/<name>.d.ts` file after the component's stylesheet, such as
 * `qr-code` for QRCode, so the path comes from the stylesheet rather than the catalog kebab.
 */
const reactTypesFile = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  selected: LumenFrameworkSnapshot,
  data: LumenData
): Pick<WebFrameworkDetail, 'typesFile'> => {
  const stylesheet = data.setup.componentStylesheets[component.name]

  if (
    framework !== 'react' ||
    !stylesheet?.startsWith(componentStylesheetPrefix) ||
    !stylesheet.endsWith('.css') ||
    stylesheet.length <= componentStylesheetPrefix.length + '.css'.length
  ) {
    return {}
  }

  const name = stylesheet.slice(componentStylesheetPrefix.length, -'.css'.length)

  return { typesFile: `node_modules/${selected.packageName}/dist/types/${name}.d.ts` }
}

const webFrameworkDetail = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  data: LumenData
): WebFrameworkDetail => {
  const selected = getFrameworkDetail(component.frameworkDetails, framework)
  const { styleImport: _styleImport, ...contract } = selected
  const imports = resolveImportStatements(selected.importStatement, selected.example)

  return {
    ...contract,
    importStatement: imports.length > 0 ? imports.join('\n') : selected.importStatement,
    ...frameworkStyles(component, framework, selected, data),
    ...reactTypesFile(component, framework, selected, data)
  }
}

const isUppercaseLetter = (char: string): boolean => char >= 'A' && char <= 'Z'

/** A part name such as DialogTitle for Dialog: the owner's name, then an uppercase letter. */
const isPartName = (name: string, owner: string): boolean =>
  name.length > owner.length && name.startsWith(owner) && isUppercaseLetter(name.charAt(owner.length))

/** Component tags an example renders, in order of first use. */
const exampleTagNames = (example: string): string[] => [
  ...new Set([...example.matchAll(/<([A-Z][A-Za-z0-9]*)/gu)].flatMap(match => (match[1] ? [match[1]] : [])))
]

/** Whether a name extends another catalog name, as DialogTitle extends Dialog. */
const isFamilyPart = (name: string, catalog: ReadonlySet<string>): boolean => {
  for (let index = 1; index < name.length; index += 1) {
    if (isUppercaseLetter(name.charAt(index)) && catalog.has(name.slice(0, index))) return true
  }

  return false
}

/**
 * Catalog components in the same category whose names extend this one, such as DialogHeader for
 * Dialog, then parts of another family that its example composes, such as DialogTitle in AlertDialog.
 */
const relatedComponents = (component: LumenComponentSnapshot, framework: LumenFramework, data: LumenData): string[] => {
  const catalog = new Map(data.components.map(candidate => [candidate.name, candidate]))
  const names = new Set(catalog.keys())

  const isNearby = (candidate: LumenComponentSnapshot | undefined): candidate is LumenComponentSnapshot =>
    candidate !== undefined &&
    candidate.name !== component.name &&
    candidate.category === component.category &&
    candidate.frameworks[framework]

  const extending = data.components
    .filter(candidate => isPartName(candidate.name, component.name) && isNearby(candidate))
    .map(candidate => candidate.name)

  const composed = exampleTagNames(getFrameworkDetail(component.frameworkDetails, framework).example).filter(
    name => isFamilyPart(name, names) && isNearby(catalog.get(name))
  )

  return [...new Set([...extending, ...composed])]
}

/**
 * Whether a related component is one of the owner's parts rather than a container of it: the owner's
 * React example renders it, as Dialog renders DialogTitle, or its own example renders it inside the
 * owner, as `<Stat><StatLabel>`. ButtonGroup, whose example wraps Buttons, stays a related name.
 */
const isComposedPart = (owner: LumenComponentSnapshot, candidate: LumenComponentSnapshot): boolean => {
  if (exampleTagNames(owner.frameworkDetails.react.example).includes(candidate.name)) return true

  const tags = exampleTagNames(candidate.frameworkDetails.react.example)
  const ownerIndex = tags.indexOf(owner.name)

  return ownerIndex !== -1 && ownerIndex < tags.indexOf(candidate.name)
}

/** A related React part with its description and props, its stylesheet, and the Lumen types it names. */
interface RelatedPart {
  part: WebPart
  styleImport?: string
  types?: Readonly<Record<string, string>>
}

/** The related components that are React parts of this one, as compact parts. */
const relatedReactParts = (
  component: LumenComponentSnapshot,
  related: readonly string[],
  data: LumenData
): RelatedPart[] =>
  related.flatMap(name => {
    const candidate = data.components.find(entry => entry.name === name)

    if (!candidate || !isComposedPart(component, candidate)) return []

    const react = candidate.frameworkDetails.react
    const { styleImport } = frameworkStyles(candidate, 'react', react, data)

    return [
      {
        part: { description: candidate.description, name, props: react.props, propsExtends: react.propsExtends },
        ...(styleImport ? { styleImport } : {}),
        ...(react.types ? { types: react.types } : {})
      }
    ]
  })

/**
 * The declarations of `types` that `known` lacks. A name `known` holds with another declaration
 * keeps both: the new one is listed as `Name (Owner)`.
 */
const newTypeEntries = (
  known: ReadonlyMap<string, string>,
  types: Readonly<Record<string, string>> | undefined,
  owner: string
): [string, string][] =>
  Object.entries(types ?? {}).flatMap(([name, text]): [string, string][] => {
    const current = known.get(name)

    if (current === undefined) return [[name, text]]

    if (current === text) return []

    const qualified = `${name} (${owner})`

    return known.get(qualified) === text ? [] : [[qualified, text]]
  })

/** React usage lists the related components that are its parts beside its own, and every type both name. */
const withRelatedParts = (framework: WebFrameworkDetail, parts: readonly RelatedPart[]): WebFrameworkDetail => {
  if (parts.length === 0) return framework

  const types = new Map(Object.entries(framework.types ?? {}))

  for (const { part, types: partTypes } of parts) {
    for (const [name, text] of newTypeEntries(types, partTypes, part.name)) types.set(name, text)
  }

  return {
    ...framework,
    parts: [
      ...(framework.parts ?? []),
      ...parts.map(({ part, styleImport }) => (styleImport ? { ...part, styleImport } : part))
    ],
    ...(types.size > 0 ? { types: Object.fromEntries(types) } : {})
  }
}

/** A type map as one TypeScript block; a name listed twice is labelled before its second declaration. */
const formatTypes = (types: Readonly<Record<string, string>> | undefined): string[] => {
  const entries = Object.entries(types ?? {})

  if (entries.length === 0) return []

  return [
    '',
    '## Types',
    '```ts',
    ...entries.flatMap(([name, text]) => (name.includes(' (') ? [`// ${name}`, text] : [text])),
    '```'
  ]
}

// Runtime markup hooks that Astro and Elements read from markup; React wires them through hooks and parts.
const isMarkupHook = (name: string): boolean =>
  name.startsWith('data-ui-') || name.startsWith('[') || name.startsWith('ui:')

const markupHookText = (name: string): string => (name.startsWith('[') && name.endsWith(']') ? name.slice(1, -1) : name)

// Every component lists these rows; React props and propsExtends already cover className and native attributes.
const sharedAttributeRows = new Set(['class, className', '...native attributes'])

const apiRowNames = (attribute: string): string[] =>
  attribute
    .split(',')
    .flatMap(part => part.split('/'))
    .map(name => name.trim())
    .filter(Boolean)

/** React usage drops shared rows and markup hooks its example does not use; tagged rows stay scoped by framework. */
const reactUsageApiReference = (rows: LumenComponentSnapshot['apiReference'], example: string) =>
  rows.filter(row => {
    if (row.frameworks) return true

    if (sharedAttributeRows.has(row.attribute)) return false

    const names = apiRowNames(row.attribute)

    return !names.every(isMarkupHook) || names.some(name => example.includes(markupHookText(name)))
  })

const scopedApiReference = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  detail: ComponentDetailLevel
): LumenComponentSnapshot['apiReference'] => {
  const rows = apiReferenceForFramework(component, framework)

  return framework === 'react' && detail === 'usage'
    ? reactUsageApiReference(rows, component.frameworkDetails.react.example)
    : rows
}

const componentDetail = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  detail: ComponentDetailLevel,
  selectedFramework: WebFrameworkDetail,
  related: readonly string[]
) => {
  const summary = componentSummary(component)

  if (detail === 'summary') {
    return {
      ...summary,
      dependencies: component.dependencies,
      framework: {
        available: selectedFramework.available,
        packageName: selectedFramework.packageName,
        tagName: selectedFramework.tagName
      },
      guidance: component.guidance
    }
  }

  // Registry files are Astro sources; other frameworks get them only at source detail.
  const usage = {
    ...summary,
    apiReference: component.apiReference,
    dependencies: component.dependencies,
    ...(framework === 'astro' || detail === 'source' ? { files: component.files } : {}),
    framework: frameworkWithoutSource(selectedFramework),
    guidance: component.guidance,
    keyboardInteractions: component.keyboardInteractions,
    ...(related.length > 0 ? { relatedComponents: [...related] } : {}),
    runtimeEvents: component.runtimeEvents
  }

  return detail === 'source' ? { ...usage, framework: selectedFramework } : usage
}

const formatProps = (framework: Pick<LumenFrameworkSnapshot, 'attributes' | 'props' | 'propsExtends'>): string => {
  if (framework.attributes && framework.attributes.length > 0) {
    return `Attributes:\n${framework.attributes.map(attribute => `- ${attribute}`).join('\n')}`
  }

  if (framework.props.length === 0) {
    return framework.propsExtends
      ? `Props extend ${framework.propsExtends}; no additional local props were detected.`
      : 'No typed props detected.'
  }

  const lines = framework.props.map(prop => `- ${prop.name}${prop.optional ? '?' : ''}: ${prop.type}`)

  const header = framework.propsExtends ? `Props (extends ${framework.propsExtends}):` : 'Props:'

  return `${header}\n${lines.join('\n')}`
}

const formatParts = (framework: { parts?: readonly WebPart[] | undefined }): string[] =>
  (framework.parts ?? []).flatMap(part => [
    '',
    `### ${part.name}`,
    ...(part.description ? [part.description] : []),
    ...(part.styleImport ? [`Styles: ${part.styleImport}`] : []),
    formatProps({ props: part.props, propsExtends: part.propsExtends })
  ])

/** Types are listed with the contract, so the declaration file is only a fallback. */
const typesFileLine = (typesFile: string | undefined): string =>
  typesFile ? `Types: ${typesFile} (read only if a type is missing here)` : ''

const buildSummarySections = (
  component: LumenComponentSnapshot,
  frameworkName: LumenFramework,
  framework: WebFrameworkDetail
) =>
  [
    `# ${component.name}`,
    component.description,
    `Category: ${component.category}`,
    `Framework: ${frameworkName}`,
    `Package: ${framework.packageName}`,
    `Import: ${framework.importStatement}`,
    `Styles: ${[framework.styleImport, framework.styleNote].filter(Boolean).join(' ')}`,
    typesFileLine(framework.typesFile),
    framework.tagName ? `Custom element: <${framework.tagName}>` : '',
    component.recipes.length > 0
      ? `Recipes: ${component.recipes.map(recipe => recipe.name).join(', ')}`
      : 'Recipes: none'
  ].filter(Boolean)

interface BehaviorTextRow {
  defaultValue?: string | undefined
  description: string
  name: string
  type: string
}

/** One hook option or controller line; a default other than `-` follows the type. */
const behaviorRowLine = (row: BehaviorTextRow): string =>
  `- ${row.name}: ${row.type}${row.defaultValue && row.defaultValue !== '-' ? ` = ${row.defaultValue}` : ''} — ${row.description}`

/** A framework behavior or batch hook, as far as its text needs. */
interface BehaviorText {
  controller?: readonly BehaviorTextRow[]
  description?: string
  hook?: string
  options?: readonly BehaviorTextRow[]
  setup: string
}

const behaviorDetailLines = (behavior: BehaviorText): string[] => [
  behavior.setup,
  ...(behavior.hook ? [`Hook: ${behavior.hook}`] : []),
  ...(behavior.description ? [behavior.description] : []),
  ...(behavior.options && behavior.options.length > 0
    ? ['', 'Hook options:', ...behavior.options.map(behaviorRowLine)]
    : []),
  ...(behavior.controller && behavior.controller.length > 0
    ? ['', 'Controller values:', ...behavior.controller.map(behaviorRowLine)]
    : [])
]

const appendBehaviorSections = (sections: string[], behavior: BehaviorText | undefined) => {
  if (!behavior) return

  sections.push('', '## Framework behavior', ...behaviorDetailLines(behavior))
}

const appendGuidanceSections = (
  sections: string[],
  component: Pick<LumenComponentSnapshot, 'apiReference' | 'guidance' | 'keyboardInteractions' | 'runtimeEvents'>
) => {
  if (component.guidance) {
    sections.push('', '## Guidance', component.guidance.when)

    if (component.guidance.distinction) sections.push(component.guidance.distinction)
  }

  if (component.keyboardInteractions.length > 0) {
    sections.push('', '## Keyboard interactions')

    sections.push(...component.keyboardInteractions.map(interaction => `- ${interaction.key}: ${interaction.action}`))
  }

  if (component.apiReference.length > 0) {
    sections.push('', '## API reference')

    sections.push(...component.apiReference.map(row => `- \`${row.attribute}\` ${row.values} — ${row.description}`))
  }

  if (component.runtimeEvents.length > 0) {
    sections.push('', '## Runtime events')

    sections.push(...component.runtimeEvents.map(event => `- ${event.name}: ${event.when}`))
  }
}

const formatComponentUsage = (
  component: LumenComponentSnapshot,
  frameworkName: LumenFramework,
  framework: WebFrameworkDetail,
  detail: ComponentDetailLevel,
  related: readonly string[]
) => {
  const sections = buildSummarySections(component, frameworkName, framework)

  if (detail === 'summary') return sections.join('\n')

  if (related.length > 0) sections.push(`Related components: ${related.join(', ')}`)

  sections.push('', formatProps(framework))

  if (framework.parts && framework.parts.length > 0) sections.push('', '## Parts', ...formatParts(framework))

  sections.push(
    '',
    '## Example',
    `\`\`\`${framework.language}`,
    framework.example,
    '```',
    ...formatTypes(framework.types)
  )

  appendBehaviorSections(sections, framework.behavior)

  appendGuidanceSections(sections, component)

  if (detail === 'source') {
    sections.push(
      '',
      `## ${frameworkName} reference source`,
      `\`\`\`${framework.language}`,
      framework.source.trimEnd(),
      '```'
    )
  }

  return sections.join('\n')
}

// Dioxus component contracts (lumen-dioxus). Notes shared by a reference file are stored once per
// group in `data.dioxus` and joined here.
const dioxusGroup = (data: LumenData, name: string): LumenDioxusGroup | undefined =>
  data.dioxus?.groups.find(group => group.name === name)

const dioxusFrameworkUsage = (contract: LumenDioxusSnapshot, data: LumenData) => {
  const { group: groupName, sourceFile: _sourceFile, sourceUrl: _sourceUrl, ...usage } = contract
  const group = dioxusGroup(data, groupName)

  return group ? { ...usage, group } : usage
}

const dioxusComponentDetail = (
  component: LumenComponentSnapshot,
  contract: LumenDioxusSnapshot,
  detail: ComponentDetailLevel,
  data: LumenData
) => {
  const summary = componentSummary(component)

  if (detail === 'summary') {
    return {
      ...summary,
      framework: { available: contract.available, crate: contract.crate, docsUrl: contract.docsUrl },
      guidance: component.guidance
    }
  }

  const usage = {
    ...summary,
    framework: dioxusFrameworkUsage(contract, data),
    guidance: component.guidance,
    keyboardInteractions: component.keyboardInteractions
  }

  if (detail !== 'source') return usage

  return {
    ...usage,
    framework: {
      ...usage.framework,
      ...(contract.sourceFile === undefined ? {} : { sourceFile: contract.sourceFile }),
      ...(contract.sourceUrl === undefined ? {} : { sourceUrl: contract.sourceUrl })
    }
  }
}

const codeSpan = (value: string): string => (value.includes('`') ? value : `\`${value}\``)

const formatDioxusProp = (prop: LumenDioxusProp): string =>
  [
    `- ${codeSpan(prop.name)}`,
    prop.type ? `: ${codeSpan(prop.type)}` : '',
    prop.default ? ` (default: ${prop.default})` : '',
    prop.description ? ` — ${prop.description}` : ''
  ].join('')

// Notes are Markdown blocks: one-line notes become bullets; tables and code keep their own lines.
const formatDioxusNotes = (notes: readonly string[]): string[] =>
  notes.flatMap(note => (note.includes('\n') ? ['', note, ''] : [`- ${note}`]))

const dioxusHeaderSections = (
  component: LumenComponentSnapshot,
  contract: LumenDioxusSnapshot,
  data: LumenData
): string[] => {
  const version = data.dioxus?.version ?? data.meta.packageVersions[contract.crate]
  const features = data.dioxus?.features ?? []

  return [
    `# ${component.name}`,
    component.description,
    `Category: ${component.category}`,
    'Framework: dioxus',
    `Crate: ${contract.crate}${version ? ` ${version}` : ''}`,
    `Install: ${contract.install}`,
    features.length > 0
      ? `Crate features: ${features.map(feature => `${feature.name}${feature.default ? ' (default)' : ''}`).join(', ')}`
      : '',
    `Import: ${contract.importStatement}`,
    `Setup: ${contract.setup}`,
    `Reference: ${contract.docsUrl}`
  ].filter(Boolean)
}

const appendDioxusGuidanceSections = (
  sections: string[],
  component: Pick<LumenComponentSnapshot, 'guidance' | 'keyboardInteractions'>
) => {
  if (component.guidance) {
    sections.push('', '## Guidance', component.guidance.when)

    if (component.guidance.distinction) sections.push(component.guidance.distinction)
  }

  if (component.keyboardInteractions.length > 0) {
    sections.push(
      '',
      '## Keyboard interactions',
      ...component.keyboardInteractions.map(interaction => `- ${interaction.key}: ${interaction.action}`)
    )
  }
}

const formatDioxusComponent = (
  component: LumenComponentSnapshot,
  contract: LumenDioxusSnapshot,
  detail: ComponentDetailLevel,
  data: LumenData
): string => {
  const sections = dioxusHeaderSections(component, contract, data)

  if (detail === 'summary') return sections.join('\n')

  sections.push(
    '',
    contract.description,
    '',
    contract.props.length > 0
      ? ['Props:', ...contract.props.map(formatDioxusProp)].join('\n')
      : 'Props: none listed in the reference section.',
    '',
    '## Example',
    '```rust',
    contract.example,
    '```'
  )

  if (contract.notes.length > 0) sections.push('', '## Notes', ...formatDioxusNotes(contract.notes))

  if (contract.rendererNotes.length > 0) {
    sections.push('', '## Renderer notes', ...formatDioxusNotes(contract.rendererNotes))
  }

  const group = dioxusGroup(data, contract.group)

  if (group && group.notes.length > 0) {
    sections.push(
      '',
      `## Shared notes (${group.title})`,
      ...formatDioxusNotes(group.notes),
      '',
      `Group reference: ${group.docsUrl}`
    )
  }

  appendDioxusGuidanceSections(sections, component)

  if (detail === 'source') {
    sections.push(
      '',
      '## Rust source',
      contract.sourceFile
        ? `\`${contract.sourceFile}\`${contract.sourceUrl ? ` (${contract.sourceUrl})` : ''}`
        : 'The declaring file was not found in the crate sources; see the reference.'
    )
  }

  return sections.join('\n')
}

const getDioxusComponent = (component: LumenComponentSnapshot, detail: ComponentDetailLevel, data: LumenData) => {
  const contract = component.dioxus

  if (!contract?.available) {
    const message = `${component.name} is not available for dioxus.`

    return { data: { found: false, message }, isError: true, text: message }
  }

  return {
    data: { component: dioxusComponentDetail(component, contract, detail, data), found: true },
    text: formatDioxusComponent(component, contract, detail, data)
  }
}

type ComponentLookup = LumenToolResult<{
  component?: ReturnType<typeof componentDetail> | ReturnType<typeof dioxusComponentDetail>
  found: boolean
  message?: string
  /** The name asked for when it was another library's name or spelling, such as Modal for Dialog. */
  requested?: string
  /** The closest component names for an unknown name. */
  suggestions?: string[]
}>

interface ComponentLookupArgs {
  detail?: ComponentDetailLevel | undefined
  framework?: ComponentFrameworkFilter | undefined
  includeSource?: boolean | undefined
  name: string
}

const getFoundComponent = (
  component: LumenComponentSnapshot,
  args: ComponentLookupArgs,
  data: LumenData
): ComponentLookup => {
  const framework = args.framework ?? 'astro'
  const detail = args.detail ?? (args.includeSource ? 'source' : 'usage')

  if (framework === 'dioxus') return getDioxusComponent(component, detail, data)

  const selectedFramework = getFrameworkDetail(component.frameworkDetails, framework)

  if (!selectedFramework.available) {
    const message = `${component.name} is not available for ${framework}.`

    return {
      data: { found: false, message },
      isError: true,
      text: message
    }
  }

  const scopedComponent = {
    ...component,
    apiReference: scopedApiReference(component, framework, detail)
  }

  const related = detail === 'summary' ? [] : relatedComponents(component, framework, data)

  const frameworkDetail =
    framework === 'react' && detail !== 'summary'
      ? withRelatedParts(webFrameworkDetail(component, framework, data), relatedReactParts(component, related, data))
      : webFrameworkDetail(component, framework, data)

  return {
    data: {
      component: componentDetail(scopedComponent, framework, detail, frameworkDetail, related),
      found: true
    },
    text: formatComponentUsage(scopedComponent, framework, frameworkDetail, detail, related)
  }
}

export const getComponent = (args: ComponentLookupArgs, data: LumenData = loadLumenData()): ComponentLookup => {
  const found = findComponent(args.name, data)

  if (!found) {
    const { message, suggestions } = unknownComponent(args.name, data, args.framework)

    return {
      data: { found: false, message, ...(suggestions.length > 0 ? { suggestions } : {}) },
      isError: true,
      text: message
    }
  }

  const result = getFoundComponent(found.component, args, data)

  if (!(found.requested && result.data.found)) return result

  return {
    ...result,
    data: { ...result.data, requested: found.requested },
    text: `"${found.requested}" is Lumen's ${found.component.name}.\n\n${result.text}`
  }
}

/** Most names one lumen_get_components call reads. */
export const maxBatchComponents = 30

/**
 * Most names one lumen_get_components request may carry. A screen often needs a few more than
 * `maxBatchComponents`; rejecting the request costs the agent a retry, so names past the first
 * `maxBatchComponents` come back in `deferred` instead.
 */
export const maxRequestedComponents = 60

export type BatchDetailLevel = Exclude<ComponentDetailLevel, 'source'>

/** A recipe that already composes several of the requested components for the selected framework. */
export interface BatchRecipeSuggestion {
  description: string
  install: string
  matches: string[]
  name: string
}

/**
 * Most characters of component entries, icons, hooks, related parts and types one lumen_get_components
 * result carries: web entries count the text the model reads, Dioxus entries their JSON. MCP clients
 * cap a tool result (Claude Code at 25,000 tokens by default); components past the budget are named
 * in `deferred` for a second call instead of overflowing the result.
 */
export const maxBatchCharacters = 40_000

/**
 * Ordinary web batches count the text instead, which carries about twice as many
 * contracts per character as JSON. A deferred name costs the agent another request that sends its
 * whole context again, so a screen's worth of contracts (about 30) fits in one result, still well under
 * the 25,000-token cap. Structured results keep `maxBatchCharacters` of JSON. Combined setup and
 * usage requests use that smaller budget for concise text.
 */
export const maxWebBatchCharacters = 60_000

type ApiReferenceRow = LumenComponentSnapshot['apiReference'][number]
type FrameworkBehavior = NonNullable<LumenFrameworkSnapshot['behavior']>
type BehaviorRow = NonNullable<FrameworkBehavior['options']>[number]

/** A hook option or controller value; the "-" placeholder default is left out. */
export interface BatchBehaviorRow {
  defaultValue?: string
  description: string
  name: string
  type: string
}

/** A prop with the default, description and literal values its API reference row gives. */
export interface BatchProp extends LumenPropSnapshot {
  defaultValue?: string
  description?: string
  /** The allowed values, when the row spells out what `type` names, such as BadgeVariant. */
  values?: string
}

/** A hook listed once however many requested components use it, such as useDialog for Dialog and Drawer. */
export interface BatchHook {
  controller?: BatchBehaviorRow[]
  description?: string
  options?: BatchBehaviorRow[]
  setup: string
}

/**
 * A web component in a batch, with only what writing it for the selected framework needs. Imports,
 * styles, hooks and attribute rows that several components share are listed once in the result.
 */
export interface BatchWebComponent {
  apiReference?: ApiReferenceRow[]
  attributes?: string[]
  behavior?: BatchHook & Pick<FrameworkBehavior, 'mode' | 'runtimeBypass'>
  description: string
  example?: string
  guidance: LumenComponentSnapshot['guidance']
  /** Key into the result's `hooks`. */
  hook?: string
  keyboardInteractions?: LumenComponentSnapshot['keyboardInteractions']
  name: string
  parts?: NonNullable<LumenFrameworkSnapshot['parts']>
  props?: BatchProp[]
  propsExtends?: string
  registration?: string
  relatedComponents?: string[]
  runtimeEvents?: LumenComponentSnapshot['runtimeEvents']
  /** Attributes whose rows are in the result's `sharedApiReference`. */
  sharedAttributes?: string[]
  tagName?: string
  typesFile?: string
}

/** A lumen-dioxus component in a batch; the crate setup and reference group notes are listed once. */
export interface BatchDioxusComponent {
  description: string
  docsUrl: string
  example?: string
  /** Name of the reference group whose notes are in the result's `groups`. */
  group?: string
  guidance: LumenComponentSnapshot['guidance']
  keyboardInteractions?: LumenComponentSnapshot['keyboardInteractions']
  name: string
  notes?: string[]
  props?: LumenDioxusProp[]
  rendererNotes?: string[]
  /** Only when it differs from the result's `setup`. */
  setup?: string
}

export type BatchComponent = BatchDioxusComponent | BatchWebComponent

const batchLanguages: Record<ComponentFrameworkFilter, string> = {
  astro: 'astro',
  dioxus: 'rust',
  elements: 'html',
  react: 'tsx'
}

const compactBehaviorRows = (rows: readonly BehaviorRow[] | undefined): BatchBehaviorRow[] | undefined =>
  rows && rows.length > 0
    ? rows.map(({ defaultValue, description, ...row }) => ({
        ...row,
        ...(defaultValue === '-' ? {} : { defaultValue }),
        description: briefText(description)
      }))
    : undefined

const batchHook = (behavior: FrameworkBehavior): BatchHook => {
  const controller = compactBehaviorRows(behavior.controller)
  const options = compactBehaviorRows(behavior.options)

  return {
    ...(controller ? { controller } : {}),
    ...(behavior.description ? { description: briefText(behavior.description) } : {}),
    ...(options ? { options } : {}),
    setup: behavior.setup
  }
}

/**
 * Folds each API reference row that names exactly one prop into that prop, so a prop is described
 * once with its type, allowed values, default and description. Other rows stay as attribute rows.
 */
const foldApiRowsIntoProps = (
  props: readonly LumenPropSnapshot[],
  rows: readonly ApiReferenceRow[]
): { apiReference: ApiReferenceRow[]; props: BatchProp[] } => {
  const propNames = new Set(props.map(prop => prop.name))
  const folded = new Map<string, ApiReferenceRow>()

  for (const row of rows) {
    if (propNames.has(row.attribute) && !folded.has(row.attribute)) folded.set(row.attribute, row)
  }

  return {
    apiReference: rows.filter(row => folded.get(row.attribute) !== row),
    props: props.map(prop => {
      const row = folded.get(prop.name)

      if (!row) return prop

      return {
        ...prop,
        ...(row.defaultValue === '-' ? {} : { defaultValue: row.defaultValue }),
        description: briefText(row.description),
        ...(row.values === prop.type ? {} : { values: row.values })
      }
    })
  }
}

const batchWebComponent = (
  component: LumenComponentSnapshot,
  framework: LumenFramework,
  detail: BatchDetailLevel,
  data: LumenData
): { entry: BatchWebComponent; hook?: { name: string; value: BatchHook } } => {
  const selected = webFrameworkDetail(component, framework, data)

  // Keep the usage instructions, including labeling and focus guidance. Comparisons with
  // other components can be as brief as the prop and hook descriptions in a batch.
  const { guidance } = component
  const base: BatchWebComponent = {
    description: component.description,
    guidance: guidance?.distinction ? { ...guidance, distinction: briefText(guidance.distinction) } : guidance,
    name: component.name,
    ...(selected.tagName ? { tagName: selected.tagName } : {}),
    ...(selected.typesFile ? { typesFile: selected.typesFile } : {})
  }

  if (detail === 'summary') return { entry: base }

  const { behavior } = selected
  const hookName = behavior?.mode === 'hook' ? behavior.hook : undefined
  const { apiReference, props } = foldApiRowsIntoProps(selected.props, scopedApiReference(component, framework, detail))
  const related = relatedComponents(component, framework, data)

  const entry: BatchWebComponent = {
    ...base,
    ...(apiReference.length > 0 ? { apiReference } : {}),
    ...(selected.attributes && selected.attributes.length > 0 ? { attributes: selected.attributes } : {}),
    ...(behavior && !hookName
      ? {
          behavior: {
            mode: behavior.mode,
            ...(behavior.runtimeBypass ? { runtimeBypass: behavior.runtimeBypass } : {}),
            ...batchHook(behavior)
          }
        }
      : {}),
    ...(selected.example ? { example: selected.example } : {}),
    ...(hookName ? { hook: hookName } : {}),
    ...(component.keyboardInteractions.length > 0 ? { keyboardInteractions: component.keyboardInteractions } : {}),
    ...(selected.parts && selected.parts.length > 0 ? { parts: selected.parts } : {}),
    ...(props.length > 0 ? { props } : {}),
    ...(selected.propsExtends ? { propsExtends: selected.propsExtends } : {}),
    ...(selected.registration ? { registration: selected.registration } : {}),
    ...(related.length > 0 ? { relatedComponents: related } : {}),
    ...(component.runtimeEvents.length > 0 ? { runtimeEvents: component.runtimeEvents } : {})
  }

  return behavior && hookName ? { entry, hook: { name: hookName, value: batchHook(behavior) } } : { entry }
}

const batchDioxusComponent = (
  component: LumenComponentSnapshot,
  contract: LumenDioxusSnapshot,
  detail: BatchDetailLevel,
  data: LumenData
): { entry: BatchDioxusComponent; group?: LumenDioxusGroup } => {
  const base: BatchDioxusComponent = {
    description: component.description,
    docsUrl: contract.docsUrl,
    guidance: component.guidance,
    name: component.name
  }

  if (detail === 'summary') return { entry: base }

  const group = dioxusGroup(data, contract.group)
  const sharedGroup = group && group.notes.length > 0 ? group : undefined

  const entry: BatchDioxusComponent = {
    ...base,
    ...(contract.description ? { description: contract.description } : {}),
    example: contract.example,
    ...(sharedGroup ? { group: sharedGroup.name } : {}),
    ...(component.keyboardInteractions.length > 0 ? { keyboardInteractions: component.keyboardInteractions } : {}),
    ...(contract.notes.length > 0 ? { notes: contract.notes } : {}),
    ...(contract.props.length > 0 ? { props: contract.props } : {}),
    ...(contract.rendererNotes.length > 0 ? { rendererNotes: contract.rendererNotes } : {}),
    setup: contract.setup
  }

  return sharedGroup ? { entry, group: sharedGroup } : { entry }
}

/**
 * Whether two or more batch entries repeat a row word for word, such as a web `glass` attribute or a
 * native `isDisabled` parameter, and no entry words that name differently. Shared rows move to one
 * list in the result; a name whose rows differ between entries stays with each entry.
 */
const sharedRowPredicate = <Row>(
  rowLists: readonly (readonly Row[])[],
  rowName: (row: Row) => string
): ((row: Row) => boolean) => {
  const counts = new Map<string, number>()
  const variants = new Map<string, Set<string>>()

  for (const rows of rowLists) {
    for (const row of rows) {
      const key = JSON.stringify(row)
      const name = rowName(row)

      counts.set(key, (counts.get(key) ?? 0) + 1)
      variants.set(name, (variants.get(name) ?? new Set<string>()).add(key))
    }
  }

  return row => (counts.get(JSON.stringify(row)) ?? 0) > 1 && variants.get(rowName(row))?.size === 1
}

/** Attribute rows that several components repeat word for word move to the result's sharedApiReference. */
const hoistSharedAttributes = (
  entries: readonly BatchWebComponent[]
): { components: BatchWebComponent[]; sharedApiReference: ApiReferenceRow[] } => {
  const isShared = sharedRowPredicate(
    entries.map(entry => entry.apiReference ?? []),
    row => row.attribute
  )

  const shared = new Map<string, ApiReferenceRow>()

  const components = entries.map(entry => {
    const rows = entry.apiReference ?? []
    const common = rows.filter(isShared)

    if (common.length === 0) return entry

    for (const row of common) shared.set(row.attribute, row)

    const { apiReference: _rows, ...rest } = entry
    const own = rows.filter(row => !isShared(row))

    return {
      ...rest,
      ...(own.length > 0 ? { apiReference: own } : {}),
      sharedAttributes: common.map(row => row.attribute)
    }
  })

  return { components, sharedApiReference: [...shared.values()] }
}

const maxRecipeSuggestions = 5

const batchImports = (component: LumenComponentSnapshot, framework: ComponentFrameworkFilter, data: LumenData) => {
  if (framework === 'dioxus') {
    return { imports: component.dioxus?.importStatement ? [component.dioxus.importStatement] : [] }
  }

  const detail = webFrameworkDetail(component, framework, data)

  return {
    imports: detail.importStatement.split('\n'),
    packageName: detail.packageName,
    ...(detail.behavior?.hook ? { hook: detail.behavior.hook } : {}),
    ...(detail.styleImport === undefined ? {} : { styleImport: detail.styleImport })
  }
}

/** A part such as DialogContent, or the component itself: the name, then nothing or an uppercase letter. */
const extendsComponentName = (name: string, component: string): boolean =>
  name.startsWith(component) && (name.length === component.length || isUppercaseLetter(name.charAt(component.length)))

/**
 * Examples also import nearby components, such as Button inside a Dialog example. From Lumen's own
 * packages keep only the requested components, their parts, `use<Component>` hooks and declared hooks.
 */
const batchNameFilter =
  (components: ReadonlySet<string>, hooks: ReadonlySet<string>, packages: ReadonlySet<string>) =>
  (module: string, name: string): boolean => {
    if (![...packages].some(packageName => module === packageName || module.startsWith(`${packageName}/`))) return true

    // Registration is shared by all custom elements, regardless of the requested tag names.
    if (module === '@santi020k/lumen-elements/define' && name === 'defineLumenElements') return true
    if (hooks.has(name)) return true

    const bare = name.startsWith('use') ? name.slice('use'.length) : name

    return [...components].some(component => extendsComponentName(bare, component))
  }

const batchStyles = (framework: ComponentFrameworkFilter, styleImports: readonly string[], data: LumenData) => {
  if (framework === 'dioxus') return { styles: [] }

  const { styles } = data.setup.targets[framework]
  const unique = [...new Set(styleImports)]

  if (styles.mode === 'selective' && styles.foundation) return { styles: [`import '${styles.foundation}'`, ...unique] }

  if (styles.mode === 'automatic')
    return { styleNote: styles.notes[0] ?? 'Components import their own styles.', styles: unique }

  return { styles: unique }
}

const suggestRecipes = (
  names: ReadonlySet<string>,
  framework: ComponentFrameworkFilter,
  data: LumenData
): BatchRecipeSuggestion[] => {
  if (framework === 'dioxus' || names.size < 2) return []

  return data.recipes
    .filter(recipe => recipe.frameworks?.includes(framework))
    .map(recipe => ({ matches: (recipe.components ?? []).filter(name => names.has(name)), recipe }))
    .filter(({ matches }) => matches.length >= 2)
    .sort((a, b) => b.matches.length - a.matches.length || a.recipe.name.localeCompare(b.recipe.name))
    .slice(0, maxRecipeSuggestions)
    .map(({ matches, recipe }) => ({
      description: recipe.description,
      install: `pnpm exec ${recipe.install[framework]}`,
      matches,
      name: recipe.name
    }))
}

/** The parts of a batch result that come before its components. */
interface BatchSummary {
  deferred: string[]
  groups?: LumenDioxusGroup[]
  hooks?: Record<string, BatchHook>
  icons?: BatchIcon[]
  imports: string[]
  missing: { message: string; name: string; suggestions?: string[] }[]
  optionalIconImports?: string[]
  /** React: related catalog parts of a listed component that were not requested, such as DialogTitle. */
  parts?: WebPart[]
  recipes: BatchRecipeSuggestion[]
  /** Names resolved from another library's name or spelling, such as Modal to Dialog. */
  resolved?: { name: string; requested: string }[]
  setup?: string
  sharedApiReference?: ApiReferenceRow[]
  styleNote?: string
  styles: string[]
  /** The task recipe the call asked for, resolved for its framework. */
  task?: BatchTask
  /** React: each Lumen type the listed components, the parts their examples render and hooks name, once. */
  types?: Record<string, string>
}

/**
 * What a React entry adds to a batch: its related parts, their stylesheets, and the types the batch
 * does not list yet. Only parts the entry's example renders add their types; a part found because
 * its own example nests it in the entry, such as DialogForm for Dialog, lists just its signature,
 * and lumen_get_component has its types.
 */
interface BatchReactAdditions {
  parts: WebPart[]
  styleImports: string[]
  types: [string, string][]
}

const batchReactAdditions = (
  component: LumenComponentSnapshot,
  requested: ReadonlySet<string>,
  listed: { parts: ReadonlyMap<string, WebPart>; types: ReadonlyMap<string, string> },
  data: LumenData
): BatchReactAdditions => {
  const related = relatedReactParts(component, relatedComponents(component, 'react', data), data).filter(
    ({ part }) => !requested.has(part.name)
  )

  const known = new Map(listed.types)
  const types: [string, string][] = []

  const add = (entries: Readonly<Record<string, string>> | undefined, owner: string) => {
    for (const entry of newTypeEntries(known, entries, owner)) {
      known.set(...entry)
      types.push(entry)
    }
  }

  add(component.frameworkDetails.react.types, component.name)

  const rendered = new Set(exampleTagNames(component.frameworkDetails.react.example))

  for (const { part, types: partTypes } of related) {
    if (rendered.has(part.name)) add(partTypes, part.name)
  }

  // An earlier entry may have listed the part without rendering it. Only deduplicate after collecting its types.
  const fresh = related.filter(({ part }) => !listed.parts.has(part.name))

  return {
    parts: fresh.map(({ part }) => part),
    styleImports: fresh.flatMap(({ styleImport }) => styleImport ?? []),
    types
  }
}

/** Longest description a batch line keeps; contracts for one component keep the full text. */
const maxBatchDescription = 120

/**
 * The first sentence of a description, cut at a word near `max` characters. A linear scan: the
 * text comes from the catalog, but nothing here may backtrack on long input.
 */
export const briefText = (text: string, max = maxBatchDescription): string => {
  const trimmed = text.trim()
  let end = trimmed.length

  for (let index = 0; index < trimmed.length - 1; index++) {
    const char = trimmed.charAt(index)

    if ((char === '.' || char === '!' || char === '?') && trimmed.charAt(index + 1) === ' ') {
      end = index + 1

      break
    }
  }

  const sentence = trimmed.slice(0, end)

  if (sentence.length <= max) return sentence

  const space = sentence.lastIndexOf(' ', max - 1)

  return `${sentence.slice(0, space > max / 2 ? space : max - 1)}…`
}

// A named type such as LumenGlassProp says something its literal values don't; a literal union adds nothing.
const isNamedType = (type: string): boolean => {
  for (const char of type) {
    if (char === '|' || char === "'" || char === '"' || char === ' ') return false
  }

  return type.length > 0
}

const formatBatchProp = (prop: BatchProp, concise: boolean): string =>
  [
    `- ${prop.name}${prop.optional ? '?' : ''}: ${prop.values ?? prop.type}`,
    prop.values && isNamedType(prop.type) ? ` (${prop.type})` : '',
    prop.defaultValue ? ` = ${prop.defaultValue}` : '',
    prop.description && !concise ? ` — ${prop.description}` : ''
  ].join('')

const formatBatchAttribute = (row: ApiReferenceRow, concise: boolean): string => {
  const description = concise ? '' : briefText(row.description)
  const fallback = concise && row.defaultValue !== '-' ? ` = ${row.defaultValue}` : ''

  return `- \`${row.attribute}\` ${row.values}${fallback}${description ? ` — ${description}` : ''}`
}

const formatBatchProps = (entry: BatchWebComponent, concise: boolean): string => {
  if (entry.attributes) return formatProps({ attributes: entry.attributes, props: [], propsExtends: null })

  const props = entry.props ?? []

  if (props.length === 0) {
    return entry.propsExtends ? `Props: those of ${entry.propsExtends}` : 'Props: none of its own'
  }

  const header = entry.propsExtends ? `Props (also ${entry.propsExtends}):` : 'Props:'

  return [header, ...props.map(prop => formatBatchProp(prop, concise))].join('\n')
}

/** One line per part: its props inline, its stylesheet already in the merged imports. */
const formatBatchParts = (parts: readonly WebPart[], concise: boolean): string[] =>
  parts.map(part => {
    const props = part.props.map(prop => `${prop.name}${prop.optional ? '?' : ''}: ${prop.type}`)
    const extended = part.propsExtends ? [`…${part.propsExtends}`] : []
    const signature = [...props, ...extended].join('; ')

    const description = part.description && !concise ? ` — ${briefText(part.description)}` : ''

    return `- ${part.name}${description}${signature ? ` { ${signature} }` : ''}`
  })

/** The keys of a row such as "Enter, Space on the trigger": the text before " on ", split at commas. */
const rowKeys = (key: string): string[] => {
  const target = key.indexOf(' on ')

  return (target === -1 ? key : key.slice(0, target))
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

/** Keys only: a component handles its own keyboard support, and lumen_get_component has each key's action. */
const keyboardLine = (rows: readonly { key: string }[] | undefined): string =>
  rows && rows.length > 0
    ? `Keyboard (built in): ${[...new Set(rows.flatMap(row => rowKeys(row.key)))].join(', ')}`
    : ''

/** Whether an example drives the component through its hook, so the hook's options matter. */
const exampleUsesHook = (example: string | undefined, hook: string): boolean => example?.includes(`${hook}(`) ?? false

// In a combined setup and usage call the agent has chosen these components. Omit selection
// guidance and repeated descriptions, keeping examples, signatures, defaults and interaction details.
const formatBatchWebComponent = (entry: BatchWebComponent, language: string, concise: boolean): string => {
  const sections = [
    `# ${entry.name}`,
    concise ? '' : entry.description,
    entry.tagName ? `Custom element: <${entry.tagName}>` : '',
    entry.relatedComponents && !concise ? `Parts and companions: ${entry.relatedComponents.join(', ')}` : ''
  ].filter(Boolean)

  if (entry.example !== undefined) {
    sections.push(formatBatchProps(entry, concise))

    if (entry.parts) sections.push('Parts:', ...formatBatchParts(entry.parts, concise))

    sections.push(`\`\`\`${language}`, entry.example, '```')
  }

  if (entry.hook && exampleUsesHook(entry.example, entry.hook)) sections.push(`Hook: ${entry.hook} (under Hooks)`)

  // Setup that every component shares is listed once under Behavior; options and controllers stay here.
  if (entry.behavior?.options || entry.behavior?.controller) {
    sections.push(
      ...behaviorDetailLines({
        ...(entry.behavior.controller ? { controller: entry.behavior.controller } : {}),
        ...(entry.behavior.options ? { options: entry.behavior.options } : {}),
        setup: ''
      }).filter(Boolean)
    )
  }

  if (entry.guidance && !concise) sections.push(`Use: ${entry.guidance.when}`)

  const keyboard = keyboardLine(entry.keyboardInteractions)

  if (keyboard) sections.push(keyboard)

  if (entry.apiReference) {
    sections.push(
      language === 'tsx' ? 'More props:' : 'Attributes:',
      ...entry.apiReference.map(row => formatBatchAttribute(row, concise))
    )
  }

  // React passes callbacks instead of listening for runtime events.
  if (entry.runtimeEvents && language !== 'tsx') {
    sections.push(
      `Events: ${entry.runtimeEvents.map(event => `${event.name} (${briefText(event.when, 80)})`).join('; ')}`
    )
  }

  if (entry.sharedAttributes) sections.push(`Shared attributes: ${entry.sharedAttributes.join(', ')}`)

  return sections.join('\n')
}

const formatBatchDioxusComponent = (entry: BatchDioxusComponent): string => {
  const sections = [
    `# ${entry.name}`,
    entry.description,
    `Reference: ${entry.docsUrl}`,
    entry.setup ? `Setup: ${entry.setup}` : '',
    entry.group ? `Shared notes: ${entry.group} (under Group notes)` : ''
  ].filter(Boolean)

  if (entry.example !== undefined) {
    sections.push(
      '',
      entry.props
        ? ['Props:', ...entry.props.map(formatDioxusProp)].join('\n')
        : 'Props: none listed in the reference section.',
      '',
      '## Example',
      '```rust',
      entry.example,
      '```'
    )
  }

  if (entry.notes) sections.push('', '## Notes', ...formatDioxusNotes(entry.notes))

  if (entry.rendererNotes) sections.push('', '## Renderer notes', ...formatDioxusNotes(entry.rendererNotes))

  appendDioxusGuidanceSections(sections, {
    guidance: entry.guidance,
    keyboardInteractions: entry.keyboardInteractions ?? []
  })

  return sections.join('\n')
}

/** What the shared sections need to know about the listed web components. */
interface BatchTextContext {
  concise: boolean
  /** Behavior setup sentences, each once, such as "Mount UIPrimitives once in the layout". */
  behaviorSetups: string[]
  /** Hooks an example calls; other hooks are named in one line, since the components need no hook. */
  usedHooks: ReadonlySet<string>
}

const formatBatchHooks = (hooks: Readonly<Record<string, BatchHook>>, used: ReadonlySet<string>): string[] => {
  const entries = Object.entries(hooks)

  if (entries.length === 0) return []

  const detailed = entries.filter(([name]) => used.has(name))
  const unused = entries.filter(([name]) => !used.has(name)).map(([name]) => name)

  return [
    '',
    '## Hooks',
    ...detailed.flatMap(([name, hook]) => [
      '',
      `### ${name}`,
      ...behaviorDetailLines({ ...hook, setup: briefText(hook.setup) })
    ]),
    ...(unused.length > 0
      ? [
          '',
          `Optional headless hooks, not needed with the components: ${unused.join(', ')}. lumen_get_component lists their options.`
        ]
      : [])
  ]
}

const formatBatchIcon = (icon: BatchIcon): string => `- ${icon.name}: \`${icon.code}\``

const formatBatchIcons = ({ icons, optionalIconImports }: BatchSummary): string[] => {
  if (!icons) return []

  const examples = icons.filter(icon => !icon.optional)
  const triggers = icons.filter(icon => icon.optional)

  return [
    ...(examples.length > 0 ? ['', '## Icons in examples', ...examples.map(formatBatchIcon)] : []),
    ...(triggers.length > 0
      ? [
          '',
          '## Optional trigger icons',
          ...(optionalIconImports ? ['```ts', ...optionalIconImports, '```'] : []),
          ...triggers.map(formatBatchIcon)
        ]
      : [])
  ]
}

const formatBatchShared = (summary: BatchSummary, context: BatchTextContext): string[] => [
  ...(summary.setup ? ['', '## Setup', summary.setup] : []),
  ...(context.behaviorSetups.length > 0 ? ['', '## Behavior', ...context.behaviorSetups] : []),
  ...formatBatchHooks(summary.hooks ?? {}, context.usedHooks),
  ...(summary.sharedApiReference
    ? ['', '## Shared attributes', ...summary.sharedApiReference.map(row => formatBatchAttribute(row, context.concise))]
    : []),
  ...(summary.groups ?? []).flatMap((group, index) => [
    ...(index === 0 ? ['', '## Group notes'] : []),
    '',
    `### ${group.name}: ${group.title}`,
    ...formatDioxusNotes(group.notes),
    `Group reference: ${group.docsUrl}`
  ])
]

const setupSentences = (text: string): string[] =>
  text
    .split('. ')
    .map((sentence, index, all) => (index < all.length - 1 ? `${sentence}.` : sentence).trim())
    .filter(Boolean)

/**
 * Drops sentences the batch setup already covers. Behavior setups repeat all or part of the runtime
 * summary, such as only its "Call defineLumenElements()" sentence, which would contradict the
 * explicit registration list in the combined setup.
 */
const withoutSharedSetup = (setup: string, sharedSentences: ReadonlySet<string>): string =>
  sharedSentences.size === 0
    ? setup
    : setupSentences(setup)
        .filter(sentence => !sharedSentences.has(sentence))
        .join(' ')

const batchTextContext = (
  entries: readonly BatchWebComponent[],
  hooks: Readonly<Record<string, BatchHook>>,
  sharedSetup: string | undefined
) => {
  const sharedSentences = new Set(sharedSetup ? setupSentences(sharedSetup) : [])

  return {
    behaviorSetups: [
      ...new Set(entries.map(entry => withoutSharedSetup(entry.behavior?.setup ?? '', sharedSentences)).filter(Boolean))
    ],
    concise: sharedSetup !== undefined,
    usedHooks: new Set(Object.keys(hooks).filter(name => entries.some(entry => exampleUsesHook(entry.example, name))))
  }
}

const formatBatchText = (
  framework: ComponentFrameworkFilter,
  summary: BatchSummary,
  texts: readonly string[],
  context: BatchTextContext
) =>
  [
    `# ${texts.length} Lumen component contract(s) for ${framework}`,
    '',
    '## Imports',
    '```ts',
    ...summary.imports,
    ...summary.styles,
    '```',
    ...(summary.styleNote ? [summary.styleNote] : []),
    ...formatBatchIcons(summary),
    ...(summary.task ? formatBatchTask(summary.task) : []),
    ...(summary.recipes.length > 0
      ? [
          '',
          '## Recipes that already compose these components',
          ...summary.recipes.map(recipe => `- ${recipe.name} (${recipe.matches.join(', ')}): \`${recipe.install}\``)
        ]
      : []),
    ...(summary.resolved
      ? ['', '## Lumen names', ...summary.resolved.map(entry => `- ${entry.requested} is ${entry.name}`)]
      : []),
    ...(summary.missing.length > 0 ? ['', '## Not found', ...summary.missing.map(entry => `- ${entry.message}`)] : []),
    ...(summary.deferred.length > 0
      ? [
          '',
          '## Deferred',
          `These did not fit in one result. Call lumen_get_components again with: ${summary.deferred.join(', ')}, at the same detail: a summary leaves out the props.`
        ]
      : []),
    ...formatBatchShared(summary, context),
    ...texts.flatMap(text => ['', text]),
    ...(summary.parts ? ['', '## Related parts', ...formatBatchParts(summary.parts, context.concise)] : []),
    ...formatTypes(summary.types)
  ].join('\n')

const jsonLength = (value: unknown): number => JSON.stringify(value).length

/**
 * Several component contracts in one call, scoped to the selected framework: each component at
 * summary or usage detail; one merged import block with the stylesheets in load order; each hook,
 * shared attribute row and Dioxus group note once; and recipes that already compose the set. React
 * usage also lists the related parts nobody requested, such as DialogTitle, and the types used by the
 * requested components and their examples. Components past `maxBatchCharacters` are named in `deferred` for a second call.
 * A `task`, such as "editable-customer-dashboard", adds that screen's components after the requested
 * names, and its composition steps, invalid compositions to avoid, icons and starter recipes.
 */
export const getComponents = (
  args: {
    detail?: BatchDetailLevel | undefined
    framework?: ComponentFrameworkFilter | undefined
    includeSetup?: boolean | undefined
    names?: readonly string[] | undefined
    task?: string | undefined
  },
  data: LumenData = loadLumenData(),
  options: { structured?: boolean | undefined } = {}
): LumenToolResult<BatchSummary & { components: BatchComponent[]; framework: ComponentFrameworkFilter }> => {
  const framework = args.framework ?? 'astro'
  const task: LumenTaskRecipe | undefined = args.task === undefined ? undefined : resolveTaskRecipe(args.task)
  const taskMissing =
    args.task !== undefined && !task ? [{ message: unknownTaskMessage(args.task), name: args.task }] : []
  // Requested names come first, so a task never pushes a component the agent named into deferred.
  const requestedNames = [...(args.names ?? []), ...(task ? taskComponents(task, framework, data).available : [])]
  const detail = args.detail ?? 'usage'
  const combined = framework !== 'dioxus' && args.includeSetup === true
  const concise = combined && detail === 'usage'
  const missing: { message: string; name: string; suggestions?: string[] }[] = [...taskMissing]
  const deferred: string[] = []
  const resolved = new Set<string>()
  const renamed: { name: string; requested: string }[] = []
  const included = new Set<string>()
  const webEntries: BatchWebComponent[] = []
  const dioxusEntries: BatchDioxusComponent[] = []
  const hooks = new Map<string, BatchHook>()
  const groups = new Map<string, LumenDioxusGroup>()
  const importLines: string[] = []
  const styleImports: string[] = []
  const exampleIcons = new Map<string, ExampleIcon>()
  let rendersIcon = false
  let namedIcon = false
  const importHooks = new Set<string>()
  const packages = new Set<string>()
  const parts = new Map<string, WebPart>()
  const types = new Map<string, string>()
  // Repeated names and aliases share a contract. Resolve each spelling once before
  // allocating slots so duplicates cannot push a requested component into another call.
  const distinct = new Map<string, { name: string; found: FoundComponent | undefined }>()
  for (const name of new Set(requestedNames.slice(0, maxRequestedComponents))) {
    const found = findComponent(name, data)
    const key = found?.component.name ?? name
    if (!distinct.has(key)) distinct.set(key, { name, found })
  }
  const batch = [...distinct.values()].slice(0, maxBatchComponents)
  const overflow = [...distinct.keys()].slice(maxBatchComponents)
  const budget = framework !== 'dioxus' && !options.structured && !concise ? maxWebBatchCharacters : maxBatchCharacters
  // Requested components keep their own entries, so they are never listed again as related parts.
  const requested = new Set(batch.flatMap(({ found }) => found?.component.name ?? []))
  let used = 0

  for (const { name, found } of batch) {
    const component = found?.component

    if (!component || !hasComponentFramework(component, framework)) {
      const { message, suggestions } = getComponent({ detail: 'summary', framework, name }, data).data

      missing.push({
        message: message ?? `Unknown component "${name}".`,
        name,
        ...(suggestions && suggestions.length > 0 ? { suggestions } : {})
      })

      continue
    }

    resolved.add(component.name)

    if (found.requested) renamed.push({ name: component.name, requested: found.requested })

    const web = framework === 'dioxus' ? undefined : batchWebComponent(component, framework, detail, data)
    const dioxusEntry =
      framework === 'dioxus' && component.dioxus
        ? batchDioxusComponent(component, component.dioxus, detail, data)
        : undefined
    const entry = web?.entry ?? dioxusEntry?.entry

    if (!entry) continue

    const scanned =
      framework !== 'dioxus' && web?.entry.example ? readExampleIcons(web.entry.example, framework, data) : undefined

    if (web && scanned) web.entry.example = scanned.example

    const newIcons = [...(scanned?.icons.values() ?? [])].filter(icon => !exampleIcons.has(icon.name))

    const hook = web?.hook && !hooks.has(web.hook.name) ? web.hook : undefined
    const group = dioxusEntry?.group && !groups.has(dioxusEntry.group.name) ? dioxusEntry.group : undefined

    const additions =
      framework === 'react' && detail === 'usage'
        ? batchReactAdditions(component, requested, { parts, types }, data)
        : { parts: [], styleImports: [], types: [] }

    // Text results are measured as the text the model reads; structured results and Dioxus entries by their JSON.
    const size =
      web && !options.structured
        ? formatBatchWebComponent(web.entry, batchLanguages[framework], concise).length +
          (hook && (!concise || exampleUsesHook(web.entry.example, hook.name))
            ? behaviorDetailLines(hook.value).join('\n').length
            : 0) +
          formatBatchParts(additions.parts, concise).join('\n').length +
          additions.types.reduce((total, [, text]) => total + text.length + 1, 0)
        : jsonLength(entry) +
          (hook ? jsonLength(hook.value) : 0) +
          (group ? jsonLength(group) : 0) +
          (additions.parts.length > 0 ? jsonLength(additions.parts) + jsonLength(additions.styleImports) : 0) +
          (additions.types.length > 0 ? jsonLength(Object.fromEntries(additions.types)) : 0)

    const iconSize = newIcons.reduce(
      (total, icon) => total + (options.structured ? jsonLength(icon) : formatBatchIcon(icon).length + 1),
      0
    )

    if (included.size > 0 && used + size + iconSize > budget) {
      deferred.push(component.name)

      continue
    }

    used += size + iconSize
    included.add(component.name)

    if (scanned) {
      if (scanned.rendersIcon) rendersIcon = true
      if (scanned.named) namedIcon = true
      for (const [key, icon] of scanned.icons) {
        if (!exampleIcons.has(key) || icon.specifier) exampleIcons.set(key, icon)
      }
    }

    if (web) webEntries.push(web.entry)

    if (dioxusEntry) dioxusEntries.push(dioxusEntry.entry)

    if (hook) hooks.set(hook.name, hook.value)

    if (group) groups.set(group.name, group)

    for (const part of additions.parts) parts.set(part.name, part)

    for (const [typeName, text] of additions.types) types.set(typeName, text)

    const contract = batchImports(component, framework, data)

    importLines.push(...contract.imports)

    if ('styleImport' in contract && contract.styleImport) styleImports.push(contract.styleImport)

    styleImports.push(...additions.styleImports)

    if ('hook' in contract && contract.hook) importHooks.add(contract.hook)

    if ('packageName' in contract) packages.add(contract.packageName)
  }

  deferred.push(...overflow)

  const staticIcon =
    framework === 'react' && rendersIcon && !namedIcon ? webEntries.find(entry => entry.name === 'Icon') : undefined

  if (staticIcon) {
    // The static renderer has the same span, sizing and accessibility props, but no runtime lookup.
    staticIcon.typesFile = 'node_modules/@santi020k/lumen-react/dist/icons.d.ts'
    if (staticIcon.props) staticIcon.props = staticIcon.props.filter(prop => prop.name !== 'name')
    if (staticIcon.apiReference)
      staticIcon.apiReference = staticIcon.apiReference.filter(row => row.attribute !== 'name')
  }

  const shared = hoistSharedAttributes(webEntries)
  const existingSetup = staticIcon
    ? 'The static Icon takes the icon prop. For a name chosen at runtime, import Icon from @santi020k/lumen-react.'
    : dioxusEntries[0]?.setup
  const dioxusComponents = dioxusEntries.map(entry => {
    if (entry.setup !== existingSetup) return entry

    const { setup: _setup, ...rest } = entry

    return rest
  })

  const components: BatchComponent[] = framework === 'dioxus' ? dioxusComponents : shared.components

  const importNames = new Set([...included, ...parts.keys()])
  // Elements examples render additional tags, such as DialogTitle. Selective registration and
  // styles must cover those children as well as the component the user asked for.
  if (concise && framework === 'elements') {
    const tags = new Set(webEntries.flatMap(entry => scanMarkup(entry.example ?? '').tags.map(tag => tag.name)))

    for (const component of data.components) {
      const { available, tagName } = component.frameworkDetails.elements
      if (!available || !tagName || !tags.has(tagName) || importNames.has(component.name)) continue

      importNames.add(component.name)
      const style = webFrameworkDetail(component, framework, data).styleImport
      if (style) styleImports.push(style)
    }
  }

  const iconSummary =
    framework !== 'dioxus' && detail === 'usage'
      ? batchIconSummary(framework, included, exampleIcons, rendersIcon, namedIcon, data)
      : undefined

  if (iconSummary && framework !== 'dioxus' && (rendersIcon || iconSummary.icons.length > 0)) {
    if (rendersIcon) {
      if (framework === 'react' && !namedIcon) importNames.delete('Icon')
      else importNames.add('Icon')
    }

    const icon = resolveComponent('Icon', data)
    const style = icon && webFrameworkDetail(icon, framework, data).styleImport

    if (style && rendersIcon) styleImports.push(style)
    else if (style && iconSummary.icons.some(item => item.optional)) iconSummary.optionalImports.push(style)

    // Trigger suggestions should never cause a requested contract to be deferred.
    const triggers = iconSummary.icons.filter(icon => icon.optional)

    if (triggers.length > 0 && used + jsonLength(triggers) + jsonLength(iconSummary.optionalImports) > budget) {
      iconSummary.icons = iconSummary.icons.filter(icon => !icon.optional)
      iconSummary.optionalImports = []
    }
  }

  const merged = mergeImportStatements(importLines, batchNameFilter(importNames, importHooks, packages))
  const setup =
    combined && included.size > 0
      ? [webBatchSetup(framework, framework === 'elements' ? importNames : included, data), existingSetup]
          .filter(Boolean)
          .join('\n')
      : existingSetup

  const summary: BatchSummary = {
    deferred,
    ...(groups.size > 0 ? { groups: [...groups.values()] } : {}),
    ...(hooks.size > 0 ? { hooks: Object.fromEntries(hooks) } : {}),
    ...(iconSummary?.icons.length ? { icons: iconSummary.icons } : {}),
    imports: [...merged, ...(iconSummary?.imports ?? [])],
    missing,
    ...(iconSummary?.optionalImports.length ? { optionalIconImports: iconSummary.optionalImports } : {}),
    ...(parts.size > 0 ? { parts: [...parts.values()] } : {}),
    recipes: suggestRecipes(resolved, framework, data),
    ...(renamed.length > 0 ? { resolved: renamed } : {}),
    ...(setup ? { setup } : {}),
    ...(shared.sharedApiReference.length > 0 ? { sharedApiReference: shared.sharedApiReference } : {}),
    ...batchStyles(framework, styleImports, data),
    ...(task ? { task: batchTask(task, framework, data) } : {}),
    ...(types.size > 0 ? { types: Object.fromEntries(types) } : {})
  }

  const texts =
    framework === 'dioxus'
      ? dioxusComponents.map(formatBatchDioxusComponent)
      : shared.components.map(entry => formatBatchWebComponent(entry, batchLanguages[framework], concise))

  const context = batchTextContext(
    shared.components,
    summary.hooks ?? {},
    concise ? data.setup.targets[framework].runtime.summary : undefined
  )

  return {
    data: { components, framework, ...summary },
    ...(components.length === 0 ? { isError: true } : {}),
    text: formatBatchText(framework, summary, texts, context)
  }
}

// With a platform filter every entry has that platform; without one, a component on every platform needs no list.
const nativeComponentListEntry =
  (platform: LumenNativePlatform | undefined) =>
  (component: LumenNativeComponentSnapshot): NativeComponentListEntry => {
    const platforms = availableNativePlatforms(component)

    return {
      accessibility: component.accessibility,
      id: component.id,
      name: component.name,
      ...(!platform && platforms.length < lumenNativePlatforms.length ? { platforms } : {}),
      summary: component.summary,
      ...(component.supportedPlatforms ? { supportedPlatforms: component.supportedPlatforms } : {}),
      tier: component.tier
    }
  }

const nativeListingText = (
  listing: NativeComponentListing,
  platform?: LumenNativePlatform,
  missingOn?: LumenNativePlatform
): string => {
  const target = (platform ? ` for ${platform}` : '') + (missingOn ? ` missing on ${missingOn}` : '')

  if (listing.detail === 'names') {
    const sections = listing.categories.map(group => `## ${group.category}\n${group.names.join(', ')}`)

    return `${listing.count} native component(s)${target} by category. For summaries and accessibility notes, pass a query or detail "descriptions". Read contracts with lumen_get_native_components.\n\n${sections.join('\n\n')}`
  }

  const sections = listing.categories.map(group =>
    [
      `## ${group.category}`,
      ...group.components.map(entry =>
        [
          `- ${entry.name} (${entry.id}) — ${entry.summary}`,
          entry.platforms ? ` (only ${entry.platforms.join(', ')})` : '',
          entry.supportedPlatforms ? ` — OS: ${entry.supportedPlatforms.join(', ')}` : ''
        ].join('')
      )
    ].join('\n')
  )

  return `${listing.count} native component(s)${target}. Read contracts with lumen_get_native_components.\n\n${sections.join('\n\n')}`
}

/**
 * Native components by category, like listComponents: names by default, and with a query or detail
 * "descriptions" each summary, accessibility note, tier and supported operating systems.
 */
export const listNativeComponents = (
  args: {
    detail?: ComponentListDetail | undefined
    missingOn?: NativePlatformFilter | undefined
    platform?: NativePlatformFilter | undefined
    query?: string | undefined
  } = {},
  data: LumenData = loadLumenData()
): LumenToolResult<NativeComponentListing> => {
  const query = args.query?.trim()
  const detail = args.detail ?? (query ? 'descriptions' : 'names')
  const terms = query ? meaningfulSearchTerms(query) : []

  const matches = data.nativeComponents.filter(
    component =>
      (!args.platform || Boolean(component.implementations[args.platform])) &&
      (!args.missingOn || !component.implementations[args.missingOn]) &&
      (!query || scoreCandidate(terms, nativeComponentSearchText(component, args.platform), component.name).score > 0)
  )

  if (matches.length === 0) {
    return {
      data: { categories: [], count: 0, detail },
      text: 'No native components matched the given filters.'
    }
  }

  const listing: NativeComponentListing =
    detail === 'names'
      ? {
          categories: groupByCategory(matches, component => component.name).map(([category, names]) => ({
            category,
            names
          })),
          count: matches.length,
          detail
        }
      : {
          categories: groupByCategory(matches, nativeComponentListEntry(args.platform)).map(
            ([category, components]) => ({ category, components })
          ),
          count: matches.length,
          detail
        }

  return { data: listing, text: nativeListingText(listing, args.platform, args.missingOn) }
}

const nativeComponentDetail = (
  component: LumenNativeComponentSnapshot,
  platform: LumenNativePlatform,
  detail: ComponentDetailLevel,
  data: LumenData
) => {
  const implementation = component.implementations[platform]

  if (!implementation) return

  const common = {
    ...nativeComponentSummary(component),
    contract: component.contract,
    guidance: [component.guidance, ...nativeIconSetup(implementation)].join(' '),
    platform
  }

  if (detail === 'summary') {
    return {
      ...common,
      implementation: {
        exportName: implementation.exportName,
        packageName: implementation.packageName,
        symbol: implementation.symbol
      }
    }
  }

  const usage = { ...common, implementation }

  return detail === 'source'
    ? {
        ...usage,
        source: data.nativeSources[platform][implementation.sourceFile]
      }
    : usage
}

type NativeApiRow = LumenNativeImplementationSnapshot['api'][number]
type NativeExample = LumenNativeImplementationSnapshot['examples'][number]

const formatNativeApiRow = (row: NativeApiRow): string =>
  `- \`${row.name}\` ${row.values} (default: ${row.defaultValue}) — ${row.description}`

const nativeApiSections = (rows: readonly NativeApiRow[]): string[] =>
  rows.length > 0 ? ['', '## API', ...rows.map(formatNativeApiRow)] : []

/** Every named example when there are several, otherwise the one example. */
const nativeExampleSections = (
  examples: readonly NativeExample[],
  example: string | undefined,
  language: string
): string[] => {
  if (examples.length > 1) {
    return [
      '',
      '## Examples',
      ...examples.flatMap(entry => [
        '',
        `### ${entry.label}`,
        ...(entry.description ? [entry.description] : []),
        `\`\`\`${language}`,
        entry.code,
        '```'
      ])
    ]
  }

  return example === undefined ? [] : ['', '## Example', `\`\`\`${language}`, example, '```']
}

const formatNativeComponent = (
  component: LumenNativeComponentSnapshot,
  platform: LumenNativePlatform,
  detail: ComponentDetailLevel,
  data: LumenData
) => {
  const implementation = component.implementations[platform]

  if (!implementation) return ''

  const sections = [
    `# ${component.name}`,
    component.summary,
    `Category: ${component.category}`,
    `Tier: ${component.tier}`,
    `Platform: ${platform}`,
    `Available platforms: ${availableNativePlatforms(component).join(', ')}`,
    ...(component.supportedPlatforms
      ? [`Supported operating systems: ${component.supportedPlatforms.join(', ')}`]
      : []),
    `Package: ${implementation.packageName}`,
    ...(implementation.maturity === 'Supported' ? [] : [`Maturity: ${implementation.maturity}`]),
    `Install: ${implementation.install}`,
    `Import: ${implementation.importStatement}`,
    `Setup: ${implementation.setup}`,
    '',
    '## Accessibility',
    component.accessibility,
    '',
    '## Contract',
    component.contract,
    '',
    '## Guidance',
    component.guidance,
    ...nativeIconSetup(implementation)
  ]

  if (detail === 'summary') return sections.join('\n')

  sections.push(
    ...nativeApiSections(implementation.api),
    ...nativeExampleSections(implementation.examples, implementation.example, implementation.language)
  )

  if (detail === 'source') {
    sections.push(
      '',
      `## Reference source (${implementation.sourceFile})`,
      `\`\`\`${implementation.language}`,
      data.nativeSources[platform][implementation.sourceFile]?.trimEnd() ?? '',
      '```'
    )
  }

  return sections.join('\n')
}

export const getNativeComponent = (
  args: {
    detail?: ComponentDetailLevel | undefined
    name: string
    platform: NativePlatformFilter
  },
  data: LumenData = loadLumenData()
): LumenToolResult<{
  component?: ReturnType<typeof nativeComponentDetail>
  found: boolean
  message?: string
}> => {
  const component = resolveNativeComponent(args.name, data)

  if (!component) {
    const message = `Unknown native component "${echoed(args.name)}". Use lumen_list_native_components to see available names.`

    return { data: { found: false, message }, isError: true, text: message }
  }

  if (!component.implementations[args.platform]) {
    const message = `${component.name} is not available for ${args.platform}. Available platforms: ${availableNativePlatforms(component).join(', ')}.`

    return { data: { found: false, message }, isError: true, text: message }
  }

  const detail = args.detail ?? 'usage'

  return {
    data: {
      component: nativeComponentDetail(component, args.platform, detail, data),
      found: true
    },
    text: formatNativeComponent(component, args.platform, detail, data)
  }
}

/** A package that lumen_get_native_components lists once, however many requested components it ships. */
export interface NativeBatchPackage {
  install: string
  maturity: LumenNativeImplementationSnapshot['maturity']
  packageName: string
  setup: string
}

/**
 * A native component in a batch, for the selected platform. Install, setup and imports are listed
 * once in the result, as are API rows that several requested components repeat.
 */
export interface NativeBatchComponent {
  accessibility: string
  /** This component's own API rows; rows it shares with others are in the result's `sharedApi`. */
  api?: NativeApiRow[]
  contract: string
  /** The usage example of a component with one; a component with several has `examples` instead. */
  example?: string
  examples?: NativeExample[]
  /** Only when it differs from `symbol`, such as the SwiftUI `.lumenTheme` modifier. */
  exportName?: string
  guidance: string
  name: string
  /** Key into the result's `packages`, present only when the result lists more than one. */
  packageName?: string
  /** Names of the result's `sharedApi` rows that this component also takes. */
  sharedApiNames?: string[]
  summary: string
  supportedPlatforms?: string[]
  symbol: string
}

export interface NativeBatchResult {
  components: NativeBatchComponent[]
  deferred: string[]
  imports: string[]
  missing: { message: string; name: string }[]
  packages: NativeBatchPackage[]
  platform: LumenNativePlatform
  sharedApi?: NativeApiRow[]
}

const nativeBatchComponent = (
  component: LumenNativeComponentSnapshot,
  implementation: LumenNativeImplementationSnapshot,
  detail: BatchDetailLevel
): NativeBatchComponent => {
  const base: NativeBatchComponent = {
    accessibility: component.accessibility,
    contract: component.contract,
    ...(implementation.exportName === implementation.symbol ? {} : { exportName: implementation.exportName }),
    guidance: [component.guidance, ...nativeIconSetup(implementation)].join(' '),
    name: component.name,
    packageName: implementation.packageName,
    summary: component.summary,
    ...(component.supportedPlatforms ? { supportedPlatforms: component.supportedPlatforms } : {}),
    symbol: implementation.symbol
  }

  if (detail === 'summary') return base

  return {
    ...base,
    ...(implementation.api.length > 0 ? { api: implementation.api } : {}),
    ...(implementation.examples.length > 1
      ? { examples: implementation.examples }
      : { example: implementation.example })
  }
}

/** Moves rows several components repeat to `sharedApi`, and keeps `packageName` only when packages differ. */
const compactNativeBatch = (
  entries: readonly NativeBatchComponent[],
  packageCount: number
): { components: NativeBatchComponent[]; sharedApi: NativeApiRow[] } => {
  const isShared = sharedRowPredicate(
    entries.map(entry => entry.api ?? []),
    row => row.name
  )

  const shared = new Map<string, NativeApiRow>()

  const components = entries.map((entry): NativeBatchComponent => {
    const { api, packageName, ...rest } = entry
    const common = (api ?? []).filter(isShared)
    const own = (api ?? []).filter(row => !isShared(row))

    for (const row of common) shared.set(row.name, row)

    return {
      ...rest,
      ...(own.length > 0 ? { api: own } : {}),
      ...(packageCount > 1 && packageName !== undefined ? { packageName } : {}),
      ...(common.length > 0 ? { sharedApiNames: common.map(row => row.name) } : {})
    }
  })

  return { components, sharedApi: [...shared.values()] }
}

const formatNativeBatchComponent = (entry: NativeBatchComponent, language: string): string =>
  [
    `# ${entry.name}`,
    entry.summary,
    `Symbol: ${entry.symbol}${entry.exportName ? ` (export ${entry.exportName})` : ''}`,
    ...(entry.packageName ? [`Package: ${entry.packageName}`] : []),
    ...(entry.supportedPlatforms ? [`Supported operating systems: ${entry.supportedPlatforms.join(', ')}`] : []),
    '',
    '## Accessibility',
    entry.accessibility,
    '',
    '## Contract',
    entry.contract,
    '',
    '## Guidance',
    entry.guidance,
    ...nativeApiSections(entry.api ?? []),
    ...(entry.sharedApiNames ? [`Shared API: ${entry.sharedApiNames.join(', ')} (rows under Shared API)`] : []),
    ...nativeExampleSections(entry.examples ?? [], entry.example, language)
  ].join('\n')

const formatNativeBatchText = (result: NativeBatchResult, language: string): string =>
  [
    `# ${result.components.length} Lumen native component contract(s) for ${result.platform}`,
    ...result.packages.flatMap(entry => [
      '',
      `## Package ${entry.packageName}`,
      `Install: ${entry.install}`,
      `Setup: ${entry.setup}`,
      ...(entry.maturity === 'Supported' ? [] : [`Maturity: ${entry.maturity}`])
    ]),
    ...(result.imports.length > 0 ? ['', '## Imports', `\`\`\`${language}`, ...result.imports, '```'] : []),
    ...(result.missing.length > 0 ? ['', '## Not found', ...result.missing.map(entry => `- ${entry.message}`)] : []),
    ...(result.deferred.length > 0
      ? [
          '',
          '## Deferred',
          `These did not fit in one result. Call lumen_get_native_components again with: ${result.deferred.join(', ')}.`
        ]
      : []),
    ...(result.sharedApi ? ['', '## Shared API', ...result.sharedApi.map(formatNativeApiRow)] : []),
    ...result.components.flatMap(entry => ['', '---', '', formatNativeBatchComponent(entry, language)])
  ].join('\n')

/**
 * Several native contracts for one platform in one call, like getComponents: each component at
 * summary or usage detail, each package's install and setup once, one merged import block, and API
 * rows several components repeat once. Components past `maxBatchCharacters` are named in `deferred`.
 */
export const getNativeComponents = (
  args: {
    detail?: BatchDetailLevel | undefined
    names: readonly string[]
    platform: NativePlatformFilter
  },
  data: LumenData = loadLumenData()
): LumenToolResult<NativeBatchResult> => {
  const { platform } = args
  const detail = args.detail ?? 'usage'
  const missing: { message: string; name: string }[] = []
  const deferred: string[] = []
  const resolved = new Set<string>()
  const entries: NativeBatchComponent[] = []
  const packages = new Map<string, NativeBatchPackage>()
  const importLines: string[] = []
  let language: string = platform
  let used = 0

  for (const name of args.names.slice(0, maxBatchComponents)) {
    const component = resolveNativeComponent(name, data)

    if (component && resolved.has(component.id)) continue

    const implementation = component?.implementations[platform]

    if (!component || !implementation) {
      const { message } = getNativeComponent({ detail: 'summary', name, platform }, data).data

      missing.push({ message: message ?? `Unknown native component "${name}".`, name })

      continue
    }

    resolved.add(component.id)

    const entry = nativeBatchComponent(component, implementation, detail)
    const added: NativeBatchPackage | undefined = packages.has(implementation.packageName)
      ? undefined
      : {
          install: implementation.install,
          maturity: implementation.maturity,
          packageName: implementation.packageName,
          setup: implementation.setup
        }
    const size = jsonLength(entry) + (added ? jsonLength(added) : 0)

    if (entries.length > 0 && used + size > maxBatchCharacters) {
      deferred.push(component.name)

      continue
    }

    used += size
    entries.push(entry)
    importLines.push(implementation.importStatement)
    language = implementation.language

    if (added) packages.set(added.packageName, added)
  }

  const { components, sharedApi } = compactNativeBatch(entries, packages.size)

  const result: NativeBatchResult = {
    components,
    deferred,
    imports: mergeImportStatements(importLines),
    missing,
    packages: [...packages.values()],
    platform,
    ...(sharedApi.length > 0 ? { sharedApi } : {})
  }

  return {
    data: result,
    ...(components.length === 0 ? { isError: true } : {}),
    text: formatNativeBatchText(result, language)
  }
}

const recipeExamples = (recipe: LumenRecipeSnapshot, framework: FrameworkFilter): string[] => {
  const frameworks: LumenFramework[] = [framework]

  return frameworks.flatMap(target => {
    const source = recipe.examples[target]

    if (!source) return []

    return [
      '',
      `## Complete composition (${target})`,
      'Wire application actions and persistence before shipping; replace sample IDs when rendering multiple instances.',
      `\`\`\`${{ astro: 'astro', elements: 'html', react: 'tsx' }[target]}`,
      source,
      '```'
    ]
  })
}

const recipeSetupLines = (recipe: LumenRecipeSnapshot, framework: LumenFramework): string[] => {
  const setup = recipe.setup?.[framework]

  if (!setup) return []

  return [
    '',
    '## Setup',
    `Dependencies: ${(setup.dependencies ?? recipe.dependencies ?? []).join(', ')}`,
    ...(setup.runtime ? [`Runtime: ${setup.runtime}`] : []),
    ...setup.instructions.map(instruction => `- ${instruction}`)
  ]
}

export const getRecipe = (
  args: { framework?: ComponentFrameworkFilter | undefined; name: string },
  data: LumenData = loadLumenData()
): LumenToolResult<{
  found: boolean
  message?: string
  recipe?: LumenRecipeSnapshot
}> => {
  const recipe = resolveRecipe(args.name, data)

  if (!recipe) {
    const message = `Unknown recipe "${echoed(args.name)}". Use lumen_search or lumen_list_components to discover recipes.`

    return {
      data: { found: false, message },
      isError: true,
      text: message
    }
  }

  const framework = args.framework ?? 'astro'

  // Recipes install web starter files; lumen-dioxus has none.
  if (framework === 'dioxus' || (recipe.frameworks && !recipe.frameworks.includes(framework))) {
    const message = `Recipe "${recipe.name}" supports ${(recipe.frameworks ?? Object.keys(recipe.install)).join(', ')}; ${framework} starter files are not available.`

    return { data: { found: false, message }, isError: true, text: message }
  }

  const componentLines = (recipe.components ?? []).map(name => {
    const component = resolveComponent(name, data)

    return component ? `- ${component.name}: ${component.description}` : `- ${name}`
  })

  return {
    data: { found: true, recipe },
    text: [
      `# ${recipe.name}`,
      recipe.description,
      `Type: ${recipe.type}`,
      `Categories: ${recipe.categories.join(', ') || 'all'}`,
      `Install for ${framework}: ${getRecipeInstall(recipe.install, framework)}`,
      '',
      '## Components',
      ...componentLines,
      ...recipeSetupLines(recipe, framework),
      ...recipeExamples(recipe, framework)
    ].join('\n')
  }
}

export const search = (
  args: {
    framework?: ComponentFrameworkFilter | undefined
    kind?: SearchResult['kind'] | undefined
    limit?: number | undefined
    platform?: NativePlatformFilter | undefined
    query: string
  },
  data: LumenData = loadLumenData()
): LumenToolResult<{
  query: string
  results: SearchResult[]
  total: number
}> => {
  const query = args.query.trim()

  if (!query) {
    return {
      data: { query, results: [], total: 0 },
      isError: true,
      text: 'Provide a non-empty query.'
    }
  }

  const limit = Math.max(1, Math.min(args.limit ?? 20, 100))

  const results = collectSearchResults(
    meaningfulSearchTerms(query),
    data,
    args.framework,
    args.platform,
    args.kind
  ).filter(result => {
    if (args.kind && result.kind !== args.kind) return false

    if (result.kind !== 'recipe' || !args.framework) return true

    if (args.framework === 'dioxus') return false

    const recipe = resolveRecipe(result.name, data)

    return !recipe?.frameworks || recipe.frameworks.includes(args.framework)
  })

  const kindPriority: Record<SearchResult['kind'], number> = {
    component: 0,
    'native-component': 1,
    recipe: 2,
    rule: 4,
    token: 3
  }

  results.sort(
    (left, right) =>
      right.score - left.score ||
      kindPriority[left.kind] - kindPriority[right.kind] ||
      left.name.localeCompare(right.name)
  )

  const shown = results.slice(0, limit)
  const shownQuery = echoed(query)
  const quotedQuery = echoed(args.query)

  if (results.length === 0) {
    return {
      data: { query: shownQuery, results: [], total: 0 },
      text: `No matches for "${quotedQuery}".`
    }
  }

  return {
    data: { query: shownQuery, results: shown, total: results.length },
    text: `${results.length} match(es) for "${quotedQuery}"${
      results.length > shown.length ? ` (showing ${shown.length})` : ''
    }:\n\n${shown.map(result => `${result.kind}: ${result.name} — ${result.description} [matched: ${result.matchedTerms.join(', ')}]`).join('\n')}`
  }
}

export const getMeta = (data: LumenData = loadLumenData()): LumenToolResult<{ meta: LumenData['meta'] }> => ({
  data: { meta: data.meta },
  text: [
    '# Lumen MCP snapshot',
    `Server version: ${data.meta.serverVersion}`,
    `Schema version: ${data.meta.schemaVersion}`,
    `Catalog hash: ${data.meta.catalogHash}`,
    `Web components: ${data.meta.componentCount}`,
    `Native components: ${data.meta.nativeComponentCount}`,
    '',
    '## Package versions',
    ...Object.entries(data.meta.packageVersions).map(([name, version]) => `- ${name}: ${version}`)
  ].join('\n')
})

const ownRecordEntries = (record: Record<string, string>): Map<string, string> => new Map(Object.entries(record))

const diffManifestSection = (current: Record<string, string>, baseline: Record<string, string>): CatalogChanges => {
  const currentEntries = ownRecordEntries(current)
  const baselineEntries = ownRecordEntries(baseline)
  const currentNames = [...currentEntries.keys()]
  const baselineNames = [...baselineEntries.keys()]

  return {
    added: currentNames.filter(name => !baselineEntries.has(name)).sort(),
    changed: currentNames
      .filter(name => baselineEntries.has(name) && baselineEntries.get(name) !== currentEntries.get(name))
      .sort(),
    removed: baselineNames.filter(name => !currentEntries.has(name)).sort(),
    unchanged: currentNames
      .filter(name => baselineEntries.has(name) && baselineEntries.get(name) === currentEntries.get(name))
      .sort()
  }
}

export const getCatalogManifest = (
  data: LumenData = loadLumenData()
): LumenToolResult<{
  catalogHash: string
  manifest: LumenCatalogManifest
  schemaVersion: number
}> => ({
  data: {
    catalogHash: data.meta.catalogHash,
    manifest: data.catalogManifest,
    schemaVersion: data.meta.schemaVersion
  },
  text: [
    '# Lumen catalog manifest',
    `Catalog hash: ${data.meta.catalogHash}`,
    `Components: ${Object.keys(data.catalogManifest.components).length}`,
    `Native components: ${Object.keys(data.catalogManifest.nativeComponents ?? {}).length}`,
    `Recipes: ${Object.keys(data.catalogManifest.recipes).length}`,
    '',
    'Keep this structured result and pass its manifest to lumen_diff_catalog after an MCP update.'
  ].join('\n')
})

export const diffCatalog = (
  args: {
    baseline: LumenCatalogManifest
    baselineCatalogHash?: string | undefined
  },
  data: LumenData = loadLumenData()
): LumenToolResult<{
  components: CatalogChanges
  currentCatalogHash: string
  nativeComponents: CatalogChanges
  recipes: CatalogChanges
  unchanged: boolean
}> => {
  const components = diffManifestSection(data.catalogManifest.components, args.baseline.components)

  const recipes = diffManifestSection(data.catalogManifest.recipes, args.baseline.recipes)

  const nativeComponents = diffManifestSection(
    data.catalogManifest.nativeComponents ?? {},
    args.baseline.nativeComponents ?? {}
  )

  const changedCount = [
    ...components.added,
    ...components.changed,
    ...components.removed,
    ...nativeComponents.added,
    ...nativeComponents.changed,
    ...nativeComponents.removed,
    ...recipes.added,
    ...recipes.changed,
    ...recipes.removed
  ].length

  const unchanged =
    changedCount === 0 && (args.baselineCatalogHash === undefined || args.baselineCatalogHash === data.meta.catalogHash)

  return {
    data: {
      components,
      currentCatalogHash: data.meta.catalogHash,
      nativeComponents,
      recipes,
      unchanged
    },
    text: unchanged
      ? `The Lumen catalog is unchanged (${data.meta.catalogHash}).`
      : [
          '# Lumen catalog changes',
          `Current catalog hash: ${data.meta.catalogHash}`,
          `Changed entries: ${changedCount}`,
          `Components — added: ${components.added.length}, changed: ${components.changed.length}, ` +
            `removed: ${components.removed.length}`,
          `Native components — added: ${nativeComponents.added.length}, changed: ${nativeComponents.changed.length}, ` +
            `removed: ${nativeComponents.removed.length}`,
          `Recipes — added: ${recipes.added.length}, changed: ${recipes.changed.length}, ` +
            `removed: ${recipes.removed.length}`
        ].join('\n')
  }
}

interface DiagnosticCheck {
  message: string
  name: string
  status: 'fail' | 'pass'
}

const webDiagnosticChecks = (data: LumenData): DiagnosticCheck[] => {
  const componentNames = data.components.map(component => component.name)
  const componentManifest = ownRecordEntries(data.catalogManifest.components)

  return [
    {
      message: `${data.components.length} component records match metadata.`,
      name: 'component-count',
      status: data.components.length === data.meta.componentCount ? 'pass' : 'fail'
    },
    {
      message: 'Component names are unique.',
      name: 'unique-components',
      status: new Set(componentNames).size === componentNames.length ? 'pass' : 'fail'
    },
    {
      message: 'Every component has a manifest fingerprint.',
      name: 'component-manifest',
      status: componentNames.every(name => Boolean(componentManifest.get(name))) ? 'pass' : 'fail'
    },
    {
      message: 'Every available framework contract has an example and import statement.',
      name: 'framework-contracts',
      status: data.components.every(component =>
        (Object.entries(component.frameworks) as [LumenFramework, boolean][]).every(([framework, available]) => {
          if (!available) return true

          const details = Reflect.get(component.frameworkDetails, framework) as LumenFrameworkSnapshot | undefined

          return Boolean(details?.example.trim()) && Boolean(details?.importStatement.trim())
        })
      )
        ? 'pass'
        : 'fail'
    }
  ]
}

const nativeDiagnosticChecks = (data: LumenData): DiagnosticCheck[] => {
  const nativeComponentNames = data.nativeComponents.map(component => component.name)
  const nativeManifest = ownRecordEntries(data.catalogManifest.nativeComponents ?? {})

  return [
    {
      message: `${data.nativeComponents.length} native component records match metadata.`,
      name: 'native-component-count',
      status: data.nativeComponents.length === data.meta.nativeComponentCount ? 'pass' : 'fail'
    },
    {
      message: 'Native component names and ids are unique.',
      name: 'unique-native-components',
      status:
        new Set(nativeComponentNames).size === nativeComponentNames.length &&
        new Set(data.nativeComponents.map(component => component.id)).size === data.nativeComponents.length
          ? 'pass'
          : 'fail'
    },
    {
      message: 'Every native component has a manifest fingerprint.',
      name: 'native-component-manifest',
      status: nativeComponentNames.every(name => Boolean(nativeManifest.get(name))) ? 'pass' : 'fail'
    },
    {
      message: 'Every native implementation has usage, import, and bundled reference source.',
      name: 'native-contracts',
      status: data.nativeComponents.every(component =>
        Object.entries(component.implementations).every(
          ([platform, implementation]) =>
            Boolean(implementation.example.trim()) &&
            Boolean(implementation.importStatement.trim()) &&
            Boolean(data.nativeSources[platform as LumenNativePlatform][implementation.sourceFile]?.trim())
        )
      )
        ? 'pass'
        : 'fail'
    }
  ]
}

const dioxusDiagnosticChecks = (data: LumenData): DiagnosticCheck[] => {
  const contracts = data.components.flatMap(component => (component.dioxus ? [component.dioxus] : []))
  const groups = new Set(data.dioxus?.groups.map(group => group.name))

  return [
    {
      message: 'Every Dioxus contract has an example, import statement, reference link, and documented group.',
      name: 'dioxus-contracts',
      status: contracts.every(
        contract =>
          Boolean(contract.example.trim()) &&
          Boolean(contract.importStatement.trim()) &&
          Boolean(contract.docsUrl.trim()) &&
          groups.has(contract.group)
      )
        ? 'pass'
        : 'fail'
    },
    {
      message: 'The lumen-dioxus crate version matches the package metadata.',
      name: 'dioxus-crate-version',
      status:
        data.dioxus === undefined || data.meta.packageVersions[data.dioxus.crate] === data.dioxus.version
          ? 'pass'
          : 'fail'
    }
  ]
}

export const diagnose = (
  data: LumenData = loadLumenData()
): LumenToolResult<{
  checks: DiagnosticCheck[]
  frameworkCoverage: Record<LumenComponentFramework, number>
  nativeCoverage: Record<LumenNativePlatform, number>
  status: 'healthy' | 'issues'
}> => {
  const frameworkCoverage = {
    astro: data.components.filter(component => component.frameworks.astro).length,
    elements: data.components.filter(component => component.frameworks.elements).length,
    react: data.components.filter(component => component.frameworks.react).length,
    dioxus: data.components.filter(component => component.dioxus?.available).length
  }

  const nativeCoverage = {
    compose: data.nativeComponents.filter(component => component.implementations.compose).length,
    harmonyos: data.nativeComponents.filter(component => component.implementations.harmonyos).length,
    'react-native': data.nativeComponents.filter(component => component.implementations['react-native']).length,
    swiftui: data.nativeComponents.filter(component => component.implementations.swiftui).length
  }

  const checks = [...webDiagnosticChecks(data), ...nativeDiagnosticChecks(data), ...dioxusDiagnosticChecks(data)]

  const status = checks.every(check => check.status === 'pass') ? 'healthy' : 'issues'

  return {
    data: { checks, frameworkCoverage, nativeCoverage, status },
    isError: status === 'issues',
    text: [
      `# Lumen MCP diagnostics: ${status}`,
      `Catalog hash: ${data.meta.catalogHash}`,
      `Framework coverage — Astro: ${frameworkCoverage.astro}, ` +
        `React: ${frameworkCoverage.react}, Elements: ${frameworkCoverage.elements}, ` +
        `Dioxus: ${frameworkCoverage.dioxus}`,
      `Native coverage — ${lumenNativePlatforms.map(platform => `${nativePlatformLabels[platform]}: ${nativeCoverage[platform]}`).join(', ')}`,
      '',
      ...checks.map(check => `- ${check.status.toUpperCase()} ${check.name}: ${check.message}`)
    ].join('\n')
  }
}

const themeNativeLabels: Record<LumenThemeNativeSnapshot['platform'], string> = {
  compose: 'Compose',
  dioxus: 'Dioxus',
  gpui: 'GPUI',
  harmonyos: 'ArkUI (pilot)',
  widgetkit: 'WidgetKit',
  wearos: 'Wear OS',
  'react-native': 'React Native',
  swiftui: 'SwiftUI'
}

const themeKindLabel = (theme: LumenThemeSummary): string =>
  theme.kind === 'core-preset' ? 'core preset' : 'optional stylesheet theme'

const themeAttributes = (theme: LumenThemeSummary): string[] => [
  ...(theme.presetAttribute ? [`data-lumen-preset="${theme.presetAttribute}"`] : []),
  ...(theme.themeAttribute
    ? [`data-theme="${theme.themeAttribute.light}" or "${theme.themeAttribute.dark}" on the root`]
    : [])
]

const themeSummaryLine = (theme: LumenThemeSummary): string => {
  const stylesheet = theme.stylesheet ? `import '<web adapter>/${theme.stylesheet}'` : 'included in the foundation'

  return `- ${theme.id}: ${theme.label} (${themeKindLabel(theme)}). ${theme.description} Web: ${[stylesheet, ...themeAttributes(theme)].join('; ')}.`
}

const formatTheme = (theme: LumenThemeSnapshot): string => {
  const fonts = theme.fonts.selfHosted ? `self-hosted ${theme.fonts.family ?? ''}` : 'system or app-provided'
  const colors = (['light', 'dark'] as const).map(
    scheme =>
      `${scheme} brand ${theme.colors[scheme].brand}, canvas ${theme.colors[scheme].canvas}, ink ${theme.colors[scheme].ink}`
  )

  return [
    `# ${theme.label} theme (${theme.id})`,
    `${themeKindLabel(theme)}. ${theme.description}`,
    `Web: ${[theme.stylesheet ? `stylesheet ${theme.stylesheet}` : 'included in the foundation', ...themeAttributes(theme)].join('; ')}.`,
    ...theme.imports.map(entry => `- ${entry.statement}`),
    `Fonts: ${fonts}${theme.fonts.stack ? ` (${theme.fonts.stack})` : ''}.`,
    `Colors (HSL channels): ${colors.join('; ')}.`,
    '',
    '## Native APIs',
    ...(theme.native.length === 0
      ? ['Web only.']
      : theme.native.flatMap(entry => [
          `- ${themeNativeLabels[entry.platform]} ${entry.api}: ${entry.usage}`,
          ...entry.notes.map(note => `  ${note}`)
        ])),
    '',
    `Pass "${theme.id}" to lumen_get_setup as theme for a target's install and setup steps.`
  ].join('\n')
}

type LumenTokens = LumenData['tokens']

/** Tokens without per-theme fonts, colors, imports and native setup; `lumen_get_tokens` with a theme returns those. */
interface CompactTokens extends Omit<LumenTokens, 'themes'> {
  themes: LumenThemeSummary[]
}

type TokensResult =
  | { found: false; message: string; themes: string[] }
  | { found: true; theme: LumenThemeSnapshot }
  | { tokens: CompactTokens }

const getTheme = (name: string, data: LumenData): LumenToolResult<TokensResult> => {
  const theme = resolveTheme(name, data)

  if (!theme) {
    const themes = data.tokens.themes.map(entry => entry.id)
    const message = `Unknown theme "${name}". Theme ids: ${themes.join(', ')}.`

    return { data: { found: false, message, themes }, isError: true, text: message }
  }

  return { data: { found: true, theme }, text: formatTheme(theme) }
}

/**
 * Lumen tokens with compact theme summaries, or one theme's full details (fonts, key colors, web
 * imports and native APIs) when `theme` names its id or label.
 */
export const getTokens = (
  args: { theme?: string | undefined } = {},
  data: LumenData = loadLumenData()
): LumenToolResult<TokensResult> => {
  if (args.theme !== undefined) return getTheme(args.theme.trim(), data)

  const { themes, ...tokens } = data.tokens
  const summaries = themes.map(themeSummary)

  const chartLines = Object.entries(tokens.chart).map(([name, value]) => `- ${name}: ${value}`)

  const colorLines = Object.entries(tokens.colors).map(([name, value]) => `- ${name}: hsl(${value})`)

  const glassLines = Object.entries(tokens.glass).map(([name, value]) => `- ${name}: ${value}`)

  const text = [
    '# Lumen design tokens',
    `Theme attribute: ${tokens.themeAttribute} (values: light, dark)`,
    `Appearance presets: ${tokens.presets.names.join(', ')} via ${tokens.presets.attribute}; scheme via ${tokens.presets.schemeAttribute}.`,
    'Glass is explicit on supporting surfaces; native adapters use platform materials or opaque fallbacks.',
    'Brand gradient fills: Aura, or a generated palette with a gradient, sets --ui-brand-fill (an image, unset by default). Filled brand controls layer it over brand-solid, which stays the fallback for prefers-contrast: more and forced colors.',
    '',
    '## Spacing scale (px at the default 16px root; CSS uses rem)',
    Object.entries(tokens.spacing)
      .map(([name, value]) => `- ${name}: ${value}px; --ui-space-${name}`)
      .join('\n'),
    '',
    '## Content flow roles',
    Object.entries(tokens.spacingRoles)
      .map(([role, token]) => `- ${role}: ${token} (${spacingValue(data.tokens, token)}px); --ui-space-${role}`)
      .join('\n'),
    'Stack and Grid own sibling gaps; surfaces own padding; Field owns control feedback spacing.',
    'Use related, group, section or page for Stack/Grid gap. Use inset for surface padding, not a gap prop.',
    'On the web, page grows with the viewport up to 5xl; native platforms use its fixed value.',
    '',
    '## Type roles (px at the default 16px root; CSS uses rem)',
    Object.entries(tokens.typeScale)
      .map(
        ([role, style]) =>
          `- ${role}: ${typeRoleSize(style)}; --ui-text-${role}, --ui-text-${role}-leading. ${style.use}`
      )
      .join('\n'),
    'Size text with a role: Typography variant="<role>" around the element the outline needs, or var(--ui-text-<role>) in CSS. Never set a literal font-size.',
    'Heading roles and component titles use --ui-font-heading when a theme or page sets it.',
    '',
    '## Semantic token names (use as `text-ink`, `bg-surface`, `border-line`, etc.)',
    tokens.semantic.map(token => `- ${token}`).join('\n'),
    '',
    '## Base color values',
    colorLines.join('\n'),
    '',
    '## Data visualization tokens',
    chartLines.join('\n'),
    '',
    '## Glass surface tokens',
    glassLines.join('\n'),
    '',
    `## Themes (${summaries.length})`,
    'Summaries only. Pass a theme id to lumen_get_tokens for its fonts, key colors, imports and native APIs, or to lumen_get_setup for target steps. <web adapter> is @santi020k/lumen-astro, @santi020k/lumen-react, @santi020k/lumen-elements or @santi020k/lumen.',
    ...summaries.map(themeSummaryLine)
  ].join('\n')

  return { data: { tokens: { ...tokens, themes: summaries } }, text }
}

export const getRules = (data: LumenData = loadLumenData()): LumenToolResult<{ rules: string }> => {
  if (!data.rules) {
    return {
      data: { rules: '' },
      isError: true,
      text: 'No agent rules (llms.txt) were bundled.'
    }
  }

  return {
    data: { rules: data.rules.trimEnd() },
    text: data.rules.trimEnd()
  }
}
