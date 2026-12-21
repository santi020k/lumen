import * as z from 'zod'

import { type LumenData, type LumenIconPack, type LumenSetupTarget, loadLumenData, lumenIconPacks } from './data.js'
import type { LumenToolResult } from './tools.js'

/** Icon discovery for `lumen_search_icons` and icon-name checks for `lumen_validate`. */

/** Longest query the search reads; the MCP input schema enforces the same bound. */
export const maxIconQueryLength = 200

const defaultLimit = 20
const maxLimit = 100
const maxQueryTerms = 8
/** An app's whole icon list fits in one call. */
const maxListedNames = 40
const maxSuggestionKeyLength = 64

const iconMatchKinds = ['exact', 'replacement', 'web-alias', 'name', 'keyword'] as const

type IconMatchKind = (typeof iconMatchKinds)[number]

/** Targets with a canonical icon usage: the lumen_get_setup targets except GPUI. */
export const lumenIconFrameworks = [
  'astro',
  'react',
  'elements',
  'dioxus',
  'react-native',
  'swiftui',
  'compose',
  'harmonyos',
  'widgetkit',
  'wearos'
] as const satisfies readonly LumenSetupTarget[]

export type LumenIconFramework = (typeof lumenIconFrameworks)[number]

const textSchema = z.string().trim()

const iconUsageSchema = z.strictObject({
  compose: textSchema,
  dioxus: textSchema,
  dioxusName: textSchema,
  elements: textSchema,
  harmonyos: textSchema,
  reactNative: textSchema,
  reactNativeGraphic: textSchema,
  swiftui: textSchema,
  web: textSchema,
  wearos: textSchema,
  widgetkit: z.null()
})

const iconMatchFields = {
  matchedBy: z.enum(iconMatchKinds),
  name: textSchema,
  pack: z.enum(lumenIconPacks),
  score: z.number()
}

const iconReportFields = {
  limit: z.int().min(1).max(maxLimit),
  notes: z.array(textSchema),
  pack: z.enum(lumenIconPacks).optional(),
  query: textSchema,
  removedAlias: textSchema.optional(),
  replacedBy: textSchema.optional(),
  total: z.int().min(0)
}

/** Without `framework`, each match carries usage for every target. */
const allTargetsReportSchema = z.strictObject({
  ...iconReportFields,
  matches: z.array(z.strictObject({ ...iconMatchFields, usage: iconUsageSchema }))
})

/** With `framework`, each match carries one snippet for that target; `null` where the catalog is unsupported. */
const targetReportSchema = z.strictObject({
  ...iconReportFields,
  framework: z.enum(lumenIconFrameworks),
  matches: z.array(z.strictObject({ ...iconMatchFields, code: textSchema.nullable() }))
})

export const iconSearchOutputSchema = z.union([allTargetsReportSchema, targetReportSchema])

export type IconSearchReport = z.infer<typeof iconSearchOutputSchema>

type AllTargetsReport = z.infer<typeof allTargetsReportSchema>

type TargetReport = z.infer<typeof targetReportSchema>

export type IconUsage = z.infer<typeof iconUsageSchema>

interface IconEntry {
  /** Words from removed names that now point to this icon, such as `alert` for circle-exclamation-point. */
  keywords: Set<string>
  /** Name without the pack prefix. */
  key: string
  /** Name as written in markup, with the `brand:` prefix for brand icons. */
  name: string
  pack: LumenIconPack
  words: readonly string[]
}

interface IconPackInfo {
  count: number
  prefix: string
  version: string
}

interface IconIndex {
  brandPrefix: string
  byKey: Record<LumenIconPack, ReadonlyMap<string, IconEntry>>
  /** Web component names, which a React icon import would shadow. */
  componentNames: ReadonlySet<string>
  entries: Record<LumenIconPack, readonly IconEntry[]>
  packs: Record<LumenIconPack, IconPackInfo>
  removedNative: ReadonlyMap<string, string>
  /** Replacements keyed by removed web names without dashes, so v5 forms such as `Trash2` map; null if ambiguous. */
  removedSquashed: ReadonlyMap<string, string | null>
  removedWeb: ReadonlyMap<string, string>
  webAliases: ReadonlyMap<string, string>
}

interface RemovedLookup {
  removed: string
  replacement: string
}

const indexCache = new WeakMap<LumenData, IconIndex>()

const squash = (key: string): string => key.replaceAll('-', '')

const whitespacePattern = /^\s$/u

