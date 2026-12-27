import type * as ChildProcess from 'node:child_process'
import type * as FileSystem from 'node:fs/promises'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { consumerPackageVersion, consumerReleaseVersions } from './consumer-release-versions.js'
import {
  inspectLumenConsumer,
  runConsumerRollout,
  updateLumenManifestSource,
  updateLumenWorkspaceSource
} from './consumer-rollout.js'
import { inspectLumenConsumerUpgrade } from './consumer-upgrade-audit.js'

const bundledManifest = vi.hoisted(() => ({ source: undefined as string | undefined }))

vi.mock('node:fs/promises', async original => {
  const actual = await original<typeof FileSystem>()

  return {
    ...actual,
    readFile: (...args: Parameters<typeof FileSystem.readFile>) => {
      if (
        args[0] instanceof URL &&
        args[0].pathname.endsWith('/lumen/release-manifest.json') &&
        bundledManifest.source !== undefined
      )
        return Promise.resolve(bundledManifest.source)

      return actual.readFile(...args)
    }
  }
})

const execution = vi.hoisted(() => ({
  run: vi.fn<
    (executable: string, args: string[], options: { cwd: string }) => Promise<{ stdout: string; stderr: string }>
  >()
}))

vi.mock('node:child_process', async original => {
  const actual = await original<typeof ChildProcess>()
  const { promisify } = await import('node:util')
  const execFile = vi.fn(actual.execFile)

  Object.defineProperty(execFile, promisify.custom, { value: execution.run })

  return { ...actual, execFile }
})

// A mixed release graph: companions keep their own minor and patch versions.
const expected = {
  '@santi020k/lumen': '7.0.0',
  '@santi020k/lumen-astro': '7.0.0',
  '@santi020k/lumen-core': '7.0.0',
  '@santi020k/lumen-react-hook-form': '6.0.2',
  '@santi020k/lumen-icons-brand': '6.0.1',
  '@santi020k/lumen-react-native': '6.1.0',
  '@santi020k/lumen-tokens': '6.1.0'
}
const releaseManifestSource = (versions: Readonly<Record<string, string>>) =>
  JSON.stringify({
    release: {
      npm: { packages: Object.fromEntries(Object.entries(versions).map(([name, version]) => [name, { version }])) }
    }
  })
const lock = (versions: Readonly<Record<string, string>>) =>
  `packages:\n${Object.entries(versions)
    .map(([name, version]) => `  '${name}@${version}': {}`)
    .join('\n')}\n`
const roots: string[] = []
const fixture = async () => {
  const root = await mkdtemp(join(tmpdir(), 'lumen-release-versions-'))

  roots.push(root)
  await writeFile(
    join(root, 'package.json'),
    JSON.stringify({
      name: 'consumer',
      packageManager: 'pnpm@12.8.1',
      engines: { node: '>=22' },
      dependencies: {
        '@santi020k/lumen-astro': '^6.4.0',
        '@santi020k/lumen-react-hook-form': '^6.0.1',
        '@santi020k/lumen-icons-brand': '~6.0.0',
        '@santi020k/lumen-react-native': 'catalog:native',
        '@santi020k/lumen-tokens': 'catalog:',
        '@santi020k/lumen-core': 'workspace:*'
      }
    })
  )
  await writeFile(
    join(root, 'pnpm-workspace.yaml'),
    'catalog:\n  \'@santi020k/lumen-tokens\': ^6.0.0\ncatalogs:\n  native:\n    \'@santi020k/lumen-react-native\': ~6.0.2\nminimumReleaseAgeExclude:\n  - "webpack"\n  - "@santi020k/lumen-react-hook-form@6.0.1"\n  - "@santi020k/lumen-react-native@6.0.2"\n  - "@santi020k/lumen-tokens@6.0.0"\n'
  )
  await writeFile(join(root, 'pnpm-lock.yaml'), lock({ '@santi020k/lumen-react-hook-form': '6.0.1' }))
  await writeFile(join(root, 'Package.swift'), 'let version = "6.4.0"\n')
  await writeFile(join(root, 'build.gradle.kts'), 'implementation("io.github.santi020k:lumen-compose:6.0.1")\n')

  return root
}

beforeEach(() => {
  bundledManifest.source = releaseManifestSource(expected)
  execution.run.mockReset().mockResolvedValue({ stdout: '', stderr: '' })
})
afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

test('uses the bundled release map and refuses unknown release/package guesses while keeping v4 scalar', async () => {
  expect(await consumerReleaseVersions('7.0.0')).toMatchObject(expected)
  await expect(consumerReleaseVersions('7.1.0')).rejects.toThrow('does not describe')
  await expect(consumerReleaseVersions('^7.0.0')).rejects.toThrow('exact semantic')
  expect(await consumerReleaseVersions('4.0.0')).toBeUndefined()
  expect(consumerPackageVersion('@santi020k/lumen-tokens', '4.0.0')).toBe('4.0.0')
  expect(() => consumerPackageVersion('@santi020k/lumen-unknown', '7.0.0', expected)).toThrow('no npm target')
})

