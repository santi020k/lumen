// cspell:words jscodeshift plist

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstat, mkdir, mkdtemp, readdir, readFile, readlink, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

import * as zod from 'zod'

import {
  collectPatchedInstances,
  evaluateAudit,
  verifyBracesBehavior,
  verifyForgeBehavior,
  verifyInstalledPatch,
  verifyPatchFiles,
  verifyZodBehavior
} from './security-patches.mjs'

const root = resolve(import.meta.dirname, '..')
const policies = JSON.parse(await readFile(resolve(root, 'registry/security-patches.json'), 'utf8'))
const hash = contents => createHash('sha256').update(contents).digest('hex')

// Resolve from each consumer's declared dependencies, not the test workspace's dependencies.
const consumerDependencyRequire = (consumer, name) => {
  const manifest = consumer('./package.json')

  assert.ok(
    Object.hasOwn(manifest.dependencies ?? {}, name) || Object.hasOwn(manifest.devDependencies ?? {}, name),
    `${manifest.name} must declare ${name}`
  )

  return createRequire(consumer.resolve(`${name}/package.json`))
}

const harmonyCliRequire = () =>
  consumerDependencyRequire(
    createRequire(resolve(root, 'apps/playground-harmony/package.json')),
    '@react-native-oh/react-native-harmony-cli'
  )

const harmonyArchiveFixture = async (context, prefix) => {
  const directory = await mkdtemp(resolve(tmpdir(), prefix))

  context.after(() => rm(directory, { recursive: true, force: true }))

  const require = harmonyCliRequire()
  const { unpackTarGz } = require('./dist/io/TarGz.js')
  const { AbsolutePath } = require('./dist/core/AbsolutePath.js')

  return {
    directory,
    tar: consumerDependencyRequire(require, 'tar')('.'),
    unpack: (archive, output) => unpackTarGz(new AbsolutePath(archive), new AbsolutePath(output))
  }
}

const entryKind = entry => {
  if (entry.isSymbolicLink()) return 'link'

  return entry.isDirectory() ? 'dir' : 'file'
}

const listTree = async directory =>
  (await readdir(directory, { recursive: true, withFileTypes: true }))
    .map(entry => {
      const path = resolve(entry.parentPath, entry.name).slice(directory.length + 1)

      return `${entryKind(entry)} ${path.replaceAll('\\', '/')}`
    })
    .sort()

test('Astro can still inline SVG styles through SVGO’s selector adapter', () => {
  const docs = createRequire(resolve(root, 'apps/docs/package.json'))
  const astro = consumerDependencyRequire(docs, 'astro')
  const { optimize } = astro('svgo')
  const svg = '<svg><style>g > .accent { fill: red }</style><g><path class="accent"/></g><path/></svg>'
  const { data } = optimize(svg, { plugins: ['inlineStyles'] })

  assert.match(data, /<g><path style="fill:red"\/><\/g><path\/>/u)
})

test('Expo and Harmony SVG consumers can load the same selector API through require and import', async () => {
  for (const app of ['playground-react-native', 'playground-harmony']) {
    const consumer = createRequire(resolve(root, 'apps', app, 'package.json'))
    const svg = consumerDependencyRequire(consumer, 'react-native-svg')
    const selector = createRequire(svg.resolve('css-select'))
    const { Element } = selector('domhandler')
    const { default: select, selectOne } = await import(pathToFileURL(svg.resolve('css-select')).href)
    const path = new Element('path', { class: 'accent' })
    const group = new Element('g', {}, [new Element('circle', {}), path])

    assert.equal(svg('css-select').default, select)
    assert.deepEqual(select('path.accent', group, { xmlMode: true }), [path])
    assert.equal(selectOne('.accent', group), path)
  }
})

test('Expo’s Xcode dependency reads XML property lists through simple-plist', async context => {
  const playground = createRequire(resolve(root, 'apps/playground-react-native/package.json'))
  const expo = consumerDependencyRequire(playground, 'expo')
  const plugins = consumerDependencyRequire(expo, '@expo/config-plugins')
  const xcode = consumerDependencyRequire(plugins, 'xcode')
  const plist = xcode('simple-plist')
  const directory = await mkdtemp(resolve(tmpdir(), 'lumen-xcode-'))

  context.after(() => rm(directory, { recursive: true, force: true }))

  const file = resolve(directory, 'Info.plist')
  const info = { CFBundleDisplayName: 'Lumen & Friends', UIRequiresFullScreen: true }

  await writeFile(file, plist.stringify(info))

  assert.deepEqual(plist.readFileSync(file), info)
})

