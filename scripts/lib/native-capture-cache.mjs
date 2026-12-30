// Cache raw device pixels only. Each appearance still goes through the full comparator.
// Only the live captures in a successful comparison can create or refresh entries.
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

import { captureInputs } from './native-capture-inputs.mjs'

export const maxAge = 4 * 60 * 60 * 1000
export const sidecarName = '.lumen-capture-cache.json'
const defaults = {
  cacheRoot: resolve(import.meta.dirname, '../../node_modules/.cache/lumen/native-captures'),
  captureInputs,
  log: message => process.stderr.write(`Native capture cache: ${message}\n`),
  now: Date.now
}
const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const png = bytes => bytes && bytes.length > signature.length && bytes.subarray(0, signature.length).equals(signature)
const fresh = (time, now) => Number.isSafeInteger(time) && time <= now && now - time < maxAge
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
  const folder = join(cacheRoot, platform, appearance)
  for (const path of [cacheRoot, join(cacheRoot, platform), folder]) {
    if (create) mkdirSync(path, { recursive: true })
    if (!stat(path)?.isDirectory()) return
  }
  return folder
}

// One atomic entry per catalog slot bounds disk usage across commits. Protect the
// timestamp and identity along with the PNG so damaged metadata also forces a miss.
export function encodeEntry({ bytes, ...header }) {
  const payload = Buffer.concat([Buffer.from(`${JSON.stringify(header)}\n`), bytes])
  return Buffer.concat([Buffer.from(`${digest(payload)}\n`), payload])
}

function decodeEntry(data, expected, now) {
  if (data?.[64] !== 10 || digest(data.subarray(65)) !== data.toString('ascii', 0, 64)) return
  const end = data.subarray(0, 2048).indexOf(10, 65)
  if (end < 0) return
  try {
    const header = JSON.parse(data.toString('utf8', 65, end))
    const bytes = data.subarray(end + 1)
    if (
      fresh(header.savedAt, now) &&
      Object.entries(expected).every(([name, value]) => header[name] === value) &&
      png(bytes)
    )
      return { bytes, savedAt: header.savedAt }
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

// A unique clock shared by the two appearances and their parent job. An unreadable
// clock prevents saving a job pass. If it cannot be created, run the devices live.
const clockPath = (root, id) => join(root, `${id}.time`)
const readTime = path => Number(readRegular(path, 32)?.toString('utf8'))

export async function withCaptureTime([script, mode], env, execute, root = defaults.cacheRoot) {
  const device =
    (script === 'scripts/pre-push-apple.sh' && mode === 'captures') ||
    (script === 'scripts/pre-push-android.sh' && mode === 'device')
  if (!device || env.LUMEN_SCHEDULED_CAPTURES !== '1' || env.QUALITY_HOOK !== 'pre-push') return execute(env)
  const id = randomUUID()
  const file = clockPath(root, id)
  try {
    mkdirSync(root, { recursive: true })
    if (!stat(root).isDirectory()) return execute(env)
    writeAtomic(file, String(Date.now()))
  } catch {
    return execute(env)
  }
  try {
    return await execute({ ...env, LUMEN_CAPTURE_RUN: id }, () => readTime(file))
  } finally {
    try {
      rmSync(file, { force: true })
    } catch {
      defaults.log('could not remove the temporary capture clock')
    }
  }
}

function limitPassTime(root, id, oldest) {
  if (!/^[0-9a-f-]{36}$/u.test(id)) throw new Error('Invalid capture run')
  const file = clockPath(root, id)
  const time = readTime(file)
  if (!Number.isSafeInteger(time)) throw new Error('Missing job time')
  writeAtomic(file, String(Math.min(time, oldest)))
}

// The shell needs only "all", "none" or the missing slugs in catalog order.
export function restoreCaptures(overrides) {
  const options = { ...defaults, ...overrides }
  const { appearance, platform, output, log, now } = options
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
    const createdAt = now()
    let oldest = createdAt
    for (const [slug, key] of snapshot.keys) {
      const destination = join(output, `${slug}.png`)
      if (stat(destination)) throw new Error(`Existing capture for ${slug}`)
      const hit =
        folder && decodeEntry(readRegular(join(folder, `${slug}.bin`)), { platform, appearance, slug, key }, createdAt)
      if (hit) {
        oldest = Math.min(oldest, hit.savedAt)
        writeAtomic(destination, hit.bytes)
        restored.push(slug)
      } else missing.push(slug)
    }
    if (restored.length && options.runId) limitPassTime(options.cacheRoot, options.runId, oldest)
    writeAtomic(sidecar, JSON.stringify({ snapshot, createdAt, restored }))
    log(`restored ${restored.length} of ${snapshot.keys.length} ${platform} ${appearance} captures`)
    if (!restored.length) return 'all'
    return missing.length ? missing.join(',') : 'none'
  } catch (error) {
    for (const slug of restored) rmSync(join(output, `${slug}.png`), { force: true })
    log(`capturing all ${platform} ${appearance} screens after restore error: ${error.message}`)
    return 'all'
  }
}

export function saveCaptures(overrides) {
  const options = { ...defaults, ...overrides }
  const { appearance, platform, output, log, now } = options
  try {
    if (!stat(output)?.isDirectory()) return 0
    const sidecar = join(output, sidecarName)
    const data = readRegular(sidecar, 1024 * 1024)
    if (!data) return 0
    rmSync(sidecar)
    const { snapshot, createdAt, restored } = JSON.parse(data.toString('utf8'))
    const savedAt = now()
    if (!fresh(createdAt, savedAt) || !snapshot || !isDeepStrictEqual(snapshot, plan(options))) {
      log(`skipping ${platform} ${appearance} save because the run expired or its inputs changed`)
      return 0
    }
    const hits = new Set(restored)
    const live = snapshot.keys.filter(
      ([slug]) => !hits.has(slug) || stat(join(output, 'retry-initial', `${slug}.png`))?.isFile()
    )
    if (!live.length) return 0
    // Check coverage first, then handle one image at a time even on a cold run.
    if (live.some(([slug]) => !stat(join(output, `${slug}.png`))?.isFile())) return 0
    const folder = directory(options, true)
    if (!folder) return 0
    for (const [slug, key] of live) {
      const bytes = readRegular(join(output, `${slug}.png`))
      if (!png(bytes)) throw new Error(`Invalid PNG for ${slug}`)
      writeAtomic(join(folder, `${slug}.bin`), encodeEntry({ platform, appearance, slug, key, savedAt, bytes }))
    }
    log(`stored ${live.length} live ${platform} ${appearance} captures`)
    return live.length
  } catch (error) {
    log(`save skipped for ${platform} ${appearance}: ${error.message}`)
    return 0
  }
}

export function main(argv, { stdout = process.stdout, stderr = process.stderr } = {}) {
  const [command, platform, appearance, output] = argv
  if (
    argv.length !== 4 ||
    !['restore', 'save'].includes(command) ||
    !['apple', 'android'].includes(platform) ||
    !['light', 'dark'].includes(appearance) ||
    !isAbsolute(output)
  ) {
    stderr.write('Usage: native-capture-cache.mjs <restore|save> <apple|android> <light|dark> <absolute output>\n')
    return 2
  }
  const options = { appearance, output, platform, runId: process.env.LUMEN_CAPTURE_RUN }
  if (command === 'restore') stdout.write(restoreCaptures(options))
  else saveCaptures(options)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main(process.argv.slice(2))
