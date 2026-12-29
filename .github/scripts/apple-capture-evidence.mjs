// Per-shard native capture evidence. macOS shards compare their own PNGs and record this
// compact proof; the Linux gate checks every shard against the same plan without images.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { captureShard } from './apple-capture-shard.mjs'

export const CAPTURE_TOLERANCE = 0.12
const TIMINGS = ['products', 'capture', 'compare', 'navigation']
const repositoryRoot = new URL('../../', import.meta.url)
const catalogUrl = new URL('apps/playground-apple/scripts/component-capture-catalog.generated.txt', repositoryRoot)
const manifestUrl = new URL('apps/docs/src/data/native-component-captures.json', repositoryRoot)

export const slugOf = component => component.toLowerCase().replaceAll(' ', '-')
export const shardCount = selection => (selection ? 2 : 4)
export const isNavigationOnly = (index, selection) =>
  shardCount(selection) === 2 && index === 1 && !selection.includes(',')
const sha256 = contents => createHash('sha256').update(contents).digest('hex')
const isDigest = value => typeof value === 'string' && /^[0-9a-f]{64}$/u.test(value)
const isCount = value => Number.isSafeInteger(value) && value >= 0

/** The exact components a shard must capture and compare. */
export const shardPlan = (catalog, index, selection = '') => {
  const count = shardCount(selection)
  const navigationOnly = isNavigationOnly(index, selection)
  const components = navigationOnly ? [] : captureShard(catalog, index, count, selection)

  if (!navigationOnly && components.length === 0) throw new Error(`Native capture group ${index} has no assignments`)

  const scope = selection ? 'selected' : 'full'
  const mode = navigationOnly ? 'navigation-only' : scope

  return { count, mode, components, navigation: index <= 1 }
}

export const parseTimings = text => {
  const timings = Object.fromEntries(TIMINGS.map(name => [name, 0]))

  for (const line of text.split(/\r?\n/u).filter(Boolean)) {
    const [name, seconds, ...rest] = line.split('=')
    if (rest.length || !TIMINGS.includes(name) || !/^\d{1,9}$/u.test(seconds ?? ''))
      throw new Error(`Invalid capture timing: ${line}`)
    timings[name] += Number(seconds)
  }

  return timings
}

export const createEvidence = ({
  catalog,
  manifest,
  index,
  selection,
  assigned,
  revision,
  runId,
  runAttempt,
  productsDigest,
  productsBytes,
  screenshots,
  darkScreenshots,
  timings
}) => {
  if (!isDigest(productsDigest)) throw new Error('Missing native capture build digest')

  const plan = shardPlan(catalog, index, selection)

  if (JSON.stringify(assigned) !== JSON.stringify(plan.components))
    throw new Error(`Native capture group ${index} captured a different assignment`)

  const slugs = plan.components.map(slugOf)
  const missing = slugs.filter(slug => !(screenshots.get(slug) > 0 && darkScreenshots.get(slug) > 0))
  if (missing.length) throw new Error(`Missing native captures: ${missing.join(', ')}`)

  return {
    schemaVersion: 1,
    revision,
    runId: String(runId),
    runAttempt: String(runAttempt),
    shard: index,
    count: plan.count,
    mode: plan.mode,
    selection,
    components: plan.components,
    navigation: plan.navigation,
    productsDigest,
    manifestDigest: sha256(manifest),
    comparison: { source: 'default', tolerance: CAPTURE_TOLERANCE, compared: slugs.length, darkCompared: slugs.length },
    bytes: {
      products: productsBytes,
      screenshots: slugs.reduce((total, slug) => total + screenshots.get(slug) + darkScreenshots.get(slug), 0)
    },
    timings
  }
}

const PIN = /^([1-9]\d{0,5}):([1-9]\d{0,18})$/u

/**
 * Reads the `evidence-<shard>` = `<attempt>:<artifact id>` outputs of the capture matrix. A
 * partial rerun replaces only the rerun groups' outputs, so each group pins its latest attempt.
 */
