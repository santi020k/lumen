/**
 * Derives the cross-platform parity matrix from the repository registries.
 *
 * Nothing in this module is a hand-written availability claim. Native contracts and their symbols come
 * from registry/native-components.json, web adapter exports from registry/web-api-baseline.json, and the
 * web catalog from registry/lumen.registry.json. Dioxus availability follows the crate's guarantee, enforced
 * by `pnpm run check:dioxus-coverage`, that lumen-dioxus declares a `#[component]` for every web registry
 * name. The only reviewed input is the alias list, which connects a native contract to a web component with
 * a different name. Any drift between the sources throws during the build instead of rendering a false cell.
 */
import webRegistryData from '../../../../registry/lumen.registry.json'
import nativeRegistryData from '../../../../registry/native-components.json'
import webApiBaselineData from '../../../../registry/web-api-baseline.json'
import { toSlug } from '../lib/routes'

import { componentDocs } from './docs'
import {
  type NativeCatalogPlatformId,
  type NativeComponentCategory,
  type NativeComponentDoc,
  type NativePlatformId,
  nativeComponentCategories,
  nativeComponentDocs
} from './native-components'

const webAdapterIds = ['astro', 'react', 'elements'] as const
const nativeAdapterIds = ['reactNative', 'swiftUI', 'compose', 'arkUI'] as const

type WebAdapterId = (typeof webAdapterIds)[number]
type NativeAdapterId = (typeof nativeAdapterIds)[number]

export type ParityAdapterId = 'dioxus' | NativeAdapterId | WebAdapterId

/** Column order: the web adapters, the Rust adapter that mirrors them, then the native adapters. */
const webAndRustAdapterIds: readonly ('dioxus' | WebAdapterId)[] = [...webAdapterIds, 'dioxus']
const parityAdapterIds: readonly ParityAdapterId[] = [...webAndRustAdapterIds, ...nativeAdapterIds]

type NativeMaturity = NonNullable<NativeComponentDoc['implementations'][NativeCatalogPlatformId]>['maturity']

/** A cell's state. Pilot and experimental implementations exist but carry a maturity label. */
type ParityStatus = 'available' | 'experimental' | 'pilot' | 'unavailable'

interface ParityAdapter {
  family: 'native' | 'rust' | 'web'
  /** The adapter's component guide. Omitted when the docs site has no route for the adapter. */
  guideHref?: string
  id: ParityAdapterId
  label: string
  /** Pilot adapters have no stability guarantee and cover a declared subset of the contracts. */
  pilot: boolean
  runsOn: string
}

export interface ParityCell {
  adapterId: ParityAdapterId
  /** The documentation page for this implementation, set only when that route exists. */
  href?: string
  status: ParityStatus
  /** The exported symbol. Present for every status except `unavailable`. */
  symbol?: string
}

interface ParityWebMatch {
  href?: string
  matchedBy: 'alias' | 'name'
  name: string
}

interface ParityContractRow {
  accessibility: string
  category: NativeComponentCategory
  /** One cell per adapter, in `ParityMatrix.adapters` order. */
  cells: readonly ParityCell[]
  contract: string
  formFactor?: 'wearable'
  id: string
  name: string
  tier: 'shared' | 'universal'
  web?: ParityWebMatch
}

interface ParityContractGroup {
  category: NativeComponentCategory
  /** A stable fragment identifier for the category. */
  id: string
  rows: readonly ParityContractRow[]
}

interface ParityPlatformSymbol {
  adapterId: NativeAdapterId
  symbol: string
}

interface ParityWebOnlyRow {
  category: string
  /** One cell per web and Rust adapter, in `ParityMatrix.adapters` order. */
  cells: readonly ParityCell[]
  href?: string
  name: string
  /** Single-platform native components registered under the same name. */
  platformSymbols: readonly ParityPlatformSymbol[]
  /** A shared native contract with the same name that an alias matched to a different web component. */
  sameNameContract?: { id: string; name: string; webName: string }
}

