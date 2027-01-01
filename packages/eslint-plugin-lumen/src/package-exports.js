import { readFileSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'

import { scope } from './deprecations.js'

/** Folders that hold a package's implementation rather than its public entry points. */
export const internalSegments = new Set(['..', 'build', 'dist', 'internal', 'lib', 'node_modules', 'src'])

const sourceExtensions = ['.d.ts', '.d.mts', '.mjs', '.cjs', '.js', '.jsx', '.mts', '.cts', '.ts', '.tsx']

/**
 * @typedef {object} LumenSpecifier
 * @property {string} name Package name, such as `@santi020k/lumen-react`.
 * @property {string} subpath Export subpath, such as `.` or `./icons`.
 */

/**
 * Splits a Lumen module specifier into its package name and export subpath. Bundler queries such as `?raw` are
 * ignored. Returns undefined for anything that isn't a Lumen package.
 * @param {string} specifier
 * @returns {LumenSpecifier | undefined}
 */
export const parseLumenSpecifier = specifier => {
  if (!specifier.startsWith(`${scope}lumen`)) return

  const query = specifier.indexOf('?')
  const path = query < 0 ? specifier : specifier.slice(0, query)
  const slash = path.indexOf('/', scope.length)
  const name = slash < 0 ? path : path.slice(0, slash)

  if (name !== `${scope}lumen` && !name.startsWith(`${scope}lumen-`)) return

  return { name, subpath: slash < 0 ? '.' : `.${path.slice(slash)}` }
}

/**
 * Whether the subpath passes through a private folder. Used when the package's exports can't be read.
 * @param {string} subpath
 */
export const hasInternalSegment = subpath =>
  subpath
    .split('/')
    .slice(1)
    .some(segment => internalSegments.has(segment))

/** @param {unknown} value */
const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value)

// Orders pattern keys the way Node's PATTERN_KEY_COMPARE does: the longer prefix before `*` wins, then the longer key.
/** @param {string} a @param {string} b */
const comparePatternKeys = (a, b) => {
  const aStar = a.indexOf('*')
  const bStar = b.indexOf('*')
  const aBase = aStar < 0 ? a.length : aStar + 1
  const bBase = bStar < 0 ? b.length : bStar + 1

  if (aBase !== bBase) return bBase - aBase

  return b.length - a.length
}

/**
 * Whether `subpath` is a public entry point of a package with this `exports` field, following Node's rules for
 * exact keys, `*` patterns, legacy folder keys and `null` exclusions.
 * @param {unknown} exportsField The `exports` value from package.json.
 * @param {string} subpath
 * @returns {boolean}
 */
export const isExportedSubpath = (exportsField, subpath) => {
  if (typeof exportsField === 'string' || Array.isArray(exportsField)) return subpath === '.'
  if (!isRecord(exportsField)) return false

  const keys = Object.keys(exportsField)

  // An object of conditions, such as { import, types }, exports only the root.
  if (!keys.some(key => key.startsWith('.'))) return subpath === '.'

  if (!subpath.includes('*') && Object.hasOwn(exportsField, subpath)) return exportsField[subpath] !== null

  let best

  for (const key of keys) {
    const star = key.indexOf('*')

    if (star >= 0) {
      // Node allows one `*` per key.
      if (key.indexOf('*', star + 1) >= 0) continue

      const prefix = key.slice(0, star)
      const suffix = key.slice(star + 1)

      if (
        subpath.length >= key.length &&
        subpath.startsWith(prefix) &&
        subpath.endsWith(suffix) &&
        (best === undefined || comparePatternKeys(best, key) > 0)
      ) {
        best = key
      }
    } else if (
      key.endsWith('/') &&
      subpath.startsWith(key) &&
      (best === undefined || comparePatternKeys(best, key) > 0)
    ) {
      best = key
    }
  }

  return best !== undefined && exportsField[best] !== null
}

/**
 * Proposes the public entry point that a private path most likely means, such as `./icons` for `./dist/icons.js`.
 * Returns undefined when no exported subpath matches.
 * @param {unknown} exportsField
 * @param {string} subpath
 * @returns {string | undefined}
 */
export const suggestSubpath = (exportsField, subpath) => {
  const segments = subpath.split('/').slice(1)

  while (segments.length > 0 && internalSegments.has(segments[0] ?? '')) segments.shift()

  if (segments.length === 0) return isExportedSubpath(exportsField, '.') ? '.' : undefined

  let candidate = `./${segments.join('/')}`
  const extension = sourceExtensions.find(item => candidate.endsWith(item))

  if (extension) candidate = candidate.slice(0, -extension.length)

  if (candidate.endsWith('/index')) candidate = candidate.slice(0, -'/index'.length)
  if (candidate === '.' || candidate === './index') return isExportedSubpath(exportsField, '.') ? '.' : undefined

  return candidate !== subpath && isExportedSubpath(exportsField, candidate) ? candidate : undefined
}

/** @type {Map<string, { exports: unknown, mtimeMs: number }>} */
const manifestCache = new Map()

/** @param {string} path */
const readManifestExports = path => {
  let mtimeMs

  try {
    mtimeMs = statSync(path).mtimeMs
  } catch {
    return
  }

  const cached = manifestCache.get(path)

  if (cached?.mtimeMs === mtimeMs) return cached

  try {
    const manifest = JSON.parse(readFileSync(path, 'utf8'))
    const entry = { exports: isRecord(manifest) ? manifest.exports : undefined, mtimeMs }

    manifestCache.set(path, entry)

    return entry
  } catch {
    // Fall back to known internal paths when the manifest is unreadable or incomplete.
  }
}

/**
 * Finds the installed package's `exports` field by walking up `node_modules` folders from `fromDirectory`, as Node
 * resolves bare specifiers. Returns undefined when the package isn't installed or its manifest has no exports.
 * @param {string} name
 * @param {string} fromDirectory
 * @returns {{ exports: unknown } | undefined}
 */
export const findPackageExports = (name, fromDirectory) => {
  let directory = fromDirectory

  for (;;) {
    const entry = readManifestExports(join(directory, 'node_modules', ...name.split('/'), 'package.json'))

    if (entry) return entry.exports === undefined ? undefined : entry

    const parent = dirname(directory)

    if (parent === directory) return

    directory = parent
  }
}

/**
 * Directory that resolution starts from for the file ESLint is linting.
 * @param {{ cwd: string, filename: string, physicalFilename?: string }} context
 */
export const lintDirectory = context => {
  const filename = context.physicalFilename ?? context.filename

  return isAbsolute(filename) ? dirname(filename) : context.cwd
}
