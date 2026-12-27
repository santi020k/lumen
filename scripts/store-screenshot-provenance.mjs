// Records and verifies provenance for the checked-in Lumen Playground store screenshots.
//
// CLI (paths are relative to the repository root unless absolute; every command accepts
// `--manifest <path>`, default `apps/store-assets/screenshot-provenance.json`, and `--root <dir>`):
//
//   verify
//     Checks every set: canonical files, order, scene, appearance, opaque RGB PNG dimensions and
//     sha256. Verified sets must carry well-formed candidate, capture and (optional) review records.
//     Legacy sets pass but are reported as not being release evidence.
//
//   verify --release --platform <ios|macos|android> --revision <40-hex> --build <digits>
//          --binary-sha256 <64-hex> [--version <x.y.z>]
//     Release gate for one platform (ios = apple-iphone + apple-ipad, macos = apple-mac,
//     android = android-phone). Every set must be `verified`, captured from exactly this revision,
//     version (default: the platform's release.json), build and binary digest, and carry an
//     `approved` review whose images digest matches the current files.
//
//   record --set <id> --revision <40-hex> --version <x.y.z> --build <digits>
//          (--binary <path> | --binary-sha256 <64-hex> --binary-name <name>)
//          --device <name> --runtime <name> --captured-at <YYYY-MM-DDTHH:MM:SSZ>
//     Hashes the current files of one set and records them as `verified` evidence. Any previous
//     review of that set is cleared, because it covered other images.
//
//   record-legacy --set <id> --note <text>
//     Hashes existing files whose capture provenance is unknown. Records no candidate, capture or
//     review data; such sets never satisfy `verify --release`.
//
//   digest --set <id>
//     Prints the images digest a reviewer confirms after inspecting the recorded files.
//
//   review --set <id> --reviewer <name> --reviewed-at <YYYY-MM-DDTHH:MM:SSZ>
//          --decision <approved|rejected> --images-sha256 <64-hex>
//     Records an explicit human review of a verified set. Fails unless the supplied digest equals
//     the digest of both the manifest entries and the files on disk.
//
// Set ids: apple-iphone, apple-ipad, apple-mac, android-phone. Exit code 0 on success, 1 on any
// verification or usage error; errors are written to stderr, one per line.
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

export const repositoryRoot = resolve(import.meta.dirname, '..')

export const defaultManifestPath = 'apps/store-assets/screenshot-provenance.json'

export const manifestSchemaVersion = 1

const clockSkewMilliseconds = 5 * 60 * 1000

const phoneScenes = [
  ['home', 'light'],
  ['examples', 'light'],
  ['components', 'light'],
  ['components', 'dark'],
  ['settings', 'light'],
  ['examples', 'dark']
]

const macScenes = [
  ['home', 'light'],
  ['examples', 'light'],
  ['catalog', 'light'],
  ['catalog', 'dark'],
  ['settings', 'light'],
  ['examples', 'dark']
]

const numberedScenes = prefix =>
  phoneScenes.map(([scene, appearance], index) => ({
    appearance,
    file: `${prefix}${String(index + 1).padStart(2, '0')}-${scene}-${appearance}.png`,
    scene
  }))

export const screenshotSets = {
  'apple-iphone': {
    directory: 'apps/playground-apple/Store/Screenshots',
    platform: 'ios',
    prefix: 'iphone-',
    scenes: numberedScenes('iphone-'),
    sizes: [[1320, 2868]]
  },
  'apple-ipad': {
    directory: 'apps/playground-apple/Store/Screenshots',
    platform: 'ios',
    prefix: 'ipad-',
    scenes: numberedScenes('ipad-'),
    sizes: [[2064, 2752]]
  },
  'apple-mac': {
    directory: 'apps/playground-apple/Store/macOS/Screenshots',
    platform: 'macos',
    prefix: 'mac-',
    scenes: macScenes.map(([scene, appearance]) => ({ appearance, file: `mac-${scene}-${appearance}.png`, scene })),
    sizes: [[1280, 800]]
  },
  'android-phone': {
    directory: 'apps/playground-android/Store/Screenshots',
    platform: 'android',
    prefix: 'phone-',
    scenes: numberedScenes('phone-'),
    sizes: [
      [1080, 1920],
      [2160, 3840]
    ]
  }
}