interface ParityPlatformExtraRow {
  adapterId: NativeAdapterId
  category: NativeComponentCategory
  contract: string
  href?: string
  id: string
  name: string
  platforms: readonly string[]
  status: ParityStatus
  symbol: string
  /** A web registry component registered under the same name. */
  webName?: string
}

interface ParityAdapterCoverage {
  adapterId: ParityAdapterId
  /** Shared native contracts this adapter implements, including pilot and experimental cells. */
  contracts: number
  /** Every public component counted for the adapter: web registry components, or contracts plus extras. */
  components: number
}

interface ParitySummary {
  contractCount: number
  /** Contracts every non-pilot adapter implements with a supported component. */
  contractsOnEveryStableAdapter: number
  coverage: readonly ParityAdapterCoverage[]
  nativeOnlyContractCount: number
  platformExtraCount: number
  universalContractCount: number
  webComponentCount: number
  webMatchedContractCount: number
  webOnlyComponentCount: number
}

export interface ParityContractAlias {
  nativeId: string
  /** Why the web component implements the same contract. */
  reason: string
  webName: string
}

export interface ParityMatrix {
  adapters: readonly ParityAdapter[]
  contractGroups: readonly ParityContractGroup[]
  contracts: readonly ParityContractRow[]
  platformExtras: readonly ParityPlatformExtraRow[]
  summary: ParitySummary
  webOnly: readonly ParityWebOnlyRow[]
}

export interface ParityMatrixSources {
  aliases: readonly ParityContractAlias[]
  nativeDocs: readonly NativeComponentDoc[]
  nativeRegistry: unknown
  webApiBaseline: unknown
  /** Web component names that have a `/docs/components/<slug>` page. */
  webDocNames: ReadonlySet<string>
  webRegistry: unknown
}

/**
 * Native contracts whose web counterpart has a different name. Each pair was checked against the native
 * contract and accessibility text and the web component's documented API. A contract without a verified
 * counterpart stays unmapped and appears as native-only.
 */
export const parityContractAliases: readonly ParityContractAlias[] = [
  {
    nativeId: 'date-field',
    reason: 'Single date selection with minimum and maximum bounds and invalid state on the visible control.',
    webName: 'DatePicker'
  },
  {
    nativeId: 'date-range-field',
    reason: 'Start and end dates with synchronized bounds, so the end date cannot precede the start.',
    webName: 'DateRangePicker'
  },
  {
    nativeId: 'empty-state',
    reason: 'Title, supporting copy, optional graphic, and a recovery action in reading order.',
    webName: 'Empty'
  },
  {
    nativeId: 'list-row',
    reason: 'Leading, primary, and trailing content in one row that adds no semantics of its own.',
    webName: 'Item'
  },
  {
    nativeId: 'segmented-control',
    reason: 'One choice from a few visible peer options, exposed as a named radio group.',
    webName: 'Segmented'
  },
  {
    nativeId: 'text-field',
    reason: 'Single-line text entry with invalid and disabled states.',
    webName: 'Input'
  },
  {
    nativeId: 'toggle-button',
    reason: 'A pressed-state button that turns one option on or off and exposes its pressed state.',
    webName: 'Toggle'
  },
  {
    nativeId: 'toggle',
    reason:
      'Both are labeled on/off switches. The web Toggle shares the name but is a pressed-state button, a different contract.',
    webName: 'Switch'
  }
]

type AdapterDetails = Omit<ParityAdapter, 'id' | 'pilot'>

