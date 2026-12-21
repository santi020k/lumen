import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'

import {
  documentationTargets,
  mirrorRepository,
  readSwiftPackageRoots,
  stageSwiftPackage,
  swiftPackageSummary
} from './stage-swift-package.mjs'

const execute = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const syncScript = join(root, '.github/scripts/sync-swift-package.sh')

// Ignore the developer's Git configuration, such as commit signing, so the sync runs as in CI.
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' }
const git = (cwd, ...args) => execute('git', args, { cwd, env })
const sync = (...args) => execute('bash', [syncScript, ...args], { env })

test('the repository manifest names only package folders', async () => {
  const roots = readSwiftPackageRoots(await readFile(join(root, 'Package.swift'), 'utf8'))

  assert.ok(roots.includes('packages/swift'))

  for (const folder of roots) {
    assert.match(folder, /^packages\/[^/]+$/u)
    await access(join(root, folder))
  }
})

test('manifest paths outside packages/ are rejected', () => {
  assert.deepEqual(
    readSwiftPackageRoots('.target(name: "A", path: "packages/a/Sources/A"),\n.target(path:  "packages/b")'),
    ['packages/a', 'packages/b']
  )
  assert.throws(() => readSwiftPackageRoots('path: "Sources/LumenUI"'), /must stay inside packages/u)
  assert.throws(() => readSwiftPackageRoots('path: "packages/../apps"'), /must stay inside packages/u)
  assert.throws(() => readSwiftPackageRoots('path: "packages/"'), /must stay inside packages/u)
  assert.throws(() => readSwiftPackageRoots('path: sourcesPath'), /string literals/u)
  assert.throws(() => readSwiftPackageRoots('path: "packages/a'), /unterminated/u)
  assert.throws(() => readSwiftPackageRoots('let package = Package(name: "A")'), /no target paths/u)
})

test('reading roots stays linear on adversarial manifests', () => {
  const started = performance.now()

  assert.throws(() => readSwiftPackageRoots(`${'path: "packages/a"'.repeat(50_000)}path: "`), /unterminated/u)
  assert.deepEqual(readSwiftPackageRoots('path: "packages/a" '.repeat(50_000)), ['packages/a'])
  assert.ok(performance.now() - started < 2000)
})

test('the stage holds the manifest, its package folders and mirror metadata', async t => {
  const destination = await mkdtemp(join(tmpdir(), 'lumen-swift-stage-'))
  t.after(() => rm(destination, { force: true, recursive: true }))

  const roots = await stageSwiftPackage(root, destination, 'v7.0.0')
  const entries = (await readdir(destination)).sort()

  assert.deepEqual(entries, [
    '.gitignore',
    '.spi.yml',
    'LICENSE',
    'Package.swift',
    'README.md',
    'THIRD_PARTY_NOTICES.md',
    'packages'
  ])
  assert.deepEqual((await readdir(join(destination, 'packages'))).sort(), roots.map(folder => folder.slice(9)).sort())
  assert.equal(
    await readFile(join(destination, 'Package.swift'), 'utf8'),
    await readFile(join(root, 'Package.swift'), 'utf8')
  )

  const readme = await readFile(join(destination, 'README.md'), 'utf8')

  assert.match(readme, new RegExp(`https://github.com/${mirrorRepository}", from: "7\\.0\\.0"`, 'u'))
  assert.match(readme, /Lumen v7\.0\.0/u)
  assert.ok(readme.includes('File → Add Package Dependencies'))
  assert.ok(readme.includes('Exact Version** `7.0.0`'))
  assert.ok(readme.includes('.product(name: "LumenUI", package: "lumen-swift")'))
  assert.ok(readme.includes('packages/swift-widget/README.md'))

  // The Swift Package Index documents targets that Package.swift declares.
  const spi = await readFile(join(destination, '.spi.yml'), 'utf8')
  const manifest = await readFile(join(root, 'Package.swift'), 'utf8')

  assert.match(spi, /^version: 1\n/u)
  assert.match(spi, /- platform: ios\n/u)
  assert.ok(spi.includes(`documentation_targets: [${documentationTargets.join(', ')}]`))

  for (const target of documentationTargets) assert.ok(manifest.includes(`name: "${target}"`), target)

  await assert.rejects(stageSwiftPackage(root, destination, '7.0.0'), /stable release tag/u)
  await assert.rejects(stageSwiftPackage(root, destination, 'v7.0.0-beta.1'), /stable release tag/u)
})