test('keeps the published v7.0 targets available when the bundled manifest advances', async () => {
  const next = {
    '@santi020k/lumen': '7.1.0',
    '@santi020k/lumen-react': '7.1.0',
    '@santi020k/lumen-react-hook-form': '7.0.0'
  }
  bundledManifest.source = releaseManifestSource(next)
  expect(await consumerReleaseVersions('7.1.0')).toEqual(next)
  const initial = await consumerReleaseVersions('7.0.0')
  expect(initial).toEqual({
    '@santi020k/lumen': '7.0.0',
    '@santi020k/lumen-astro': '7.0.0',
    '@santi020k/lumen-core': '7.0.0',
    '@santi020k/lumen-elements': '7.0.0',
    '@santi020k/lumen-icons-brand': '7.0.0',
    '@santi020k/lumen-mcp': '7.0.0',
    '@santi020k/lumen-react': '7.0.0',
    '@santi020k/lumen-react-hook-form': '7.0.0',
    '@santi020k/lumen-react-native': '7.0.0',
    '@santi020k/lumen-tokens': '7.0.0'
  })
  await expect(consumerReleaseVersions('7.0.1')).rejects.toThrow('does not describe')
})

test('points Lumen 5 targets to the Lumen 6 CLI, which bundles their publication graph', async () => {
  await expect(consumerReleaseVersions('5.0.0')).rejects.toThrow('npx @santi020k/lumen@6')
  await expect(inspectLumenConsumerUpgrade(await fixture(), '5.0.0')).rejects.toThrow('npx @santi020k/lumen@6')
})

test('updates direct ranges and named/default catalogs idempotently without changing indirection', async () => {
  const root = await fixture()
  const manifest = await readFile(join(root, 'package.json'), 'utf8')
  const updated = updateLumenManifestSource(manifest, '7.0.0', expected)

  expect(updated).toContain('"@santi020k/lumen-astro": "^7.0.0"')
  expect(updated).toContain('"@santi020k/lumen-react-hook-form": "^6.0.2"')
  expect(updated).toContain('"@santi020k/lumen-icons-brand": "~6.0.1"')
  expect(updated).toContain('"catalog:native"')
  expect(updated).toContain('"workspace:*"')
  expect(updateLumenManifestSource(updated, '7.0.0', expected)).toBe(updated)
  const workspace = updateLumenWorkspaceSource(
    await readFile(join(root, 'pnpm-workspace.yaml'), 'utf8'),
    '7.0.0',
    expected
  )

  expect(workspace).toContain("'@santi020k/lumen-react-native': ~6.1.0")
  expect(workspace).toContain("'@santi020k/lumen-tokens': ^6.1.0")
  expect(updateLumenWorkspaceSource(workspace, '7.0.0', expected)).toBe(workspace)
})

test('a rollout inventory reports individual targets and leaves manifests, catalogs, locks and native pins untouched', async () => {
  const root = await fixture()
  const files = ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'Package.swift', 'build.gradle.kts']
  const before = await Promise.all(files.map(file => readFile(join(root, file), 'utf8')))
  const report = await runConsumerRollout({ repositories: [root], targetVersion: '7.0.0', verify: false })

  expect(report.mode).toBe('inventory')
  expect(execution.run.mock.calls.filter(([command]) => command === 'corepack')).toHaveLength(0)
  expect(await Promise.all(files.map(file => readFile(join(root, file), 'utf8')))).toEqual(before)
})

test('applies exact mixed targets, restores range styles, cleans stale release-age exceptions and verifies the lock', async () => {
  const root = await fixture()
  const workspacePath = join(root, 'pnpm-workspace.yaml')
  const sibling = 'allowedDeprecatedVersions:\n  unrelated:\n    - "@santi020k/lumen-react-native@6.0.2"\n'

  await writeFile(workspacePath, (await readFile(workspacePath, 'utf8')) + sibling)

  execution.run.mockImplementation(async (executable, args, options) => {
    if (executable === 'corepack' && args.includes('update')) {
      await writeFile(join(options.cwd, 'pnpm-lock.yaml'), lock(expected))
      await writeFile(join(options.cwd, 'package.json'), '{}')
    }

    return { stdout: '', stderr: '' }
  })
  const report = await runConsumerRollout({
    allowDirty: true,
    apply: true,
    repositories: [root],
    targetVersion: '7.0.0',
    verify: false
  })
  const update = execution.run.mock.calls.find(([command, args]) => command === 'corepack' && args.includes('update'))

  for (const [name, version] of Object.entries(expected).filter(([name]) => name !== '@santi020k/lumen')) {
    expect(update?.[1]).toContain(`${name}@${version}`)
  }

  expect(update?.[1]).toContain('@santi020k/lumen-react-hook-form@6.0.2')
  expect(update?.[1]).toContain('@santi020k/lumen-react-native@6.1.0')
  expect(update?.[1]).toContain('@santi020k/lumen-tokens@6.1.0')
  expect(update?.[1]).not.toContain('@santi020k/lumen-react-hook-form@7.0.0')
  expect(report.repositories[0]?.warnings).toEqual([])
  const workspace = await readFile(join(root, 'pnpm-workspace.yaml'), 'utf8')

  expect(workspace).toContain('"webpack"')
  expect(workspace).toContain('"@santi020k/lumen-react-hook-form@6.0.2"')
  expect(workspace).not.toContain('"@santi020k/lumen-react-hook-form@6.0.1"')
  expect(workspace).toContain(sibling)
  expect(workspace.split('allowedDeprecatedVersions:')[0]).not.toContain('"@santi020k/lumen-react-native@6.0.2"')
  expect(await readFile(join(root, 'package.json'), 'utf8')).toContain('"^6.0.2"')
  expect(await readFile(join(root, 'Package.swift'), 'utf8')).toBe('let version = "6.4.0"\n')
  expect(await readFile(join(root, 'build.gradle.kts'), 'utf8')).toContain('lumen-compose:6.0.1')
})

