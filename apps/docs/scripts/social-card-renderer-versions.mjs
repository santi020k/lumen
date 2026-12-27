/**
 * Prints the installed version of every package that can change how a social card is drawn: the OG
 * generator, Sharp, and everything they depend on. The generator fingerprints a card's data, sources and
 * configuration, but not these packages, so the deployment workflow adds this list to the key of its card index.
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const docsRoot = fileURLToPath(new URL('../', import.meta.url))

/** Finds an installed package the way Node.js does. Reading the folder also works when `exports` hides package.json. */
const findPackage = (name, from) => {
  for (let directory = from; ; directory = path.dirname(directory)) {
    const candidate = path.join(directory, 'node_modules', name)

    if (existsSync(path.join(candidate, 'package.json'))) return realpathSync(candidate)

    if (directory === path.dirname(directory)) return
  }
}

const versions = new Set()
const visited = new Set()

const visit = directory => {
  if (visited.has(directory)) return

  visited.add(directory)

  const manifest = JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8'))

  versions.add(`${manifest.name}@${manifest.version}`)

  // Optional and peer packages, such as other platforms' binaries, may not be installed.
  for (const name of Object.keys({
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies
  })) {
    const dependency = findPackage(name, directory)

    if (dependency) visit(dependency)
  }
}

for (const name of ['@santi020k/og', 'sharp']) {
  const directory = findPackage(name, docsRoot)

  if (!directory) throw new Error(`Install the docs dependencies first: ${name} is missing.`)

  visit(directory)
}

process.stdout.write(`${[...versions].sort().join('\n')}\n`)
