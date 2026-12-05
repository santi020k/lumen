import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'

import {
  documentedRequirement,
  gpuiCrates,
  parseCliOptions,
  readCrateVersion,
  selectCrates,
  syncRequirements
} from './sync-gpui-version.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const scriptPath = resolve(repositoryRoot, 'scripts', 'sync-gpui-version.mjs')
const themePrefix = 'lumen-gpui-theme = '
const gpuiPrefix = 'lumen-gpui = '

/**
 * @param {string} script
 * @param {readonly string[]} args
 */
const runScript = (script, args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })

test('reads the package version and ignores dependency versions', () => {
  const manifest = '[package]\nname = "lumen-gpui-theme"\nversion = "6.0.0"\n\n[dependencies]\nversion = "9.9.9"\n'

  assert.equal(readCrateVersion(manifest), '6.0.0')
})

test('rejects manifests without a package version and names the manifest', () => {
  assert.throws(
    () => readCrateVersion('[dependencies]\nversion = "6.0.0"\n'),
    /packages\/gpui-theme\/Cargo\.toml must define/u
  )

  assert.throws(
    () => readCrateVersion('[dependencies]\nversion = "6.0.0"\n', 'packages/gpui/Cargo.toml'),
    /packages\/gpui\/Cargo\.toml must define \[package\] version/u
  )
})

test('documents the caret requirement for the major and minor version', () => {
  assert.equal(documentedRequirement('6.0.0'), '6.0')

  assert.equal(documentedRequirement('6.14.2'), '6.14')

  assert.throws(() => documentedRequirement('six.zero.zero'), /Invalid lumen-gpui-theme version/u)

  assert.throws(() => documentedRequirement('six.zero.zero', 'lumen-gpui'), /Invalid lumen-gpui version/u)
})

test('rewrites every crate requirement and leaves other text alone', () => {
  const source = 'lumen-gpui-theme = "0.1"\nother = "0.1"\n[deps]\nlumen-gpui-theme = "5.9.2"\n'

  assert.equal(
    syncRequirements(source, '6.0'),
    'lumen-gpui-theme = "6.0"\nother = "0.1"\n[deps]\nlumen-gpui-theme = "6.0"\n'
  )
})

test('handles unterminated and adversarially long input in linear time', () => {
  assert.equal(syncRequirements('lumen-gpui-theme = "6.0', '7.0'), 'lumen-gpui-theme = "6.0')

  const size = 20_000
  const started = performance.now()

  for (const prefix of [themePrefix, gpuiPrefix]) {
    for (const source of [
      `${prefix}"`.repeat(size),
      `${prefix}\\"`.repeat(size),
      `${prefix}{`.repeat(size),
      `${prefix}{ version = "`.repeat(size),
      `${prefix}{ path = "x" }`.repeat(size),
      `${prefix}"\n`.repeat(size)
    ]) {
      syncRequirements(source, '6.0', prefix)
    }
  }

  assert.ok(performance.now() - started < 1000)
})

test('rewrites escaped requirements inside string literals', () => {
  const source = 'snippet("lumen-gpui-theme = \\"0.1\\"")'

  assert.equal(syncRequirements(source, '6.0'), 'snippet("lumen-gpui-theme = \\"6.0\\"")')
})

test('rewrites the version of an inline table requirement', () => {
  assert.equal(
    syncRequirements('lumen-gpui-theme = { version = "0.1", features = ["fonts", "icons"] }', '6.0'),
    'lumen-gpui-theme = { version = "6.0", features = ["fonts", "icons"] }'
  )

  assert.equal(
    syncRequirements('lumen-gpui-theme = { path = "../..", features = ["fonts", "icons"] }', '6.0'),
    'lumen-gpui-theme = { path = "../..", features = ["fonts", "icons"] }'
  )
})