const isDigit = (char: string): boolean => char >= '0' && char <= '9'

const isLowerOrDigit = (char: string): boolean => (char >= 'a' && char <= 'z') || isDigit(char)

const isUpper = (char: string): boolean => char >= 'A' && char <= 'Z'

const isAlphanumeric = (char: string): boolean => isLowerOrDigit(char) || isUpper(char)

const isNameSeparator = (char: string): boolean => char === '_' || whitespacePattern.test(char)

/**
 * Linear equivalent of lumen-core's icon-name normalization: trim, put `-` before an uppercase letter
 * that follows a lowercase letter or digit, collapse whitespace and underscores to `-`, lowercase.
 */
export const toIconKey = (value: string): string => {
  const text = value.trim()
  const parts: string[] = []
  let inSeparator = false

  for (let index = 0; index < text.length; index++) {
    const char = text.charAt(index)

    if (isNameSeparator(char)) {
      if (!inSeparator) parts.push('-')

      inSeparator = true

      continue
    }

    if (isUpper(char) && isLowerOrDigit(text.charAt(index - 1))) parts.push('-')

    parts.push(char)

    inSeparator = false
  }

  return parts.join('').toLowerCase()
}

/** Lowercase alphanumeric words, in order, without duplicates. */
const wordsOf = (value: string): string[] => {
  const words: string[] = []
  let start = -1

  for (let index = 0; index <= value.length; index++) {
    const char = value.charAt(index)

    if (index < value.length && isAlphanumeric(char)) {
      if (start === -1) start = index

      continue
    }

    if (start !== -1) words.push(value.slice(start, index).toLowerCase())

    start = -1
  }

  return [...new Set(words)]
}

const entriesFor = (pack: LumenIconPack, names: readonly string[], prefix: string): IconEntry[] =>
  names.map(key => ({
    keywords: new Set<string>(),
    key,
    name: pack === 'brand' ? `${prefix}:${key}` : key,
    pack,
    words: key.split('-')
  }))

const packInfo = (data: LumenData, pack: LumenIconPack): IconPackInfo => {
  const info = data.icons.packs.find(candidate => candidate.id === pack)

  return {
    count: info?.count ?? data.icons.names[pack].length,
    prefix: info?.prefix ?? '',
    version: info?.version ?? 'unknown'
  }
}

const squashedRemovals = (removed: ReadonlyMap<string, string>): Map<string, string | null> => {
  const squashed = new Map<string, string | null>()

  for (const [alias, replacement] of removed) {
    const key = squash(alias)
    const existing = squashed.get(key)

    squashed.set(key, existing === undefined || existing === replacement ? replacement : null)
  }

  return squashed
}

/** Single letters and bare numbers from removed names, such as the 2 in trash-2, match too broadly. */
const isKeywordWord = (word: string): boolean => {
  if (word.length < 2) return false

  for (const char of word) if (!isDigit(char)) return true

  return false
}

/** Removed names become search keywords for the icon that replaced them. */
const addRemovedKeywords = (index: IconIndex, removed: ReadonlyMap<string, string>): void => {
  const brandStart = `${index.brandPrefix}:`

  for (const [alias, replacement] of removed) {
    const isBrand = replacement.startsWith(brandStart)
    const entry = index.byKey[isBrand ? 'brand' : 'lucide'].get(
      isBrand ? replacement.slice(brandStart.length) : replacement
    )

    if (!entry) continue

    const aliasKey = isBrand && alias.startsWith(brandStart) ? alias.slice(brandStart.length) : alias

    for (const word of aliasKey.split('-')) {
      if (isKeywordWord(word) && !entry.words.includes(word)) entry.keywords.add(word)
    }
  }
}

const iconIndex = (data: LumenData): IconIndex => {
  const cached = indexCache.get(data)

  if (cached) return cached

  const packs = { brand: packInfo(data, 'brand'), lucide: packInfo(data, 'lucide') }
  const brandPrefix = packs.brand.prefix || 'brand'
  const lucide = entriesFor('lucide', data.icons.names.lucide, brandPrefix)
  const brand = entriesFor('brand', data.icons.names.brand, brandPrefix)

  const index: IconIndex = {
    brandPrefix,
    byKey: {
      brand: new Map(brand.map(entry => [entry.key, entry])),
      lucide: new Map(lucide.map(entry => [entry.key, entry]))
    },
    componentNames: new Set(data.components.map(component => component.name)),
    entries: { brand, lucide },
    packs,
    removedNative: new Map(Object.entries(data.icons.removedAliases.native)),
    removedSquashed: squashedRemovals(new Map(Object.entries(data.icons.removedAliases.web))),
    removedWeb: new Map(Object.entries(data.icons.removedAliases.web)),
    webAliases: new Map(Object.entries(data.icons.webAliases))
  }

  addRemovedKeywords(index, index.removedWeb)

  addRemovedKeywords(index, index.removedNative)

  indexCache.set(data, index)

  return index
}

