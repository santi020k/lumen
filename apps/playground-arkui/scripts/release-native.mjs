import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFile, lstat, readFile, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripVTControlCharacters } from 'node:util'

import { buildArkUIConsumer } from './build-native.mjs'
import { prepareArkUIProject, sha256 } from './prepare-native.mjs'

// cspell:words ohpm openharmony
const packageName = '@santi020k/lumen-arkui'
const registry = 'https://ohpm.openharmony.cn/ohpm/'
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))
const sha512 = bytes => `sha512-${createHash('sha512').update(bytes).digest('base64')}`
const harPath = 'artifacts/lumen_arkui.har'
const hapPath = 'artifacts/entry-default-unsigned.hap'

const readArtifact = async path => {
  const file = await lstat(path)

  assert.ok(file.isFile() && file.size > 0, `Expected a nonempty regular file at ${path}`)

  return readFile(path)
}

export const checkPackage = (manifest, version) => {
  assert.equal(manifest.name, packageName, 'Unexpected ArkUI package')
  assert.equal(manifest.version, version, 'ArkUI must match the release version')
  assert.equal(manifest.main, 'Index.ets')
  assert.deepEqual(manifest.dependencies, {})
}

const inspectHar = (path, version) => {
  const entries = execFileSync('tar', ['-tzf', path], { encoding: 'utf8' }).split('\n')

  for (const name of [
    'oh-package.json5',
    'Index.ets',
    'LICENSE',
    'FONT_NOTICES.md',
    'PHONE_NOTICES.md',
    'QRCODE_NOTICES.md',
    'THIRD_PARTY_NOTICES.md'
  ]) {
    assert.equal(entries.filter(entry => entry === `package/${name}`).length, 1, `Expected exactly one ${name}`)
  }

  const manifest = execFileSync('tar', ['-xzOf', path, 'package/oh-package.json5'], { encoding: 'utf8' })

  checkPackage(JSON.parse(manifest), version)
}

export const checkCandidate = ({ evidence, revision, snapshot, har, hap }) => {
  assert.match(revision, /^[a-f0-9]{40}$/u)
  assert.equal(evidence.schemaVersion, 1)
  assert.equal(evidence.sourceRevision, revision)
  assert.equal(evidence.workingTreeDirty, false)
  assert.equal(evidence.status, 'compiled-unsigned')
  assert.equal(evidence.deviceVerification, 'not-performed')
  assert.equal(evidence.snapshotSha256, snapshot)
  assert.equal(sha256(JSON.stringify(evidence.sourceFiles)), snapshot)
  assert.equal(evidence.target.compileSdk, '6.1.1(24)')
  assert.deepEqual(
    evidence.stages.map(stage => [stage.project, stage.name, stage.status]),
    [
      ['library', 'install', 'passed'],
      ['library', 'assemble-har', 'passed'],
      ['consumer', 'install', 'passed'],
      ['consumer', 'assemble-hap', 'passed']
    ]
  )
  assert.deepEqual(evidence.artifacts, [
    { path: harPath, bytes: har.length, sha256: sha256(har) },
    { path: hapPath, bytes: hap.length, sha256: sha256(hap) }
  ])

  return {
    sourceRevision: revision,
    snapshotSha256: snapshot,
    harSha256: sha256(har),
    unsignedHapSha256: sha256(hap)
  }
}

// A reviewer checks the captures and observations before unlocking the publisher.
// The report is supplied independently of the build and never accepted from a dispatch input.
export const checkDeviceReport = (report, identity) => {
  for (const [key, value] of Object.entries(identity)) assert.equal(report[key], value, `Wrong device report ${key}`)

  assert.equal(report.deviceType, 'physical-phone')
  for (const key of ['reviewer', 'model', 'osVersion', 'displaySize', 'screenReader']) {
    assert.ok(typeof report[key] === 'string' && report[key].trim(), `Missing device report ${key}`)
  }
  for (const scenario of [
    'rendering',
    'touch',
    'keyboard',
    'screenReader',
    'largeText',
    'lightDarkSystem',
    'reducedMotion',
    'controlStates'
  ]) {
    assert.equal(report.results?.[scenario], 'passed', `Missing or failed phone scenario: ${scenario}`)
  }
}

export const checkDeviceFiles = async (identity, root, reviewedDigest) => {
  assert.match(reviewedDigest ?? '', /^[a-f0-9]{64}$/u, 'Missing independent phone report approval')
  assert.ok(root && isAbsolute(root), 'Mount the reviewed phone evidence outside the checkout')
  const directory = await realpath(join(root, identity.harSha256))
  const location = relative(await realpath(process.cwd()), directory)

  assert.ok(location.startsWith(`..${sep}`), 'Phone evidence must be outside the checkout')
  const bytes = await readArtifact(join(directory, 'device-verification.json'))

  assert.equal(sha256(bytes), reviewedDigest, 'Phone report differs from the independently approved bytes')
  const report = JSON.parse(bytes.toString('utf8'))

  checkDeviceReport(report, identity)
  for (const name of ['entry-signed.hap', 'device-verification.md', 'light.png', 'dark.png']) {
    assert.equal(sha256(await readArtifact(join(directory, name))), report.files?.[name], `Wrong device file: ${name}`)
  }

  assert.notEqual(report.files['entry-signed.hap'], identity.unsignedHapSha256, 'The phone HAP is still unsigned')
  assert.notEqual(report.files['light.png'], report.files['dark.png'], 'Capture both light and dark presentation')

  return reviewedDigest
}

