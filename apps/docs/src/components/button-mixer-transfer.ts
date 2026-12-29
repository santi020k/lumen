import { maxCollectionLength, maxNameLength, parseSavedMixes, type SavedMix } from './button-mixer'
import { fields, metrics, modes, parseOverrides, parseTokens, states, type Tokens } from './button-mixer-tokens'

const shareFragment = 'button-mixer'
// Version 1 carries a mix alone. Version 2 adds the shared button tokens; both stay readable.
const shareVersion = '1'
const tokenShareVersion = '2'
// Fragments never reach a server, so the bound only needs to hold the largest valid mix plus tokens.
export const maxShareLength = 8192
export const maxImportBytes = 256 * 1024
const exportFormat = 'lumen-button-mixer'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isBase64Url = (value: string) => {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    const valid =
      (code >= 48 && code <= 57) ||
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      code === 45 ||
      code === 95
    if (!valid) return false
  }
  return value.length > 0
}

// Trims by code point so emoji and other astral characters never split into lone surrogates.
export function clipText(value: string, max: number) {
  let text = ''
  for (const character of value) {
    if (text.length + character.length > max) break
    text += character
  }
  return text.trimEnd()
}

function encodeBase64Url(text: string) {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').split('=')[0] ?? ''
}

function decodeBase64Url(value: string) {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

/** Validates one mix with the same rules as stored presets. */
function normalizeMix(value: unknown): SavedMix | undefined {
  try {
    return parseSavedMixes(JSON.stringify([value]))[0]
  } catch {
    return undefined
  }
}

const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key))

const metricKeys: readonly string[] = metrics.map(({ key }) => key)

/**
 * Validates a received token package. Unlike `parseTokens`, which drops bad fields, any unknown key or
 * invalid value rejects the whole package, so a damaged link or file never applies half its tokens.
 */
function readTokens(value: unknown): Tokens | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, [...metricKeys, 'states'])) return undefined
  const tokens = parseTokens(value)
  for (const key of metricKeys) if (value[key] !== undefined && !(key in tokens)) return undefined
  const colors = value.states
  if (colors === undefined) return tokens
  if (!isRecord(colors) || !hasOnlyKeys(colors, states) || !parseOverrides(colors)) return undefined
  for (const entry of Object.values(colors)) {
    if (!isRecord(entry) || !hasOnlyKeys(entry, modes)) return undefined
    for (const palette of Object.values(entry))
      if (!isRecord(palette) || !hasOnlyKeys(palette, fields)) return undefined
  }
  return tokens
}

// Links leave the device, so they carry only the design. Favorite and collection stay private.
const shareable = (item: SavedMix): SavedMix => ({
  name: clipText(item.name.trim() || item.design.label, maxNameLength),
  base: item.base,
  design: item.design,
  settings: item.settings
})

const withoutMetadata = ({ name, base, design, settings }: SavedMix): SavedMix => ({ name, base, design, settings })

// Export files are the user's own backup, so they keep valid metadata and omit false or empty values.
const exportable = (item: SavedMix): SavedMix => {
  const entry = shareable(item)
  if (item.favorite === true) entry.favorite = true
  if (typeof item.collection !== 'string') return entry
  const collection = clipText(item.collection.trim(), maxCollectionLength)
  // Reuse the storage rules, which also reject control characters, so every export imports back.
  const checked = collection ? normalizeMix({ ...entry, collection }) : undefined
  if (checked?.collection) entry.collection = checked.collection
  return entry
}

/**
 * Returns the fragment, without `#`, that restores this mix. Passing `tokens`, even `{}`, writes a version 2
 * link that also restores the shared button tokens; without it the link stays version 1.
 */
export function encodeShare(item: SavedMix, tokens?: Tokens) {
  const payload = encodeBase64Url(JSON.stringify(shareable(item)))
  if (tokens === undefined) return `${shareFragment}?v=${shareVersion}&mix=${payload}`
  const shared = encodeBase64Url(JSON.stringify(parseTokens(tokens)))
  return `${shareFragment}?v=${tokenShareVersion}&mix=${payload}&tokens=${shared}`
}