export const pinEvidence = (outputs, selection, runAttempt) => {
  const current = Number(runAttempt)
  if (!Number.isSafeInteger(current) || current < 1) throw new Error('Missing current run attempt')
  if (typeof outputs !== 'object' || outputs === null || Array.isArray(outputs))
    throw new Error('Missing native capture evidence pins')

  const keys = Array.from({ length: shardCount(selection) }, (_, index) => `evidence-${index}`)
  const unexpected = Object.keys(outputs).filter(key => !keys.includes(key))
  if (unexpected.length) throw new Error(`Unexpected native capture evidence pins: ${unexpected.join(', ')}`)

  const pins = keys.map((key, index) => {
    const match = typeof outputs[key] === 'string' ? PIN.exec(outputs[key]) : null
    if (!match) throw new Error(`Missing native capture group pin: ${index}`)
    if (Number(match[1]) > current) throw new Error(`Native capture group ${index} is pinned to a later attempt`)
    return { attempt: match[1], artifactId: match[2] }
  })

  if (new Set(pins.map(pin => pin.artifactId)).size !== pins.length)
    throw new Error('Native capture groups share an evidence artifact')

  return pins
}

/** Fails closed unless every expected shard reported exactly once, from its pinned attempt. */
export const validateEvidence = (
  records,
  { catalog, manifest, selection, revision, runId, runAttempt, productsDigest, pins }
) => {
  if (!isDigest(productsDigest)) throw new Error('Missing native capture build digest')

  const pinned = pinEvidence(pins, selection, runAttempt)
  const count = shardCount(selection)
  const manifestDigest = sha256(manifest)
  const seen = new Map()

  for (const record of records) {
    if (!Number.isSafeInteger(record?.shard) || record.shard < 0 || record.shard >= count)
      throw new Error(`Unexpected native capture group: ${record?.shard}`)
    if (seen.has(record.shard)) throw new Error(`Duplicate native capture group: ${record.shard}`)
    seen.set(record.shard, record)
  }

  const covered = []

  for (let index = 0; index < count; index += 1) {
    const record = seen.get(index)
    if (!record) throw new Error(`Missing native capture group evidence: ${index}`)

    const plan = shardPlan(catalog, index, selection)
    const fail = reason => {
      throw new Error(`Native capture group ${index} ${reason}`)
    }

    if (record.schemaVersion !== 1) fail('has unsupported evidence')
    if (record.revision !== revision) fail('ran a different revision')
    if (record.runId !== String(runId) || record.runAttempt !== pinned[index].attempt)
      fail('belongs to a different run or attempt than its pinned evidence')
    if (record.productsDigest !== productsDigest) fail('used different native products')
    if (record.manifestDigest !== manifestDigest) fail('compared a different baseline manifest')
    if (record.count !== plan.count || record.mode !== plan.mode || record.selection !== selection)
      fail('used a different capture plan')
    if (JSON.stringify(record.components) !== JSON.stringify(plan.components)) fail('captured a different assignment')
    if (record.navigation !== plan.navigation) fail('skipped Components navigation')
    if (
      record.comparison?.source !== 'default' ||
      record.comparison.tolerance !== CAPTURE_TOLERANCE ||
      record.comparison.compared !== plan.components.length ||
      record.comparison.darkCompared !== plan.components.length
    )
      fail('did not compare every assignment at the required tolerance')
    if (!isCount(record.bytes?.products) || !isCount(record.bytes.screenshots)) fail('has invalid byte counts')
    if (TIMINGS.some(name => !isCount(record.timings?.[name]))) fail('has invalid timings')

    covered.push(...record.components)
  }

  const catalogNames = catalog.trim().split(/\r?\n/u)
  const slugs = selection.split(',')
  const expected = selection ? catalogNames.filter(name => slugs.includes(slugOf(name))) : catalogNames
  const unique = new Set(covered)

  if (unique.size !== covered.length || unique.size !== expected.length || expected.some(name => !unique.has(name)))
    throw new Error('Native capture groups do not cover the plan exactly once')

  return [...seen.values()].sort((left, right) => left.shard - right.shard)
}