// --- Identifiers of the generated native, Dioxus and React Native icon catalogs -------------------
// These mirror scripts/generate-platform-icons.mjs and scripts/generate-dioxus-icons.mjs.

const camelIdentifier = (name: string): string => {
  const parts: string[] = []
  let index = 0

  while (index < name.length) {
    const char = name.charAt(index)
    const next = name.charAt(index + 1)

    if ((char === '-' || char === ':') && isLowerOrDigit(next)) {
      parts.push(next.toUpperCase())

      index += 2
    } else {
      parts.push(char)

      index += 1
    }
  }

  return parts.join('')
}

const safeCamelIdentifier = (name: string): string => {
  const identifier = camelIdentifier(name)

  return isDigit(identifier.charAt(0)) ? `icon${identifier}` : identifier
}

const swiftKeywords = new Set(['import', 'repeat', 'subscript'])

const swiftCaseName = (name: string): string => {
  const identifier = safeCamelIdentifier(name)

  return swiftKeywords.has(identifier) ? `\`${identifier}\`` : identifier
}

const pascalIdentifier = (name: string): string => {
  const identifier = safeCamelIdentifier(name)

  return `${identifier.charAt(0).toUpperCase()}${identifier.slice(1)}`
}

const dioxusConstant = (key: string): string => {
  const constant = key.toUpperCase().replaceAll('-', '_')

  return isDigit(constant.charAt(0)) ? `ICON_${constant}` : constant
}

const iconUsage = (entry: IconEntry): IconUsage => {
  const graphic = `Lumen${pascalIdentifier(entry.name)}IconGraphic`
  const reactNativeGraphic = `import { ${graphic} } from '@santi020k/lumen-react-native/icons/${entry.name.replaceAll(':', '-')}'`

  return {
    compose: `LumenIcon(name = LumenIcons.${pascalIdentifier(entry.name)})`,
    dioxus: `Icon { icon: &icons::${entry.pack}::${dioxusConstant(entry.key)} }`,
    dioxusName: `Icon { name: "${entry.name}" }`,
    elements: `<lumen-icon name="${entry.name}"></lumen-icon>`,
    harmonyos: `import { LumenIcon, LumenIconName } from '@santi020k/lumen-arkui'\n\nLumenIcon({ name: LumenIconName.${pascalIdentifier(entry.name)} })`,
    reactNative: `${reactNativeGraphic}\n\n<LumenIcon icon={${graphic}} />`,
    reactNativeGraphic,
    swiftui: `LumenIcon(name: .${swiftCaseName(entry.name)})`,
    web: `<Icon name="${entry.name}" />`,
    wearos: `import com.santi020k.lumen.LumenIcon\nimport com.santi020k.lumen.LumenIcons\n\nLumenIcon(name = LumenIcons.${pascalIdentifier(entry.name)})`,
    widgetkit: null
  }
}

/** A static definition that shares a component's name, such as Calendar, gets an Icon suffix. */
const reactIconBinding = (entry: IconEntry, index: IconIndex) => {
  const exportName = pascalIdentifier(entry.name)
  const binding = index.componentNames.has(exportName) ? `${exportName}Icon` : exportName
  const specifier = binding === exportName ? exportName : `${exportName} as ${binding}`

  return { binding, specifier }
}

/** Exact catalog lookup for component examples. Brand icons only resolve by name after registration. */
export const webExampleIcon = (name: string, data: LumenData) => {
  const index = iconIndex(data)
  const entry = entryForName(index.webAliases.get(name) ?? name, index)

  if (!entry) return

  return {
    name: entry.name,
    react: entry.pack === 'lucide' ? reactIconBinding(entry, index) : undefined
  }
}

const reactIconCode = (entry: IconEntry, index: IconIndex): string => {
  if (entry.pack === 'brand') return `import { Icon } from '@santi020k/lumen-react'\n\n<Icon name="${entry.name}" />`

  const { binding, specifier } = reactIconBinding(entry, index)

  return `import { Icon, ${specifier} } from '@santi020k/lumen-react/icons'\n\n<Icon icon={${binding}} />`
}

