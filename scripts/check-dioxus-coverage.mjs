// Checks that lumen-dioxus exports a component for every entry in the Lumen web registry.
//
// A component counts when a `#[component]` function with the registry name is declared under
// packages/dioxus/src. Run with --report to print the covered and missing names without failing.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const report = process.argv.includes('--report')
const registry = JSON.parse(await readFile(join(root, 'registry/lumen.registry.json'), 'utf8'))
const sourceDirectory = join(root, 'packages/dioxus/src')

const rustFiles = async directory => {
  const entries = await readdir(directory, { withFileTypes: true })

  const nested = await Promise.all(
    entries.map(entry => {
      const path = join(directory, entry.name)

      if (entry.isDirectory()) return rustFiles(path)

      return entry.name.endsWith('.rs') ? [path] : []
    })
  )

  return nested.flat()
}

/** Skips one run of whitespace, a line comment, or an attribute; returns the unchanged cursor otherwise. */
const skipTrivia = (source, cursor) => {
  let next = cursor

  while (next < source.length && /\s/u.test(source[next])) next += 1

  if (source.startsWith('//', next)) {
    const end = source.indexOf('\n', next)

    return end < 0 ? source.length : end + 1
  }

  if (source.startsWith('#[', next)) {
    const end = source.indexOf(']', next)

    return end < 0 ? source.length : end + 1
  }

  return next
}

const readIdentifier = (source, cursor) => {
  let end = cursor

  while (end < source.length && /[A-Za-z0-9_]/u.test(source[end])) end += 1

  return source.slice(cursor, end)
}

/** Names of `#[component]` functions, read with a linear scan rather than a regular expression. */
export const componentNames = source => {
  const names = new Set()
  const marker = '#[component]'
  let index = source.indexOf(marker)

  while (index >= 0) {
    let cursor = index + marker.length

    // Skip whitespace, doc comments, and further attributes between the marker and `pub fn`.
    for (let next = skipTrivia(source, cursor); next !== cursor; next = skipTrivia(source, cursor)) {
      cursor = next
    }

    if (source.startsWith('pub fn ', cursor)) {
      const name = readIdentifier(source, cursor + 'pub fn '.length)

      if (name) names.add(name)
    }

    index = source.indexOf(marker, cursor + 1)
  }

  return names
}

const exported = new Set()

for (const file of await rustFiles(sourceDirectory)) {
  for (const name of componentNames(await readFile(file, 'utf8'))) exported.add(name)
}

const registryNames = [...new Set(registry.components.map(component => component.name))].sort()
const missing = registryNames.filter(name => !exported.has(name))
const covered = registryNames.length - missing.length

if (report) {
  process.stdout.write(`lumen-dioxus covers ${covered} of ${registryNames.length} registry components.\n`)

  if (missing.length) process.stdout.write(`Missing: ${missing.join(', ')}\n`)
} else if (missing.length) {
  process.stderr.write(
    `lumen-dioxus is missing ${missing.length} of ${registryNames.length} registry components: ${missing.join(', ')}\n`
  )

  process.exitCode = 1
} else {
  process.stdout.write(`lumen-dioxus covers all ${registryNames.length} registry components.\n`)
}