const adapterDetails: Record<ParityAdapterId, AdapterDetails> = {
  arkUI: { family: 'native', label: 'ArkUI', runsOn: 'HarmonyOS' },
  astro: {
    family: 'web',
    guideHref: '/docs/frameworks/astro',
    label: 'Astro',
    runsOn: 'Web'
  },
  compose: {
    family: 'native',
    guideHref: '/docs/android/components',
    label: 'Compose',
    runsOn: 'Android and Wear OS'
  },
  dioxus: {
    family: 'rust',
    guideHref: '/docs/frameworks/dioxus',
    label: 'Dioxus',
    runsOn: 'Rust: web, desktop, and mobile'
  },
  elements: {
    family: 'web',
    guideHref: '/docs/frameworks/elements',
    label: 'Web Components',
    runsOn: 'Web'
  },
  react: {
    family: 'web',
    guideHref: '/docs/frameworks/react',
    label: 'React',
    runsOn: 'Web'
  },
  reactNative: {
    family: 'native',
    guideHref: '/docs/react-native/components',
    label: 'React Native',
    runsOn: 'iOS and Android'
  },
  swiftUI: {
    family: 'native',
    guideHref: '/docs/apple/components',
    label: 'SwiftUI',
    runsOn: 'Apple platforms'
  }
}

/** The catalog platform each native adapter documents under. */
const nativeCatalogPlatforms: Record<NativeAdapterId, NativeCatalogPlatformId> = {
  arkUI: 'harmonyos',
  compose: 'android',
  reactNative: 'react-native',
  swiftUI: 'apple'
}

/** Native platforms with `/docs/<platform>/components/<slug>` routes. */
const routedNativePlatforms: readonly NativePlatformId[] = ['react-native', 'apple', 'android']

type UnknownRecord = Readonly<Record<string, unknown>>

const fail = (message: string): never => {
  throw new Error(`Parity matrix: ${message}`)
}

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const readRecord = (value: unknown, path: string): UnknownRecord =>
  isRecord(value) ? value : fail(`${path} must be an object`)

const readArray = (value: unknown, path: string): readonly unknown[] => {
  if (!Array.isArray(value)) return fail(`${path} must be an array`)

  const items: readonly unknown[] = value

  return items
}

const readString = (value: unknown, path: string): string =>
  typeof value === 'string' && value.length > 0 ? value : fail(`${path} must be a non-empty string`)

const readStringSet = (value: unknown, path: string): ReadonlySet<string> =>
  new Set(readArray(value, path).map((item, index) => readString(item, `${path}[${index}]`)))

const isNativeAdapterId = (value: string): value is NativeAdapterId => nativeAdapterIds.some(id => id === value)

const isUppercase = (character: string): boolean => character >= 'A' && character <= 'Z'

const isLowercaseOrDigit = (character: string): boolean =>
  (character >= 'a' && character <= 'z') || (character >= '0' && character <= '9')

/**
 * Converts a PascalCase registry name to the kebab-case form native contract ids use, keeping acronyms
 * together: `QRCode` becomes `qr-code` and `InputOTP` becomes `input-otp`. A linear scan, so input length
 * never causes backtracking.
 */
export const toContractId = (name: string): string => {
  let id = ''

  for (let index = 0; index < name.length; index += 1) {
    const character = name.charAt(index)

    if (index > 0 && isUppercase(character)) {
      const previous = name.charAt(index - 1)
      const next = name.charAt(index + 1)

      if (isLowercaseOrDigit(previous) || (isUppercase(previous) && next >= 'a' && next <= 'z')) id += '-'
    }

    id += character.toLowerCase()
  }

  return id
}

const categoryFragment = (category: string): string => `parity-${category.toLowerCase().split(' ').join('-')}`

interface NativeContractSource {
  accessibility: string
  contract: string
  formFactor?: 'wearable'
  id: string
  symbols: Partial<Record<NativeAdapterId, string>>
  tier: 'shared' | 'universal'
}

interface NativePlatformSource {
  adapter: NativeAdapterId
  contract: string
  id: string
  platforms: readonly string[]
  symbol: string
}

interface NativeRegistrySource {
  components: readonly NativeContractSource[]
  pilotAdapters: ReadonlySet<NativeAdapterId>
  platformComponents: readonly NativePlatformSource[]
}

const readSymbols = (value: unknown, path: string): Partial<Record<NativeAdapterId, string>> => {
  const record = readRecord(value, path)
  const symbols: Partial<Record<NativeAdapterId, string>> = {}

  for (const [adapter, symbol] of Object.entries(record)) {
    if (!isNativeAdapterId(adapter)) return fail(`${path} names an unknown adapter "${adapter}"`)

    symbols[adapter] = readString(symbol, `${path}.${adapter}`)
  }

  return symbols
}

