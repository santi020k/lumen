/**
 * Summarize an existing app's Lumen setup so a new page or a sibling app can match it: packages, the
 * appearance attributes of the root document and the code that changes them, Lumen stylesheets,
 * global CSS, and the components in use with their variant-like values.
 *
 * It reads the local file system, so only the stdio server and the `lumen context` CLI use it.
 * Hosted HTTP and Worker servers never register a tool that calls it.
 */
import { constants, type Dirent } from 'node:fs'
import { type FileHandle, lstat, open, opendir, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { extname, join, parse, relative, resolve, sep } from 'node:path'

import * as z from 'zod'

import type { LumenToolResult } from './tools.js'
import {
  type ImportScan,
  isIdentifierChar,
  isLumenSource,
  isVariantProp,
  isWhitespace,
  lineStarts,
  lumenComponentKey,
  positionOf,
  type ScannedTag,
  scanImports,
  scanMarkup,
  variantValue
} from './validation-scan.js'

/** Bounds on one scan, so a large tree or file can't make a call slow or memory hungry. */
export const lumenProjectScanLimits = {
  maxEntries: 20_000,
  maxFileBytes: 256 * 1024,
  maxFiles: 500,
  maxTotalBytes: 24 * 1024 * 1024
} as const

export type LumenProjectScanLimits = { [Key in keyof typeof lumenProjectScanLimits]: number }

/** Upper bound on a requested project path. */
export const maxProjectPathLength = 4_096

/** Reports are shared with the CLI. Inline context is sent with each component and setup request. */
export const maxProjectReportCharacters = 32_000
export const maxProjectContextCharacters = 2_000

const maxListedFiles = 3
const maxComponents = 80
const maxDocuments = 5
const maxRuntimeSetters = 20
const maxCustomProperties = 40
const maxStyleImports = 12
const maxCssFiles = 10
const maxAttributeSelectors = 12
const maxExcerptLength = 120
const maxValueLength = 120
const maxReportValues = 12
const maxRangeLength = 200
const maxSkippedNames = 5
const maxScanBack = 32
const maxMemberChain = 160

const skippedDirectories = new Set(['build', 'coverage', 'dist', 'node_modules'])
// JavaScript files count as markup: Next.js and Create React App write JSX in `.js`.
const markupExtensions = new Set([
  '.astro',
  '.cjs',
  '.htm',
  '.html',
  '.js',
  '.jsx',
  '.mdx',
  '.mjs',
  '.svelte',
  '.tsx',
  '.vue'
])
const scriptExtensions = new Set(['.cts', '.mts', '.ts'])
const styleExtensions = new Set(['.css', '.scss'])
const declarationSuffixes = ['.d.ts', '.d.mts', '.d.cts']

const lumenAdapters = [
  ['@santi020k/lumen-astro', 'astro'],
  ['@santi020k/lumen-react', 'react'],
  ['@santi020k/lumen-elements', 'elements']
] as const

type LumenProjectAdapter = (typeof lumenAdapters)[number][1]

const appFrameworkPackages = [
  'astro',
  'next',
  'nuxt',
  '@remix-run/react',
  'react-router',
  '@sveltejs/kit',
  'react',
  'preact',
  'vue',
  'svelte',
  'solid-js',
  'lit',
  'vite'
]

const dependencyFields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'] as const

// Lumen package names only, so a manifest key can never point a lookup outside node_modules.
const lumenPackageName = /^@santi020k\/lumen(?:-[a-z0-9]+)*$/u

/** The `<html>` attributes that choose Lumen's appearance; `class` carries the `dark` class too. */
const appearanceAttributes = [
  'data-theme',
  'data-lumen-preset',
  'data-lumen-palette',
  'data-lumen-scheme',
  'data-ui-density'
] as const
const classAttributes = new Set(['class', 'class:list', 'className'])
const attributeMethods = ['setAttribute', 'removeAttribute', 'toggleAttribute']
const datasetAttributes: Readonly<Record<string, string>> = {
  lumenPalette: 'data-lumen-palette',
  lumenPreset: 'data-lumen-preset',
  lumenScheme: 'data-lumen-scheme',
  theme: 'data-theme',
  uiDensity: 'data-ui-density'
}
// Lumen helpers that write data-theme and the dark class on <html>.
const themeHelpers = ['useThemeToggle', 'applyLumenRootTheme']
const classListMethods = ['add', 'remove', 'toggle']

// --- Output contract ------------------------------------------------------------------------------

const countsSchema = z.record(z.string(), z.int().min(1))

const componentUsageSchema = z.strictObject({
  count: z.int().min(1),
  /** Every file that renders the component, when more than `files` lists. */
  fileCount: z.int().min(1).optional(),
  files: z.array(z.string()),
  /** Variant-like props by value; `{expression}` keys are dynamic values. */
  props: z.record(z.string(), countsSchema).optional()
})

const positionSchema = z.strictObject({ file: z.string(), line: z.int().min(1) })

export const lumenProjectSummarySchema = z.strictObject({
  adapters: z.array(z.enum(['astro', 'react', 'elements'])),
  appFrameworks: z.array(z.string()),
  appearance: z.strictObject({
    documents: z.array(positionSchema.extend({ attributes: z.record(z.string(), z.string()) })),
    notes: z.array(z.string()),
    runtime: z.array(positionSchema.extend({ attribute: z.string(), code: z.string() }))
  }),
  components: z.record(z.string(), componentUsageSchema),
  name: z.string().nullable(),
  packages: z.array(z.strictObject({ installed: z.string().optional(), name: z.string(), range: z.string() })),
  root: z.string(),
  scan: z.strictObject({ files: z.int().min(0), notes: z.array(z.string()), truncated: z.boolean() }),
  styles: z.strictObject({
    globalCss: z.array(
      z.strictObject({
        attributeSelectors: z.array(z.string()),
        customProperties: z.array(z.string()),
        file: z.string(),
        uiOverrides: z.int().min(0)
      })
    ),
    lumenImports: z.array(positionSchema.extend({ componentStyles: z.int().min(0), imports: z.array(z.string()) })),
    pageBase: positionSchema.nullable()
  })
})

/** lumen_get_project returns the summary, or why the directory couldn't be read. */
export const lumenProjectOutputSchema = z.union([
  lumenProjectSummarySchema,
  z.strictObject({ found: z.literal(false), message: z.string() })
])

export type LumenProjectSummary = z.infer<typeof lumenProjectSummarySchema>
export type LumenComponentUsage = z.infer<typeof componentUsageSchema>
/** Component usage keyed by Lumen export name, or by tag name for `lumen-*` custom elements. */
export type LumenProjectComponents = Record<string, LumenComponentUsage>
export type LumenProjectResult = LumenProjectSummary | { found: false; message: string }

/** What lumen_validate compares a snippet with. */
export interface LumenProjectUsage {
  components: LumenProjectComponents
  /** Files left out because they hold exactly the code being validated. */
  excludedFiles: string[]
  root: string
  truncated: boolean
}

/** A project directory that can't be scanned; the message is safe to show the caller. */
export class LumenProjectError extends Error {
  override readonly name = 'LumenProjectError'
}

// --- File system ----------------------------------------------------------------------------------

type FileKind = 'markup' | 'script' | 'style'

interface ProjectFile {
  kind: FileKind
  path: string
  relativePath: string
}

interface ScanNotes {
  largeFiles: string[]
  symlinks: number
  unreadable: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const errorCode = (error: unknown): string | undefined =>
  isRecord(error) && typeof error.code === 'string' ? error.code : undefined

const errorReason = (error: unknown): string => {
  const code = errorCode(error)

  if (code === 'ENOENT') return 'it does not exist'

  if (code === 'EACCES' || code === 'EPERM') return 'permission was denied'

  if (code === 'ENOTDIR') return 'a parent is not a directory'

  return 'it could not be read'
}

const isInside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}${sep}`)

const portablePath = (root: string, path: string): string => relative(root, path).split(sep).join('/')

const clip = (value: string, length: number): string => (value.length > length ? `${value.slice(0, length)}…` : value)

const counted = (count: number, singular: string, plural: string): string =>
  `${count} ${count === 1 ? singular : plural}`

const byteSize = (bytes: number): string => {
  if (bytes % (1024 * 1024) === 0) return `${bytes / 1024 / 1024} MB`

  return bytes % 1024 === 0 ? `${bytes / 1024} KB` : counted(bytes, 'byte', 'bytes')
}

const fileKind = (name: string): FileKind | null => {
  if (declarationSuffixes.some(suffix => name.endsWith(suffix))) return null

  const extension = extname(name).toLowerCase()

  if (markupExtensions.has(extension)) return 'markup'

  if (scriptExtensions.has(extension)) return 'script'

  return styleExtensions.has(extension) ? 'style' : null
}

const isRegularFile = async (path: string): Promise<boolean> => {
  try {
    return (await lstat(path)).isFile()
  } catch {
    return false
  }
}

const realHomeDirectory = async (): Promise<string | undefined> => {
  try {
    return await realpath(homedir())
  } catch {
    return undefined
  }
}

/** Why a directory is too broad to scan as one app, or undefined when it may be scanned. */
const refusedRootReason = async (root: string): Promise<string | undefined> => {
  if (parse(root).root === root) return 'it is the root of the file system'

  return root === (await realHomeDirectory()) ? 'it is the home directory' : undefined
}

/**
 * The real directory to scan. Relative paths resolve from `cwd`; links in the path itself are resolved
 * once. Refuses the file system root and the home directory, and requires a package.json at the root,
 * so a call never walks a whole disk or a folder that is not an app.
 */
const resolveRoot = async (path: string | undefined, cwd: string): Promise<string> => {
  if (path !== undefined && path.length > maxProjectPathLength)
    throw new LumenProjectError(`The project path is longer than ${maxProjectPathLength} characters.`)

  const requested = resolve(cwd, path ?? '.')
  let root: string
  let directory: boolean

  try {
    root = await realpath(requested)
    directory = (await lstat(root)).isDirectory()
  } catch (error) {
    throw new LumenProjectError(`Can't read the project at ${requested}: ${errorReason(error)}.`, { cause: error })
  }

  if (!directory) throw new LumenProjectError(`The project path ${requested} is not a directory.`)

  const refused = await refusedRootReason(root)

  if (refused) throw new LumenProjectError(`Won't scan ${root}: ${refused}. Point path at the directory of one app.`)

  if (!(await isRegularFile(join(root, 'package.json'))))
    throw new LumenProjectError(
      `The project at ${root} has no package.json file at its root. Point path at the directory of a JavaScript or TypeScript app.`
    )

  return root
}