export const platformSets = {
  android: ['android-phone'],
  ios: ['apple-iphone', 'apple-ipad'],
  macos: ['apple-mac']
}

const platformReleaseFiles = {
  android: 'apps/playground-android/release.json',
  ios: 'apps/playground-apple/release.json',
  macos: 'apps/playground-apple/release.json'
}

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

const revisionPattern = /^[0-9a-f]{40}$/u
const sha256Pattern = /^[0-9a-f]{64}$/u
const versionPattern = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/u
const buildPattern = /^[1-9]\d{0,9}$/u
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u

const sha256 = buffer => createHash('sha256').update(buffer).digest('hex')

const sha256File = async path => {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

const isPlainText = (value, maximumLength = 200) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= maximumLength &&
  [...value].every(character => character >= ' ' && character !== '\u007f')

const parseTimestamp = value =>
  typeof value === 'string' && timestampPattern.test(value) && Number.isFinite(Date.parse(value))
    ? Date.parse(value)
    : undefined

const resolvePath = (root, path) => (isAbsolute(path) ? path : resolve(root, path))

// Reads the IHDR header of a PNG. CRCs are not validated; the sha256 pins exact bytes.
export const readPngHeader = buffer => {
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(pngSignature)) return

  if (buffer.readUInt32BE(8) !== 13 || buffer.toString('latin1', 12, 16) !== 'IHDR') return

  return {
    bitDepth: buffer[24],
    colorType: buffer[25],
    height: buffer.readUInt32BE(20),
    width: buffer.readUInt32BE(16)
  }
}

// Digest a reviewer confirms: one `order<TAB>file<TAB>sha256` line per screenshot, in order.
export const imagesDigest = screenshots =>
  sha256(screenshots.map(({ file, order, sha256: hash }) => `${order}\t${file}\t${hash}\n`).join(''))

// Inspects the files of one canonical set on disk.
export const inspectSet = async (root, setId) => {
  const definition = screenshotSets[setId]
  const errors = []
  const screenshots = []

  if (!definition) return { errors: [`Unknown screenshot set ${setId}`], screenshots }

  const directory = resolve(root, definition.directory)
  const expected = new Set(definition.scenes.map(({ file }) => file))
  let entries = []

  try {
    entries = await readdir(directory)
  } catch {
    return { errors: [`${definition.directory} is missing`], screenshots }
  }

  for (const name of entries) {
    if (name.startsWith(definition.prefix) && name.endsWith('.png') && !expected.has(name)) {
      errors.push(`${setId}: unexpected screenshot ${name}; add it to the canonical set or remove it`)
    }
  }

  for (const [index, { appearance, file, scene }] of definition.scenes.entries()) {
    let buffer

    try {
      buffer = await readFile(resolve(directory, file))
    } catch {
      errors.push(`${setId}: ${file} is missing`)

      continue
    }

    const header = readPngHeader(buffer)

    if (!header) {
      errors.push(`${setId}: ${file} is not a PNG`)

      continue
    }

    if (header.colorType !== 2 || header.bitDepth !== 8) {
      errors.push(`${setId}: ${file} must be an opaque 8-bit RGB PNG without alpha`)
    }

    if (!definition.sizes.some(([width, height]) => width === header.width && height === header.height)) {
      errors.push(
        `${setId}: ${file} is ${header.width}x${header.height}, expected ${definition.sizes.map(size => size.join('x')).join(' or ')}`
      )
    }

    screenshots.push({
      appearance,
      file,
      height: header.height,
      order: index + 1,
      scene,
      sha256: sha256(buffer),
      width: header.width
    })
  }

  if (new Set(screenshots.map(({ height, width }) => `${width}x${height}`)).size > 1) {
    errors.push(`${setId}: every screenshot in a set must use the same dimensions`)
  }

  return { errors, screenshots }
}

const screenshotFields = ['order', 'file', 'scene', 'appearance', 'width', 'height', 'sha256']