/** Builds a share URL from any page URL, including `file:` previews, by replacing its fragment. */
export function shareUrl(href: string, item: SavedMix, tokens?: Tokens) {
  const index = href.indexOf('#')
  return `${index === -1 ? href : href.slice(0, index)}#${encodeShare(item, tokens)}`
}

/** `tokens` is present only for version 2 links; `{}` means the sender shared no token overrides. */
type ShareResult = { kind: 'none' } | { kind: 'invalid' } | { kind: 'mix'; mix: SavedMix; tokens?: Tokens }

export function decodeShare(hash: string): ShareResult {
  const fragment = hash.startsWith('#') ? hash.slice(1) : hash
  const prefix = `${shareFragment}?`
  if (!fragment.startsWith(prefix)) return { kind: 'none' }
  if (fragment.length > maxShareLength) return { kind: 'invalid' }
  const params = new URLSearchParams(fragment.slice(prefix.length))
  const version = params.get('v')
  const payload = params.get('mix')
  const shared = params.get('tokens')
  if (payload === null || !isBase64Url(payload)) return { kind: 'invalid' }
  if (version === shareVersion ? params.has('tokens') : version !== tokenShareVersion) return { kind: 'invalid' }
  if (version === tokenShareVersion && (shared === null || !isBase64Url(shared))) return { kind: 'invalid' }
  try {
    const parsed = normalizeMix(JSON.parse(decodeBase64Url(payload)))
    if (!parsed) return { kind: 'invalid' }
    // A link never sets library metadata, even when a hand-made payload includes it.
    const mix = withoutMetadata(parsed)
    if (shared === null) return { kind: 'mix', mix }
    const tokens = readTokens(JSON.parse(decodeBase64Url(shared)))
    return tokens ? { kind: 'mix', mix, tokens } : { kind: 'invalid' }
  } catch {
    return { kind: 'invalid' }
  }
}

/** Passing `tokens`, even `{}`, writes a version 2 file that also carries the shared button tokens. */
export function exportMixes(items: SavedMix[], tokens?: Tokens) {
  const presets = items.map(exportable)
  const file =
    tokens === undefined
      ? { format: exportFormat, version: 1, presets }
      : { format: exportFormat, version: 2, tokens: parseTokens(tokens), presets }
  return `${JSON.stringify(file, null, 2)}\n`
}

export function exportFileName(name?: string) {
  if (name === undefined) return 'lumen-button-presets.json'
  let slug = ''
  for (const character of name.toLowerCase()) {
    if (/[\p{L}\p{N}]/u.test(character)) slug += character
    else if (!slug.endsWith('-')) slug += '-'
  }
  slug = slug.replace(/^-|-$/g, '')
  return `lumen-button-${slug || 'preset'}.json`
}

/**
 * `tokens` is present only for version 2 export files. A version 2 file with valid tokens succeeds even
 * when it holds no usable presets, because the tokens alone are worth importing.
 */
type ImportResult =
  { ok: true; mixes: SavedMix[]; rejected: number; tokens?: Tokens } | { ok: false; reason: 'invalid' | 'empty' }