const targetIconCode: Record<LumenIconFramework, (entry: IconEntry, index: IconIndex) => string | null> = {
  astro: entry => iconUsage(entry).web,
  compose: entry => iconUsage(entry).compose,
  dioxus: entry => iconUsage(entry).dioxus,
  elements: entry => iconUsage(entry).elements,
  harmonyos: entry => iconUsage(entry).harmonyos,
  react: reactIconCode,
  'react-native': entry => iconUsage(entry).reactNative,
  swiftui: entry => iconUsage(entry).swiftui,
  wearos: entry => iconUsage(entry).wearos,
  widgetkit: () => null
}

// --- Ranking ---------------------------------------------------------------------------------------

interface RankedEntry {
  entry: IconEntry
  matchedBy: IconMatchKind
  matchedTerms: number
  score: number
}

const termScore = (entry: IconEntry, term: string): { byName: boolean; score: number } => {
  // Single characters such as the 2 in trash-2 match many names, so they weigh less.
  if (entry.words.includes(term)) return { byName: true, score: term.length === 1 ? 5 : 20 }

  if (term.length > 1 && entry.words.some(word => word.startsWith(term))) return { byName: true, score: 10 }

  if (entry.keywords.has(term)) return { byName: false, score: 8 }

  // Words written without a separator, such as a query that joins trash and can.
  if (term.length > 4 && entry.words.some(word => word.length > 3 && term.startsWith(word))) {
    return { byName: true, score: 6 }
  }

  if (term.length > 2 && entry.key.includes(term)) return { byName: true, score: 4 }

  return { byName: false, score: 0 }
}

const rankEntry = (entry: IconEntry, key: string, terms: readonly string[]): RankedEntry | null => {
  let matchedTerms = 0
  let score = 0
  let byName = false

  for (const [position, term] of terms.entries()) {
    const result = termScore(entry, term)

    if (result.score === 0) continue

    matchedTerms++

    // The first word usually names the object, as trash does in trash-can.
    score += result.score + (position === 0 ? 2 : 0)

    byName ||= result.byName
  }

  if (matchedTerms === 0) return null

  if (key.length > 1 && entry.key.startsWith(key)) score += 15

  return { entry, matchedBy: byName ? 'name' : 'keyword', matchedTerms, score }
}

const compareRanked = (left: RankedEntry, right: RankedEntry): number =>
  right.matchedTerms - left.matchedTerms ||
  right.score - left.score ||
  left.entry.key.length - right.entry.key.length ||
  left.entry.name.localeCompare(right.entry.name)

const rankEntries = (entries: readonly IconEntry[], key: string, terms: readonly string[]): RankedEntry[] => {
  const ranked: RankedEntry[] = []

  for (const entry of entries) {
    const result = rankEntry(entry, key, terms)

    if (result) ranked.push(result)
  }

  return ranked.sort(compareRanked)
}

const queryTerms = (key: string): string[] => wordsOf(key).slice(0, maxQueryTerms)

// --- Name checks for lumen_validate -------------------------------------------------------------

export type IconNameStatus =
  | { kind: 'ok' }
  | { kind: 'removed'; removed: string; replacement: string }
  | { kind: 'unchecked' }
  | { catalog: string; key: string; kind: 'unknown'; pack: LumenIconPack }

const findRemovedWebName = (key: string, index: IconIndex): RemovedLookup | null => {
  const replacement = index.removedWeb.get(key) ?? index.removedNative.get(key)

  const resolved = replacement ?? index.removedSquashed.get(squash(key)) ?? null

  return resolved === null ? null : { removed: key, replacement: resolved }
}

/**
 * Resolve a literal icon name the way the Lumen 6 web runtime does. Names in registered custom packs
 * are `unchecked`; `brand:` names are checked against the bundled Font Awesome Free brands.
 */
