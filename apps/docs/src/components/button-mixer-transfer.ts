import { maxNameLength, parseSavedMixes, type SavedMix } from './button-mixer'

const shareFragment = 'button-mixer'
const shareVersion = '1'
export const maxShareLength = 4096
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

const shareable = (item: SavedMix): SavedMix => ({
  name: clipText(item.name.trim() || item.design.label, maxNameLength),
  base: item.base,
  design: item.design,
  settings: item.settings
})

/** Returns the fragment, without `#`, that restores this mix. */
export function encodeShare(item: SavedMix) {
  const payload = encodeBase64Url(JSON.stringify(shareable(item)))
  return `${shareFragment}?v=${shareVersion}&mix=${payload}`
}

/** Builds a share URL from any page URL, including `file:` previews, by replacing its fragment. */
export function shareUrl(href: string, item: SavedMix) {
  const index = href.indexOf('#')
  return `${index === -1 ? href : href.slice(0, index)}#${encodeShare(item)}`
}

type ShareResult = { kind: 'none' } | { kind: 'invalid' } | { kind: 'mix'; mix: SavedMix }

export function decodeShare(hash: string): ShareResult {
  const fragment = hash.startsWith('#') ? hash.slice(1) : hash
  const prefix = `${shareFragment}?`
  if (!fragment.startsWith(prefix)) return { kind: 'none' }
  if (fragment.length > maxShareLength) return { kind: 'invalid' }
  const params = new URLSearchParams(fragment.slice(prefix.length))
  const payload = params.get('mix')
  if (params.get('v') !== shareVersion || payload === null || !isBase64Url(payload)) return { kind: 'invalid' }
  try {
    const mix = normalizeMix(JSON.parse(decodeBase64Url(payload)))
    return mix ? { kind: 'mix', mix } : { kind: 'invalid' }
  } catch {
    return { kind: 'invalid' }
  }
}

export function exportMixes(items: SavedMix[]) {
  return `${JSON.stringify({ format: exportFormat, version: 1, presets: items.map(shareable) }, null, 2)}\n`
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

type ImportResult = { ok: true; mixes: SavedMix[]; rejected: number } | { ok: false; reason: 'invalid' | 'empty' }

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
  if (Array.isArray(data)) entries = data
  else if (isRecord(data) && 'presets' in data) {
    if (data.format !== exportFormat || data.version !== 1 || !Array.isArray(data.presets))
      return { ok: false, reason: 'invalid' }
    entries = data.presets
  } else if (isRecord(data)) entries = [data]
  else return { ok: false, reason: 'invalid' }
  const mixes: SavedMix[] = []
  for (const entry of entries) {
    const mix = normalizeMix(entry)
    if (mix) mixes.push(mix)
  }
  if (mixes.length === 0) return { ok: false, reason: 'empty' }
  return { ok: true, mixes, rejected: entries.length - mixes.length }
}

export const fingerprint = (item: SavedMix) => {
  const { base, design, settings } = normalizeMix(item) ?? item
  return JSON.stringify({ base, design, settings })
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
  for (const item of existing) remember(fingerprint(item), item.name)
  let renamed = 0
  let duplicates = 0
  let full = 0
  for (const item of incoming) {
    const design = fingerprint(item)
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
