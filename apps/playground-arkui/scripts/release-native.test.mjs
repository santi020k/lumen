import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { sha256 } from './prepare-native.mjs'
import {
  checkCandidate,
  checkDeviceFiles,
  checkDeviceReport,
  checkPackage,
  checkPublicHar,
  checkRegistry
} from './release-native.mjs'

// cspell:words ohpm openharmony

const version = '7.0.0'
const name = '@santi020k/lumen-arkui'
const revision = 'a'.repeat(40)
const har = Buffer.from('first HAR')
const hap = Buffer.from('unsigned consumer')
const sourceFiles = [{ path: 'packages/arkui/Index.ets', sha256: sha256('fixture') }]
const snapshot = sha256(JSON.stringify(sourceFiles))
const evidence = {
  schemaVersion: 1,
  sourceRevision: revision,
  workingTreeDirty: false,
  status: 'compiled-unsigned',
  deviceVerification: 'not-performed',
  snapshotSha256: snapshot,
  sourceFiles,
  target: { compileSdk: '6.1.1(24)' },
  stages: [
    { project: 'library', name: 'install', status: 'passed' },
    { project: 'library', name: 'assemble-har', status: 'passed' },
    { project: 'consumer', name: 'install', status: 'passed' },
    { project: 'consumer', name: 'assemble-hap', status: 'passed' }
  ],
  artifacts: [
    { path: 'artifacts/lumen_arkui.har', bytes: har.length, sha256: sha256(har) },
    { path: 'artifacts/entry-default-unsigned.hap', bytes: hap.length, sha256: sha256(hap) }
  ]
}
const candidate = { revision, snapshot, har, hap, evidence }

test('release requires clean source, both exact artifacts and every native build stage', () => {
  assert.equal(checkCandidate(candidate).harSha256, sha256(har))
  for (const change of [
    { workingTreeDirty: true },
    { sourceRevision: 'b'.repeat(40) },
    { status: 'failed' },
    { sourceFiles: [] },
    { stages: evidence.stages.slice(1) },
    { artifacts: evidence.artifacts.slice(1) }
  ]) {
    assert.throws(() => checkCandidate({ ...candidate, evidence: { ...evidence, ...change } }))
  }
  assert.throws(() => checkCandidate({ ...candidate, har: Buffer.from('other HAR') }))
  assert.throws(() => checkCandidate({ ...candidate, hap: Buffer.from('another consumer') }))
  assert.throws(() => checkCandidate({ ...candidate, snapshot: sha256('new source') }))
})

test('phone review must be complete and match the HAR and consumer from this build', async t => {
  const identity = checkCandidate(candidate)
  const report = {
    ...identity,
    deviceType: 'physical-phone',
    reviewer: 'Fixture reviewer',
    model: 'Fixture',
    osVersion: '6.1.1',
    displaySize: '1080x2400',
    screenReader: 'Fixture reader',
    results: {
      rendering: 'passed',
      touch: 'passed',
      keyboard: 'passed',
      screenReader: 'passed',
      largeText: 'passed',
      lightDarkSystem: 'passed',
      reducedMotion: 'passed',
      controlStates: 'passed'
    }
  }

  checkDeviceReport(report, identity)
  for (const change of [
    { deviceType: 'emulator' },
    { reviewer: ' ' },
    { harSha256: sha256('rebuild') },
    { unsignedHapSha256: sha256('different app') },
    { sourceRevision: 'b'.repeat(40) },
    { results: {} },
    { results: { ...report.results, screenReader: 'failed' } }
  ]) {
    assert.throws(() => checkDeviceReport({ ...report, ...change }, identity))
  }

  const root = await mkdtemp(join(tmpdir(), 'lumen-arkui-device-'))
  const directory = join(root, identity.harSha256)
  const files = {}

  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(directory)
  for (const file of ['entry-signed.hap', 'device-verification.md', 'light.png', 'dark.png']) {
    await writeFile(join(directory, file), file)
    files[file] = sha256(file)
  }

  const reportPath = join(directory, 'device-verification.json')
  const json = JSON.stringify({ ...report, files })
  const approved = sha256(json)

  await writeFile(reportPath, json)
  assert.equal(await checkDeviceFiles(identity, root, approved), approved)
  await assert.rejects(checkDeviceFiles(identity, root), /Missing independent phone report approval/u)
  await writeFile(reportPath, JSON.stringify({ ...report, files, reviewer: 'Another reviewer' }))
  await assert.rejects(checkDeviceFiles(identity, root, approved), /independently approved bytes/u)
  await writeFile(reportPath, json)
  await writeFile(join(directory, 'dark.png'), 'changed')
  await assert.rejects(checkDeviceFiles(identity, root, approved), /Wrong device file/u)

  await writeFile(join(directory, 'dark.png'), 'dark.png')
  await writeFile(join(directory, 'entry-signed.hap'), hap)
  const unsigned = JSON.stringify({ ...report, files: { ...files, 'entry-signed.hap': sha256(hap) } })

  await writeFile(reportPath, unsigned)
  await assert.rejects(checkDeviceFiles(identity, root, sha256(unsigned)), /phone HAP is still unsigned/u)
})