export const iconNameStatus = (value: string, data: LumenData = loadLumenData()): IconNameStatus => {
  const index = iconIndex(data)
  const separator = value.indexOf(':')

  if (separator === -1) {
    const key = toIconKey(value)

    if (key === '') return { kind: 'unchecked' }

    if (index.byKey.lucide.has(key) || index.webAliases.has(key)) return { kind: 'ok' }

    const removed = findRemovedWebName(key, index)

    if (removed) return { kind: 'removed', ...removed }

    return { catalog: `Lucide ${index.packs.lucide.version}`, key, kind: 'unknown', pack: 'lucide' }
  }

  const prefix = toIconKey(value.slice(0, separator))
  const key = toIconKey(value.slice(separator + 1))
  const replacement = index.removedNative.get(`${prefix}:${key}`)

  if (replacement !== undefined) return { kind: 'removed', removed: `${prefix}:${key}`, replacement }

  if (prefix !== index.brandPrefix || key === '') return { kind: 'unchecked' }

  if (index.byKey.brand.has(key)) return { kind: 'ok' }

  return { catalog: `Font Awesome Free brands ${index.packs.brand.version}`, key, kind: 'unknown', pack: 'brand' }
}

/** Two-row edit distance that stops once every cell in a row exceeds `max`. */
const boundedDistance = (left: string, right: string, max: number): number => {
  let previous = Array.from({ length: right.length + 1 }, (_, column) => column)
  let current = new Array<number>(right.length + 1).fill(0)

  for (let row = 1; row <= left.length; row++) {
    let rowMinimum = row

    current[0] = row

    for (let column = 1; column <= right.length; column++) {
      const substitution = (previous[column - 1] ?? max) + (left.charAt(row - 1) === right.charAt(column - 1) ? 0 : 1)
      const value = Math.min((previous[column] ?? max) + 1, (current[column - 1] ?? max) + 1, substitution)

      current[column] = value

      rowMinimum = Math.min(rowMinimum, value)
    }

    if (rowMinimum > max) return max + 1

    const finished = current

    current = previous

    previous = finished
  }

  return previous[right.length] ?? max + 1
}

/** Up to `limit` names near an unknown icon key: close spellings first, then names sharing its words. */
export const nearestIconNames = (
  key: string,
  pack: LumenIconPack,
  data: LumenData = loadLumenData(),
  limit = 3
): string[] => {
  if (key === '' || key.length > maxSuggestionKeyLength) return []

  const entries = iconIndex(data).entries[pack]
  const maxDistance = Math.min(3, Math.max(1, Math.floor(key.length / 3)))
  const close: { distance: number; entry: IconEntry }[] = []

  for (const entry of entries) {
    if (Math.abs(entry.key.length - key.length) > maxDistance) continue

    const distance = boundedDistance(key, entry.key, maxDistance)

    if (distance <= maxDistance) close.push({ distance, entry })
  }

  close.sort((left, right) => left.distance - right.distance || left.entry.key.localeCompare(right.entry.key))

  // One-edit typos first, then names that share words, then wider spelling matches.
  const names: string[] = []

  const candidates = [
    ...close.filter(candidate => candidate.distance <= 1).map(candidate => candidate.entry.name),
    ...rankEntries(entries, key, queryTerms(key)).map(ranked => ranked.entry.name),
    ...close.filter(candidate => candidate.distance > 1).map(candidate => candidate.entry.name)
  ]

  for (const name of candidates) {
    if (names.length >= limit) break

    if (!names.includes(name)) names.push(name)
  }

  return names
}

// --- lumen_search_icons ---------------------------------------------------------------------------

interface ParsedQuery {
  key: string
  /** Each whitespace- or comma-separated name when an unprefixed query lists several icons. */
  names: string[]
  packs: LumenIconPack[]
  prefix: string | null
}

const listedNames = (query: string): string[] => {
  const names = new Set<string>()

  for (const token of query.split(/[\s,]+/)) {
    const key = toIconKey(token)

    if (key) names.add(key)
  }

  return names.size > 1 ? [...names].slice(0, maxListedNames) : []
}

const parseQuery = (query: string, index: IconIndex, pack: LumenIconPack | undefined): ParsedQuery => {
  const separator = query.indexOf(':')
  const prefix = separator === -1 ? null : toIconKey(query.slice(0, separator))
  const key = toIconKey(separator === -1 ? query : query.slice(separator + 1))
  const requested: readonly LumenIconPack[] = pack ? [pack] : lumenIconPacks

  return {
    key,
    names: separator === -1 ? listedNames(query) : [],
    packs: requested.filter(candidate => prefix !== index.brandPrefix || candidate === 'brand'),
    prefix
  }
}

