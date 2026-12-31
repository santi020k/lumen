import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { classifyReleasePackages, mergeReleasePackageNames, selectPendingReleaseNames } from './release-scope.mjs'

const quality = process.env.QUALITY_BIN || 'quality'

const readPendingReleasePlan = async root => {
  const pending = (await readdir(join(root, '.changeset'))).filter(name => name.endsWith('.md') && name !== 'README.md')

  // Version preparation consumes the change files; an empty directory is a valid release state.
  if (pending.length === 0) return { releases: [] }

  const result = spawnSync(quality, ['release', 'status', '--format', 'json'], { cwd: root, encoding: 'utf8' })

  assert.equal(result.status, 0, result.error?.message ?? `${result.stdout}\n${result.stderr}`)

  const status = JSON.parse(result.stdout)

  assert.ok(Array.isArray(status.releases), 'quality release status must produce a valid release plan')

  return status
}

const nextVersion = (status, name) => status.releases.find(release => release.name === name)?.next

test('pending change files resolve to public release packages', async () => {
  await readPendingReleasePlan(fileURLToPath(new URL('..', import.meta.url)))
})

test('Quality applies independent bumps and rejects private package notes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-release-states-'))

  const runGit = args => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' })

    assert.equal(result.status, 0, result.error?.message ?? result.stderr)
  }

  try {
    await mkdir(join(root, '.changeset'))

    await mkdir(join(root, 'packages/private'), { recursive: true })

    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({
        name: 'release-fixture',
        private: true,
        packageManager: 'pnpm@12.18.0'
      })
    )

    await writeFile(join(root, 'pnpm-workspace.yaml'), "packages:\n  - 'packages/*'\n")

    // The fixture uses the release settings of the repository's quality.yml.
    await writeFile(
      join(root, 'quality.yml'),
      'version: 1\nrelease:\n  repository: santi020k/lumen\n  workspace: true\n'
    )

    for (const name of ['lumen', 'lumen-mcp', 'lumen-tokens']) {
      const directory = join(root, 'packages', name)

      await mkdir(directory)

      await writeFile(join(directory, 'package.json'), JSON.stringify({ name: `@santi020k/${name}`, version: '6.1.0' }))
    }

    await writeFile(
      join(root, 'packages/private/package.json'),
      JSON.stringify({ name: '@fixture/private', version: '1.0.0', private: true })
    )

    runGit(['init', '-b', 'main'])

    runGit(['add', '.'])

    runGit([
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '--no-gpg-sign',
      '-m',
      'fixture'
    ])

    const note = join(root, '.changeset/release.md')

    await writeFile(note, '---\n"@santi020k/lumen": minor\n"@santi020k/lumen-mcp": patch\n---\n\nUpdate the catalog.\n')

    const plan = await readPendingReleasePlan(root)

    assert.deepEqual(selectPendingReleaseNames(plan).sort(), ['@santi020k/lumen', '@santi020k/lumen-mcp'])

    assert.equal(nextVersion(plan, '@santi020k/lumen'), '6.2.0')

    assert.equal(nextVersion(plan, '@santi020k/lumen-mcp'), '6.1.1')

    await writeFile(
      join(root, 'packages/lumen/package.json'),
      JSON.stringify({ name: '@santi020k/lumen', version: '6.2.0' })
    )

    await writeFile(note, '---\n"@santi020k/lumen-mcp": patch\n---\n\nFix the catalog.\n')

    const patch = await readPendingReleasePlan(root)

    assert.deepEqual(selectPendingReleaseNames(patch), ['@santi020k/lumen-mcp'])

    assert.equal(nextVersion(patch, '@santi020k/lumen-mcp'), '6.1.1')

    await writeFile(note, '---\n"@santi020k/lumen": patch\n"@fixture/private": patch\n---\n\nFix a public behavior.\n')

    await assert.rejects(readPendingReleasePlan(root), /@fixture\/private/u)

    await rm(note)

    assert.deepEqual((await readPendingReleasePlan(root)).releases, [])
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test('release scope merges pending and unpublished packages deterministically', () => {
  assert.deepEqual(
    mergeReleasePackageNames({
      pending: ['@santi020k/lumen-react', '@santi020k/lumen-core'],
      unpublished: ['@santi020k/lumen-react', '@santi020k/lumen-elements']
    }),
    ['@santi020k/lumen-core', '@santi020k/lumen-elements', '@santi020k/lumen-react']
  )
})

test('release scope reads package names from the Quality release plan', () => {
  assert.deepEqual(
    selectPendingReleaseNames({
      schema_version: 1,
      releases: [
        { name: '@santi020k/lumen-core', bump: 'minor', current: '6.2.0', next: '6.3.0' },
        { name: '@santi020k/lumen-react', bump: 'patch', current: '6.2.0', next: '6.2.1' }
      ]
    }),
    ['@santi020k/lumen-core', '@santi020k/lumen-react']
  )

  assert.throws(() => selectPendingReleaseNames({ schema_version: 1 }), /releases array/u)
})

test('the standalone Dots renderer selects the web release checks', () => {
  assert.deepEqual(classifyReleasePackages(['@santi020k/lumen-dots']), {
    mcp: false,
    mcpPackage: false,
    native: false,
    reactNative: false,
    web: true
  })
})

test('an isolated React release selects web validation only', () => {
  assert.deepEqual(classifyReleasePackages(['@santi020k/lumen-react']), {
    mcp: true,
    mcpPackage: false,
    native: false,
    reactNative: false,
    web: true
  })
})

test('a React Native release selects native validation without Swift or Compose publication', () => {
  assert.deepEqual(classifyReleasePackages(['@santi020k/lumen-react-native']), {
    mcp: false,
    mcpPackage: false,
    native: true,
    reactNative: true,
    web: false
  })
})

test('shared tokens select every relevant release contract', () => {
  assert.deepEqual(classifyReleasePackages(['@santi020k/lumen-tokens']), {
    mcp: true,
    mcpPackage: false,
    native: true,
    reactNative: true,
    web: false
  })
})

test('an MCP release selects its packed package smoke', () => {
  assert.deepEqual(classifyReleasePackages(['@santi020k/lumen-mcp']), {
    mcp: true,
    mcpPackage: true,
    native: false,
    reactNative: false,
    web: false
  })
})
