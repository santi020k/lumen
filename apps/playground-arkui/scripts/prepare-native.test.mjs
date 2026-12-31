import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, test } from 'node:test'

// cspell:words DEVECO HVIGORW hvigorw fonttools fvar

import { resolveArkUIToolchain } from './build-native.mjs'
import { prepareArkUIProject, sha256 } from './prepare-native.mjs'
import { isVariableFont, preparePreviewProject, resolveFontToolsCommand } from './prepare-preview.mjs'
import { encodePreviewColors } from './preview-colors.mjs'
import { checkCandidate } from './release-native.mjs'

const temporaryDirectories = []
const appPath = 'apps/playground-arkui'
const fontPath = 'packages/arkui/src/main/resources/rawfile/lumen-fonts'
const namedPalette = 'src/main/ets/theme/NamedThemes.generated.ts'
const defaultPalette = 'src/main/ets/tokens/Tokens.generated.ts'
const dotsColors = 'const dots = ["#BE4804", "#FF8B33"]'

// A minimal sfnt table directory: enough for the preview's variable-font detection.
const font = (...tags) => {
  const content = Buffer.alloc(12 + tags.length * 16)

  content.writeUInt16BE(tags.length, 4)
  for (const [index, tag] of tags.entries()) content.write(tag, 12 + index * 16, 'latin1')

  return content
}
const variableFont = font('fvar', 'head')
const staticFont = font('head')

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
  await write(
    root,
    `${appPath}/harmony/entry/oh-package.json5`,
    '{ "dependencies": { "@santi020k/lumen-arkui": "file:../libs/lumen_arkui.har" } }\n'
  )
  await write(root, `${fontPath}/Geist.ttf`, variableFont)
  await write(root, `${fontPath}/Static.ttf`, staticFont)
  await write(root, `packages/arkui/${namedPalette}`, dotsColors)
  await write(root, `packages/arkui/${defaultPalette}`, 'const brand = "#4A2CDD"')
  await write(
    root,
    `${appPath}/harmony/entry/src/main/ets/examples/ArkUIButtonExample.ets`,
    'export struct ArkUIButtonExample {}'
  )
  git(['add', '.'])
  git(['-c', 'user.name=Test Fixture', '-c', 'user.email=fixture@example.com', 'commit', '-m', 'Initial fixture'])

  return root
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