const findRemoved = (parsed: ParsedQuery, index: IconIndex): RemovedLookup | null => {
  if (parsed.packs.includes('brand') && (parsed.prefix === index.brandPrefix || parsed.prefix === null)) {
    const removed = `${index.brandPrefix}:${parsed.key}`
    const replacement = index.removedNative.get(removed)

    if (replacement !== undefined && (parsed.prefix !== null || !parsed.packs.includes('lucide'))) {
      return { removed, replacement }
    }
  }

  if (
    parsed.prefix !== null ||
    !parsed.packs.includes('lucide') ||
    index.byKey.lucide.has(parsed.key) ||
    index.webAliases.has(parsed.key)
  ) {
    return null
  }

  return findRemovedWebName(parsed.key, index)
}

const entryForName = (name: string, index: IconIndex): IconEntry | undefined => {
  const brandStart = `${index.brandPrefix}:`

  return name.startsWith(brandStart)
    ? index.byKey.brand.get(name.slice(brandStart.length))
    : index.byKey.lucide.get(name)
}

/** Usage snippets for one canonical name, such as `trash` or `brand:github`. */
export const iconUsageFor = (name: string, data: LumenData = loadLumenData()): IconUsage | undefined => {
  const entry = entryForName(name, iconIndex(data))

  return entry ? iconUsage(entry) : undefined
}

interface LeadingMatches {
  matches: { entry: IconEntry; matchedBy: IconMatchKind }[]
  /** Listed names with no exact, alias or replacement match. */
  unmatchedNames: string[]
}

const leadingMatches = (parsed: ParsedQuery, index: IconIndex, removed: RemovedLookup | null): LeadingMatches => {
  const leading: { entry: IconEntry; matchedBy: IconMatchKind }[] = []
  const unmatchedNames: string[] = []

  const accepts = (entry: IconEntry | undefined): entry is IconEntry =>
    entry !== undefined && parsed.packs.includes(entry.pack)

  const add = (entry: IconEntry | undefined, matchedBy: IconMatchKind): void => {
    if (accepts(entry) && !leading.some(match => match.entry === entry)) {
      leading.push({ entry, matchedBy })
    }
  }

  add(removed ? entryForName(removed.replacement, index) : undefined, 'replacement')

  const aliasTarget = parsed.prefix === null ? index.webAliases.get(parsed.key) : undefined

  add(aliasTarget === undefined ? undefined : index.byKey.lucide.get(aliasTarget), 'web-alias')

  for (const pack of parsed.packs) add(index.byKey[pack].get(parsed.key), 'exact')

  // A query that lists several names, such as "menu plus search", returns each named icon first.
  for (const name of parsed.names) {
    const alias = index.webAliases.get(name)
    const renamed = findRemovedWebName(name, index)
    const exact = parsed.packs.map(pack => index.byKey[pack].get(name))
    const aliased = alias === undefined ? undefined : index.byKey.lucide.get(alias)
    const replacement = renamed ? entryForName(renamed.replacement, index) : undefined

    for (const entry of exact) add(entry, 'exact')

    add(aliased, 'web-alias')

    add(replacement, 'replacement')

    if (![...exact, aliased, replacement].some(accepts)) unmatchedNames.push(name)
  }

  return { matches: leading, unmatchedNames }
}

const harmonyOsNote =
  'HarmonyOS ArkUI: import LumenIcon and LumenIconName from @santi020k/lumen-arkui; the pilot includes the shared Lucide and brand catalog. Set label for meaningful icons and leave decorative icons unlabeled.'

const widgetKitNote =
  'WidgetKit: canonical icon usage is unavailable (null). The focused LumenWidgetUI product uses LumenWidgetIcon(systemName:) with SF Symbols; Lucide and brand names are not SF Symbol identifiers.'

const wearOsNote =
  'Wear OS: lumen-compose-wear exposes the Compose foundation. Add com.santi020k:lumen-compose-icons at the same version and use LumenIcon with LumenIcons references for canonical icons inside the wearable theme.'

const webBrandNote =
  'Brand icons: call registerLumenBrandIcons() from @santi020k/lumen-icons-brand once before rendering brand: names.'

const bundledBrandNote = 'Brand icons: this adapter bundles them.'