const compareScreenshots = (setId, recorded, actual, errors) => {
  if (!Array.isArray(recorded)) {
    errors.push(`${setId}: screenshots must be an array`)

    return
  }

  if (recorded.length !== actual.length) {
    errors.push(`${setId}: records ${recorded.length} screenshots, files provide ${actual.length}`)
  }

  for (const [index, expected] of actual.entries()) {
    const entry = recorded[index]

    if (!entry || typeof entry !== 'object') continue

    for (const field of screenshotFields) {
      if (entry[field] !== expected[field]) {
        errors.push(
          `${setId}: screenshot ${index + 1} ${field} is ${JSON.stringify(entry[field])}, files show ${JSON.stringify(expected[field])}`
        )
      }
    }

    const extra = Object.keys(entry).filter(key => !screenshotFields.includes(key))

    if (extra.length > 0) errors.push(`${setId}: screenshot ${index + 1} has unknown fields ${extra.join(', ')}`)
  }
}

const validateCandidate = (setId, candidate, errors) => {
  if (!candidate || typeof candidate !== 'object') {
    errors.push(`${setId}: verified sets need a candidate record`)

    return
  }

  if (!revisionPattern.test(candidate.revision ?? ''))
    errors.push(`${setId}: candidate.revision must be a full 40-character commit`)

  if (!versionPattern.test(candidate.version ?? '')) errors.push(`${setId}: candidate.version must be x.y.z`)

  if (!buildPattern.test(candidate.build ?? ''))
    errors.push(`${setId}: candidate.build must be a positive integer string`)

  if (!sha256Pattern.test(candidate.binary?.sha256 ?? ''))
    errors.push(`${setId}: candidate.binary.sha256 must be a sha256 digest`)

  if (!isPlainText(candidate.binary?.name)) errors.push(`${setId}: candidate.binary.name is required`)
}

const validateCapture = (setId, capture, now, errors) => {
  if (!capture || typeof capture !== 'object') {
    errors.push(`${setId}: verified sets need a capture record`)

    return
  }

  if (!isPlainText(capture.device)) errors.push(`${setId}: capture.device is required`)

  if (!isPlainText(capture.runtime)) errors.push(`${setId}: capture.runtime is required`)

  const capturedAt = parseTimestamp(capture.capturedAt)

  if (capturedAt === undefined) errors.push(`${setId}: capture.capturedAt must be an ISO-8601 UTC timestamp`)
  else if (capturedAt > now + clockSkewMilliseconds) errors.push(`${setId}: capture.capturedAt is in the future`)

  return capturedAt
}

const validateReview = (setId, review, digest, capturedAt, now, errors) => {
  if (review === null || review === undefined) return

  if (typeof review !== 'object') {
    errors.push(`${setId}: review must be an object or null`)

    return
  }

  if (!isPlainText(review.reviewer)) errors.push(`${setId}: review.reviewer is required`)

  if (!['approved', 'rejected'].includes(review.decision))
    errors.push(`${setId}: review.decision must be approved or rejected`)

  if (review.imagesSha256 !== digest)
    errors.push(`${setId}: review covers different images; review the current set again`)

  const reviewedAt = parseTimestamp(review.reviewedAt)

  if (reviewedAt === undefined) errors.push(`${setId}: review.reviewedAt must be an ISO-8601 UTC timestamp`)
  else if (reviewedAt > now + clockSkewMilliseconds) errors.push(`${setId}: review.reviewedAt is in the future`)
  else if (capturedAt !== undefined && reviewedAt < capturedAt) errors.push(`${setId}: review predates the capture`)
}

const readReleaseVersion = async (root, platform) => {
  try {
    return JSON.parse(await readFile(resolve(root, platformReleaseFiles[platform]), 'utf8')).version
  } catch {
    return null
  }
}

export const readManifest = async (root, manifestPath = defaultManifestPath) => {
  const path = resolvePath(root, manifestPath)
  let text

  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }

  return JSON.parse(text)
}