// Allow a read-only retry after registry propagation, but never overwrite different published bytes.
export const checkRegistry = (metadata, version, integrity) => {
  assert.match(integrity, /^sha512-[a-zA-Z0-9+/]{86}==$/u)
  assert.ok(metadata?.versions && typeof metadata.versions === 'object' && !Array.isArray(metadata.versions))
  assert.ok(Object.keys(metadata.versions).length > 0, 'Missing public ArkUI release history')
  if (!Object.hasOwn(metadata.versions, version)) return false

  const published = metadata.versions[version]

  assert.equal(published.name, packageName)
  assert.equal(published.version, version)
  assert.equal(published.dist?.integrity, integrity, 'The registry already lists a different HAR')

  return true
}

const isPublished = async (version, integrity) => {
  const response = await fetch(`${registry}${packageName}`, { redirect: 'error', signal: AbortSignal.timeout(30_000) })

  assert.equal(response.status, 200, 'Cannot verify existing public ArkUI releases')

  return checkRegistry(await response.json(), version, integrity)
}

// Only the isolated, credential-free verifier follows the public registry's CDN redirects.
export const checkPublicHar = async (version, integrity, request = fetch) => {
  assert.match(version, /^[1-9]\d*\.0\.0$/u)
  let url = new URL(`${registry}${packageName}/-/lumen-arkui-${version}.har`)
  const signal = AbortSignal.timeout(120_000)

  for (let redirects = 0; redirects <= 5; redirects++) {
    assert.ok(url.protocol === 'https:' && !url.username && !url.password, 'Expected a public HTTPS HAR URL')
    const response = await request(url, { redirect: 'manual', signal })

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel()
      const location = response.headers.get('location')

      assert.ok(location, 'Missing public HAR redirect location')
      url = new URL(location, url)
      continue
    }

    assert.equal(response.status, 200, 'Public HAR download failed')
    assert.ok(response.body, 'Missing public HAR body')
    const digest = createHash('sha512')

    for await (const bytes of response.body) digest.update(bytes)
    assert.equal(`sha512-${digest.digest('base64')}`, integrity, 'Public HAR bytes differ from the candidate')

    return
  }

  throw new Error('Too many public HAR redirects')
}

const release = async command => {
  const { GITHUB_SHA: revision, GITHUB_REF: ref, GITHUB_OUTPUT: output } = process.env
  const { version } = await readJson('packages/lumen/package.json')

  assert.match(version, /^[1-9]\d*\.0\.0$/u)
  assert.equal(ref, `refs/tags/v${version}`)
  assert.equal((await readJson('packages/arkui/package.json')).version, version)
  checkPackage(await readJson('packages/arkui/oh-package.json5'), version)

  if (command === 'public') {
    assert.ok(await isPublished(version, process.env.HAR_INTEGRITY), 'Public release has not resolved yet')
    await checkPublicHar(version, process.env.HAR_INTEGRITY)

    return
  }

  if (command === 'installed') {
    checkPackage(await readJson(join(process.env.CONSUMER, 'oh_modules', packageName, 'oh-package.json5')), version)

    return
  }

  assert.ok(command === 'candidate' || command === 'review')
  const build = command === 'candidate'
  const prepared = build ? await buildArkUIConsumer() : await prepareArkUIProject()

  assert.equal(prepared.evidence.workingTreeDirty, false)
  assert.equal(prepared.evidence.sourceRevision, revision)
  const directory = build ? prepared.directory : process.env.CANDIDATE
  const evidence = await readJson(join(directory, 'evidence.json'))
  const har = await readArtifact(join(directory, harPath))
  const hap = await readArtifact(join(directory, hapPath))
  const identity = checkCandidate({ evidence, revision, snapshot: prepared.evidence.snapshotSha256, har, hap })
  const integrity = sha512(har)

  if (build) {
    inspectHar(join(directory, harPath), version)
    for (const stage of evidence.stages) {
      const log = stripVTControlCharacters(await readFile(join(directory, stage.log), 'utf8'))

      assert.doesNotMatch(log, /warn(?:ing)?:?\s*ArkTS|ArkTS:\s*warn/iu, 'Resolve ArkTS warnings before release')
    }
    await appendFile(output, `directory=${directory}\nversion=${version}\nintegrity=${integrity}\n`)
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `\n\`\`\`json\n${JSON.stringify(identity, null, 2)}\n\`\`\`\n`)

    return
  }

  assert.equal(integrity, process.env.HAR_INTEGRITY, 'HAR differs from the original build')
  const reportHash = await checkDeviceFiles(
    identity,
    process.env.LUMEN_ARKUI_DEVICE_EVIDENCE,
    process.env.REVIEWED_REPORT_SHA256
  )

  await appendFile(process.env.GITHUB_STEP_SUMMARY, `Reviewed phone report SHA-256: ${reportHash}\n`)
  await appendFile(output, `published=${await isPublished(version, integrity)}\n`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await release(process.argv[2])