test('rewrites the lumen-gpui-theme dependency in the lumen-gpui manifest', () => {
  const manifest = [
    '[package]',
    'name = "lumen-gpui"',
    'version = "6.0.0"',
    '',
    '[dependencies]',
    'gpui-kit = "0.12"',
    'lumen-gpui-theme = { version = "5.2", path = "../gpui-theme" }',
    '',
    '[dev-dependencies]',
    'gpui-kit = { version = "0.12", features = ["test-support"] }',
    '',
    '[features]',
    'fonts = ["lumen-gpui-theme/fonts"]',
    ''
  ].join('\n')

  assert.equal(
    syncRequirements(manifest, '6.0', themePrefix),
    manifest.replace(
      'lumen-gpui-theme = { version = "5.2", path = "../gpui-theme" }',
      'lumen-gpui-theme = { version = "6.0", path = "../gpui-theme" }'
    )
  )

  assert.equal(syncRequirements(manifest, '7.0', gpuiPrefix), manifest)
})

test("never rewrites the other crate's requirement", () => {
  const source = [
    'lumen-gpui-theme = "0.1"',
    'lumen-gpui = "0.2"',
    'lumen-gpui-theme = { version = "0.1", features = ["fonts"] }',
    'lumen-gpui = { version = "0.2", path = "packages/gpui" }',
    'lumen-gpui = { git = "https://github.com/santi020k/lumen", tag = "v6.0.0" }',
    'snippet("lumen-gpui-theme = \\"0.1\\"", "lumen-gpui = \\"0.2\\"")',
    'lumen-gpui = { git = "x" } lumen-gpui-theme = { version = "0.1" }',
    '| lumen-gpui = { git = "x" | lumen-gpui-theme = { version = "0.1" } |',
    ''
  ].join('\n')

  const themeSynced = [
    'lumen-gpui-theme = "6.0"',
    'lumen-gpui = "0.2"',
    'lumen-gpui-theme = { version = "6.0", features = ["fonts"] }',
    'lumen-gpui = { version = "0.2", path = "packages/gpui" }',
    'lumen-gpui = { git = "https://github.com/santi020k/lumen", tag = "v6.0.0" }',
    'snippet("lumen-gpui-theme = \\"6.0\\"", "lumen-gpui = \\"0.2\\"")',
    'lumen-gpui = { git = "x" } lumen-gpui-theme = { version = "6.0" }',
    '| lumen-gpui = { git = "x" | lumen-gpui-theme = { version = "6.0" } |',
    ''
  ].join('\n')

  const gpuiSynced = [
    'lumen-gpui-theme = "0.1"',
    'lumen-gpui = "7.0"',
    'lumen-gpui-theme = { version = "0.1", features = ["fonts"] }',
    'lumen-gpui = { version = "7.0", path = "packages/gpui" }',
    'lumen-gpui = { git = "https://github.com/santi020k/lumen", tag = "v6.0.0" }',
    'snippet("lumen-gpui-theme = \\"0.1\\"", "lumen-gpui = \\"7.0\\"")',
    'lumen-gpui = { git = "x" } lumen-gpui-theme = { version = "0.1" }',
    '| lumen-gpui = { git = "x" | lumen-gpui-theme = { version = "0.1" } |',
    ''
  ].join('\n')

  assert.equal(syncRequirements(source, '6.0', themePrefix), themeSynced)

  assert.equal(syncRequirements(source, '7.0', gpuiPrefix), gpuiSynced)

  assert.equal(
    syncRequirements(syncRequirements(source, '6.0', themePrefix), '7.0', gpuiPrefix),
    syncRequirements(syncRequirements(source, '7.0', gpuiPrefix), '6.0', themePrefix)
  )
})

test('an unterminated requirement does not swallow the next line', () => {
  const source = 'lumen-gpui = "0.2\nlumen-gpui-theme = "0.1"\nlumen-gpui = "0.2"\n'

  assert.equal(
    syncRequirements(source, '7.0', gpuiPrefix),
    'lumen-gpui = "0.2\nlumen-gpui-theme = "0.1"\nlumen-gpui = "7.0"\n'
  )

  assert.equal(
    syncRequirements(source, '6.0', themePrefix),
    'lumen-gpui = "0.2\nlumen-gpui-theme = "6.0"\nlumen-gpui = "0.2"\n'
  )
})

