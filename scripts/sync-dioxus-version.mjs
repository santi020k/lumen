// Keeps the lumen-dioxus version in the documentation in step with packages/dioxus/Cargo.toml.
//
// Documentation pins the crate as `lumen-dioxus = "<major>.<minor>"`, Cargo's default caret
// requirement. Run without flags to rewrite stale requirements, with --check to fail on drift, or
// with --print to write the crate version to stdout (used by the publish workflow).
import { realpathSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const manifestPath = join(root, 'packages/dioxus/Cargo.toml')

export const documentationPaths = [
  'README.md',
  'apps/docs/src/data/dioxus.test.ts',
  'docs/ai-usage.md',
  'docs/dioxus-release.md',
  'packages/dioxus/README.md',
  'packages/dioxus/docs/components/content.md',
  'packages/dioxus/examples/shared/sections/content.rs',
  'packages/dioxus/src/lib.rs',
  'skills/lumen-ui/references/dioxus.md'
]

const requirementPrefix = 'lumen-dioxus = '

/** Reads `version = "x.y.z"` from the `[package]` table with a line scan. */
export const readCrateVersion = manifest => {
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

  throw new Error('packages/dioxus/Cargo.toml must define [package] version.')
}

/** The caret requirement documentation should show, such as `1.0` for 1.0.3. */
export const documentedRequirement = version => {
  const [major, minor] = version.split('.')

  if (!/^\d+$/u.test(major ?? '') || !/^\d+$/u.test(minor ?? '')) {
    throw new Error(`Invalid lumen-dioxus version: ${version}`)
  }

  return `${major}.${minor}`
}

/** Index of the quoted value of `version = "` inside an inline table on the same line, or -1. */
const tableVersionStart = (source, tableStart) => {
  const lineEnd = source.indexOf('\n', tableStart)
  const tableEnd = source.indexOf('}', tableStart)
  const limit = Math.min(lineEnd < 0 ? source.length : lineEnd, tableEnd < 0 ? source.length : tableEnd)
  const key = source.indexOf('version = "', tableStart)

  return key >= 0 && key < limit ? key + 'version = "'.length : -1
}

/** Rewrites every `lumen-dioxus = "…"` requirement with a linear scan. */
export const syncRequirements = (source, requirement) => {
  let output = ''
  let cursor = 0

  for (;;) {
    const start = source.indexOf(requirementPrefix, cursor)

    if (start < 0) break

    const afterPrefix = start + requirementPrefix.length
    // Rust string literals in docs escape the quotes: lumen-dioxus = \"1.0\".
    const escaped = source.startsWith('\\"', afterPrefix)
    const quote = escaped ? '\\"' : '"'
    // An inline table, such as lumen-dioxus = { version = "1.0", features = [...] }, keeps the
    // requirement in its version key on the same line.
    const tableVersion = source.startsWith('{', afterPrefix) ? tableVersionStart(source, afterPrefix) : -1

    if (tableVersion >= 0) {
      const tableValueEnd = source.indexOf('"', tableVersion)

      if (tableValueEnd < 0) break

      output += `${source.slice(cursor, tableVersion)}${requirement}`
      cursor = tableValueEnd

      continue
    }

    if (!source.startsWith(quote, afterPrefix)) {
      output += source.slice(cursor, afterPrefix)
      cursor = afterPrefix

      continue
    }

    const valueStart = afterPrefix + quote.length
    const valueEnd = source.indexOf(quote, valueStart)

    if (valueEnd < 0) break

    output += `${source.slice(cursor, valueStart)}${requirement}`
    cursor = valueEnd
  }

  return output + source.slice(cursor)
}

const main = async () => {
  const version = readCrateVersion(await readFile(manifestPath, 'utf8'))

  if (process.argv.includes('--print')) {
    process.stdout.write(`${version}\n`)

    return
  }

  const check = process.argv.includes('--check')
  const requirement = documentedRequirement(version)
  const stale = []

  for (const path of documentationPaths) {
    const absolutePath = join(root, path)

    const source = await readFile(absolutePath, 'utf8').catch(error => {
      if (error?.code === 'ENOENT') throw new Error(`${path} documents the lumen-dioxus version but does not exist.`)

      throw error
    })

    const synced = syncRequirements(source, requirement)

    if (synced === source) continue

    if (check) {
      stale.push(path)
    } else {
      await writeFile(absolutePath, synced)
    }
  }

  if (stale.length) {
    process.stderr.write(
      `These files document a stale lumen-dioxus version (expected "${requirement}"): ${stale.join(', ')}. Run \`node scripts/sync-dioxus-version.mjs\`.\n`
    )

    process.exitCode = 1

    return
  }

  process.stdout.write(`${check ? 'Checked' : 'Synced'} lumen-dioxus ${requirement} in the documentation.\n`)
}

// Node resolves the main module's symlinks, such as macOS /var -> /private/var, so compare real paths.
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) await main()