/** Open flags that never follow a final symbolic link and never wait on a named pipe, where the platform has them. */
const boundedReadFlags =
  constants.O_RDONLY |
  ('O_NOFOLLOW' in constants ? constants.O_NOFOLLOW : 0) |
  ('O_NONBLOCK' in constants ? constants.O_NONBLOCK : 0)

/** Returned for a file over the size limit. */
const tooLarge: unique symbol = Symbol('too-large')

/**
 * A regular file's text, `tooLarge` when it is over `maxBytes`, or null when it is missing, a link,
 * not a regular file, or changes while it is read. Checks and reads the same open file, so a path
 * swapped for a link or a larger file after listing is never followed or read past the limit.
 */
const readBoundedFile = async (path: string, maxBytes: number): Promise<string | typeof tooLarge | null> => {
  let handle: FileHandle

  try {
    handle = await open(path, boundedReadFlags)
  } catch {
    return null
  }

  try {
    const details = await handle.stat()

    if (!details.isFile()) return null

    if (details.size > maxBytes) return tooLarge

    // One byte past the reported size shows a file that grew after stat.
    const buffer = Buffer.alloc(details.size + 1)
    let length = 0

    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length)

      if (bytesRead === 0) break

      length += bytesRead
    }

    return length > details.size ? null : buffer.toString('utf8', 0, length)
  } catch {
    return null
  } finally {
    await handle.close()
  }
}

const sortedEntries = (entries: Dirent[]): Dirent[] =>
  entries.sort((left, right) => left.name.localeCompare(right.name))

/**
 * Up to `budget` entries of a directory, sorted, and whether it holds more. Reads the directory as a
 * stream, so a huge directory is never loaded whole; null when it can't be read.
 */