const readTier = (value: unknown, path: string): NativeContractSource['tier'] =>
  value === 'shared' || value === 'universal' ? value : fail(`${path} must be "shared" or "universal"`)

const readNativeContract = (value: unknown, index: number): NativeContractSource => {
  const path = `native components[${index}]`
  const record = readRecord(value, path)
  const id = readString(record.id, `${path}.id`)
  const formFactor = record.formFactor

  if (formFactor !== undefined && formFactor !== 'wearable') return fail(`${id} has an unknown form factor`)

  return {
    accessibility: readString(record.accessibility, `${id}.accessibility`),
    contract: readString(record.contract, `${id}.contract`),
    ...(formFactor === 'wearable' ? { formFactor } : {}),
    id,
    symbols: readSymbols(record.symbols, `${id}.symbols`),
    tier: readTier(record.tier, `${id}.tier`)
  }
}

const readNativePlatformComponent = (value: unknown, index: number): NativePlatformSource => {
  const path = `native platformComponents[${index}]`
  const record = readRecord(value, path)
  const id = readString(record.id, `${path}.id`)
  const adapter = readString(record.adapter, `${id}.adapter`)

  if (!isNativeAdapterId(adapter)) return fail(`${id} names an unknown adapter "${adapter}"`)

  return {
    adapter,
    contract: readString(record.contract, `${id}.contract`),
    id,
    platforms: readArray(record.platforms, `${id}.platforms`).map((platform, platformIndex) =>
      readString(platform, `${id}.platforms[${platformIndex}]`)
    ),
    symbol: readString(record.symbol, `${id}.symbol`)
  }
}

const readNativeRegistry = (value: unknown): NativeRegistrySource => {
  const record = readRecord(value, 'native registry')
  const adapters = readRecord(record.adapters, 'native registry adapters')
  const pilotAdapters = new Set<NativeAdapterId>()

  for (const adapter of nativeAdapterIds) {
    if (readRecord(adapters[adapter], `native adapter ${adapter}`).maturity === 'pilot') pilotAdapters.add(adapter)
  }

  return {
    components: readArray(record.components, 'native components').map(readNativeContract),
    pilotAdapters,
    platformComponents: readArray(record.platformComponents, 'native platformComponents').map(
      readNativePlatformComponent
    )
  }
}

interface WebComponentSource {
  category: string
  name: string
}

const readWebRegistry = (value: unknown): readonly WebComponentSource[] =>
  readArray(readRecord(value, 'web registry').components, 'web registry components').map((item, index) => {
    const record = readRecord(item, `web registry components[${index}]`)
    const name = readString(record.name, `web registry components[${index}].name`)

    return { category: readString(record.category, `${name}.category`), name }
  })

interface WebAdapterExports {
  experimental: ReadonlySet<string>
  supported: ReadonlySet<string>
}

const readWebApiBaseline = (value: unknown): Record<WebAdapterId, WebAdapterExports> => {
  const packages = readRecord(readRecord(value, 'web API baseline').packages, 'web API baseline packages')

  const readExports = (adapter: WebAdapterId): WebAdapterExports => {
    const record = readRecord(packages[adapter], `web API baseline ${adapter}`)

    return {
      experimental: readStringSet(record.experimental, `${adapter}.experimental`),
      supported: readStringSet(record.supported, `${adapter}.supported`)
    }
  }

  return { astro: readExports('astro'), elements: readExports('elements'), react: readExports('react') }
}

/** The export that proves a web adapter implements a registry component. */
const webExportSymbol = (adapter: WebAdapterId, name: string): string =>
  adapter === 'elements' ? `Lumen${name}Element` : name

/** The name people write: the custom element tag for Web Components, the component name elsewhere. */
const webDisplaySymbol = (adapter: WebAdapterId, name: string): string =>
  adapter === 'elements' ? `lumen-${toContractId(name)}` : name

