// Renders lumen-react components to static markup for the lumen-dioxus parity tests.
// The Rust tests in packages/dioxus/tests/parity_*.rs render the same cases with Dioxus and
// compare normalized markup, so both adapters keep emitting the classes Lumen's CSS expects.
//
// Cases live in scripts/dioxus-fixtures/<group>.mjs, one module per component group. Each module
// default-exports `({ h, L }) => ({ 'case-name': element })`, and the generator writes
// packages/dioxus/tests/fixtures/<group>.json.
//
// Requires built packages: pnpm --filter @santi020k/lumen-core --filter @santi020k/lumen-react build
// Set LUMEN_DIOXUS_REACT_ROOT to another checkout of this repository to reuse its built packages.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const check = process.argv.includes('--check')
const casesDirectory = join(root, 'scripts/dioxus-fixtures')
const fixturesDirectory = join(root, 'packages/dioxus/tests/fixtures')
const reactRoot = process.env.LUMEN_DIOXUS_REACT_ROOT ? resolve(process.env.LUMEN_DIOXUS_REACT_ROOT) : root
const reactPackage = join(reactRoot, 'packages/react/package.json')
const requireFromReact = createRequire(reactPackage)
const { createElement: h } = requireFromReact('react')
const { renderToStaticMarkup } = requireFromReact('react-dom/server')
const L = await import(pathToFileURL(join(reactRoot, 'packages/react/dist/index.js')).href)
// Flags load on demand, and React's server markup has only the flags that loaded before rendering.
// Load the ones the phone cases show, as a server that renders flags would, so the markup matches
// Dioxus given the same artwork.
const flags = await import(pathToFileURL(join(reactRoot, 'packages/core/dist/phone-flags.js')).href)

await Promise.all(['CO', 'GB', 'US'].map(region => flags.loadLumenPhoneFlagSource(region)))
// Named icons load on demand the same way; load the ones the Icon and SpeedDial cases name.
const icons = await import(pathToFileURL(join(reactRoot, 'packages/core/dist/icon-loader.js')).href)

await Promise.all(['check', 'copy', 'pencil', 'search', 'trash'].map(name => icons.loadLumenIcon(name)))
// So does the phone engine, which PhoneInput needs to render on the server.
const phone = await import(pathToFileURL(join(reactRoot, 'packages/core/dist/phone-loader.js')).href)

await phone.loadLumenPhoneEngine()
// React 19 hoists an image preload hint ahead of the markup; it is not part of the component.
const preloadPrefix = '<link rel="preload"'

const withoutPreloadHints = html => {
  let rest = html

  while (rest.startsWith(preloadPrefix)) {
    const end = rest.indexOf('/>')

    if (end < 0) return rest

    rest = rest.slice(end + 2)
  }

  return rest
}

const groupFiles = (await readdir(casesDirectory)).filter(file => file.endsWith('.mjs')).sort()

const expectedOutputs = new Set()
let stale = false
let total = 0

for (const file of groupFiles) {
  const group = basename(file, '.mjs')
  const { default: defineCases } = await import(pathToFileURL(join(casesDirectory, file)).href)
  const cases = defineCases({ h, L })

  for (const [name, element] of Object.entries(cases)) {
    if (element === undefined || element === null) {
      throw new Error(`${file}: case ${name} has no element`)
    }
  }

  const markup = Object.fromEntries(
    Object.entries(cases)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, element]) => [name, withoutPreloadHints(renderToStaticMarkup(element))])
  )

  const json = `${JSON.stringify(markup, null, 2)}\n`
  const outputPath = join(fixturesDirectory, `${group}.json`)

  expectedOutputs.add(`${group}.json`)

  total += Object.keys(markup).length

  if (check) {
    const current = await readFile(outputPath, 'utf8').catch(() => '')

    if (current !== json) {
      process.stderr.write(
        `packages/dioxus/tests/fixtures/${group}.json is stale. Run \`pnpm run generate:dioxus-fixtures\`.\n`
      )

      stale = true
    }
  } else {
    await writeFile(outputPath, json)
  }
}

const orphaned = (await readdir(fixturesDirectory)).filter(file => file.endsWith('.json') && !expectedOutputs.has(file))

for (const file of orphaned) {
  process.stderr.write(`packages/dioxus/tests/fixtures/${file} has no scripts/dioxus-fixtures module.\n`)

  stale = true
}

if (stale) {
  process.exitCode = 1
} else {
  process.stdout.write(
    `${check ? 'Checked' : 'Wrote'} ${total} lumen-react markup fixtures in ${groupFiles.length} groups.\n`
  )
}