test('snapshots exact input bytes and uses separate HAR and consumer projects', async () => {
  const repositoryRoot = await repositoryFixture()

  const example = 'entry/src/main/ets/examples/ArkUIButtonExample.ets'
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
  assert.deepEqual(
    await readFile(join(result.consumerProject, 'entry/src/main/resources/rawfile/examples/ArkUIButtonExample.txt')),
    await readFile(join(result.consumerProject, example))
  )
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

test('prepares one Previewer-only consumer with the local library module and static fonts', async () => {
  const repositoryRoot = await repositoryFixture()
  const calls = []
  // Stands in for fontTools so the test needs no Python.
  const instantiate = async pairs => {
    calls.push(pairs.map(([source]) => basename(source)))
    for (const [, target] of pairs) await writeFile(target, staticFont)
  }
  const result = await preparePreviewProject({ repositoryRoot, instantiate, platform: 'darwin' })
  const fonts = join(result.consumerProject, 'lumen_arkui/src/main/resources/rawfile/lumen-fonts')

  assert.match(basename(result.directory), /^preview-/)
  assert.equal(
    await readFile(join(result.consumerProject, 'lumen_arkui/Index.ets'), 'utf8'),
    'export struct LumenButton {}\n'
  )
  await assert.rejects(readdir(join(result.directory, 'library')), /ENOENT/)
  assert.deepEqual(JSON.parse(await readFile(join(result.consumerProject, 'build-profile.json5'), 'utf8')), {
    modules: ['entry', 'lumen_arkui']
  })
  assert.deepEqual(JSON.parse(await readFile(join(result.consumerProject, 'entry/oh-package.json5'), 'utf8')), {
    dependencies: { '@santi020k/lumen-arkui': 'file:../lumen_arkui' }
  })

  assert.deepEqual(calls, [['Geist.ttf']])
  assert.deepEqual(await readFile(join(fonts, 'Geist.ttf')), staticFont)
  assert.deepEqual(await readFile(join(fonts, 'Static.ttf')), staticFont)
  assert.deepEqual(await readFile(join(result.directory, 'source', fontPath, 'Geist.ttf')), variableFont)
  assert.deepEqual(await readFile(join(repositoryRoot, fontPath, 'Geist.ttf')), variableFont)
  const moduleRoot = join(result.consumerProject, 'lumen_arkui')

  assert.equal(await readFile(join(moduleRoot, namedPalette), 'utf8'), 'const dots = ["#B05020", "#F09149"]')
  assert.equal(await readFile(join(moduleRoot, defaultPalette), 'utf8'), 'const brand = "#462DD4"')
  assert.equal(await readFile(join(result.directory, 'source/packages/arkui', namedPalette), 'utf8'), dotsColors)
  assert.deepEqual(await readdir(result.directory), ['consumer', 'evidence.json', 'source'])

  const evidence = JSON.parse(await readFile(result.evidencePath, 'utf8'))

  assert.equal(evidence.purpose, 'deveco-previewer')
  assert.equal(evidence.status, 'preview-only')
  assert.equal(evidence.previewColorSpace, 'display-p3')
  assert.equal(evidence.deviceVerification, 'not-performed')
  assert.deepEqual(evidence.previewFonts, [
    { file: 'Geist.ttf', variableSha256: sha256(variableFont), staticSha256: sha256(staticFont) }
  ])
  assert.match(
    await readFile(join(result.consumerProject, 'entry/src/main/ets/BuildEvidence.ets'), 'utf8'),
    new RegExp(`snapshotSha256: string = 'previewer-only ${evidence.snapshotSha256}'`)
  )
  assert.throws(
    () =>
      checkCandidate({
        evidence,
        revision: evidence.sourceRevision,
        snapshot: evidence.snapshotSha256,
        har: Buffer.alloc(0),
        hap: Buffer.alloc(0)
      }),
    /preview-only/
  )
})

test('keeps release snapshots on variable fonts and unmarked', async () => {
  const result = await prepareArkUIProject({ repositoryRoot: await repositoryFixture() })

  assert.match(basename(result.directory), /^run-/)
  assert.deepEqual(
    await readFile(join(result.libraryProject, 'lumen_arkui/src/main/resources/rawfile/lumen-fonts/Geist.ttf')),
    variableFont
  )
  assert.equal(result.evidence.purpose, undefined)
  assert.equal(await readFile(join(result.libraryProject, 'lumen_arkui', namedPalette), 'utf8'), dotsColors)
  assert.doesNotMatch(
    await readFile(join(result.consumerProject, 'entry/src/main/ets/BuildEvidence.ets'), 'utf8'),
    /previewer-only/
  )
})

test('keeps sRGB colors outside the macOS Previewer', async () => {
  const result = await preparePreviewProject({
    repositoryRoot: await repositoryFixture(),
    instantiate: async pairs => {
      for (const [, target] of pairs) await writeFile(target, staticFont)
    },
    platform: 'win32'
  })

  assert.equal(result.evidence.previewColorSpace, undefined)
  assert.equal(await readFile(join(result.consumerProject, 'lumen_arkui', namedPalette), 'utf8'), dotsColors)
})

test('converts only complete six-digit color literals and preserves neutral values', () => {
  assert.equal(
    encodePreviewColors(`'#be4804' "#808080" "#000000" "#FFFFFF" "#11223344" #BE4804`),
    `'#B05020' "#808080" "#000000" "#FFFFFF" "#11223344" #BE4804`
  )
})

test('fails when fontTools leaves a variable font in the preview module', async () => {
  const repositoryRoot = await repositoryFixture()

  await assert.rejects(
    preparePreviewProject({ repositoryRoot, instantiate: async () => undefined }),
    /did not create a static preview font for Geist.ttf/
  )
  assert.deepEqual(await readdir(join(repositoryRoot, appPath, '.native-build')), [])
})

test('detects variable fonts from bounded sfnt table records', () => {
  assert.equal(isVariableFont(variableFont), true)
  assert.equal(isVariableFont(staticFont), false)
  assert.equal(isVariableFont(Buffer.from('fvar')), false)

  const truncated = font('fvar')

  truncated.writeUInt16BE(0xffff, 4)
  assert.equal(isVariableFont(truncated), true)
  assert.equal(isVariableFont(truncated.subarray(0, 20)), false)
})

test('runs fontTools offline through uv unless a Python is configured', () => {
  const uv = resolveFontToolsCommand({})

  assert.equal(uv.command, 'uv')
  assert.deepEqual(uv.args.slice(0, 6), ['run', '--offline', '--with', 'fonttools', 'python', '-I'])
  assert.match(uv.args.at(-1), /instantiate-static-fonts\.py$/)

  const python = resolveFontToolsCommand({ LUMEN_FONTTOOLS_PYTHON: '/opt/fonts/bin/python' })

  assert.equal(python.command, '/opt/fonts/bin/python')
  assert.equal(python.args[0], '-I')
})
