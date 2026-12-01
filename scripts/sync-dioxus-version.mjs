// Keeps the lumen-dioxus version in the documentation in step with packages/dioxus/Cargo.toml.
//
// Documentation pins the crate as `lumen-dioxus = "<major>.<minor>"`, Cargo's default caret
// requirement. Run without flags to rewrite stale requirements, with --check to fail on drift, or
// with --print to write the crate version to stdout (used by the publish workflow).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const manifestPath = join(root, 'packages/dioxus/Cargo.toml')

export const documentationPaths = [
  'README.md',
  'apps/docs/src/data/dioxus.ts',
  'docs/ai-usage.md',
  'docs/dioxus-release.md',
  'packages/dioxus/README.md',
  'packages/dioxus/src/lib.rs'
]

const requirementPrefix = 'lumen-dioxus = "'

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

/** Rewrites every `lumen-dioxus = "…"` requirement with a linear scan. */
export const syncRequirements = (source, requirement) => {
  let output = ''
  let cursor = 0

  for (;;) {
    const start = source.indexOf(requirementPrefix, cursor)

    if (start < 0) break

    const valueStart = start + requirementPrefix.length
    const valueEnd = source.indexOf('"', valueStart)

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
    console.error(`These files document a stale lumen-dioxus version (expected "${requirement}"): ${stale.join(', ')}. Run \`node scripts/sync-dioxus-version.mjs\`.`)

    process.exitCode = 1

    return
  }

  console.log(`${check ? 'Checked' : 'Synced'} lumen-dioxus ${requirement} in the documentation.`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
