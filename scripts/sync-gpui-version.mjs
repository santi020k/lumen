// Keeps each documented GPUI requirement in step with its crate manifest, including
// the optional fonts dependency of the theme and the theme dependency of both runtimes.
//
// Documentation pins each crate as `<crate> = "<major>.<minor>"`, Cargo's default caret requirement, or as
// `<crate> = { version = "<major>.<minor>", … }`. Run without flags to rewrite stale requirements for every
// crate, with --check to fail on drift, or with --print to write the lumen-gpui-theme version to stdout (used
// by the publish workflows). `--crate <name>` limits any mode to one crate, so `--print --crate lumen-gpui`
// prints the lumen-gpui version.
import { realpathSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

/**
 * @typedef {{
 *   documentationPaths: readonly string[],
 *   manifestPath: string,
 *   name: string,
 *   requirementPrefix: string
 * }} GpuiCrate
 * @typedef {{ check: boolean, crateName: string | undefined, print: boolean }} CliOptions
 */

const root = fileURLToPath(new URL('../', import.meta.url))

/** @type {GpuiCrate} */
const gpuiThemeCrate = {
  documentationPaths: [
    'README.md',
    'docs/ai-usage.md',
    'docs/gpui-release.md',
    'packages/gpui-theme/README.md',
    // lumen-gpui and lumen-gpui-ce depend on the theme as
    // `lumen-gpui-theme = { version = "<major>.<minor>", path = … }`.
    'packages/gpui/Cargo.toml',
    'packages/gpui-ce/Cargo.toml',
    'skills/lumen-ui/references/gpui.md'
  ],
  manifestPath: 'packages/gpui-theme/Cargo.toml',
  name: 'lumen-gpui-theme',
  requirementPrefix: 'lumen-gpui-theme = '
}

/** @type {GpuiCrate} */
const gpuiCrate = {
  documentationPaths: ['docs/gpui-release.md', 'packages/gpui/README.md', 'skills/lumen-ui/references/gpui.md'],
  manifestPath: 'packages/gpui/Cargo.toml',
  name: 'lumen-gpui',
  requirementPrefix: 'lumen-gpui = '
}

/** @type {GpuiCrate} */
const gpuiCeCrate = {
  documentationPaths: [
    'docs/ai-usage.md',
    'docs/gpui-release.md',
    'packages/gpui-ce/README.md',
    'skills/lumen-ui/references/gpui.md'
  ],
  manifestPath: 'packages/gpui-ce/Cargo.toml',
  name: 'lumen-gpui-ce',
  requirementPrefix: 'lumen-gpui-ce = '
}

/** @type {GpuiCrate} */
const gpuiFontsCrate = {
  documentationPaths: ['packages/gpui-fonts/README.md', 'packages/gpui-theme/Cargo.toml'],
  manifestPath: 'packages/gpui-fonts/Cargo.toml',
  name: 'lumen-gpui-fonts',
  requirementPrefix: 'lumen-gpui-fonts = '
}

/**
 * Every crate whose documented requirement this script keeps in step. No requirement prefix occurs inside another
 * crate's requirement (`lumen-gpui = ` is not a substring of `lumen-gpui-ce = ` or `lumen-gpui-theme = `, and
 * vice versa), so one crate's scan never rewrites another's.
 *
 * @type {readonly GpuiCrate[]}
 */
export const gpuiCrates = [gpuiThemeCrate, gpuiCrate, gpuiCeCrate, gpuiFontsCrate]

const previewLength = 80
const versionKey = 'version = "'
const englishList = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

/**
 * Reads `version = "x.y.z"` from the `[package]` table with a line scan.
 *
 * @param {string} manifest The Cargo.toml source.
 * @param {string} [manifestPath] Names the manifest in the error.
 * @returns {string}
 */
export const readCrateVersion = (manifest, manifestPath = gpuiThemeCrate.manifestPath) => {
  let inPackage = false

  for (const rawLine of manifest.split('\n')) {
    const line = rawLine.trim()

    if (line.startsWith('[')) {
      inPackage = line === '[package]'

      continue
    }

    if (!inPackage || !line.startsWith('version')) continue

    const rest = line.slice('version'.length).trimStart()

    if (!rest.startsWith('=')) continue

    const value = rest.slice(1).trim()

    if (value.length > 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1)
  }

  throw new Error(`${manifestPath} must define [package] version.`)
}

/**
 * The caret requirement documentation should show, such as `6.0` for 6.0.0.
 *
 * @param {string} version
 * @param {string} [crateName] Names the crate in the error.
 * @returns {string}
 */
export const documentedRequirement = (version, crateName = gpuiThemeCrate.name) => {
  const [major, minor] = version.split('.')

  if (!/^\d+$/u.test(major ?? '') || !/^\d+$/u.test(minor ?? '')) {
    throw new Error(`Invalid ${crateName} version: ${version.slice(0, previewLength)}`)
  }

  return `${major}.${minor}`
}

/**
 * Finds the next `needle` at or after a position. Callers pass non-decreasing positions, so the source is
 * scanned for each needle at most once in total.
 *
 * @param {string} source
 * @param {string} needle
 * @returns {(position: number) => number} The index, or the source length when there is none.
 */
const forwardSearch = (source, needle) => {
  let found = -1

  return position => {
    if (found < position) {
      const index = source.indexOf(needle, position)

      found = index < 0 ? source.length : index
    }

    return found
  }
}

/**
 * Rewrites every `<prefix>"…"` requirement with a linear scan. It handles plain and escaped (`\"`) quoted
 * values and the `version` key of an inline table. A value must close on its own line, so an unterminated
 * requirement can't swallow the text after it.
 *
 * @param {string} source
 * @param {string} requirement The value to write, such as `6.0`.
 * @param {string} [prefix] The text that starts a requirement, such as `lumen-gpui = `.
 * @returns {string}
 */
export const syncRequirements = (source, requirement, prefix = gpuiThemeCrate.requirementPrefix) => {
  const nextLineEnd = forwardSearch(source, '\n')
  const nextTableStart = forwardSearch(source, '{')
  const nextTableEnd = forwardSearch(source, '}')
  const nextVersionKey = forwardSearch(source, versionKey)
  let output = ''
  let cursor = 0

  for (;;) {
    const start = source.indexOf(prefix, cursor)

    if (start < 0) break

    const afterPrefix = start + prefix.length
    const lineEnd = nextLineEnd(afterPrefix)
    let closingQuote = '"'
    let valueStart = -1

    if (source.startsWith('{', afterPrefix)) {
      // The key belongs to this inline table only before the line, its `}`, or a nested `{` ends it.
      const tableLimit = Math.min(lineEnd, nextTableEnd(afterPrefix + 1), nextTableStart(afterPrefix + 1))
      const key = nextVersionKey(afterPrefix + 1)

      if (key < tableLimit) valueStart = key + versionKey.length
    } else if (source.startsWith('\\"', afterPrefix)) {
      closingQuote = '\\"'
      valueStart = afterPrefix + closingQuote.length
    } else if (source.startsWith('"', afterPrefix)) {
      valueStart = afterPrefix + 1
    }

    const valueEnd = valueStart < 0 ? -1 : source.indexOf(closingQuote, valueStart)

    if (valueEnd < 0 || valueEnd > lineEnd) {
      output += source.slice(cursor, afterPrefix)
      cursor = afterPrefix

      continue
    }

    output += `${source.slice(cursor, valueStart)}${requirement}`
    cursor = valueEnd
  }

  return output + source.slice(cursor)
}

/**
 * Reads the command-line flags. Unknown flags and a `--crate` without a value fail.
 *
 * @param {readonly string[]} argv The arguments after the script path.
 * @returns {CliOptions}
 */
export const parseCliOptions = argv => {
  const { values } = parseArgs({
    allowPositionals: false,
    args: [...argv],
    options: {
      check: { type: 'boolean' },
      crate: { type: 'string' },
      print: { type: 'boolean' }
    },
    strict: true
  })

  return { check: values.check === true, crateName: values.crate, print: values.print === true }
}

/**
 * The crates a run covers: the `--crate` one, else lumen-gpui-theme for --print and every crate otherwise.
 *
 * @param {CliOptions} options
 * @returns {GpuiCrate[]}
 */
export const selectCrates = ({ crateName, print }) => {
  if (crateName === undefined) return print ? [gpuiThemeCrate] : [...gpuiCrates]

  const selected = gpuiCrates.find(crate => crate.name === crateName)

  if (!selected) {
    throw new Error(
      `Unknown --crate ${JSON.stringify(crateName.slice(0, previewLength))}. Use one of: ${gpuiCrates.map(crate => crate.name).join(', ')}.`
    )
  }

  return [selected]
}

/**
 * @param {GpuiCrate} crate
 * @returns {Promise<string>}
 */
const readVersion = async crate =>
  readCrateVersion(await readFile(join(root, crate.manifestPath), 'utf8'), crate.manifestPath)

/**
 * @param {string} path
 * @param {readonly GpuiCrate[]} crates
 * @returns {Promise<string>}
 */
const readDocumentation = (path, crates) =>
  readFile(join(root, path), 'utf8').catch(error => {
    if (error?.code === 'ENOENT') {
      const owners = crates.filter(crate => crate.documentationPaths.includes(path)).map(crate => crate.name)

      throw new Error(`${path} documents the ${englishList.format(owners)} version but does not exist.`)
    }

    throw error
  })

const main = async () => {
  const options = parseCliOptions(process.argv.slice(2))
  const crates = selectCrates(options)
  const versions = await Promise.all(crates.map(readVersion))

  if (options.print) {
    process.stdout.write(`${versions[0]}\n`)

    return
  }

  const paths = [...new Set(crates.flatMap(crate => crate.documentationPaths))]
  const originals = await Promise.all(paths.map(path => readDocumentation(path, crates)))
  /** @type {Map<string, string>} */
  const current = new Map(paths.map((path, index) => [path, originals[index] ?? '']))
  /** @type {string[]} */
  const staleReports = []
  /** @type {string[]} */
  const summaries = []

  for (const [index, crate] of crates.entries()) {
    const requirement = documentedRequirement(versions[index] ?? '', crate.name)
    /** @type {string[]} */
    const stale = []

    for (const path of crate.documentationPaths) {
      const source = current.get(path) ?? ''
      const synced = syncRequirements(source, requirement, crate.requirementPrefix)

      if (synced === source) continue

      stale.push(path)

      current.set(path, synced)
    }

    summaries.push(`${crate.name} ${requirement}`)

    if (stale.length > 0) {
      staleReports.push(
        `These files document a stale ${crate.name} version (expected "${requirement}"): ${stale.join(', ')}.`
      )
    }
  }

  if (options.check && staleReports.length > 0) {
    process.stderr.write(`${staleReports.join('\n')}\nRun \`node scripts/sync-gpui-version.mjs\`.\n`)

    process.exitCode = 1

    return
  }

  if (!options.check) {
    await Promise.all(
      paths
        .filter((path, index) => current.get(path) !== originals[index])
        .map(path => writeFile(join(root, path), current.get(path) ?? ''))
    )
  }

  process.stdout.write(
    `${options.check ? 'Checked' : 'Synced'} ${englishList.format(summaries)} in the documentation.\n`
  )
}

// Node resolves the main module's symlinks, such as macOS /var -> /private/var, so compare real paths.
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  try {
    await main()
  } catch (error) {
    process.stderr.write(`sync-gpui-version: ${error instanceof Error ? error.message : String(error)}\n`)

    process.exitCode = 1
  }
}
