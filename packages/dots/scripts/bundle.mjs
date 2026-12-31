// Bundles src/index.ts with the Dot Studio code it uses from the built @santi020k/lumen-core into one
// dependency-free ES module, then checks that neither the module nor the declarations tsc wrote
// still refer to Lumen core. Run it after `tsc -p tsconfig.build.json`.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const dist = new URL('../dist/', import.meta.url)

await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  bundle: true,
  entryPoints: ['src/index.ts'],
  format: 'esm',
  legalComments: 'none',
  logLevel: 'warning',
  minify: true,
  outfile: 'dist/index.js',
  platform: 'browser',
  target: 'es2022'
})

const files = (await readdir(dist)).filter(name => name.endsWith('.js') || name.endsWith('.d.ts'))

assert.ok(files.includes('index.js') && files.includes('index.d.ts'), 'dist/index.js or dist/index.d.ts is missing.')

let bytes = 0

for (const name of files) {
  const source = await readFile(new URL(name, dist), 'utf8')

  assert.ok(!source.includes('@santi020k/lumen-core'), `dist/${name} still refers to @santi020k/lumen-core.`)

  if (name === 'index.js') bytes = Buffer.byteLength(source)
}

process.stdout.write(`Bundled @santi020k/lumen-dots (${bytes} bytes).\n`)