test('the sync publishes a commit and a tag once per release', async t => {
  const workspace = await mkdtemp(join(tmpdir(), 'lumen-swift-sync-'))
  t.after(() => rm(workspace, { force: true, recursive: true }))

  const origin = join(workspace, 'origin.git')
  const stage = join(workspace, 'stage')

  await git(workspace, 'init', '--quiet', '--bare', '--initial-branch=main', origin)
  await mkdir(join(stage, 'packages/swift'), { recursive: true })
  await writeFile(join(stage, 'Package.swift'), '// swift-tools-version: 6.0\n')
  await writeFile(join(stage, '.spi.yml'), 'version: 1\n')
  await writeFile(join(stage, 'packages/swift/A.swift'), 'struct A {}\n')

  const publish = async (destination, tag) => {
    await git(workspace, 'clone', '--quiet', origin, destination)
    await sync(stage, destination, tag)
  }

  const mirror = join(workspace, 'first')
  await publish(mirror, 'v7.0.0')
  assert.match((await git(origin, 'log', '--format=%s', 'main')).stdout, /^Publish Lumen v7\.0\.0$/mu)

  const summary = await swiftPackageSummary(stage, mirror, 'v7.0.0', origin)
  const request =
    'https://github.com/SwiftPackageIndex/PackageList/issues/new?template=add_package.yml' +
    '&title=Add+Lumen&list=https%3A%2F%2Fgithub.com%2Fsanti020k%2Flumen-swift.git'

  assert.ok(summary.includes('.package(url: "https://github.com/santi020k/lumen-swift", exact: "7.0.0")'))
  assert.ok(summary.includes(request))
  assert.ok((await readFile(join(root, 'docs/native-release-runbook.md'), 'utf8')).includes(request))
  await assert.rejects(swiftPackageSummary(stage, mirror, 'v7.0.0-rc.1', origin), /stable release tag/u)

  // An unchanged package still gets the next tag, on the same revision.
  const nextMirror = join(workspace, 'second')
  await publish(nextMirror, 'v7.0.1')
  const nextSummary = await swiftPackageSummary(stage, nextMirror, 'v7.0.1', origin)

  assert.ok(nextSummary.includes('exact: "7.0.1"'))
  assert.ok(!nextSummary.includes('issues/new'))

  const [first, second] = await Promise.all(
    ['v7.0.0', 'v7.0.1'].map(async tag => (await git(origin, 'rev-parse', `${tag}^{commit}`)).stdout)
  )

  assert.equal(first, second)

  // A rerun for a published tag changes nothing.
  await writeFile(join(stage, 'packages/swift/B.swift'), 'struct B {}\n')
  await publish(join(workspace, 'third'), 'v7.0.1')
  assert.equal((await git(origin, 'rev-list', '--count', 'main')).stdout.trim(), '1')

  // A changed package gets a new commit, and files removed upstream leave the mirror.
  await rm(join(stage, 'packages/swift/A.swift'))
  await publish(join(workspace, 'fourth'), 'v7.1.0')
  const files = (await git(origin, 'ls-tree', '-r', '--name-only', 'v7.1.0')).stdout.trim().split('\n')

  assert.deepEqual(files, ['.spi.yml', 'Package.swift', 'packages/swift/B.swift'])
  await assert.rejects(sync(stage, join(workspace, 'fourth'), 'main'))

  // A local tag alone or a mismatch on a rerun must never produce a publication summary.
  await git(mirror, 'tag', 'v7.0.2')
  await assert.rejects(swiftPackageSummary(stage, mirror, 'v7.0.2', origin))
  await git(mirror, 'tag', 'v7.1.0')
  await assert.rejects(swiftPackageSummary(stage, mirror, 'v7.1.0', origin), /Unexpected public mirror tag/u)
  await writeFile(join(stage, '.spi.yml'), 'version: 2\n')
  await assert.rejects(swiftPackageSummary(stage, mirror, 'v7.0.0', origin), /\.spi\.yml at v7\.0\.0/u)
})