// Returns { errors, notes }. `release` = { platform, revision, version?, build, binarySha256 }.
export const verifyManifest = async ({
  manifestPath = defaultManifestPath,
  now = Date.now(),
  release,
  root = repositoryRoot
} = {}) => {
  const errors = []
  const notes = []
  let manifest

  try {
    manifest = await readManifest(root, manifestPath)
  } catch (error) {
    return { errors: [`${manifestPath} is not valid JSON: ${error.message}`], notes }
  }

  if (!manifest) {
    return { errors: [`${manifestPath} is missing; record each set with record or record-legacy`], notes }
  }

  if (manifest.schemaVersion !== manifestSchemaVersion) errors.push(`schemaVersion must be ${manifestSchemaVersion}`)

  const sets = manifest.sets && typeof manifest.sets === 'object' ? manifest.sets : {}

  for (const setId of Object.keys(sets)) {
    if (!screenshotSets[setId]) errors.push(`Unknown screenshot set ${setId}`)
  }

  let setIds = Object.keys(screenshotSets)
  let expectedVersion

  if (release) {
    setIds = Object.hasOwn(platformSets, release.platform) ? platformSets[release.platform] : []

    if (setIds.length === 0) errors.push(`--platform must be one of ${Object.keys(platformSets).join(', ')}`)

    if (!revisionPattern.test(release.revision ?? '')) errors.push('--revision must be a full 40-character commit')

    if (!buildPattern.test(release.build ?? '')) errors.push('--build must be a positive integer')

    if (!sha256Pattern.test(release.binarySha256 ?? '')) errors.push('--binary-sha256 must be a sha256 digest')

    expectedVersion = release.version ?? (await readReleaseVersion(root, release.platform))

    if (!versionPattern.test(expectedVersion ?? '')) errors.push('The release version must be x.y.z')
  }

  for (const setId of setIds) {
    const entry = sets[setId]

    if (!entry || typeof entry !== 'object') {
      errors.push(`${setId}: no provenance recorded`)

      continue
    }

    const { errors: fileErrors, screenshots } = await inspectSet(root, setId)

    errors.push(...fileErrors)

    if (entry.platform !== screenshotSets[setId].platform) {
      errors.push(`${setId}: platform must be ${screenshotSets[setId].platform}`)
    }

    compareScreenshots(setId, entry.screenshots, screenshots, errors)

    const digest = imagesDigest(screenshots)

    if (entry.status === 'legacy-unverified') {
      if (entry.candidate !== null || entry.capture !== null || entry.review !== null) {
        errors.push(`${setId}: legacy sets must not claim candidate, capture or review data`)
      }

      if (!isPlainText(entry.note, 500))
        errors.push(`${setId}: legacy sets need a note explaining the unknown provenance`)

      if (release)
        errors.push(
          `${setId}: legacy screenshots have no capture provenance; capture and record them from the candidate`
        )
      else notes.push(`${setId}: legacy-unverified, not release evidence`)

      continue
    }

    if (entry.status !== 'verified') {
      errors.push(`${setId}: status must be verified or legacy-unverified`)

      continue
    }

    validateCandidate(setId, entry.candidate, errors)

    const capturedAt = validateCapture(setId, entry.capture, now, errors)

    validateReview(setId, entry.review, digest, capturedAt, now, errors)

    if (!release) {
      notes.push(
        `${setId}: verified from ${entry.candidate?.revision} (${entry.review ? `review ${entry.review.decision}` : 'not reviewed'})`
      )

      continue
    }

    const candidate = entry.candidate ?? {}

    if (candidate.revision !== release.revision)
      errors.push(`${setId}: captured from ${candidate.revision}, not candidate ${release.revision}`)

    if (candidate.version !== expectedVersion)
      errors.push(`${setId}: captured version ${candidate.version}, release is ${expectedVersion}`)

    if (candidate.build !== release.build)
      errors.push(`${setId}: captured build ${candidate.build}, release is ${release.build}`)

    if (candidate.binary?.sha256 !== release.binarySha256)
      errors.push(`${setId}: captured binary digest does not match the release binary`)

    if (entry.review?.decision !== 'approved')
      errors.push(`${setId}: an approved review of the current images is required`)
  }

  return { errors, notes }
}

const writeManifest = async (root, manifestPath, manifest) => {
  const path = resolvePath(root, manifestPath)
  const ordered = Object.fromEntries(
    Object.keys(screenshotSets)
      .filter(setId => manifest.sets[setId])
      .map(setId => [setId, manifest.sets[setId]])
  )

  let content = `${JSON.stringify({ schemaVersion: manifestSchemaVersion, sets: ordered }, null, 2)}\n`

  const inside = relative(repositoryRoot, path)

  if (!inside.startsWith('..') && !isAbsolute(inside)) {
    const { formatGenerated } = await import('./format-generated.mjs')

    content = formatGenerated(path, content)
  }

  await writeFile(path, content)
}