test('Harmony archive extraction preserves its CommonJS consumer contract', async context => {
  const { directory, tar, unpack } = await harmonyArchiveFixture(context, 'lumen-harmony-archive-')
  const source = resolve(directory, 'source')
  // The CLI creates a missing output directory, including its parents.
  const output = resolve(directory, 'output/nested')
  const archive = resolve(directory, 'fixture.har')
  const binary = Uint8Array.from({ length: 256 }, (_, index) => index)

  const files = {
    'package/oh-package.json5': '{ name: "fixture", version: "1.0.0" }',
    'package/src/main/module.json5': '{ module: { name: "fixture" } }',
    'package/src/main/resources/base/element/string.json': '{"string":[]}'
  }

  for (const [path, contents] of Object.entries(files)) {
    await mkdir(dirname(resolve(source, path)), { recursive: true })

    await writeFile(resolve(source, path), contents)
  }

  await mkdir(resolve(source, 'package/libs/arm64'), { recursive: true })

  await writeFile(resolve(source, 'package/libs/arm64/fixture.so'), binary)

  await mkdir(resolve(source, 'package/empty'))

  await symlink('../oh-package.json5', resolve(source, 'package/src/manifest'))

  await tar.create({ cwd: source, file: archive, gzip: true }, ['package'])

  assert.equal(await unpack(archive, output), undefined)

  assert.deepEqual(await listTree(output), [
    'dir package',
    'dir package/empty',
    'dir package/libs',
    'dir package/libs/arm64',
    'dir package/src',
    'dir package/src/main',
    'dir package/src/main/resources',
    'dir package/src/main/resources/base',
    'dir package/src/main/resources/base/element',
    'file package/libs/arm64/fixture.so',
    'file package/oh-package.json5',
    'file package/src/main/module.json5',
    'file package/src/main/resources/base/element/string.json',
    'link package/src/manifest'
  ])

  for (const [path, contents] of Object.entries(files)) {
    assert.equal(await readFile(resolve(output, path), 'utf8'), contents)
  }

  assert.deepEqual(new Uint8Array(await readFile(resolve(output, 'package/libs/arm64/fixture.so'))), binary)

  assert.equal(await readlink(resolve(output, 'package/src/manifest')), '../oh-package.json5')
})

test('Harmony archive extraction rejects unreadable archives and links that leave the output', async context => {
  const { directory, tar, unpack } = await harmonyArchiveFixture(context, 'lumen-harmony-archive-errors-')
  const source = resolve(directory, 'source')
  const valid = resolve(directory, 'valid.har')
  const corrupt = resolve(directory, 'corrupt.har')
  const truncated = resolve(directory, 'truncated.har')

  await mkdir(source)

  await writeFile(resolve(source, 'payload.txt'), 'x'.repeat(100_000))

  await tar.create({ cwd: source, file: valid, gzip: true }, ['payload.txt'])

  const bytes = await readFile(valid)

  await writeFile(truncated, bytes.subarray(0, Math.floor(bytes.length / 2)))

  await writeFile(corrupt, 'not an archive')

  await assert.rejects(unpack(corrupt, resolve(directory, 'corrupt')), { code: 'TAR_BAD_ARCHIVE' })

  await assert.rejects(unpack(truncated, resolve(directory, 'truncated')), { code: 'Z_BUF_ERROR' })

  await assert.rejects(unpack(resolve(directory, 'missing.har'), resolve(directory, 'missing')), { code: 'ENOENT' })

  const escaping = resolve(directory, 'escaping')
  const escapingArchive = resolve(directory, 'escaping.har')
  const output = resolve(directory, 'escaping-output')

  await mkdir(escaping)

  await symlink('../outside', resolve(escaping, 'escape'))

  await tar.create({ cwd: escaping, file: escapingArchive, gzip: true }, ['escape'])

  await unpack(escapingArchive, output)

  await assert.rejects(lstat(resolve(output, 'escape')), { code: 'ENOENT' })
})