test('configures both crates and their documentation', () => {
  assert.deepEqual(
    gpuiCrates.map(({ manifestPath, name, requirementPrefix }) => ({ manifestPath, name, requirementPrefix })),
    [
      { manifestPath: 'packages/gpui-theme/Cargo.toml', name: 'lumen-gpui-theme', requirementPrefix: themePrefix },
      { manifestPath: 'packages/gpui/Cargo.toml', name: 'lumen-gpui', requirementPrefix: gpuiPrefix }
    ]
  )

  assert.ok(gpuiCrates[0]?.documentationPaths.includes('packages/gpui/Cargo.toml'))

  assert.ok(gpuiCrates[0]?.documentationPaths.includes('packages/gpui-ce/Cargo.toml'))

  assert.deepEqual(gpuiCrates[1]?.documentationPaths, [
    'docs/gpui-release.md',
    'packages/gpui/README.md',
    'skills/lumen-ui/references/gpui.md'
  ])
})

test('parses the command-line flags', () => {
  assert.deepEqual(parseCliOptions([]), { check: false, crateName: undefined, print: false })

  assert.deepEqual(parseCliOptions(['--print', '--crate', 'lumen-gpui']), {
    check: false,
    crateName: 'lumen-gpui',
    print: true
  })

  assert.deepEqual(parseCliOptions(['--check', '--crate=lumen-gpui-theme']), {
    check: true,
    crateName: 'lumen-gpui-theme',
    print: false
  })

  assert.throws(() => parseCliOptions(['--crate']), /--crate/u)

  assert.throws(() => parseCliOptions(['--unknown']), /--unknown/u)

  assert.throws(() => parseCliOptions(['lumen-gpui']), /lumen-gpui/u)
})

test('selects the crates a run covers', () => {
  const names = (/** @type {Parameters<typeof selectCrates>[0]} */ options) =>
    selectCrates(options).map(crate => crate.name)

  assert.deepEqual(names({ check: false, crateName: undefined, print: true }), ['lumen-gpui-theme'])

  assert.deepEqual(names({ check: false, crateName: undefined, print: false }), ['lumen-gpui-theme', 'lumen-gpui'])

  assert.deepEqual(names({ check: true, crateName: undefined, print: false }), ['lumen-gpui-theme', 'lumen-gpui'])

  assert.deepEqual(names({ check: false, crateName: 'lumen-gpui', print: true }), ['lumen-gpui'])

  assert.deepEqual(names({ check: true, crateName: 'lumen-gpui-theme', print: false }), ['lumen-gpui-theme'])

  assert.throws(
    () => selectCrates({ check: false, crateName: 'lumen-gpui-kit', print: true }),
    /Unknown --crate "lumen-gpui-kit"\. Use one of: lumen-gpui-theme, lumen-gpui\./u
  )

  assert.throws(
    () => selectCrates({ check: false, crateName: 'x'.repeat(10_000), print: true }),
    error => error instanceof Error && error.message.length < 200
  )
})

test('prints each crate version from its manifest', async () => {
  const [themeManifest, gpuiManifest] = await Promise.all([
    readFile(resolve(repositoryRoot, 'packages', 'gpui-theme', 'Cargo.toml'), 'utf8'),
    readFile(resolve(repositoryRoot, 'packages', 'gpui', 'Cargo.toml'), 'utf8')
  ])

  const themeResult = runScript(scriptPath, ['--print'])

  assert.equal(themeResult.status, 0, themeResult.stderr)

  assert.equal(themeResult.stdout, `${readCrateVersion(themeManifest)}\n`)

  const gpuiResult = runScript(scriptPath, ['--print', '--crate', 'lumen-gpui'])

  assert.equal(gpuiResult.status, 0, gpuiResult.stderr)

  assert.equal(gpuiResult.stdout, `${readCrateVersion(gpuiManifest, 'packages/gpui/Cargo.toml')}\n`)

  const unknownResult = runScript(scriptPath, ['--print', '--crate', 'unknown'])

  assert.equal(unknownResult.status, 1)

  assert.equal(unknownResult.stdout, '')

  assert.match(unknownResult.stderr, /sync-gpui-version: Unknown --crate "unknown"/u)
})