test('rejects wrong resolved companion versions even when declared ranges include their correct targets', async () => {
  const root = await fixture()

  await writeFile(
    join(root, 'package.json'),
    updateLumenManifestSource(await readFile(join(root, 'package.json'), 'utf8'), '7.0.0', expected)
  )
  await writeFile(
    join(root, 'pnpm-workspace.yaml'),
    updateLumenWorkspaceSource(await readFile(join(root, 'pnpm-workspace.yaml'), 'utf8'), '7.0.0', expected)
  )
  await writeFile(join(root, 'pnpm-lock.yaml'), lock({ ...expected, '@santi020k/lumen-react-hook-form': '7.0.0' }))
  const audit = await inspectLumenConsumerUpgrade(root, '7.0.0')

  const failures = audit.findings.filter(finding => finding.rule === 'consumer-resolved-version')

  expect(failures).toHaveLength(1)
  expect(failures[0]?.message).toContain('target is 6.0.2')
  expect(failures[0]?.classification).toBe('compatibility-failure')
  expect((await inspectLumenConsumer(root, '7.0.0')).warnings).toContain(
    '@santi020k/lumen-react-hook-form resolves 7.0.0 instead of only 6.0.2.'
  )
  await expect(runConsumerRollout({ repositories: [root], targetVersion: '7.1.0', apply: true })).rejects.toThrow(
    'does not describe'
  )
})

test('mapped workspace updates stay line-bounded across adversarial blank lines', () => {
  const blankLines = ' \t\n'.repeat(100_000)
  const source = `${blankLines}catalog:\r\n  '@santi020k/lumen-astro': ^6.4.0\r\n${blankLines}`

  expect(updateLumenWorkspaceSource(source, '7.0.0', expected)).toBe(
    `${blankLines}catalog:\r\n  '@santi020k/lumen-astro': ^7.0.0\r\n${blankLines}`
  )
})

test('a rollout cannot downgrade a consumer that is already newer than the target', async () => {
  const root = await fixture()
  const manifestPath = join(root, 'package.json')
  const lockPath = join(root, 'pnpm-lock.yaml')
  const manifest = JSON.stringify({
    packageManager: 'pnpm@12.8.1',
    dependencies: { '@santi020k/lumen-astro': '^7.4.0' }
  })
  const installed = lock({ '@santi020k/lumen-astro': '7.4.0' })

  await writeFile(manifestPath, manifest)
  await writeFile(lockPath, installed)
  await expect(
    runConsumerRollout({ allowDirty: true, apply: true, repositories: [root], targetVersion: '7.0.0', verify: false })
  ).rejects.toThrow('would downgrade @santi020k/lumen-astro')

  expect(await readFile(manifestPath, 'utf8')).toBe(manifest)
  expect(await readFile(lockPath, 'utf8')).toBe(installed)
  expect(execution.run.mock.calls.filter(([command]) => command === 'corepack')).toHaveLength(0)
})

test('guards a newer locked companion even when the declared range accepts its release target', async () => {
  const root = await fixture()
  const path = join(root, 'pnpm-lock.yaml')
  const installed = lock({ '@santi020k/lumen-react-hook-form': '6.0.3' })

  await writeFile(path, installed)
  await expect(
    runConsumerRollout({ allowDirty: true, apply: true, repositories: [root], targetVersion: '7.0.0', verify: false })
  ).rejects.toThrow('would downgrade @santi020k/lumen-react-hook-form from 6.0.3 to 6.0.2')
  expect(await readFile(path, 'utf8')).toBe(installed)
  expect(execution.run.mock.calls.filter(([command]) => command === 'corepack')).toHaveLength(0)
})