test('Harmony codemod ignore patterns retain glob and dotfile behavior', () => {
  const require = harmonyCliRequire()
  const writer = consumerDependencyRequire(require, 'json5-writer')
  const codemod = consumerDependencyRequire(writer, 'jscodeshift')
  const ignore = codemod('./src/ignoreFiles.js')

  ignore.add(['**/node_modules/**', '**/*.generated.{js,ts}', '**/.cache/**'])

  assert.equal(ignore.shouldIgnore('/project/node_modules/example/index.js'), true)

  assert.equal(ignore.shouldIgnore('/project/src/tokens.generated.ts'), true)

  assert.equal(ignore.shouldIgnore('/project/.cache/module.js'), true)

  assert.equal(ignore.shouldIgnore('/project/src/index.ts'), false)
})

const createFixture = async context => {
  const directory = await mkdtemp(resolve(tmpdir(), 'lumen-security-'))

  context.after(() => rm(directory, { recursive: true, force: true }))

  const packageDirectory = resolve(directory, 'node_modules/braces')

  const policy = {
    name: 'braces',
    version: '3.0.3',
    advisory: 'https://github.com/advisories/GHSA-vfj7-8cjw-p6xm',
    patch: 'braces.patch',
    sha256: hash('reviewed patch'),
    files: { 'index.js': hash('patched implementation') }
  }

  await mkdir(packageDirectory, { recursive: true })

  await writeFile(
    resolve(packageDirectory, 'package.json'),
    JSON.stringify({ name: policy.name, version: policy.version })
  )

  await writeFile(resolve(packageDirectory, 'index.js'), 'patched implementation')

  await writeFile(resolve(directory, policy.patch), 'reviewed patch')

  const configuration = { 'braces@3.0.3': resolve(directory, policy.patch) }
  const child = { path: packageDirectory, version: policy.version }
  const project = { path: directory, dependencies: { braces: child } }

  return { child, configuration, directory, packageDirectory, policy, project }
}

test('patch acceptance requires exact pnpm configuration and reviewed patch bytes', async context => {
  const fixture = await createFixture(context)
  const { configuration, directory, policy } = fixture

  await verifyPatchFiles(directory, [policy], configuration)

  await assert.rejects(verifyPatchFiles(directory, [policy], {}), /Missing exact-version patch/u)

  await writeFile(resolve(directory, policy.patch), 'different patch')

  await assert.rejects(verifyPatchFiles(directory, [policy], configuration), /Patch integrity failed/u)
})

test('every installed instance requires the exact package version and patched runtime bytes', async context => {
  const { packageDirectory, policy } = await createFixture(context)

  await verifyInstalledPatch(policy, packageDirectory, policy.version)

  await assert.rejects(verifyInstalledPatch(policy, packageDirectory, '3.0.2'), /Unapproved installed version/u)

  await writeFile(resolve(packageDirectory, 'index.js'), 'original vulnerable implementation')

  await assert.rejects(
    verifyInstalledPatch(policy, packageDirectory, policy.version),
    /Installed patch integrity failed/u
  )
})

test('inventory traverses repeated parents and catches an additional unpatched instance', async context => {
  const { directory, packageDirectory, policy, project } = await createFixture(context)
  const secondParent = resolve(directory, 'consumer')
  const secondPackage = resolve(secondParent, 'node_modules/braces')

  await mkdir(secondPackage, { recursive: true })

  await writeFile(
    resolve(secondPackage, 'package.json'),
    JSON.stringify({ name: policy.name, version: policy.version })
  )

  await writeFile(resolve(secondPackage, 'index.js'), 'unpatched second instance')

  const secondProject = {
    path: secondParent,
    dependencies: { braces: { path: secondPackage, version: policy.version } }
  }
  const instances = await collectPatchedInstances(directory, [project, secondProject, { path: directory }], [policy])
  const installed = instances.get(policy.name)

  assert.equal(installed.size, 2)

  await verifyInstalledPatch(policy, packageDirectory, policy.version)

  await assert.rejects(
    verifyInstalledPatch(policy, secondPackage, installed.get(await realpath(secondPackage))),
    /Installed patch integrity failed/u
  )
})