test('checks and syncs both crates across shared documentation', async () => {
  const temporaryRoot = await mkdtemp(resolve(tmpdir(), 'lumen-gpui-version-'))

  /** @type {Record<string, string>} */
  const files = {
    'README.md': 'lumen-gpui-theme = "5.0"\n',
    'docs/ai-usage.md': 'No requirement here.\n',
    'docs/gpui-release.md': 'lumen-gpui-theme = "6.0"\nlumen-gpui = "5.0"\n',
    'packages/gpui-theme/Cargo.toml': '[package]\nname = "lumen-gpui-theme"\nversion = "6.0.2"\n',
    'packages/gpui-theme/README.md': 'lumen-gpui-theme = { version = "6.0", features = ["fonts"] }\n',
    'packages/gpui/Cargo.toml':
      '[package]\nname = "lumen-gpui"\nversion = "6.1.0"\n\n[dependencies]\nlumen-gpui-theme = { version = "5.0", path = "../gpui-theme" }\n',
    'packages/gpui/README.md': 'lumen-gpui = "6.1"\n',
    'packages/gpui-ce/Cargo.toml':
      '[package]\nname = "lumen-gpui-ce"\nversion = "6.0.0"\n\n[dependencies]\nlumen-gpui-theme = { version = "5.0", path = "../gpui-theme", features = ["icons"] }\n',
    'skills/lumen-ui/references/gpui.md': 'lumen-gpui-theme = "6.0"\nlumen-gpui = { version = "5.0" }\n'
  }

  const fixtureScript = resolve(temporaryRoot, 'scripts', 'sync-gpui-version.mjs')

  try {
    await Promise.all(
      [...Object.keys(files), 'scripts/sync-gpui-version.mjs'].map(path =>
        mkdir(dirname(resolve(temporaryRoot, path)), { recursive: true })
      )
    )

    await Promise.all([
      writeFile(fixtureScript, await readFile(scriptPath, 'utf8')),
      ...Object.entries(files).map(([path, source]) => writeFile(resolve(temporaryRoot, path), source))
    ])

    const stale = runScript(fixtureScript, ['--check'])

    assert.equal(stale.status, 1)

    assert.equal(
      stale.stderr,
      [
        'These files document a stale lumen-gpui-theme version (expected "6.0"): README.md, packages/gpui/Cargo.toml, packages/gpui-ce/Cargo.toml.',
        'These files document a stale lumen-gpui version (expected "6.1"): docs/gpui-release.md, skills/lumen-ui/references/gpui.md.',
        'Run `node scripts/sync-gpui-version.mjs`.',
        ''
      ].join('\n')
    )

    const staleGpuiOnly = runScript(fixtureScript, ['--check', '--crate', 'lumen-gpui'])

    assert.equal(staleGpuiOnly.status, 1)

    assert.doesNotMatch(staleGpuiOnly.stderr, /lumen-gpui-theme/u)

    const synced = runScript(fixtureScript, [])

    assert.equal(synced.status, 0, synced.stderr)

    assert.equal(synced.stdout, 'Synced lumen-gpui-theme 6.0 and lumen-gpui 6.1 in the documentation.\n')

    assert.equal(
      await readFile(resolve(temporaryRoot, 'docs/gpui-release.md'), 'utf8'),
      'lumen-gpui-theme = "6.0"\nlumen-gpui = "6.1"\n'
    )

    assert.equal(
      await readFile(resolve(temporaryRoot, 'packages/gpui/Cargo.toml'), 'utf8'),
      '[package]\nname = "lumen-gpui"\nversion = "6.1.0"\n\n[dependencies]\nlumen-gpui-theme = { version = "6.0", path = "../gpui-theme" }\n'
    )

    assert.equal(
      await readFile(resolve(temporaryRoot, 'packages/gpui-ce/Cargo.toml'), 'utf8'),
      '[package]\nname = "lumen-gpui-ce"\nversion = "6.0.0"\n\n[dependencies]\nlumen-gpui-theme = { version = "6.0", path = "../gpui-theme", features = ["icons"] }\n'
    )

    assert.equal(
      await readFile(resolve(temporaryRoot, 'skills/lumen-ui/references/gpui.md'), 'utf8'),
      'lumen-gpui-theme = "6.0"\nlumen-gpui = { version = "6.1" }\n'
    )

    const checked = runScript(fixtureScript, ['--check'])

    assert.equal(checked.status, 0, checked.stderr)

    assert.equal(checked.stdout, 'Checked lumen-gpui-theme 6.0 and lumen-gpui 6.1 in the documentation.\n')
  } finally {
    await rm(temporaryRoot, { force: true, recursive: true })
  }
})
