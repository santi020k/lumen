import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import test from 'node:test'

const repositoryRoot = resolve(import.meta.dirname, '..')

const generatorSource = await readFile(resolve(repositoryRoot, 'scripts', 'generate-release-manifest.mjs'), 'utf8')

const dioxusVersionSource = await readFile(resolve(repositoryRoot, 'scripts', 'sync-dioxus-version.mjs'), 'utf8')

const gpuiVersionSource = await readFile(resolve(repositoryRoot, 'scripts', 'sync-gpui-version.mjs'), 'utf8')

const writeJson = (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)

test('generates the default migration metadata without a codemod for a current package family', async () => {
  const temporaryRoot = await mkdtemp(resolve(tmpdir(), 'lumen-release-manifest-'))

  try {
    await Promise.all([
      mkdir(resolve(temporaryRoot, 'packages', 'astro'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'compose'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'dioxus'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'gpui'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'gpui-ce'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'gpui-fonts'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'gpui-theme'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'lumen'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'packages', 'swift'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'registry'), { recursive: true }),
      mkdir(resolve(temporaryRoot, 'scripts'), { recursive: true })
    ])

    await Promise.all([
      writeJson(resolve(temporaryRoot, 'packages', 'astro', 'package.json'), {
        name: '@santi020k/lumen-astro',
        peerDependencies: { astro: '>=5' },
        version: '6.0.0'
      }),
      writeFile(resolve(temporaryRoot, 'packages', 'compose', 'gradle.properties'), 'lumenComposeVersion=6.0.0\n'),
      writeFile(
        resolve(temporaryRoot, 'packages', 'dioxus', 'Cargo.toml'),
        '[package]\nname = "lumen-dioxus"\nversion = "1.2.0"\n\n[dependencies]\nversion = "9.9.9"\n'
      ),
      writeFile(
        resolve(temporaryRoot, 'packages', 'gpui', 'Cargo.toml'),
        '[package]\nname = "lumen-gpui"\nversion = "6.0.1"\n\n[dependencies]\nlumen-gpui-theme = { version = "6.0", path = "../gpui-theme" }\n'
      ),
      writeFile(
        resolve(temporaryRoot, 'packages', 'gpui-ce', 'Cargo.toml'),
        '[package]\nname = "lumen-gpui-ce"\nversion = "6.0.3"\n\n[dependencies]\nlumen-gpui-theme = { version = "6.0", path = "../gpui-theme", features = ["icons"] }\n'
      ),
      writeFile(
        resolve(temporaryRoot, 'packages', 'gpui-fonts', 'Cargo.toml'),
        '[package]\nname = "lumen-gpui-fonts"\nversion = "6.0.4"\n'
      ),
      writeFile(
        resolve(temporaryRoot, 'packages', 'gpui-theme', 'Cargo.toml'),
        '[package]\nname = "lumen-gpui-theme"\nversion = "6.0.0"\n\n[dependencies]\nversion = "9.9.9"\n'
      ),
      writeJson(resolve(temporaryRoot, 'packages', 'lumen', 'package.json'), {
        name: '@santi020k/lumen',
        version: '6.2.1'
      }),
      writeJson(resolve(temporaryRoot, 'packages', 'swift', 'release.json'), { version: '6.1.0' }),
      writeJson(resolve(temporaryRoot, 'registry', 'lumen-6-contract.json'), {
        removedExports: ['@santi020k/lumen-core#lumenDarkColors', '@santi020k/lumen-core#lumenColors', 7]
      }),
      writeFile(resolve(temporaryRoot, 'scripts', 'generate-release-manifest.mjs'), generatorSource),
      writeFile(resolve(temporaryRoot, 'scripts', 'sync-dioxus-version.mjs'), dioxusVersionSource),
      writeFile(resolve(temporaryRoot, 'scripts', 'sync-gpui-version.mjs'), gpuiVersionSource),
      // The fixture root has no Biome install or configuration; formatting is covered by format-generated.test.mjs.
      writeFile(
        resolve(temporaryRoot, 'scripts', 'format-generated.mjs'),
        'export const formatGenerated = (_path, content) => content\n'
      )
    ])

    const result = spawnSync(process.execPath, [resolve(temporaryRoot, 'scripts', 'generate-release-manifest.mjs')], {
      cwd: temporaryRoot,
      encoding: 'utf8'
    })

    assert.equal(result.status, 0, result.stderr)

    const [registryManifest, packageManifest] = await Promise.all([
      readFile(resolve(temporaryRoot, 'registry', 'release-manifest.json'), 'utf8'),
      readFile(resolve(temporaryRoot, 'packages', 'lumen', 'release-manifest.json'), 'utf8')
    ])

    const generated = JSON.parse(registryManifest)

    assert.equal(packageManifest, registryManifest)

    assert.equal(generated.release.version, '6.2.1')

    assert.equal(generated.release.swift.tag, 'v6.1.0')

    assert.deepEqual(generated.release.dioxus, { crate: 'lumen-dioxus', version: '1.2.0' })

    assert.deepEqual(generated.release.gpui, { crate: 'lumen-gpui', version: '6.0.1' })

    assert.deepEqual(generated.release.gpuiCe, { crate: 'lumen-gpui-ce', version: '6.0.3' })

    assert.deepEqual(generated.release.gpuiFonts, { crate: 'lumen-gpui-fonts', version: '6.0.4' })

    assert.deepEqual(generated.release.gpuiTheme, { crate: 'lumen-gpui-theme', version: '6.0.0' })

    assert.deepEqual(Object.keys(generated.release), [
      'compose',
      'dioxus',
      'gpui',
      'gpuiCe',
      'gpuiFonts',
      'gpuiTheme',
      'npm',
      'swift',
      'version'
    ])

    assert.equal(generated.migration.codemod, null)

    assert.equal(Object.hasOwn(generated.migration, 'deprecatedExports'), false)

    assert.deepEqual(generated.migration.removedExports, [
      '@santi020k/lumen-core#lumenColors',
      '@santi020k/lumen-core#lumenDarkColors'
    ])

    assert.deepEqual(Object.keys(generated.migration.runtime).sort(), ['astro', 'elements', 'react'])
  } finally {
    await rm(temporaryRoot, { force: true, recursive: true })
  }
})