const readEntries = async (directory: string, budget: number): Promise<{ entries: Dirent[]; more: boolean } | null> => {
  const entries: Dirent[] = []

  try {
    // Leaving the loop early closes the directory handle.
    for await (const entry of await opendir(directory)) {
      if (entries.length >= budget) return { entries: sortedEntries(entries), more: true }

      entries.push(entry)
    }
  } catch {
    return null
  }

  return { entries: sortedEntries(entries), more: false }
}

/**
 * List scannable files breadth-first, so root files such as index.html come first. Never follows a
 * symbolic link, so every path stays inside the root, and skips dependencies, build output and dot
 * folders.
 */
const listFiles = async (
  root: string,
  limits: LumenProjectScanLimits,
  notes: ScanNotes
): Promise<{ files: ProjectFile[]; truncated: boolean }> => {
  const directories = [root]
  const files: ProjectFile[] = []
  let examined = 0

  // The queue grows while it is walked; an array iterator reads its current length on every step.
  for (const directory of directories) {
    const listing = await readEntries(directory, limits.maxEntries - examined)

    if (!listing) {
      notes.unreadable++

      continue
    }

    for (const entry of listing.entries) {
      examined++

      const path = join(directory, entry.name)
      const kind = entry.isFile() ? fileKind(entry.name) : null

      if (entry.isSymbolicLink()) notes.symlinks++
      else if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && !skippedDirectories.has(entry.name)) directories.push(path)
      } else if (kind) {
        if (files.length >= limits.maxFiles) return { files, truncated: true }

        files.push({ kind, path, relativePath: portablePath(root, path) })
      }
    }

    if (listing.more) return { files, truncated: true }
  }

  return { files, truncated: false }
}

// --- package.json -----------------------------------------------------------------------------------

interface ManifestFacts {
  adapters: LumenProjectAdapter[]
  appFrameworks: string[]
  name: string | null
  packages: LumenProjectSummary['packages']
}

const dependencyRanges = (manifest: Record<string, unknown>): Map<string, string> => {
  const ranges = new Map<string, string>()

  for (const field of dependencyFields) {
    const entries = manifest[field]

    if (!isRecord(entries)) continue

    for (const [name, range] of Object.entries(entries)) {
      if (typeof range === 'string' && !ranges.has(name)) ranges.set(name, range)
    }
  }

  return ranges
}

/** The resolved version of an installed Lumen package, read only when its real path stays inside the root. */
const installedVersion = async (root: string, name: string, maxBytes: number): Promise<string | undefined> => {
  let manifestPath: string

  try {
    manifestPath = await realpath(join(root, 'node_modules', name, 'package.json'))
  } catch {
    return undefined
  }

  if (!isInside(root, manifestPath)) return undefined

  const text = await readBoundedFile(manifestPath, maxBytes)

  if (text === null || text === tooLarge) return undefined

  try {
    const manifest: unknown = JSON.parse(text)

    return isRecord(manifest) && typeof manifest.version === 'string' ? clip(manifest.version, 40) : undefined
  } catch {
    return undefined
  }
}

const readManifest = async (root: string, limits: LumenProjectScanLimits, notes: string[]): Promise<ManifestFacts> => {
  const facts: ManifestFacts = { adapters: [], appFrameworks: [], name: null, packages: [] }
  const text = await readBoundedFile(join(root, 'package.json'), limits.maxFileBytes)

  if (text === null || text === tooLarge) {
    notes.push(
      text === null
        ? 'package.json could not be read, so packages and adapters are unknown.'
        : `package.json is over ${byteSize(limits.maxFileBytes)}, so packages and adapters are unknown.`
    )

    return facts
  }

  let manifest: unknown

  try {
    manifest = JSON.parse(text)
  } catch {
    notes.push('package.json is not valid JSON, so packages and adapters are unknown.')

    return facts
  }

  if (!isRecord(manifest)) return facts

  const ranges = dependencyRanges(manifest)

  facts.name = typeof manifest.name === 'string' ? clip(manifest.name, 120) : null

  facts.appFrameworks = appFrameworkPackages.filter(name => ranges.has(name))

  facts.adapters = lumenAdapters.filter(([name]) => ranges.has(name)).map(([, adapter]) => adapter)

  for (const [name, range] of [...ranges].sort(([left], [right]) => left.localeCompare(right))) {
    if (!lumenPackageName.test(name)) continue

    const installed = await installedVersion(root, name, limits.maxFileBytes)

    facts.packages.push({ ...(installed ? { installed } : {}), name, range: clip(range, maxRangeLength) })
  }

  const unresolved = facts.packages.filter(entry => !entry.installed).map(entry => entry.name)

  if (unresolved.length > 0)
    notes.push(
      `No installed version was found inside the project folder for ${unresolved.join(', ')}. Workspaces and hoisted installs keep packages outside it; ask the package manager for the resolved versions.`
    )

  return facts
}

// --- Source scanning --------------------------------------------------------------------------------

interface SourcePosition {
  file: string
  line: number
}

interface RuntimeSetter extends SourcePosition {
  attribute: string
  code: string
}

interface UsageBuilder {
  count: number
  files: Map<string, number>
  props: Map<string, Map<string, number>>
}

interface CssFacts {
  attributeSelectors: string[]
  customProperties: string[]
  file: string
  uiOverrides: number
}

interface StyleImports extends SourcePosition {
  componentStyles: number
  imports: string[]
}

interface ProjectFacts {
  components: Map<string, UsageBuilder>
  css: CssFacts[]
  documents: LumenProjectSummary['appearance']['documents']
  pageBase: SourcePosition | null
  runtime: RuntimeSetter[]
  styleImports: StyleImports[]
}

/** One source file with lazily computed line starts, so positions cost one pass per file. */
interface SourceText {
  code: string
  /** The text around an offset on its line, collapsed and bounded. */
  excerpt: (offset: number) => string
  file: string
  line: (offset: number) => number
}

