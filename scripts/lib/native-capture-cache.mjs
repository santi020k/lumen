// Cache raw device pixels only. Each appearance still goes through the full comparator.
// Only the live captures in a successful comparison can create or refresh entries: the full
// comparison, or the scoped comparison of one group on a long run.
// Entries stay valid until their capture inputs change, even across dependency reinstalls.
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { beforeBootInputs, captureInputs } from './native-capture-inputs.mjs'
import { sharedCacheDirectory } from './shared-cache.mjs'

export const sidecarName = '.lumen-capture-cache.json'
const shared = sharedCacheDirectory(resolve(import.meta.dirname, '../..'))
const defaults = {
  cacheRoot: shared && join(shared, 'native-captures'),
  captureInputs,
  log: message => process.stderr.write(`Native capture cache: ${message}\n`)
}
const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const png = bytes => bytes && bytes.length > signature.length && bytes.subarray(0, signature.length).equals(signature)
const digest = data => createHash('sha256').update(data).digest('hex')
const stat = path => lstatSync(path, { throwIfNoEntry: false })

function readRegular(path, limit = 64 * 1024 * 1024) {
  let fd
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    const file = fstatSync(fd)
    if (file.isFile() && file.size <= limit) return readFileSync(fd)
  } catch {
    // Missing and unreadable cache files both require a live capture.
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
}

function writeAtomic(path, data) {
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    writeFileSync(temporary, data, { flag: 'wx', mode: 0o600 })
    renameSync(temporary, path)
  } finally {
    rmSync(temporary, { force: true })
  }
}

function directory({ cacheRoot, platform, appearance }, create = false) {
  if (typeof cacheRoot !== 'string' || !isAbsolute(cacheRoot)) return
  const folder = join(cacheRoot, platform, appearance)
  for (const path of [cacheRoot, join(cacheRoot, platform), folder]) {
    if (create) mkdirSync(path, { recursive: true })
    if (!stat(path)?.isDirectory()) return
  }
  return folder
}

// One atomic entry per catalog slot bounds disk usage across commits. Protect the
// identity along with the PNG so damaged metadata also forces a miss.
export function encodeEntry({ bytes, ...header }) {
  const payload = Buffer.concat([Buffer.from(`${JSON.stringify(header)}\n`), bytes])
  return Buffer.concat([Buffer.from(`${digest(payload)}\n`), payload])
}

function decodeEntry(data, expected) {
  if (data?.[64] !== 10 || digest(data.subarray(65)) !== data.toString('ascii', 0, 64)) return
  const end = data.subarray(0, 2048).indexOf(10, 65)
  if (end < 0) return
  try {
    const header = JSON.parse(data.toString('utf8', 65, end))
    const bytes = data.subarray(end + 1)
    if (Object.entries(expected).every(([name, value]) => header[name] === value) && png(bytes)) return bytes
  } catch {
    // A malformed header invalidates this image alone.
  }
}

function plan(options) {
  const { platform, appearance } = options
  const inputs = options.captureInputs(platform, appearance)
  if (!inputs || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(inputs.head) || !inputs.keys?.size) return
  const keys = [...inputs.keys]
  if (!keys.every(([slug, key]) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) && /^[a-f0-9]{64}$/u.test(key))) return
  return { platform, appearance, head: inputs.head, keys }
}

// The shell needs only "all", "none" or the missing slugs in catalog order.
export function restoreCaptures(overrides) {
  const options = { ...defaults, ...overrides }
  const { appearance, platform, output, log } = options
  const restored = []
  const missing = []
  try {
    mkdirSync(output, { recursive: true })
    if (!stat(output).isDirectory() || stat(join(output, 'retry-initial'))) return 'all'
    const sidecar = join(output, sidecarName)
    rmSync(sidecar, { force: true })
    const snapshot = plan(options)
    if (!snapshot) {
      log(`${platform} ${appearance} is ineligible, capturing all screens`)
      return 'all'
    }
    const folder = directory(options)
    for (const [slug, key] of snapshot.keys) {
      const destination = join(output, `${slug}.png`)
      if (stat(destination)) throw new Error(`Existing capture for ${slug}`)
      const hit = folder && decodeEntry(readRegular(join(folder, `${slug}.bin`)), { platform, appearance, slug, key })
      if (hit) {
        writeAtomic(destination, hit)
        restored.push(slug)
      } else missing.push(slug)
    }
    writeAtomic(sidecar, JSON.stringify({ snapshot, restored }))
    log(`restored ${restored.length} of ${snapshot.keys.length} ${platform} ${appearance} captures`)
    if (!restored.length) return 'all'
    return missing.length ? missing.join(',') : 'none'
  } catch (error) {
    for (const slug of restored) rmSync(join(output, `${slug}.png`), { force: true })
    log(`capturing all ${platform} ${appearance} screens after restore error: ${error.message}`)
    return 'all'
  }
}

