/**
 * Writes `dist/types/<component>.d.ts` and `dist/types/index.json` from the declarations `tsc` just
 * emitted. The build runs it after `tsc` and before minification; see `component-types.mjs`.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { sep } from 'node:path'

import { lumenComponentNames } from '@santi020k/lumen-core/components'

import { buildComponentTypes } from './component-types.mjs'

const packageUrl = new URL('../', import.meta.url)
const distUrl = new URL('dist/', packageUrl)
const typesUrl = new URL('types/', distUrl)
const manifest = JSON.parse(await readFile(new URL('package.json', packageUrl), 'utf8'))

if (typeof manifest?.name !== 'string' || typeof manifest.exports !== 'object' || manifest.exports === null) {
  throw new Error('packages/react/package.json needs a name and an exports map.')
}

/** @type {Map<string, string>} */
const declarations = new Map()

for (const path of await readdir(distUrl, { recursive: true })) {
  const file = path.split(sep).join('/')

  if (file.endsWith('.d.ts') && !file.startsWith('types/')) {
    declarations.set(file, await readFile(new URL(file, distUrl), 'utf8'))
  }
}

const componentCss = new Set(
  (await readdir(new URL('styles/components/', packageUrl)))
    .filter(file => file.endsWith('.css'))
    .map(file => file.slice(0, -'.css'.length))
)

const { files, indexJson, problems, unassigned } = buildComponentTypes({
  componentCss,
  componentNames: lumenComponentNames,
  declarations,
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