test('an existing public version may only be reused when the bytes match', () => {
  const manifest = { name, version, main: 'Index.ets', dependencies: {} }
  const integrity = `sha512-${'A'.repeat(86)}==`
  const metadata = { versions: { [version]: { ...manifest, dist: { integrity } } } }

  checkPackage(manifest, version)
  assert.throws(() => checkPackage({ ...manifest, version: '6.0.0' }, version))
  assert.throws(() => checkPackage({ ...manifest, name: 'another-package' }, version))
  assert.equal(checkRegistry(metadata, version, integrity), true)
  assert.equal(checkRegistry(metadata, '8.0.0', integrity), false)
  assert.throws(() => checkRegistry(metadata, version, `sha512-${'B'.repeat(86)}==`), /different HAR/u)
  assert.throws(() => checkRegistry({}, version, integrity))
})

test('public HAR verification follows HTTPS redirects and hashes the actual download', async () => {
  const integrity = `sha512-${createHash('sha512').update(har).digest('base64')}`
  const requests = []

  await checkPublicHar(version, integrity, (url, options) => {
    assert.equal(options.redirect, 'manual')
    requests.push(url.href)

    return requests.length === 1 ? Response.redirect('https://cdn.example.com/pilot.har') : new Response(har)
  })
  assert.deepEqual(requests, [
    'https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui/-/lumen-arkui-7.0.0.har',
    'https://cdn.example.com/pilot.har'
  ])
  await assert.rejects(
    checkPublicHar(version, integrity, () => new Response('other HAR')),
    /HAR bytes differ/u
  )
  await assert.rejects(
    checkPublicHar(version, integrity, () => Response.redirect('http://cdn.example.com/pilot.har')),
    /public HTTPS/u
  )
  await assert.rejects(
    checkPublicHar(version, integrity, () => Response.redirect('https://cdn.example.com/loop')),
    /Too many public HAR redirects/u
  )
  await assert.rejects(
    checkPublicHar(version, integrity, () => new Response(null, { status: 404 })),
    /HAR download failed/u
  )
})

test('only manual dispatch can request publication and approval precedes licensed runner use', async () => {
  const workflow = await readFile(new URL('../../../.github/workflows/publish-arkui.yml', import.meta.url), 'utf8')

  assert.ok(workflow.includes('on:\n  workflow_dispatch:'))
  assert.doesNotMatch(workflow, /^ {2}(?:push|pull_request|workflow_run|schedule):/mu)
  assert.match(workflow, /default: false/u)
  assert.ok(workflow.includes('candidate:\n    needs: revision'))
  assert.match(workflow, /git merge-base --is-ancestor "\$GITHUB_SHA" origin\/main/u)
  assert.match(workflow, /--require-current-approval --candidate-ref "\$GITHUB_SHA"/u)
  assert.ok(workflow.includes('publish:\n    if: inputs.publish\n    needs: candidate\n    environment: arkui-ohpm'))
  const publish = workflow.split('\n  publish:\n')[1].split('\n  verify:\n')[0]

  assert.match(publish, /artifact-ids: .*needs\.candidate\.outputs\.artifact/u)
  assert.match(publish, /REVIEWED_REPORT_SHA256: \$\{\{ vars\.ARKUI_REVIEWED_REPORT_SHA256 \}\}/u)
  const review = publish.indexOf('release-native.mjs review')
  const condition = publish.indexOf("steps.review.outputs.published == 'false'")

  assert.ok(review > 0 && condition > review && publish.indexOf('" publish ') > condition)
  assert.doesNotMatch(publish, /build-native|hvigor| install /u)
  const verify = workflow.split('\n  verify:\n')[1]
  const download = verify.indexOf('release-native.mjs public')
  const install = verify.indexOf('install "@santi020k/lumen-arkui@$VERSION"')

  assert.ok(download > 0 && install > download && verify.indexOf('release-native.mjs installed') > install)
})