export const summarize = records => {
  const rows = records.map(
    ({ shard, mode, components, bytes, timings }) =>
      `| ${shard} | ${mode} | ${components.length} | ${timings.products} | ${timings.capture} | ${timings.compare} | ${timings.navigation} | ${bytes.screenshots} |`
  )

  return [
    `Native captures verified for ${records[0]?.revision} with products ${records[0]?.productsDigest}.`,
    '',
    '| Group | Mode | Components | Products s | Capture s | Compare s | Navigation s | Screenshot bytes |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    ''
  ].join('\n')
}

const readJsonFiles = async directory => {
  const files = []

  for (const entry of await readdir(directory, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && entry.name.endsWith('.json')) files.push(join(entry.parentPath, entry.name))
  }

  return Promise.all(files.map(async file => JSON.parse(await readFile(file, 'utf8'))))
}

const screenshotSizes = async directory => {
  const sizes = new Map()

  for (const name of await readdir(directory).catch(() => [])) {
    if (name.endsWith('.png')) sizes.set(name.slice(0, -4), (await stat(join(directory, name))).size)
  }

  return sizes
}

const revisionOf = () => {
  const result = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error('Could not resolve the checked-out revision')
  return result.stdout.trim()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, path] = process.argv.slice(2)
  const { env } = process
  const selection = env.COMPONENTS ?? ''
  const [catalog, manifest] = await Promise.all([readFile(catalogUrl, 'utf8'), readFile(manifestUrl)])

  if (mode === 'record' && path) {
    const index = Number(env.CAPTURE_SHARD)
    const assigned = (await readFile(env.CAPTURE_ASSIGNMENTS, 'utf8')).split('\n').filter(Boolean)
    const evidence = createEvidence({
      catalog,
      manifest,
      index,
      selection,
      assigned,
      revision: revisionOf(),
      runId: env.GITHUB_RUN_ID,
      runAttempt: env.GITHUB_RUN_ATTEMPT,
      productsDigest: env.PRODUCTS_DIGEST,
      productsBytes: (await stat(env.PRODUCTS_ARCHIVE)).size,
      screenshots: await screenshotSizes(env.CAPTURE_SCREENSHOTS),
      darkScreenshots: await screenshotSizes(join(env.CAPTURE_SCREENSHOTS, 'dark')),
      timings: parseTimings(await readFile(env.CAPTURE_TIMINGS, 'utf8'))
    })

    await mkdir(path, { recursive: true })
    await writeFile(join(path, `shard-${index}.json`), `${JSON.stringify(evidence)}\n`)
    process.stdout.write(`Recorded native capture group ${index}: ${evidence.components.length} compared.\n`)
  } else if (mode === 'pins') {
    const pins = pinEvidence(JSON.parse(env.CAPTURE_PINS ?? 'null'), selection, env.GITHUB_RUN_ATTEMPT)

    process.stdout.write(`ids=${pins.map(pin => pin.artifactId).join(',')}\n`)
  } else if (mode === 'verify' && path) {
    const records = validateEvidence(await readJsonFiles(path), {
      catalog,
      manifest,
      selection,
      revision: revisionOf(),
      runId: env.GITHUB_RUN_ID,
      runAttempt: env.GITHUB_RUN_ATTEMPT,
      productsDigest: env.PRODUCTS_DIGEST,
      pins: JSON.parse(env.CAPTURE_PINS ?? 'null')
    })
    const summary = summarize(records)

    process.stdout.write(summary)
    if (env.GITHUB_STEP_SUMMARY) await writeFile(env.GITHUB_STEP_SUMMARY, summary, { flag: 'a' })
  } else {
    throw new Error('Usage: apple-capture-evidence.mjs record|verify directory, or pins')
  }
}