const sourceText = (code: string, file: string): SourceText => {
  let cached: number[] | undefined

  const starts = (): number[] => {
    cached ??= lineStarts(code)

    return cached
  }

  return {
    code,
    excerpt: offset => {
      const { line } = positionOf(starts(), offset)
      const lineStart = starts()[line - 1] ?? 0
      const nextLine = starts()[line] ?? code.length + 1
      const start = Math.max(lineStart, offset - maxExcerptLength / 2)
      const end = Math.min(nextLine - 1, start + maxExcerptLength)

      return code.slice(start, end).trim().split(/\s+/u).join(' ')
    },
    file,
    line: offset => positionOf(starts(), offset).line
  }
}

const increment = <Key>(counts: Map<Key, number>, key: Key): void => {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

// TypeScript script files count only `lumen-*` tags written in template strings; JSX lives in markup files.
const componentKey = (imports: ImportScan, tag: ScannedTag, kind: FileKind): string | null =>
  kind === 'markup' || tag.name.startsWith('lumen-') ? lumenComponentKey(imports, tag.name) : null

const recordComponent = (facts: ProjectFacts, key: string, tag: ScannedTag, file: string): void => {
  const usage = facts.components.get(key) ?? {
    count: 0,
    files: new Map<string, number>(),
    props: new Map<string, Map<string, number>>()
  }

  usage.count++

  increment(usage.files, file)

  for (const attribute of tag.attributes) {
    const value = isVariantProp(attribute.name) ? variantValue(attribute) : null

    if (value === null) continue

    const values = usage.props.get(attribute.name) ?? new Map<string, number>()

    increment(values, clip(value, maxValueLength))

    usage.props.set(attribute.name, values)
  }

  facts.components.set(key, usage)
}

const recordDocument = (facts: ProjectFacts, tag: ScannedTag, source: SourceText): void => {
  if (facts.documents.length >= maxDocuments) return

  const attributes: Record<string, string> = {}

  for (const attribute of tag.attributes) {
    const isAppearance = appearanceAttributes.some(name => name === attribute.name)

    if (!isAppearance && !classAttributes.has(attribute.name)) continue

    attributes[isAppearance ? attribute.name : 'class'] = clip(variantValue(attribute) ?? '', maxValueLength)
  }

  facts.documents.push({ attributes, file: source.file, line: source.line(tag.start) })
}

const isQuote = (char: string | undefined): boolean => char === '"' || char === "'" || char === '`'

/** Index of the last non-whitespace character at or before `end`, looking back at most a few characters. */
const previousToken = (code: string, end: number): number => {
  let index = end
  const limit = Math.max(-1, end - maxScanBack)

  while (index > limit && isWhitespace(code[index])) index--

  return index
}

/** Index just before the member chain (`document.documentElement.`) that ends at `end`, looking back a bounded distance. */
const beforeMemberChain = (code: string, end: number): number => {
  let index = end
  const limit = Math.max(-1, end - maxMemberChain)

  while (index > limit && (isIdentifierChar(code[index]) || code[index] === '.' || code[index] === '?')) index--

  return index
}

const endsWithWord = (code: string, end: number, word: string): boolean => {
  const start = end - word.length + 1

  return start >= 0 && code.startsWith(word, start) && !isIdentifierChar(code[start - 1])
}

/** `setAttribute('data-ui-density', …)` and the remove and toggle variants, for each appearance attribute. */
const findAttributeCalls = (code: string, found: { attribute: string; offset: number }[]): void => {
  for (const attribute of appearanceAttributes) {
    for (let index = code.indexOf(attribute); index !== -1; index = code.indexOf(attribute, index + 1)) {
      const quote = code[index - 1]

      if (!isQuote(quote) || code[index + attribute.length] !== quote) continue

      const paren = previousToken(code, index - 2)

      if (code[paren] !== '(') continue

      const method = previousToken(code, paren - 1)

      if (attributeMethods.some(name => endsWithWord(code, method, name))) found.push({ attribute, offset: index })
    }
  }
}

/** `root.dataset.uiDensity = …` assignments and deletions. */
const findDatasetWrites = (code: string, found: { attribute: string; offset: number }[]): void => {
  const marker = 'dataset.'

  for (let index = code.indexOf(marker); index !== -1; index = code.indexOf(marker, index + marker.length)) {
    const nameStart = index + marker.length
    let nameEnd = nameStart

    while (isIdentifierChar(code[nameEnd])) nameEnd++

    const name = code.slice(nameStart, nameEnd)
    const attribute = Object.hasOwn(datasetAttributes, name) ? datasetAttributes[name] : undefined

    if (!attribute) continue

    let operator = nameEnd

    while (operator < nameEnd + maxScanBack && isWhitespace(code[operator])) operator++

    const assigns = code[operator] === '=' && code[operator + 1] !== '='
    const deletes = endsWithWord(code, previousToken(code, beforeMemberChain(code, index - 1)), 'delete')

    if (assigns || deletes) found.push({ attribute, offset: index })
  }
}

/** Calls of Lumen theme helpers and `classList.toggle('dark')`, which change data-theme and the dark class. */
const findThemeWrites = (code: string, found: { attribute: string; offset: number }[]): void => {
  for (const helper of themeHelpers) {
    for (let index = code.indexOf(helper); index !== -1; index = code.indexOf(helper, index + helper.length)) {
      if (!isIdentifierChar(code[index - 1]) && code[index + helper.length] === '(')
        found.push({ attribute: 'data-theme', offset: index })
    }
  }

  const marker = 'classList.'

  for (let index = code.indexOf(marker); index !== -1; index = code.indexOf(marker, index + marker.length)) {
    const method = classListMethods.find(name => code.startsWith(`${name}(`, index + marker.length))
    const argument = method ? index + marker.length + method.length + 1 : -1

    if (method && isQuote(code[argument]) && code.startsWith(`dark${code[argument] ?? ''}`, argument + 1))
      found.push({ attribute: 'class', offset: index })
  }
}

const recordRuntimeSetters = (facts: ProjectFacts, source: SourceText): void => {
  const found: { attribute: string; offset: number }[] = []

  findAttributeCalls(source.code, found)

  findDatasetWrites(source.code, found)

  findThemeWrites(source.code, found)

  for (const { attribute, offset } of found.sort((left, right) => left.offset - right.offset)) {
    if (facts.runtime.length >= maxRuntimeSetters) return

    facts.runtime.push({ attribute, code: source.excerpt(offset), file: source.file, line: source.line(offset) })
  }
}

const isStylesheet = (source: string): boolean => isLumenSource(source) && source.endsWith('.css')

const recordStyleImports = (
  facts: ProjectFacts,
  imports: readonly { source: string; start: number }[],
  source: SourceText
): void => {
  const sheets = imports.filter(entry => isStylesheet(entry.source))
  const [first] = sheets

  if (!first) return

  const components = sheets.filter(entry => entry.source.includes('/styles/components/'))

  facts.styleImports.push({
    componentStyles: components.length,
    file: source.file,
    imports: sheets
      .filter(entry => !entry.source.includes('/styles/components/'))
      .slice(0, maxStyleImports)
      .map(entry => entry.source),
    line: source.line(first.start)
  })
}

// --- CSS --------------------------------------------------------------------------------------------

interface CssBlock {
  canvas: boolean
  document: boolean
  ink: boolean
  start: number
}

interface CssScan {
  attributeSelectors: Set<string>
  blocks: CssBlock[]
  customProperties: Set<string>
  imports: { source: string; start: number }[]
  pageBase: number | null
  uiOverrides: number
}

const customPropertyName = /^--[\w-]+$/u

/** Whether one selector in a list targets the document: `body`, `html` or `:root`. */
const selectsDocument = (selector: string): boolean =>
  selector.split(',').some(part => {
    const trimmed = part.trim()

    return trimmed.startsWith('body') || trimmed.startsWith('html') || trimmed.startsWith(':root')
  })

/** `[data-ui-density='compact']` selectors on Lumen appearance attributes, as `data-ui-density=compact`. */
const collectAttributeSelectors = (selector: string, found: Set<string>): void => {
  let index = selector.indexOf('[data-')

  while (index !== -1) {
    const start = index
    const end = selector.indexOf(']', start)

    if (end === -1) return

    // Continue after the bracket, so every search covers new text and the pass stays linear.
    index = selector.indexOf('[data-', end + 1)

    const condition = selector
      .slice(start + 1, end)
      .replaceAll('"', '')
      .replaceAll("'", '')
      .replaceAll(' ', '')

    if (found.size < maxAttributeSelectors && appearanceAttributes.some(name => condition.startsWith(name)))
      found.add(condition)
  }
}

const openCssBlock = (scan: CssScan, prelude: string, start: number): void => {
  const selector = prelude.trim()
  const rule = selector !== '' && !selector.startsWith('@')

  if (rule && selector.includes('.ui-')) scan.uiOverrides++

  if (rule) collectAttributeSelectors(selector, scan.attributeSelectors)

  scan.blocks.push({ canvas: false, document: rule && selectsDocument(selector), ink: false, start })
}

const closeCssBlock = (scan: CssScan): void => {
  const block = scan.blocks.pop()

  if (block?.document && block.canvas && block.ink) scan.pageBase ??= block.start
}

/** The first quoted string in an `@import` statement. */
const quotedSource = (text: string): string | null => {
  for (let start = 0; start < text.length; start++) {
    const quote = text[start]

    if (quote === '"' || quote === "'") {
      const end = text.indexOf(quote, start + 1)

      return end === -1 ? null : text.slice(start + 1, end)
    }
  }

  return null
}

const readCssStatement = (scan: CssScan, statement: string, start: number): void => {
  const text = statement.trim()

  if (text.startsWith('@import')) {
    const source = quotedSource(text)

    if (source !== null) scan.imports.push({ source, start })

    return
  }

  const block = scan.blocks.at(-1)

  if (block?.document) {
    block.canvas ||= text.includes('--canvas')

    block.ink ||= text.includes('--ink') || text.includes('--ui-font')
  }

  if (!text.startsWith('--')) return

  const colon = text.indexOf(':')
  const name = (colon === -1 ? text : text.slice(0, colon)).trim()

  if (customPropertyName.test(name)) scan.customProperties.add(name)
}

/** Index just past the quoted string or comment that starts at `index`, or `index` when none does. */
const skipCssLiteral = (code: string, index: number): number => {
  const char = code[index]

  if (char === '"' || char === "'") {
    let end = index + 1

    while (end < code.length && code[end] !== char && code[end] !== '\n') end += code[end] === '\\' ? 2 : 1

    return Math.min(code.length, end + 1)
  }

  if (char === '/' && code[index + 1] === '*') {
    const end = code.indexOf('*/', index + 2)

    return end === -1 ? code.length : end + 2
  }

  // SCSS line comments; plain CSS has `//` only inside url(), which the parenthesis depth skips.
  if (char === '/' && code[index + 1] === '/') {
    const end = code.indexOf('\n', index + 2)

    return end === -1 ? code.length : end
  }

  return index
}

/**
 * One linear pass over a stylesheet: custom property names, rules that override `ui-*` classes,
 * selectors on Lumen appearance attributes, the page base rule, and `@import` sources.
 */
export const scanCss = (code: string): CssScan => {
  const scan: CssScan = {
    attributeSelectors: new Set(),
    blocks: [],
    customProperties: new Set(),
    imports: [],
    pageBase: null,
    uiOverrides: 0
  }
  let statementStart = 0
  let statementHasText = false
  let parentheses = 0
  let index = 0

  while (index < code.length) {
    const char = code[index]
    const skipped = parentheses > 0 && char === '/' ? index : skipCssLiteral(code, index)

    if (skipped !== index) {
      // A comment before any statement text is not part of the statement.
      if (char === '/' && !statementHasText) statementStart = skipped
      else statementHasText = true

      index = skipped

      continue
    }

    if (!isWhitespace(char)) statementHasText = true

    if (char === '(') parentheses++
    else if (char === ')') parentheses = Math.max(0, parentheses - 1)
    else if (parentheses === 0 && (char === '{' || char === '}' || char === ';')) {
      if (char === '{') openCssBlock(scan, code.slice(statementStart, index), index)
      else readCssStatement(scan, code.slice(statementStart, index), statementStart)

      if (char === '}') closeCssBlock(scan)

      statementStart = index + 1

      statementHasText = false
    }

    index++
  }

  return scan
}

const recordCss = (facts: ProjectFacts, source: SourceText): void => {
  const scan = scanCss(source.code)

  if (scan.pageBase !== null && facts.pageBase === null)
    facts.pageBase = { file: source.file, line: source.line(scan.pageBase) }

  recordStyleImports(facts, scan.imports, source)

  if (scan.customProperties.size === 0 && scan.uiOverrides === 0 && scan.attributeSelectors.size === 0) return

  if (facts.css.length >= maxCssFiles) return

  facts.css.push({
    attributeSelectors: [...scan.attributeSelectors],
    customProperties: [...scan.customProperties].slice(0, maxCustomProperties),
    file: source.file,
    uiOverrides: scan.uiOverrides
  })
}

const recordSource = (facts: ProjectFacts, source: SourceText, kind: FileKind): void => {
  if (kind === 'style') {
    recordCss(facts, source)

    return
  }

  const imports = scanImports(source.code)

  for (const tag of scanMarkup(source.code).tags) {
    const key = componentKey(imports, tag, kind)

    if (key) recordComponent(facts, key, tag, source.file)
    else if (kind === 'markup' && tag.name === 'html') recordDocument(facts, tag, source)
  }

  recordStyleImports(facts, imports.sources, source)

  recordRuntimeSetters(facts, source)
}

// --- Summary ----------------------------------------------------------------------------------------

const byCount = <Key extends string>(left: [Key, number], right: [Key, number]): number =>
  right[1] - left[1] || left[0].localeCompare(right[0])

const countsRecord = (counts: Map<string, number>): Record<string, number> =>
  Object.fromEntries([...counts].sort(byCount))

const componentSummary = (usage: UsageBuilder): LumenComponentUsage => {
  const files = [...usage.files].sort(byCount).map(([file]) => file)
  const props = [...usage.props].sort(([left], [right]) => left.localeCompare(right))

  return {
    count: usage.count,
    ...(files.length > maxListedFiles ? { fileCount: files.length } : {}),
    files: files.slice(0, maxListedFiles),
    ...(props.length > 0
      ? { props: Object.fromEntries(props.map(([name, values]) => [name, countsRecord(values)])) }
      : {})
  }
}

const componentsSummary = (facts: ProjectFacts, limit?: number): LumenProjectComponents => {
  const ordered = [...facts.components].sort(([leftName, left], [rightName, right]) =>
    byCount([leftName, left.count], [rightName, right.count])
  )

  return Object.fromEntries(ordered.slice(0, limit).map(([name, usage]) => [name, componentSummary(usage)]))
}

const appearanceNotes = (facts: ProjectFacts, adapters: readonly LumenProjectAdapter[]): string[] => {
  const notes: string[] = []
  const documented = new Set(facts.documents.flatMap(document => Object.keys(document.attributes)))
  const runtimeOnly = new Map<string, RuntimeSetter>()

  if (facts.documents.length === 0)
    notes.push('No root document with an <html> element was found in the scanned files.')

  for (const setter of facts.runtime) {
    if (setter.attribute !== 'class' && !documented.has(setter.attribute) && !runtimeOnly.has(setter.attribute))
      runtimeOnly.set(setter.attribute, setter)
  }

  if (runtimeOnly.size > 0)
    notes.push(
      `Set only at runtime, with no default on <html> in the root document: ${[...runtimeOnly.values()]
        .map(setter => `${setter.attribute} (${setter.file}:${setter.line})`)
        .join(', ')}. ` +
        "A new page or sibling app can't read these from source: apply the values this code sets, and write the defaults on <html>."
    )

  const hasAppearance = appearanceAttributes.some(name => documented.has(name))

  if (facts.documents.length > 0 && !hasAppearance && facts.runtime.length === 0)
    notes.push('The root document sets no Lumen appearance attribute: light theme, default preset and default density.')

  if (facts.pageBase === null && adapters.some(adapter => adapter === 'react' || adapter === 'elements'))
    notes.push(
      'No page base rule was found. React and Elements style component roots only; add body { background: hsl(var(--canvas)); color: hsl(var(--ink)); font-family: var(--ui-font); } to the global stylesheet.'
    )

  return notes
}

const listWithMore = (values: readonly string[]): string =>
  values.length > maxSkippedNames
    ? `${values.slice(0, maxSkippedNames).join(', ')} and ${values.length - maxSkippedNames} more`
    : values.join(', ')

const scanNotes = (notes: ScanNotes, limits: LumenProjectScanLimits): string[] => [
  ...(notes.largeFiles.length > 0
    ? [
        `Skipped ${counted(notes.largeFiles.length, 'file', 'files')} over ${byteSize(limits.maxFileBytes)}: ${listWithMore(notes.largeFiles)}.`
      ]
    : []),
  ...(notes.symlinks > 0
    ? [`Skipped ${counted(notes.symlinks, 'symbolic link', 'symbolic links')}; the scan never follows links.`]
    : []),
  ...(notes.unreadable > 0 ? [`Could not read ${counted(notes.unreadable, 'entry', 'entries')}.`] : [])
]

interface ScanOptions {
  /** Reports list the most common components. Validation compares every component scanned. */
  componentLimit?: number
  /** Leave out files whose trimmed content equals this text, such as the snippet being validated. */
  excludeContent?: string | undefined
  limits?: Partial<LumenProjectScanLimits> | undefined
}

interface ProjectScan {
  excludedFiles: string[]
  summary: LumenProjectSummary
}

const scanRoot = async (root: string, options: ScanOptions): Promise<ProjectScan> => {
  const limits: LumenProjectScanLimits = { ...lumenProjectScanLimits, ...options.limits }
  const notes: ScanNotes = { largeFiles: [], symlinks: 0, unreadable: 0 }
  const scanMessages: string[] = []
  const manifest = await readManifest(root, limits, scanMessages)
  const listing = await listFiles(root, limits, notes)
  const excluded = options.excludeContent?.trim()
  const excludedFiles: string[] = []
  const facts: ProjectFacts = {
    components: new Map(),
    css: [],
    documents: [],
    pageBase: null,
    runtime: [],
    styleImports: []
  }
  let truncated = listing.truncated
  let totalBytes = 0
  let scanned = 0

  for (const file of listing.files) {
    const text = await readBoundedFile(file.path, limits.maxFileBytes)

    if (text === tooLarge) notes.largeFiles.push(file.relativePath)

    if (text === null) notes.unreadable++

    if (text === null || text === tooLarge) continue

    if (excluded !== undefined && text.trim() === excluded) {
      excludedFiles.push(file.relativePath)

      continue
    }

    totalBytes += text.length

    if (totalBytes > limits.maxTotalBytes) {
      truncated = true

      break
    }

    scanned++

    recordSource(facts, sourceText(text, file.relativePath), file.kind)
  }

  if (truncated)
    scanMessages.push(
      `Stopped early at the scan limits (${counted(limits.maxFiles, 'file', 'files')}, ` +
        `${counted(limits.maxEntries, 'directory entry', 'directory entries')}, ${byteSize(limits.maxTotalBytes)}); ` +
        'point path at the app directory to cover more of it.'
    )

  const components = componentsSummary(facts, options.componentLimit)

  if (options.componentLimit !== undefined && facts.components.size > options.componentLimit) {
    scanMessages.push(`Listed the ${options.componentLimit} most used of ${facts.components.size} components.`)
    truncated = true
  }

  return {
    excludedFiles,
    summary: {
      adapters: manifest.adapters,
      appFrameworks: manifest.appFrameworks,
      appearance: {
        documents: facts.documents,
        notes: appearanceNotes(facts, manifest.adapters),
        runtime: facts.runtime
      },
      components,
      name: manifest.name,
      packages: manifest.packages,
      root,
      scan: { files: scanned, notes: [...scanMessages, ...scanNotes(notes, limits)], truncated },
      styles: { globalCss: facts.css, lumenImports: facts.styleImports, pageBase: facts.pageBase }
    }
  }
}

// Scan limits bound the input, but a single file can still contain thousands of distinct variants
// or very long stylesheet paths. Budget the report only, never the usage that validation compares.
const limitProjectReport = (summary: LumenProjectSummary): LumenProjectSummary => {
  if (JSON.stringify(summary).length <= maxProjectReportCharacters) return summary

  const notice = 'Partial report. Some entries exceeded the output limit. Point path at a smaller app for more detail.'
  const result: LumenProjectSummary = {
    ...summary,
    appearance: { documents: [], notes: [], runtime: [] },
    components: {},
    packages: [],
    scan: { ...summary.scan, notes: [] },
    styles: { globalCss: [], lumenImports: [], pageBase: null }
  }

  result.scan.notes.push(notice)
  result.scan.truncated = true
  let remaining = maxProjectReportCharacters - JSON.stringify(result).length

  const take = <T>(entries: readonly T[]): T[] =>
    entries.filter(entry => {
      const size = JSON.stringify(entry).length + 1

      if (size > remaining) return false

      remaining -= size
      return true
    })

  result.appearance.documents = take(summary.appearance.documents)
  result.appearance.runtime = take(summary.appearance.runtime)
  result.appearance.notes = take(summary.appearance.notes)
  if (summary.styles.pageBase) result.styles.pageBase = take([summary.styles.pageBase])[0] ?? null
  result.scan.notes.push(...take(summary.scan.notes))
  result.packages = take(summary.packages)
  const components = Object.entries(summary.components).map(([name, usage]) => {
    if (!usage.props) return [name, usage] as const
    // Numeric keys enumerate in numeric order even when countsRecord inserted the common values first.
    const props = Object.entries(usage.props).map(([prop, counts]) => {
      const values = Object.entries(counts).sort(byCount).slice(0, maxReportValues)
      return [prop, Object.fromEntries(values)] as const
    })

    return [name, { ...usage, props: Object.fromEntries(props) }] as const
  })

  result.components = Object.fromEntries(take(components))
  result.styles.globalCss = take(summary.styles.globalCss)
  result.styles.lumenImports = take(summary.styles.lumenImports)

  return result
}

/** Scan one app, returning a bounded summary or throwing LumenProjectError for an unreadable directory. */
export const scanLumenProject = async (
  path: string | undefined,
  options: { cwd: string; limits?: Partial<LumenProjectScanLimits> | undefined }
): Promise<LumenProjectSummary> => {
  const root = await resolveRoot(path, options.cwd)

  const { summary } = await scanRoot(root, { componentLimit: maxComponents, limits: options.limits })

  return limitProjectReport(summary)
}

/** Component usage for lumen_validate's new-variant rule, leaving out files that hold `code` itself. */
export const readLumenProjectUsage = async (
  path: string,
  options: { code: string; cwd: string; limits?: Partial<LumenProjectScanLimits> | undefined }
): Promise<LumenProjectUsage> => {
  const root = await resolveRoot(path, options.cwd)
  const { excludedFiles, summary } = await scanRoot(root, { excludeContent: options.code, limits: options.limits })

  return { components: summary.components, excludedFiles, root, truncated: summary.scan.truncated }
}

// --- Text -------------------------------------------------------------------------------------------

const attributeList = (attributes: Readonly<Record<string, string>>): string => {
  const entries = Object.entries(attributes)

  return entries.length > 0
    ? entries.map(([name, value]) => `${name}="${value}"`).join(' ')
    : 'no Lumen appearance attributes'
}

const valueList = (values: Readonly<Record<string, number>>): string =>
  Object.entries(values)
    .map(([value, count]) => `${value} ${count}`)
    .join(', ')

const componentLine = ([name, usage]: [string, LumenComponentUsage]): string => {
  const files = `${usage.files.join(', ')}${usage.fileCount ? ` and ${usage.fileCount - usage.files.length} more` : ''}`
  const props = Object.entries(usage.props ?? {}).map(([prop, values]) => `${prop}: ${valueList(values)}`)

  return `  ${name} ×${usage.count} (${files})${props.length > 0 ? `; ${props.join('; ')}` : ''}`
}

const packageLine = (entry: LumenProjectSummary['packages'][number]): string =>
  `${entry.name} ${entry.range}${entry.installed ? ` (installed ${entry.installed})` : ''}`

const limitLines = (lines: string[], limit: number, notice: string, footer?: string): string[] => {
  const complete = footer ? [...lines, footer] : lines
  if (complete.join('\n').length <= limit) return complete

  const result: string[] = []
  let remaining = limit - notice.length

  for (const line of lines) {
    if (line.length + 1 > remaining) continue
    result.push(line)
    remaining -= line.length + 1
  }

  return [...result, notice]
}

const styleLines = (styles: LumenProjectSummary['styles'], truncated: boolean): string[] => [
  ...styles.lumenImports.map(
    entry =>
      `Lumen stylesheets in ${entry.file}:${entry.line}: ${[...entry.imports, ...(entry.componentStyles > 0 ? [counted(entry.componentStyles, 'component stylesheet', 'component stylesheets')] : [])].join(', ')}.`
  ),
  styles.pageBase
    ? `Page base: ${styles.pageBase.file}:${styles.pageBase.line}.`
    : `Page base: ${truncated ? 'not shown in this partial report' : 'not found'}.`,
  ...styles.globalCss.map(entry =>
    [
      `Global CSS ${entry.file}:`,
      entry.customProperties.length > 0 ? ` defines ${entry.customProperties.join(', ')};` : '',
      ` ${counted(entry.uiOverrides, 'ui-* override', 'ui-* overrides')}`,
      entry.attributeSelectors.length > 0 ? `; selects ${entry.attributeSelectors.join(', ')}` : '',
      '.'
    ].join('')
  )
]

/** Readable form of the summary for the MCP text content and the `lumen context` CLI. */
export const formatLumenProjectSummary = (summary: LumenProjectSummary): string => {
  const { appearance, components } = summary
  const emptyPackages = summary.scan.truncated ? 'none shown in this partial report' : 'none'
  const emptyComponents = summary.scan.truncated
    ? 'No components shown in this partial report.'
    : 'No Lumen components found.'
  const frameworks = [
    summary.adapters.length > 0 ? `Lumen adapters: ${summary.adapters.join(', ')}.` : 'No Lumen adapter package.',
    summary.appFrameworks.length > 0 ? ` App: ${summary.appFrameworks.join(', ')}.` : ''
  ].join('')

  const lines = [
    `Lumen project ${summary.name ?? '(unnamed)'} at ${summary.root}`,
    `Packages: ${summary.packages.length > 0 ? summary.packages.map(packageLine).join('; ') : emptyPackages}.`,
    frameworks,
    ...appearance.documents.map(
      document => `Root document ${document.file}:${document.line}: ${attributeList(document.attributes)}.`
    ),
    ...appearance.runtime.map(setter => `Runtime ${setter.attribute} in ${setter.file}:${setter.line}: ${setter.code}`),
    ...appearance.notes.map(note => `Note: ${note}`),
    ...styleLines(summary.styles, summary.scan.truncated),
    Object.keys(components).length > 0 ? 'Components (count, files, variant values):' : emptyComponents,
    ...Object.entries(components).map(componentLine),
    `Scanned ${summary.scan.files} files${summary.scan.truncated ? ' (partial)' : ''}.`,
    ...summary.scan.notes.map(note => `Note: ${note}`)
  ]

  return limitLines(lines, maxProjectReportCharacters, 'Partial report. Some entries exceeded the output limit.').join(
    '\n'
  )
}

const maxContextComponents = 8
const maxContextSetters = 4
const maxContextValues = 4

/**
 * The few lines of a project summary that a session adding to an existing app must not miss: the
 * appearance on <html>, values set only at runtime, the page base, and the variants already in use.
 * Empty for a project with no Lumen appearance and no components, such as a new app.
 */
export const projectContextLines = (summary: LumenProjectSummary): string[] => {
  const { appearance, components } = summary
  const used = Object.entries(components).filter(([, usage]) => Object.keys(usage.props ?? {}).length > 0)
  const hasAppearance =
    appearance.runtime.length > 0 || appearance.documents.some(document => Object.keys(document.attributes).length > 0)

  if (!summary.scan.truncated && !hasAppearance && Object.keys(components).length === 0) return []

  let partial = used.length > maxContextComponents || appearance.runtime.length > maxContextSetters
  const variants = used.slice(0, maxContextComponents).map(([name, usage]) => {
    const props = Object.entries(usage.props ?? {}).map(([prop, values]) => {
      const ranked = Object.entries(values).sort(byCount)
      if (ranked.length > maxContextValues) partial = true

      const examples = ranked.slice(0, maxContextValues).map(([value]) => value)

      return `${prop}: ${examples.join('/')}`
    })

    return `  ${name} ${props.join(', ')}`
  })

  const lines = [
    '## This project',
    ...appearance.documents.map(
      document => `Root document ${document.file}:${document.line}: ${attributeList(document.attributes)}.`
    ),
    ...appearance.runtime
      .slice(0, maxContextSetters)
      .map(
        setter => `Runtime ${setter.attribute} in ${setter.file}:${setter.line}: ${clip(setter.code, maxExcerptLength)}`
      ),
    ...appearance.notes.map(note => `Note: ${note}`),
    summary.styles.pageBase ? `Page base: ${summary.styles.pageBase.file}:${summary.styles.pageBase.line}.` : '',
    ...(variants.length > 0 ? ['Variants in use (reuse these before adding new ones):', ...variants] : []),
    summary.scan.truncated ? 'Partial project report.' : ''
  ].filter(Boolean)

  const notice = 'Partial context. See lumen_get_project for details.'
  const footer = partial ? notice : 'Use lumen_get_project for more detail.'

  return limitLines(lines, maxProjectContextCharacters, notice, footer)
}

/** The lumen_get_project tool and `lumen context`: a summary, or a not-found result explaining why. */
export const getProject = async (
  args: { path?: string | undefined },
  cwd: string
): Promise<LumenToolResult<LumenProjectResult>> => {
  try {
    const summary = await scanLumenProject(args.path, { cwd })

    return { data: summary, text: formatLumenProjectSummary(summary) }
  } catch (error) {
    const message =
      error instanceof LumenProjectError
        ? error.message
        : `Can't scan the project at ${resolve(cwd, args.path ?? '.')}: ${error instanceof Error ? error.message : String(error)}`

    return { data: { found: false, message }, isError: true, text: message }
  }
}
