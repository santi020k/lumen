// Checks that lumen-dioxus exports a component for every entry in the Lumen web registry.
//
// A component counts when a `#[component]` function with the registry name is declared under
// packages/dioxus/src. Run with --report to print the covered and missing names without failing.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { componentNames, rustFiles } from './lib/dioxus-catalog.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const report = process.argv.includes('--report')
const registry = JSON.parse(await readFile(join(root, 'registry/lumen.registry.json'), 'utf8'))
const sourceDirectory = join(root, 'packages/dioxus/src')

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