const loadOrCreate = async (root, manifestPath) =>
  (await readManifest(root, manifestPath)) ?? { schemaVersion: manifestSchemaVersion, sets: {} }

const requireCleanSet = async (root, setId) => {
  const { errors, screenshots } = await inspectSet(root, setId)

  if (errors.length > 0) throw new Error(errors.join('\n'))

  return screenshots
}

export const recordVerified = async ({
  manifestPath = defaultManifestPath,
  now = Date.now(),
  root = repositoryRoot,
  ...input
}) => {
  const { binary, binaryName, binarySha256, build, capturedAt, device, revision, runtime, setId, version } = input
  const screenshots = await requireCleanSet(root, setId)
  const candidate = {
    binary: binary
      ? { name: basename(binary), sha256: await sha256File(resolvePath(root, binary)) }
      : { name: binaryName, sha256: binarySha256 },
    build,
    revision,
    version
  }
  const capture = { capturedAt, device, runtime }
  const errors = []

  if (binary && (binaryName || binarySha256)) errors.push('Use either --binary or --binary-sha256 with --binary-name')

  validateCandidate(setId, candidate, errors)
  validateCapture(setId, capture, now, errors)

  if (errors.length > 0) throw new Error(errors.join('\n'))

  const manifest = await loadOrCreate(root, manifestPath)

  manifest.sets[setId] = {
    candidate,
    capture,
    platform: screenshotSets[setId].platform,
    review: null,
    screenshots,
    status: 'verified'
  }

  await writeManifest(root, manifestPath, manifest)

  return manifest.sets[setId]
}

export const recordLegacy = async ({ manifestPath = defaultManifestPath, note, root = repositoryRoot, setId }) => {
  if (!isPlainText(note, 500)) throw new Error('--note must explain why the provenance is unknown')

  const screenshots = await requireCleanSet(root, setId)
  const manifest = await loadOrCreate(root, manifestPath)

  if (manifest.sets[setId]?.status === 'verified') {
    throw new Error(`${setId} already has verified provenance; refusing to downgrade it to legacy`)
  }

  manifest.sets[setId] = {
    candidate: null,
    capture: null,
    note,
    platform: screenshotSets[setId].platform,
    review: null,
    screenshots,
    status: 'legacy-unverified'
  }

  await writeManifest(root, manifestPath, manifest)

  return manifest.sets[setId]
}

export const setDigest = async ({ root = repositoryRoot, setId }) => imagesDigest(await requireCleanSet(root, setId))

export const recordReview = async ({
  manifestPath = defaultManifestPath,
  now = Date.now(),
  root = repositoryRoot,
  ...input
}) => {
  const { decision, imagesSha256, reviewedAt, reviewer, setId } = input
  const manifest = await readManifest(root, manifestPath)
  const entry = manifest?.sets?.[setId]

  if (entry?.status !== 'verified') throw new Error(`${setId} must have verified provenance before review`)

  const screenshots = await requireCleanSet(root, setId)
  const errors = []

  compareScreenshots(setId, entry.screenshots, screenshots, errors)

  const digest = imagesDigest(screenshots)

  if (imagesSha256 !== digest) errors.push(`${setId}: --images-sha256 does not match the current images (${digest})`)

  const review = { decision, imagesSha256, reviewedAt, reviewer }

  validateReview(setId, review, digest, parseTimestamp(entry.capture?.capturedAt), now, errors)

  if (errors.length > 0) throw new Error(errors.join('\n'))

  entry.review = review

  await writeManifest(root, manifestPath, manifest)

  return review
}

const usage =
  'Usage: store-screenshot-provenance.mjs <verify|export|record|record-legacy|digest|review> [options]; see the file header.'

const requireOption = (values, name) => {
  if (values[name] === undefined || values[name] === '') throw new Error(`--${name} is required`)

  return values[name]
}