const webStatus = (exports: WebAdapterExports, symbol: string): ParityStatus => {
  if (exports.supported.has(symbol)) return 'available'

  if (exports.experimental.has(symbol)) return 'experimental'

  return 'unavailable'
}

const nativeStatuses: Record<NativeMaturity, ParityStatus> = {
  Experimental: 'experimental',
  Pilot: 'pilot',
  Supported: 'available'
}

const webDocHref = (name: string, webDocNames: ReadonlySet<string>): string | undefined =>
  webDocNames.has(name) ? `/docs/components/${toSlug(name)}` : undefined

const nativeDocHref = (doc: NativeComponentDoc, platform: NativeCatalogPlatformId): string | undefined =>
  routedNativePlatforms.some(routed => routed === platform) && doc.implementations[platform]
    ? `/docs/${platform}/components/${doc.slug}`
    : undefined

const cell = (
  adapterId: ParityAdapterId,
  status: ParityStatus,
  symbol: string,
  href: string | undefined
): ParityCell =>
  status === 'unavailable'
    ? { adapterId, status }
    : { adapterId, ...(href === undefined ? {} : { href }), status, symbol }

const webAndRustCells = (
  name: string,
  webExports: Record<WebAdapterId, WebAdapterExports>,
  webNames: ReadonlySet<string>,
  webDocNames: ReadonlySet<string>
): ParityCell[] => [
  ...webAdapterIds.map(adapter => {
    // Astro, React, and Web Components share one component page; link it once, from the Astro cell.
    const href = adapter === 'astro' ? webDocHref(name, webDocNames) : undefined
    const status = webStatus(webExports[adapter], webExportSymbol(adapter, name))

    return cell(adapter, status, webDisplaySymbol(adapter, name), href)
  }),
  // lumen-dioxus mirrors the web registry, so every registry name is a Dioxus component of the same name.
  cell('dioxus', webNames.has(name) ? 'available' : 'unavailable', name, undefined)
]

const unavailableWebAndRustCells = (): ParityCell[] =>
  webAndRustAdapterIds.map(adapterId => ({ adapterId, status: 'unavailable' }))

const nativeCells = (
  contract: NativeContractSource,
  doc: NativeComponentDoc,
  pilotAdapters: ReadonlySet<NativeAdapterId>
): ParityCell[] =>
  nativeAdapterIds.map(adapter => {
    const symbol = contract.symbols[adapter]
    const platform = nativeCatalogPlatforms[adapter]
    const implementation = doc.implementations[platform]

    if (symbol === undefined) {
      if (implementation) fail(`${contract.id} is documented for ${platform} without a ${adapter} registry symbol`)

      return { adapterId: adapter, status: 'unavailable' }
    }

    if (!implementation) return fail(`${contract.id} declares ${symbol} for ${adapter} without ${platform} docs`)

    const status = nativeStatuses[implementation.maturity]

    if (pilotAdapters.has(adapter) !== (status === 'pilot')) {
      return fail(`${contract.id} on ${adapter} disagrees with the registry adapter maturity`)
    }

    return cell(adapter, status, symbol, nativeDocHref(doc, platform))
  })

interface WebMatcher {
  matchFor: (nativeId: string) => ParityWebMatch | undefined
}

