import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, test } from 'node:test'

// cspell:words DEVECO HVIGORW hvigorw

import { resolveArkUIToolchain } from './build-native.mjs'
import { prepareArkUIProject, sha256 } from './prepare-native.mjs'

const temporaryDirectories = []
const appPath = 'apps/playground-arkui'

const temporaryDirectory = async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumen-arkui-harness-'))

  temporaryDirectories.push(directory)

  return directory
}

const write = async (root, path, content) => {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), content)
}

const repositoryFixture = async () => {
  const root = await temporaryDirectory()
  const git = args => execFileSync('git', args, { cwd: root, stdio: 'ignore' })

  git(['init', '--initial-branch=main'])
  await write(root, '.gitignore', '.native-build/\nnode_modules/\nbuild/\n')
  await write(
    root,
    `${appPath}/.gitignore`,
    'harmony/build-profile.json5\n.hvigor/\noh_modules/\noh-package-lock.json5\n'
  )
  await write(root, 'packages/arkui/Index.ets', 'export struct LumenButton {}\n')
  await write(root, `${appPath}/harmony/build-profile.template.json5`, '{ "modules": ["entry"] }\n')
  await write(root, `${appPath}/harmony/build-profile.har.json5`, '{ "modules": ["lumen_arkui"] }\n')
  await write(root, `${appPath}/harmony/hvigorfile.ts`, 'export default {}\n')
  await write(root, `${appPath}/harmony/entry/src/main/ets/pages/Index.ets`, 'LumenButton()\n')
  git(['add', '.'])
  git(['-c', 'user.name=Test Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-m', 'Initial fixture'])

  return root
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

test('snapshots exact input bytes and uses separate HAR and consumer projects', async () => {
  const repositoryRoot = await repositoryFixture()

  await write(repositoryRoot, 'packages/arkui/node_modules/ignored.txt', 'dependency')
  await write(repositoryRoot, 'packages/arkui/build/old.har', 'stale artifact')

  const result = await prepareArkUIProject({ repositoryRoot })
  const source = 'export struct LumenButton {}\n'

  assert.equal(await readFile(join(result.libraryProject, 'lumen_arkui/Index.ets'), 'utf8'), source)
  assert.deepEqual(JSON.parse(await readFile(join(result.libraryProject, 'build-profile.json5'), 'utf8')), {
    modules: ['lumen_arkui']
  })
  assert.deepEqual(JSON.parse(await readFile(join(result.consumerProject, 'build-profile.json5'), 'utf8')), {
    modules: ['entry']
  })
  assert.equal(result.evidence.workingTreeDirty, false)
  assert.equal(
    result.evidence.sourceFiles.find(file => file.path === 'packages/arkui/Index.ets').sha256,
    sha256(source)
  )
  assert.equal(
    result.evidence.sourceFiles.some(file => file.path.includes('/node_modules/') || file.path.includes('/build/')),
    false
  )
  assert.equal(result.evidence.status, 'prepared')
  assert.equal(result.evidence.deviceVerification, 'not-performed')
  assert.deepEqual(JSON.parse(await readFile(result.evidencePath, 'utf8')), result.evidence)
  assert.match(
    await readFile(join(result.consumerProject, 'entry/src/main/ets/BuildEvidence.ets'), 'utf8'),
    new RegExp(result.evidence.sourceRevision)
  )
})

test('captures new source and marks uncommitted changes without replacing older snapshots', async () => {
  const repositoryRoot = await repositoryFixture()
  const first = await prepareArkUIProject({ repositoryRoot })

  await write(repositoryRoot, 'packages/arkui/Index.ets', 'export struct ChangedButton {}\n')
  await write(repositoryRoot, 'packages/arkui/New.ets', 'export struct NewComponent {}\n')

  const second = await prepareArkUIProject({ repositoryRoot })

  assert.notEqual(first.directory, second.directory)
  assert.equal(second.evidence.workingTreeDirty, true)
  assert.notEqual(first.evidence.snapshotSha256, second.evidence.snapshotSha256)
  assert.equal(
    await readFile(join(first.libraryProject, 'lumen_arkui/Index.ets'), 'utf8'),
    'export struct LumenButton {}\n'
  )
  assert.equal(
    await readFile(join(second.libraryProject, 'lumen_arkui/New.ets'), 'utf8'),
    'export struct NewComponent {}\n'
  )
})

test('rejects symlinked inputs instead of copying files outside the source tree', async () => {
  const repositoryRoot = await repositoryFixture()

  await symlink('../Index.ets', join(repositoryRoot, 'packages/arkui/Linked.ets'))

  await assert.rejects(prepareArkUIProject({ repositoryRoot }), /must be a regular file/)
})

test('preserves tracked deletions and rejects accidentally included signing material', async () => {
  const repositoryRoot = await repositoryFixture()

  await rm(join(repositoryRoot, `${appPath}/harmony/hvigorfile.ts`))

  const result = await prepareArkUIProject({ repositoryRoot })

  assert.equal(result.evidence.workingTreeDirty, true)
  assert.equal(
    result.evidence.sourceFiles.some(file => file.path.endsWith('hvigorfile.ts')),
    false
  )
  await write(repositoryRoot, 'packages/arkui/local.p12', 'fixture, not a credential')
  await assert.rejects(prepareArkUIProject({ repositoryRoot }), /Remove local credential\/configuration material/)
  await rm(join(repositoryRoot, 'packages/arkui/local.p12'))
  await write(repositoryRoot, `${appPath}/harmony/build-profile.template.json5`, '{ "signingConfigs": [] }')
  await assert.rejects(prepareArkUIProject({ repositoryRoot }), /must remain unsigned/)
})

test('excludes local DevEco profiles and rejects one even when force-added to Git', async () => {
  const repositoryRoot = await repositoryFixture()
  const localProfile = `${appPath}/harmony/build-profile.json5`

  await write(repositoryRoot, localProfile, '{ "signingConfigs": [] }')
  await write(repositoryRoot, `${appPath}/harmony/.hvigor/cache.json`, '{}')
  await write(repositoryRoot, `${appPath}/harmony/oh_modules/local/package.json`, '{}')
  await write(repositoryRoot, `${appPath}/harmony/oh-package-lock.json5`, '{}')

  const result = await prepareArkUIProject({ repositoryRoot })

  assert.equal(result.evidence.workingTreeDirty, false)
  assert.equal(
    result.evidence.sourceFiles.some(file => file.path === localProfile),
    false
  )
  assert.equal(
    result.evidence.sourceFiles.some(file => file.path.includes('/.hvigor/') || file.path.includes('/oh_modules/')),
    false
  )
  assert.deepEqual(JSON.parse(await readFile(join(result.libraryProject, 'build-profile.json5'), 'utf8')), {
    modules: ['lumen_arkui']
  })
  execFileSync('git', ['add', '--force', localProfile], { cwd: repositoryRoot, stdio: 'ignore' })

  await assert.rejects(
    prepareArkUIProject({ repositoryRoot }),
    /Local harmony\/build-profile.json5 must not be a snapshot input/
  )
})

test('reports missing and mismatched SDKs before a native build can start', async () => {
  await assert.rejects(resolveArkUIToolchain({}), /Set LUMEN_DEVECO_CONTENTS/)

  const root = await temporaryDirectory()
  const environment = {
    DEVECO_SDK_HOME: join(root, 'sdk'),
    JAVA_HOME: join(root, 'java'),
    LUMEN_HVIGORW: join(root, 'hvigorw'),
    LUMEN_OHPM: join(root, 'ohpm')
  }

  await assert.rejects(resolveArkUIToolchain(environment), /Cannot read DEVECO_SDK_HOME/)
  await write(
    root,
    'sdk/default/sdk-pkg.json',
    JSON.stringify({ data: { apiVersion: '26', platformVersion: '26.0.0' } })
  )
  await assert.rejects(resolveArkUIToolchain(environment), /configured SDK differs/)
})

test('accepts explicit command-line tool paths and preserves the SDK target', async () => {
  const root = await temporaryDirectory()

  await write(
    root,
    'sdk/default/sdk-pkg.json',
    JSON.stringify({
      data: { apiVersion: '24', platformVersion: '6.1.1', version: '6.1.1.125' }
    })
  )

  for (const executable of ['tools/hvigorw', 'tools/ohpm', 'java/bin/java']) {
    await write(root, executable, '#!/bin/sh\nexit 0\n')
    await chmod(join(root, executable), 0o755)
  }

  const result = await resolveArkUIToolchain({
    DEVECO_SDK_HOME: join(root, 'sdk'),
    JAVA_HOME: join(root, 'java'),
    LUMEN_HVIGORW: join(root, 'tools/hvigorw'),
    LUMEN_OHPM: join(root, 'tools/ohpm'),
    PATH: '/existing/path'
  })

  assert.equal(result.sdkVersion, '6.1.1.125')
  assert.equal(result.environment.DEVECO_SDK_HOME, join(root, 'sdk'))
  assert.ok(result.environment.PATH.endsWith('/existing/path'))
})