/** Accepts an export file, a bare array or a single preset; malformed entries are counted, not trusted. */
export function parseImport(text: string): ImportResult {
  if (text.length > maxImportBytes) return { ok: false, reason: 'invalid' }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  let entries: unknown[]
  let tokens: Tokens | undefined
  if (Array.isArray(data)) entries = data
  else if (isRecord(data) && 'presets' in data) {
    if (data.format !== exportFormat || !Array.isArray(data.presets)) return { ok: false, reason: 'invalid' }
    if (data.version === 1) {
      if ('tokens' in data) return { ok: false, reason: 'invalid' }
    } else if (data.version === 2) {
      tokens = readTokens(data.tokens)
      if (!tokens) return { ok: false, reason: 'invalid' }
    } else return { ok: false, reason: 'invalid' }
    entries = data.presets
  } else if (isRecord(data)) entries = [data]
  else return { ok: false, reason: 'invalid' }
  const mixes: SavedMix[] = []
  for (const entry of entries) {
    const mix = normalizeMix(entry)
    if (mix) mixes.push(mix)
  }
  const rejected = entries.length - mixes.length
  if (tokens && (mixes.length || !entries.length)) return { ok: true, mixes, rejected, tokens }
  if (mixes.length === 0) return { ok: false, reason: 'empty' }
  return { ok: true, mixes, rejected }
}

export const fingerprint = (item: SavedMix) => {
  const { base, design, settings } = normalizeMix(item) ?? item
  return JSON.stringify({ base, design, settings })
}

// Duplicate matching also compares favorite and collection, so an import that only reorganizes a
// preset is kept. `fingerprint` stays design-only for comparing the editor with a saved preset.
const duplicateKey = (item: SavedMix) => {
  const { base, design, settings, favorite, collection } = normalizeMix(item) ?? item
  return JSON.stringify({ base, design, settings, favorite: favorite === true, collection: collection ?? '' })
}

const renamedName = (name: string, count: number) => {
  const suffix = ` (${count})`
  return `${clipText(name, maxNameLength - suffix.length)}${suffix}`
}

export function uniqueName(name: string, taken: ReadonlySet<string>) {
  if (!taken.has(name)) return name
  for (let count = 2; ; count++) {
    const candidate = renamedName(name, count)
    if (!taken.has(candidate)) return candidate
  }
}

/** True when `candidate` is `name` itself or a name `uniqueName` could have produced from it, such as `A (2)`. */
function isNameVariant(candidate: string, name: string) {
  if (candidate === name) return true
  if (!candidate.endsWith(')')) return false
  const open = candidate.lastIndexOf(' (')
  if (open === -1) return false
  const digits = candidate.slice(open + 2, -1)
  if (digits.length === 0 || digits.length > 6 || digits.startsWith('0')) return false
  for (let index = 0; index < digits.length; index++) {
    const code = digits.charCodeAt(index)
    if (code < 48 || code > 57) return false
  }
  const count = Number(digits)
  return count >= 2 && renamedName(name, count) === candidate
}

export interface MergeResult {
  next: SavedMix[]
  added: SavedMix[]
  renamed: number
  duplicates: number
  full: number
}

/** Appends imports without overwriting: identical presets are skipped and name clashes get a suffix. */
export function mergeMixes(existing: SavedMix[], incoming: SavedMix[], max: number): MergeResult {
  const next = [...existing]
  const added: SavedMix[] = []
  const taken = new Set(existing.map(item => item.name))
  // A preset is a duplicate when the same design is already stored under its name or under a suffixed
  // rename of it, such as `A (2)` from an earlier import. Identical designs under other names are kept.
  const namesByDesign = new Map<string, string[]>()
  const remember = (design: string, name: string) => {
    const names = namesByDesign.get(design)
    if (names) names.push(name)
    else namesByDesign.set(design, [name])
  }
  for (const item of existing) remember(duplicateKey(item), item.name)
  let renamed = 0
  let duplicates = 0
  let full = 0
  for (const item of incoming) {
    const design = duplicateKey(item)
    if (namesByDesign.get(design)?.some(name => isNameVariant(name, item.name))) {
      duplicates++
      continue
    }
    if (next.length >= max) {
      full++
      continue
    }
    const name = uniqueName(item.name, taken)
    if (name !== item.name) renamed++
    const entry = { ...item, name }
    taken.add(name)
    remember(design, name)
    next.push(entry)
    added.push(entry)
  }
  return { next, added, renamed, duplicates, full }
}