const createWebMatcher = (
  aliases: readonly ParityContractAlias[],
  nativeIds: ReadonlySet<string>,
  webComponents: readonly WebComponentSource[],
  webDocNames: ReadonlySet<string>
): WebMatcher => {
  const webNames = new Set(webComponents.map(component => component.name))
  const webByContractId = new Map<string, string>()

  for (const component of webComponents) {
    const contractId = toContractId(component.name)

    if (webByContractId.has(contractId)) fail(`two web components share the contract id ${contractId}`)

    webByContractId.set(contractId, component.name)
  }

  const aliasByNativeId = new Map<string, string>()

  for (const alias of aliases) {
    if (!nativeIds.has(alias.nativeId)) fail(`alias ${alias.nativeId} is not a native contract`)

    if (!webNames.has(alias.webName)) fail(`alias target ${alias.webName} is not in the web registry`)

    if (webByContractId.get(alias.nativeId) === alias.webName) fail(`alias ${alias.nativeId} repeats a name match`)

    if (alias.reason.trim().length === 0) fail(`alias ${alias.nativeId} needs a reason`)

    if (aliasByNativeId.has(alias.nativeId)) fail(`alias ${alias.nativeId} is listed twice`)

    aliasByNativeId.set(alias.nativeId, alias.webName)
  }

  return {
    matchFor: nativeId => {
      const alias = aliasByNativeId.get(nativeId)
      const name = alias ?? webByContractId.get(nativeId)

      if (name === undefined) return

      const href = webDocHref(name, webDocNames)

      return { ...(href === undefined ? {} : { href }), matchedBy: alias === undefined ? 'name' : 'alias', name }
    }
  }
}

const countWhere = <Item>(items: readonly Item[], predicate: (item: Item) => boolean): number =>
  items.reduce((count, item) => (predicate(item) ? count + 1 : count), 0)

const hasImplementation = (cells: readonly ParityCell[], adapterId: ParityAdapterId): boolean =>
  cells.some(entry => entry.adapterId === adapterId && entry.status !== 'unavailable')

const byName = <Row extends { name: string }>(left: Row, right: Row): number => left.name.localeCompare(right.name)