test('inventory rejects stale installed dependency links even when a patched copy exists', async context => {
  const { child, directory, packageDirectory, policy, project } = await createFixture(context)
  const alternate = resolve(directory, 'alternate')

  await mkdir(alternate)

  child.path = alternate

  await assert.rejects(collectPatchedInstances(directory, [project], [policy]), /Installed resolution differs/u)

  await rm(packageDirectory, { recursive: true })

  await symlink(alternate, packageDirectory, 'dir')

  const instances = await collectPatchedInstances(directory, [project], [policy])

  assert.equal(instances.get(policy.name).size, 1)
})

test('dependencies of a linked workspace package are checked against its own project inventory', async context => {
  const { directory, packageDirectory, policy } = await createFixture(context)
  const library = resolve(directory, 'packages/library')
  const sibling = resolve(directory, 'packages/braces')
  const app = resolve(directory, 'apps/app')

  await mkdir(resolve(library, 'node_modules'), { recursive: true })

  await mkdir(sibling, { recursive: true })

  await mkdir(resolve(app, 'node_modules'), { recursive: true })

  await symlink(packageDirectory, resolve(library, 'node_modules/braces'), 'dir')

  await symlink(library, resolve(app, 'node_modules/library'), 'dir')

  const libraryProject = {
    path: library,
    dependencies: { braces: { path: packageDirectory, version: policy.version } }
  }
  // pnpm 12.30 lists the linked package's dependency at the workspace directory that shares its name.
  const linked = {
    from: 'library',
    version: 'link:../../packages/library',
    path: library,
    dependencies: { braces: { path: sibling, version: policy.version } }
  }
  const appProject = { path: app, dependencies: { library: linked } }
  const instances = await collectPatchedInstances(directory, [libraryProject, appProject], [policy])

  assert.deepEqual([...instances.get(policy.name).keys()], [await realpath(packageDirectory)])

  await assert.rejects(
    collectPatchedInstances(directory, [appProject], [policy]),
    /Missing pnpm dependency inventory for linked package: library/u
  )

  linked.dependencies.braces.version = '3.0.2'

  await assert.rejects(
    collectPatchedInstances(directory, [libraryProject, appProject], [policy]),
    /Linked package inventory differs: braces/u
  )

  linked.dependencies.braces.version = policy.version

  libraryProject.dependencies.braces.path = sibling

  await assert.rejects(
    collectPatchedInstances(directory, [libraryProject, appProject], [policy]),
    /Installed resolution differs from lockfile: braces/u
  )
})

test('missing or invalid inventory cannot grant an exception', async context => {
  const { directory, policy } = await createFixture(context)

  await assert.rejects(collectPatchedInstances(directory, [], [policy]), /Missing pnpm dependency inventory/u)

  await assert.rejects(
    collectPatchedInstances(directory, [{ path: directory, dependencies: [] }], [policy]),
    /Invalid dependency inventory group/u
  )
})

const reportFor = advisories => {
  const vulnerabilities = { info: 0, low: 0, moderate: 0, high: 0, critical: 0 }

  for (const advisory of advisories) vulnerabilities[advisory.severity]++

  return {
    advisories: Object.fromEntries(advisories.map((advisory, index) => [index, advisory])),
    metadata: { vulnerabilities }
  }
}

const advisoryFor = (policy, overrides = {}) => ({
  module_name: policy.name,
  url: policy.advisory,
  severity: 'high',
  findings: [{ version: policy.version, paths: [`app>${policy.name}`] }],
  ...overrides
})

test('only verified exact advisory, package and version pairs are mitigated', () => {
  const advisories = policies.map(policy => advisoryFor(policy))
  const result = evaluateAudit(reportFor(advisories), 1, policies)

  assert.equal(result.mitigated.length, policies.length)

  assert.equal(result.blocking.length, 0)

  assert.equal(evaluateAudit(reportFor(advisories), 1, []).blocking.length, policies.length)

  for (const overrides of [
    { url: 'https://github.com/advisories/new-advisory' },
    { module_name: 'other-package' },
    { findings: [{ version: '0.0.1', paths: ['app>old-version'] }] },
    {
      findings: [
        { version: policies[0].version, paths: ['app>patched'] },
        { version: '0.0.1', paths: ['app>unpatched'] }
      ]
    }
  ]) {
    const changed = advisoryFor(policies[0], overrides)

    assert.equal(evaluateAudit(reportFor([changed]), 1, policies).blocking.length, 1)
  }
})