/** Usage notes for one target, when lumen_search_icons gets `framework`. */
const targetNotes: Record<LumenIconFramework, { brand: string | null; usage: string }> = {
  astro: {
    brand: webBrandNote,
    usage:
      'Astro: import { Icon } from @santi020k/lumen-astro; it renders the named icon at build time. Pass label for meaningful icons.'
  },
  compose: {
    brand: bundledBrandNote,
    usage:
      'Compose: LumenIcon comes from com.santi020k:lumen-compose and LumenIcons from com.santi020k:lumen-compose-icons, both in package com.santi020k.lumen; each LumenIcons property keeps only that icon in the app. LumenIcon(imageVector:) takes an app-provided ImageVector.'
  },
  dioxus: {
    brand: 'Brand icons: enable the lumen-dioxus brand-icons feature.',
    usage:
      'Dioxus: icons comes from lumen_dioxus::prelude; Icon { name: "…" } lookups need the default icon-names feature.'
  },
  elements: {
    brand: webBrandNote,
    usage: 'Web Components: <lumen-icon> renders after defineLumenElements() from @santi020k/lumen-elements/define.'
  },
  harmonyos: { brand: null, usage: harmonyOsNote },
  react: {
    brand:
      'Brand icons have no static export: call registerLumenBrandIcons() from @santi020k/lumen-icons-brand once, then render <Icon name> from @santi020k/lumen-react.',
    usage:
      'React: static exports from @santi020k/lumen-react/icons keep only the imported icons in the bundle. For runtime names, <Icon name> from @santi020k/lumen-react loads the selected icon on demand. The first request also loads the module map. Pass label for meaningful icons.'
  },
  'react-native': {
    brand: bundledBrandNote,
    usage:
      'React Native: import Lumen<Name>IconGraphic from @santi020k/lumen-react-native/icons/<name> and pass it as icon to LumenIcon, LumenIconButton or any component icon prop from @santi020k/lumen-react-native. Only names chosen at runtime need LumenIcon name from @santi020k/lumen-react-native/icons, which bundles the whole catalog.'
  },
  swiftui: {
    brand: 'Brand icons are included in LumenIcons.',
    usage:
      'SwiftUI: link and import LumenUI and LumenIcons for LumenIcon(name:) and LumenIconName. For SF Symbols, LumenIcon(systemName:) needs only LumenUI.'
  },
  wearos: { brand: null, usage: wearOsNote },
  widgetkit: { brand: null, usage: widgetKitNote }
}

const catalogNote = (index: IconIndex): string => {
  const { brand, lucide } = index.packs

  return `Catalog: Lucide ${lucide.version} (${lucide.count} icons) and Font Awesome Free brands ${brand.version} (${brand.count} icons, prefix ${index.brandPrefix}:).`
}

const searchNotes = (
  index: IconIndex,
  hasBrand: boolean,
  removed: RemovedLookup | null,
  framework: LumenIconFramework | undefined
): string[] => {
  const notes = framework
    ? [catalogNote(index), targetNotes[framework].usage]
    : [
        catalogNote(index),
        'Web: Astro imports Icon from @santi020k/lumen-astro; React imports Icon and the PascalCase icon from @santi020k/lumen-react/icons; Web Components render <lumen-icon> after defineLumenElements(). Pass framework for one snippet per match.',
        'Native: React Native passes a per-icon graphic from @santi020k/lumen-react-native/icons/<name> to LumenIcon icon={...}; LumenIcon name from @santi020k/lumen-react-native/icons takes the same names. ' +
          'SwiftUI uses LumenIconName from the LumenIcons product and Compose LumenIcons from lumen-compose-icons; LumenIcon(systemName:) still takes SF Symbols on SwiftUI and LumenIcon(imageVector:) an app-provided ImageVector on Compose.',
        'Dioxus: icons comes from lumen_dioxus::prelude; name lookups need the default icon-names feature.',
        harmonyOsNote,
        widgetKitNote,
        wearOsNote
      ]

  const brandNote = framework
    ? targetNotes[framework].brand
    : 'Brand icons: call registerLumenBrandIcons() from @santi020k/lumen-icons-brand once on the web and enable the lumen-dioxus brand-icons feature; React Native, SwiftUI application, Compose, and ArkUI adapters bundle them.'

  if (hasBrand && brandNote) notes.push(brandNote)

  if (removed) notes.unshift(`Lumen 6 removed "${removed.removed}"; use "${removed.replacement}".`)

  return notes
}

// Text lists one line per match; multi-line snippets join their non-empty lines.
const singleLine = (code: string): string =>
  code
    .split('\n')
    .filter(line => line.trim() !== '')
    .join('; ')