/** Builds the matrix from parsed sources. Throws when the sources disagree instead of guessing. */
export const deriveParityMatrix = (sources: ParityMatrixSources): ParityMatrix => {
  const nativeRegistry = readNativeRegistry(sources.nativeRegistry)
  const webComponents = readWebRegistry(sources.webRegistry)
  const webExports = readWebApiBaseline(sources.webApiBaseline)
  const webNames = new Set(webComponents.map(component => component.name))
  const docsBySlug = new Map(sources.nativeDocs.map(doc => [doc.slug, doc]))
  const nativeIds = new Set(nativeRegistry.components.map(component => component.id))

  if (nativeIds.size !== nativeRegistry.components.length) fail('native contract ids must be unique')

  const matcher = createWebMatcher(sources.aliases, nativeIds, webComponents, sources.webDocNames)

  const adapters: ParityAdapter[] = parityAdapterIds.map(id => ({
    ...adapterDetails[id],
    id,
    pilot: isNativeAdapterId(id) && nativeRegistry.pilotAdapters.has(id)
  }))

  const docFor = (id: string): NativeComponentDoc => docsBySlug.get(id) ?? fail(`${id} has no native documentation`)

  const contracts: ParityContractRow[] = nativeRegistry.components.map(contract => {
    const doc = docFor(contract.id)
    const web = matcher.matchFor(contract.id)

    return {
      accessibility: contract.accessibility,
      category: doc.category,
      cells: [
        ...(web === undefined
          ? unavailableWebAndRustCells()
          : webAndRustCells(web.name, webExports, webNames, sources.webDocNames)),
        ...nativeCells(contract, doc, nativeRegistry.pilotAdapters)
      ],
      contract: contract.contract,
      ...(contract.formFactor === undefined ? {} : { formFactor: contract.formFactor }),
      id: contract.id,
      name: doc.name,
      tier: contract.tier,
      ...(web === undefined ? {} : { web })
    }
  })

  const matchedWebNames = new Set<string>()

  for (const row of contracts) {
    if (row.web === undefined) continue

    if (matchedWebNames.has(row.web.name)) fail(`${row.web.name} is matched to more than one native contract`)

    matchedWebNames.add(row.web.name)
  }

  const platformSymbolsById = new Map<string, ParityPlatformSymbol[]>()

  for (const component of nativeRegistry.platformComponents) {
    const symbols = platformSymbolsById.get(component.id) ?? []

    symbols.push({ adapterId: component.adapter, symbol: component.symbol })
    platformSymbolsById.set(component.id, symbols)
  }

  const contractsById = new Map(contracts.map(row => [row.id, row]))

  const webOnly: ParityWebOnlyRow[] = webComponents
    .filter(component => !matchedWebNames.has(component.name))
    .map(component => {
      const href = webDocHref(component.name, sources.webDocNames)
      const contractId = toContractId(component.name)
      // A shared contract with this name exists only when an alias sent it to another web component.
      const sameName = contractsById.get(contractId)
      const sameNameWeb = sameName?.web

      return {
        category: component.category,
        cells: webAndRustCells(component.name, webExports, webNames, sources.webDocNames),
        ...(href === undefined ? {} : { href }),
        name: component.name,
        platformSymbols: platformSymbolsById.get(contractId) ?? [],
        ...(sameName === undefined || sameNameWeb === undefined
          ? {}
          : { sameNameContract: { id: sameName.id, name: sameName.name, webName: sameNameWeb.name } })
      }
    })
    .sort((left, right) => left.category.localeCompare(right.category) || byName(left, right))

  const webByContractId = new Map(webComponents.map(component => [toContractId(component.name), component.name]))

  const platformExtras: ParityPlatformExtraRow[] = nativeRegistry.platformComponents
    .map(component => {
      const doc = docFor(component.id)
      const platform = nativeCatalogPlatforms[component.adapter]
      const implementation = doc.implementations[platform]

      if (!implementation) return fail(`${component.id} has no ${platform} documentation`)

      const href = nativeDocHref(doc, platform)
      const webName = webByContractId.get(component.id)

      return {
        adapterId: component.adapter,
        category: doc.category,
        contract: component.contract,
        ...(href === undefined ? {} : { href }),
        id: component.id,
        name: doc.name,
        platforms: component.platforms,
        status: nativeStatuses[implementation.maturity],
        symbol: component.symbol,
        ...(webName === undefined ? {} : { webName })
      }
    })
    .sort((left, right) => left.adapterId.localeCompare(right.adapterId) || byName(left, right))

  const contractGroups: ParityContractGroup[] = nativeComponentCategories
    .map(category => ({
      category,
      id: categoryFragment(category),
      rows: contracts.filter(row => row.category === category).sort(byName)
    }))
    .filter(group => group.rows.length > 0)

  if (contractGroups.reduce((total, group) => total + group.rows.length, 0) !== contracts.length) {
    fail('every native contract needs a known category')
  }

  const stableAdapters = adapters.filter(adapter => !adapter.pilot)

  const coverage: ParityAdapterCoverage[] = adapters.map(adapter => {
    const contractCount = countWhere(contracts, row => hasImplementation(row.cells, adapter.id))

    const components = isNativeAdapterId(adapter.id)
      ? contractCount + countWhere(platformExtras, row => row.adapterId === adapter.id)
      : countWhere(webComponents, component =>
          hasImplementation(webAndRustCells(component.name, webExports, webNames, sources.webDocNames), adapter.id)
        )

    return { adapterId: adapter.id, components, contracts: contractCount }
  })

  return {
    adapters,
    contractGroups,
    contracts,
    platformExtras,
    summary: {
      contractCount: contracts.length,
      contractsOnEveryStableAdapter: countWhere(contracts, row =>
        stableAdapters.every(adapter =>
          row.cells.some(entry => entry.adapterId === adapter.id && entry.status === 'available')
        )
      ),
      coverage,
      nativeOnlyContractCount: countWhere(contracts, row => row.web === undefined),
      platformExtraCount: platformExtras.length,
      universalContractCount: countWhere(contracts, row => row.tier === 'universal'),
      webComponentCount: webComponents.length,
      webMatchedContractCount: matchedWebNames.size,
      webOnlyComponentCount: webOnly.length
    },
    webOnly
  }
}

export const parityMatrix: ParityMatrix = deriveParityMatrix({
  aliases: parityContractAliases,
  nativeDocs: nativeComponentDocs,
  nativeRegistry: nativeRegistryData,
  webApiBaseline: webApiBaselineData,
  webDocNames: new Set(componentDocs.map(component => component.name)),
  webRegistry: webRegistryData
})