test('cache and new moderate-or-higher findings remain blocking', () => {
  for (const severity of ['moderate', 'high', 'critical']) {
    const cache = advisoryFor(policies[0], {
      module_name: 'http-cache-semantics',
      url: 'https://github.com/advisories/GHSA-ch52-4w7c-c8xp',
      severity
    })

    assert.equal(evaluateAudit(reportFor([cache]), 1, policies).blocking.length, 1)
  }

  const low = advisoryFor(policies[0], { module_name: 'other-package', severity: 'low' })

  assert.equal(evaluateAudit(reportFor([low]), 1, policies).blocking.length, 0)

  assert.equal(evaluateAudit(reportFor([]), 0, policies).blocking.length, 0)
})

test('coexisting versions do not inherit an exact-version patch exception', async context => {
  const { directory, policy, project } = await createFixture(context)
  const parent = resolve(directory, 'other')
  const packageDirectory = resolve(parent, 'node_modules/braces')

  await mkdir(packageDirectory, { recursive: true })

  await writeFile(resolve(packageDirectory, 'package.json'), JSON.stringify({ name: 'braces', version: '3.0.4' }))

  const other = { path: parent, dependencies: { braces: { path: packageDirectory, version: '3.0.4' } } }
  const installed = await collectPatchedInstances(directory, [project, other], [policy])

  assert.equal(installed.get('braces').size, 1)

  const advisory = advisoryFor(policy, {
    findings: [
      { version: policy.version, paths: ['patched>braces'] },
      { version: '3.0.4', paths: ['other>braces'] }
    ]
  })

  assert.equal(evaluateAudit(reportFor([advisory]), 1, [policy]).blocking.length, 1)
})

test('network errors, malformed reports, missing findings and inconsistent counts fail closed', () => {
  for (const report of [null, {}, { error: { code: 'network' } }, { advisories: {}, metadata: {} }]) {
    assert.throws(() => evaluateAudit(report, 1, policies))
  }

  for (const overrides of [
    { severity: 'unknown' },
    { findings: [] },
    { findings: [{ version: '1.4.0', paths: [] }] }
  ]) {
    assert.throws(() => evaluateAudit(reportFor([advisoryFor(policies[0], overrides)]), 1, policies))
  }

  const report = reportFor([advisoryFor(policies[0])])

  assert.throws(() => evaluateAudit(report, 0, policies), /exit status/u)

  assert.throws(() => evaluateAudit(reportFor([]), 1, policies), /exit status/u)

  assert.throws(() => evaluateAudit(report, 2, policies), /command failed/u)

  report.metadata.vulnerabilities.high = 2

  assert.throws(() => evaluateAudit(report, 1, policies), /count mismatch/u)
})

test('installed patches preserve bounded glob validation', async () => {
  const inventory = spawnSync(
    'pnpm',
    ['list', '--recursive', ...policies.map(policy => policy.name), '--depth', 'Infinity', '--json'],
    { cwd: root, encoding: 'utf8' }
  )

  assert.equal(inventory.status, 0)

  const instances = await collectPatchedInstances(root, JSON.parse(inventory.stdout), policies)
  const checks = { braces: verifyBracesBehavior }

  for (const policy of policies) {
    const installed = instances.get(policy.name)

    assert.ok(installed.size > 0)

    for (const [directory, version] of installed) {
      await verifyInstalledPatch(policy, directory, version)

      const require = createRequire(resolve(directory, 'package.json'))

      await checks[policy.name](require(directory))

      for (const entry of policy.additionalEntrypoints ?? []) {
        await checks[policy.name](await import(pathToFileURL(resolve(directory, entry)).href))
      }
    }
  }
})

test('published Zod preserves bounded collection validation', async () => {
  await verifyZodBehavior(zod)
})

test('published Forge preserves signature verification and rejects malformed signatures', async () => {
  const forge = { name: 'node-forge', version: '1.4.5' }
  const inventory = spawnSync('pnpm', ['list', '--recursive', forge.name, '--depth', 'Infinity', '--json'], {
    cwd: root,
    encoding: 'utf8'
  })

  assert.equal(inventory.status, 0)

  const installed = (await collectPatchedInstances(root, JSON.parse(inventory.stdout), [forge])).get(forge.name)

  assert.ok(installed.size > 0)

  for (const directory of installed.keys()) {
    const require = createRequire(resolve(directory, 'package.json'))

    verifyForgeBehavior(require(directory))
  }
})