// The sidecar of an unchanged plan, with the slugs restore left to capture.
function pendingPlan(options, final = false) {
  const sidecar = join(options.output, sidecarName)
  const data = readRegular(sidecar, 1024 * 1024)
  if (!data) return
  if (final) rmSync(sidecar)
  const { snapshot, restored } = JSON.parse(data.toString('utf8'))
  if (!snapshot || !Array.isArray(restored) || !isDeepStrictEqual(snapshot, plan(options))) return
  const hits = new Set(restored)
  return snapshot.keys.filter(
    ([slug]) => !hits.has(slug) || (final && stat(join(options.output, 'retry-initial', `${slug}.png`))?.isFile())
  )
}

// Splits more than one group of missing captures into catalog-order lines of groupSize.
// An empty result keeps the single live capture for small or ineligible runs.
export function captureGroups(overrides, groupSize = 40) {
  if (!Number.isSafeInteger(groupSize) || groupSize < 1) return []
  const options = { ...defaults, ...overrides }
  try {
    if (!stat(options.output)?.isDirectory() || stat(join(options.output, 'retry-initial'))) return []
    const slugs = pendingPlan(options)?.map(([slug]) => slug) ?? []
    if (slugs.length <= groupSize) return []
    const groups = []
    for (let start = 0; start < slugs.length; start += groupSize) groups.push(slugs.slice(start, start + groupSize))
    return groups
  } catch (error) {
    options.log(`capturing ${options.platform} ${options.appearance} screens at once: ${error.message}`)
    return []
  }
}

// A checkpoint saves only the live group just compared by the shell. The final comparison
// consumes the plan and also saves any restored images that needed a live retake.
export function saveCaptures(overrides, group) {
  const options = { ...defaults, ...overrides }
  const { appearance, platform, output, log } = options
  const final = group === undefined
  try {
    if (!stat(output)?.isDirectory() || (!final && stat(join(output, 'retry-initial')))) return 0
    let live = pendingPlan(options, final)
    if (!live) {
      log(`skipping ${platform} ${appearance} save because the capture plan is missing or changed`)
      return 0
    }
    if (!final) {
      const slugs = new Set(group)
      if (!group.length || slugs.size !== group.length || group.length >= live.length) return 0
      live = live.filter(([slug]) => slugs.has(slug))
      if (live.length !== group.length) return 0
    }
    if (!live.length) return 0
    // Check coverage first, then handle one image at a time even on a cold run.
    if (live.some(([slug]) => !stat(join(output, `${slug}.png`))?.isFile())) return 0
    const folder = directory(options, true)
    if (!folder) return 0
    for (const [slug, key] of live) {
      const bytes = readRegular(join(output, `${slug}.png`))
      if (!png(bytes)) throw new Error(`Invalid PNG for ${slug}`)
      writeAtomic(join(folder, `${slug}.bin`), encodeEntry({ platform, appearance, slug, key, bytes }))
    }
    log(`stored ${live.length} live ${platform} ${appearance} captures`)
    return live.length
  } catch (error) {
    log(`save skipped for ${platform} ${appearance}: ${error.message}`)
    return 0
  }
}

export function main(argv, { stdout = process.stdout, stderr = process.stderr } = {}) {
  const [command, platform, appearance, output, group] = argv
  if (
    argv.length !== (command === 'checkpoint' ? 5 : 4) ||
    !['restore', 'probe', 'groups', 'checkpoint', 'save'].includes(command) ||
    !['apple', 'android'].includes(platform) ||
    !['light', 'dark'].includes(appearance) ||
    !isAbsolute(output) ||
    (command === 'checkpoint' && !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:,[a-z0-9]+(?:-[a-z0-9]+)*)*$/u.test(group))
  ) {
    stderr.write(
      'Usage: native-capture-cache.mjs <restore|probe|groups|save> <apple|android> <light|dark> <absolute output>\n' +
        '       native-capture-cache.mjs checkpoint <apple|android> <light|dark> <absolute output> <slugs>\n'
    )
    return 2
  }
  const options = { appearance, output, platform }
  if (command === 'restore') stdout.write(restoreCaptures(options))
  else if (command === 'probe') stdout.write(restoreCaptures({ ...options, captureInputs: beforeBootInputs }))
  else if (command === 'groups')
    stdout.write(
      captureGroups(options)
        .map(slugs => `${slugs.join(',')}\n`)
        .join('')
    )
  else if (command === 'checkpoint') saveCaptures(options, group.split(','))
  else saveCaptures(options)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main(process.argv.slice(2))
