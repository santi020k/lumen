import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { getLumenRegistryEntries, getLumenRegistryItem, type LumenRegistry, lumenRegistry } from './registry.js'

export type LumenWebFramework = 'astro' | 'elements' | 'react'

/** Short names people type for a recipe, mapped to the registry entry they mean. */
export const lumenAddAliases: Readonly<Record<string, string>> = {
  admin: 'dashboard-shell',
  dashboard: 'dashboard-shell',
  'app-shell': 'dashboard-shell',
  shell: 'dashboard-shell'
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Dependency names declared in the project's package.json, or an empty set when it cannot be read. */
export const readDependencies = async (directory: string): Promise<Set<string>> => {
  try {
    const manifest: unknown = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))

    if (!isRecord(manifest)) return new Set()

    return new Set(
      ['dependencies', 'devDependencies', 'peerDependencies'].flatMap(field => {
        const entries = manifest[field]

        return isRecord(entries) ? Object.keys(entries) : []
      })
    )
  } catch {
    return new Set()
  }
}

/**
 * Picks the web framework from the project's package.json: an installed Lumen adapter first, then the
 * host framework. Returns undefined when the project names none or more than one adapter.
 */
export const detectLumenFramework = async (directory: string): Promise<LumenWebFramework | undefined> => {
  const dependencies = await readDependencies(resolve(directory))
  const adapters = (['astro', 'react', 'elements'] as const).filter(framework =>
    dependencies.has(`@santi020k/lumen-${framework}`)
  )

  if (adapters.length === 1) return adapters[0]

  if (adapters.length > 1) return undefined

  if (dependencies.has('astro')) return 'astro'

  if (dependencies.has('react') || dependencies.has('next')) return 'react'

  if (dependencies.has('lit') || dependencies.has('vite')) return 'elements'

  return undefined
}

const minSuggestionWordLength = 3

/** Up to five registry names close to an unknown name, for a "did you mean" hint. */
export const suggestLumenRegistryNames = (name: string, registry: LumenRegistry = lumenRegistry): string[] => {
  const query = name.toLowerCase().replaceAll(/[\s_]+/gu, '-')
  // Ignore short fragments such as "a" or "to" that appear in most names, both as words and as the whole query.
  const words = query.split('-').filter(word => word.length >= minSuggestionWordLength)

  if (query.length < minSuggestionWordLength) return []

  return getLumenRegistryEntries(registry)
    .map(entry => {
      const candidate = entry.name.toLowerCase()
      const shared = words.filter(word => candidate.includes(word)).length
      const score = (candidate.startsWith(query) ? 3 : 0) + (candidate.includes(query) ? 2 : 0) + shared

      return { name: entry.name, score }
    })
    .filter(entry => entry.score > 0)
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name))
    .slice(0, 5)
    .map(entry => entry.name)
}

/**
 * Resolves aliases such as dashboard, and rejects every unknown name, with suggestions, before anything is
 * written. A registry entry with the alias's own name always wins over the alias.
 */
export const resolveLumenAddNames = (names: readonly string[], registry: LumenRegistry = lumenRegistry): string[] => {
  const unknown: string[] = []

  const resolved = names.map(name => {
    if (getLumenRegistryItem(name, registry)) return name

    const alias = lumenAddAliases[name.toLowerCase()]

    if (alias && getLumenRegistryItem(alias, registry)) return alias

    unknown.push(name)

    return name
  })

  if (!unknown.length) return resolved

  const suggestions = [...new Set(unknown.flatMap(name => suggestLumenRegistryNames(name, registry)))].slice(0, 5)

  throw new Error(
    `${unknown.length === 1 ? 'Unknown Lumen registry item' : 'Unknown Lumen registry items'}: ${unknown.join(', ')}.` +
      (suggestions.length ? ` Did you mean ${suggestions.join(', ')}?` : '') +
      ' Run lumen list recipes for recipe names.'
  )
}