const formatMatchLines = (report: IconSearchReport): string[] =>
  'framework' in report
    ? report.matches.map(
        match =>
          `- ${match.name} (${match.pack}, ${match.matchedBy}): ${match.code === null ? 'no canonical usage on this target' : singleLine(match.code)}`
      )
    : report.matches.map(
        match =>
          `- ${match.name} (${match.pack}, ${match.matchedBy}): ${match.usage.web} | ${match.usage.elements} | ${match.usage.swiftui} | ${match.usage.compose}`
      )

const formatSearch = (report: IconSearchReport): string => {
  const lines: string[] = []

  if (report.removedAlias && report.replacedBy) {
    lines.push(`"${report.removedAlias}" was removed in Lumen 6. Use "${report.replacedBy}" instead.`)
  }

  if (report.total === 0) {
    lines.push(
      `No Lumen icons match "${report.query}". Try one word of the name, such as "arrow" or "user", or another pack.`
    )

    return lines.join('\n')
  }

  const shown = report.total > report.matches.length ? ` (showing ${report.matches.length})` : ''
  const target = 'framework' in report ? ` for ${report.framework}` : ''

  lines.push(
    `${report.total} icon match(es) for "${report.query}"${target}${shown}:`,
    ...formatMatchLines(report),
    '',
    ...report.notes
  )

  return lines.join('\n')
}

interface RankedMatch {
  entry: IconEntry
  matchedBy: IconMatchKind
  score: number
}

const buildReport = (
  ranked: readonly RankedMatch[],
  fields: Omit<AllTargetsReport, 'matches'>,
  index: IconIndex,
  framework: LumenIconFramework | undefined
): IconSearchReport => {
  if (!framework) {
    return {
      ...fields,
      matches: ranked.map(({ entry, matchedBy, score }) => ({
        matchedBy,
        name: entry.name,
        pack: entry.pack,
        score,
        usage: iconUsage(entry)
      }))
    }
  }

  const matches: TargetReport['matches'] = ranked.map(({ entry, matchedBy, score }) => ({
    code: targetIconCode[framework](entry, index),
    matchedBy,
    name: entry.name,
    pack: entry.pack,
    score
  }))

  return { ...fields, framework, matches }
}

/** Rank canonical Lumen icon names for a name, former name, or keyword query. */
export const searchIcons = (
  args: {
    framework?: LumenIconFramework | undefined
    limit?: number | undefined
    pack?: LumenIconPack | undefined
    query: string
  },
  data: LumenData = loadLumenData()
): LumenToolResult<IconSearchReport> => {
  const query = args.query.trim().slice(0, maxIconQueryLength)
  const limit = Math.max(1, Math.min(Math.trunc(args.limit ?? defaultLimit), maxLimit))
  const packField = args.pack ? { pack: args.pack } : {}

  if (!query) {
    const empty = { limit, matches: [], notes: [], ...packField, query, total: 0 }

    return {
      data: args.framework ? { ...empty, framework: args.framework } : empty,
      isError: true,
      text: 'Provide a non-empty icon name or keyword.'
    }
  }

  const index = iconIndex(data)
  const parsed = parseQuery(query, index, args.pack)
  const removed = findRemoved(parsed, index)
  const { matches: leading, unmatchedNames } = leadingMatches(parsed, index, removed)
  const seen = new Set(leading.map(match => match.entry.name))

  const terms = queryTerms(parsed.key)

  // A list of three or more names that all resolved is an icon list, not a phrase such as "delete
  // user", so near misses would only add noise after the icons the agent asked for.
  const resolvedList = parsed.names.length > 2 && unmatchedNames.length === 0

  const ranked = resolvedList
    ? []
    : parsed.packs
        .flatMap(pack => rankEntries(index.entries[pack], parsed.key, terms))
        .filter(match => !seen.has(match.entry.name))
        .sort(compareRanked)

  // Leading matches score 100; ranked scores stay below them.
  const all: RankedMatch[] = [
    ...leading.map(match => ({ ...match, score: 100 })),
    ...ranked.map(({ entry, matchedBy, score }) => ({ entry, matchedBy, score: Math.min(99, score) }))
  ]

  const shown = all.slice(0, limit)

  const report = buildReport(
    shown,
    {
      limit,
      notes:
        all.length === 0
          ? []
          : searchNotes(
              index,
              shown.some(match => match.entry.pack === 'brand'),
              removed,
              args.framework
            ),
      ...packField,
      query,
      ...(removed ? { removedAlias: removed.removed, replacedBy: removed.replacement } : {}),
      total: all.length
    },
    index,
    args.framework
  )

  return { data: report, text: formatSearch(report) }
}