export const main = async argv => {
  const [command, ...args] = argv
  const string = { type: 'string' }
  const { values } = parseArgs({
    args,
    options: {
      binary: string,
      'binary-name': string,
      'binary-sha256': string,
      build: string,
      'captured-at': string,
      decision: string,
      device: string,
      'images-sha256': string,
      manifest: string,
      note: string,
      output: string,
      platform: string,
      release: { type: 'boolean' },
      revision: string,
      'reviewed-at': string,
      reviewer: string,
      root: string,
      runtime: string,
      set: string,
      version: string
    },
    strict: true
  })

  const root = values.root ? resolve(values.root) : repositoryRoot
  const manifestPath = values.manifest ?? defaultManifestPath
  const setId = () => {
    const id = requireOption(values, 'set')

    if (!Object.hasOwn(screenshotSets, id))
      throw new Error(`--set must be one of ${Object.keys(screenshotSets).join(', ')}`)

    return id
  }

  switch (command) {
    case 'export': {
      const platform = requireOption(values, 'platform')
      const binarySha256 = await sha256File(resolvePath(root, requireOption(values, 'binary')))
      const release = {
        platform,
        binarySha256,
        build: requireOption(values, 'build'),
        revision: requireOption(values, 'revision')
      }
      const output = resolvePath(root, requireOption(values, 'output'))
      const original = await readFile(resolvePath(root, manifestPath))
      const { errors } = await verifyManifest({ root, manifestPath, release })
      if (errors.length) throw new Error(errors.join('\n'))
      const manifest = await readFile(resolvePath(root, manifestPath))
      if (!manifest.equals(original)) throw new Error('Listing changed during verification')
      const { sets } = JSON.parse(manifest.toString('utf8'))
      const files = new Map()
      for (const id of platformSets[platform]) {
        for (const image of sets[id].screenshots) {
          const bytes = await readFile(resolve(root, screenshotSets[id].directory, image.file))
          if (sha256(bytes) !== image.sha256) throw new Error(`Listing image changed: ${image.file}`)
          files.set(image.file, bytes)
        }
      }
      await mkdir(output)
      for (const [name, bytes] of files) await writeFile(resolve(output, name), bytes, { flag: 'wx' })
      await writeFile(resolve(output, 'screenshot-provenance.json'), manifest, { flag: 'wx' })
      process.stdout.write(`Prepared ${files.size} reviewed ${platform} screenshots in ${output}\n`)
      return
    }
    case 'verify': {
      const release = values.release
        ? {
            binarySha256: requireOption(values, 'binary-sha256'),
            build: requireOption(values, 'build'),
            platform: requireOption(values, 'platform'),
            revision: requireOption(values, 'revision'),
            version: values.version
          }
        : undefined
      const { errors, notes } = await verifyManifest({ manifestPath, release, root })

      for (const note of notes) process.stdout.write(`${note}\n`)

      if (errors.length > 0) throw new Error(errors.join('\n'))

      process.stdout.write(
        release
          ? `store screenshots: ${release.platform} release evidence verified\n`
          : 'store screenshots: provenance manifest matches the files\n'
      )

      return
    }

    case 'record': {
      const entry = await recordVerified({
        binary: values.binary,
        binaryName: values['binary-name'],
        binarySha256: values['binary-sha256'],
        build: requireOption(values, 'build'),
        capturedAt: requireOption(values, 'captured-at'),
        device: requireOption(values, 'device'),
        manifestPath,
        revision: requireOption(values, 'revision'),
        root,
        runtime: requireOption(values, 'runtime'),
        setId: setId(),
        version: requireOption(values, 'version')
      })

      process.stdout.write(
        `${values.set}: recorded ${entry.screenshots.length} screenshots; digest ${imagesDigest(entry.screenshots)}\n`
      )

      return
    }

    case 'record-legacy': {
      const entry = await recordLegacy({ manifestPath, note: requireOption(values, 'note'), root, setId: setId() })

      process.stdout.write(`${values.set}: recorded ${entry.screenshots.length} legacy-unverified screenshots\n`)

      return
    }

    case 'digest':
      process.stdout.write(`${await setDigest({ root, setId: setId() })}\n`)

      return

    case 'review': {
      const review = await recordReview({
        decision: requireOption(values, 'decision'),
        imagesSha256: requireOption(values, 'images-sha256'),
        manifestPath,
        reviewedAt: requireOption(values, 'reviewed-at'),
        reviewer: requireOption(values, 'reviewer'),
        root,
        setId: setId()
      })

      process.stdout.write(`${values.set}: review ${review.decision} for ${review.imagesSha256}\n`)

      return
    }

    default:
      throw new Error(usage)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}
