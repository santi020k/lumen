/**
 * Writes `dist/types/<component>.d.ts` and `dist/types/index.json` from the declarations `tsc` just
 * emitted. The build runs it after `tsc` and before minification; see `component-types.mjs`. Types
 * the files use from `@santi020k/lumen-core` are copied from its built declarations.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { sep } from 'node:path'

import { lumenComponentNames } from '@santi020k/lumen-core/components'

import { buildComponentTypes } from './component-types.mjs'

const packageUrl = new URL('../', import.meta.url)
const distUrl = new URL('dist/', packageUrl)
const typesUrl = new URL('types/', distUrl)

/**
 * @param {URL} manifestUrl
 * @returns {Promise<{ name: string, exports: Record<string, unknown> }>}
 */
const readManifest = async manifestUrl => {
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'))

  if (typeof manifest?.name !== 'string' || typeof manifest.exports !== 'object' || manifest.exports === null) {
    throw new Error(`${manifestUrl.pathname} needs a name and an exports map.`)
  }

  return manifest
}

/**
 * Every `.d.ts` file under a `dist` directory, keyed by its path relative to it.
 *
 * @param {URL} directoryUrl
 * @param {(file: string) => boolean} [include]
 */
const readDeclarations = async (directoryUrl, include = () => true) => {
  /** @type {Map<string, string>} */
  const declarations = new Map()

  for (const path of await readdir(directoryUrl, { recursive: true })) {
    const file = path.split(sep).join('/')

    if (file.endsWith('.d.ts') && include(file)) {
      declarations.set(file, await readFile(new URL(file, directoryUrl), 'utf8'))
    }
  }

  return declarations
}

const manifest = await readManifest(new URL('package.json', packageUrl))
const coreManifestUrl = new URL(import.meta.resolve('@santi020k/lumen-core/package.json'))
const coreManifest = await readManifest(coreManifestUrl)

const componentCss = new Set(
  (await readdir(new URL('styles/components/', packageUrl)))
    .filter(file => file.endsWith('.css'))
    .map(file => file.slice(0, -'.css'.length))
)

const { files, indexJson, problems, unassigned } = buildComponentTypes({
  componentCss,
  componentNames: lumenComponentNames,
  declarations: await readDeclarations(distUrl, file => !file.startsWith('types/')),
  inlinedPackages: [
    {
      declarations: await readDeclarations(new URL('dist/', coreManifestUrl)),
      packageExports: coreManifest.exports,
      packageName: coreManifest.name
    }
  ],
  packageExports: manifest.exports,
  packageName: manifest.name
})

if (problems.length > 0) {
  throw new Error(`Can't write valid component declarations:\n${problems.map(problem => `- ${problem}`).join('\n')}`)
}

await rm(typesUrl, { force: true, recursive: true })
await mkdir(typesUrl, { recursive: true })
await Promise.all([...files].map(([file, text]) => writeFile(new URL(file, typesUrl), text)))
await writeFile(new URL('index.json', typesUrl), indexJson)

process.stdout.write(
  `Wrote ${files.size} component declaration files to dist/types; ${unassigned.size} exports belong to no component.\n`
)
