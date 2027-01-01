import { createHash } from 'node:crypto'
import { access, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

import sharp from 'sharp'

import { getNativeComponentsForPlatform } from '../src/data/native-components.ts'

const docsRoot = resolve(import.meta.dirname, '..')
const repositoryRoot = resolve(docsRoot, '../..')
const publicRoot = join(docsRoot, 'public', 'native-components')
const manifestPath = join(docsRoot, 'src', 'data', 'native-component-captures.json')
const checkOnly = process.argv.includes('--check')
const compareOnly = process.argv.includes('--compare')
const compareDark = process.argv.includes('--compare-dark')
const captureDirectory = process.env.LUMEN_COMPARE_DIRECTORY
if (
  (compareDark || captureDirectory) &&
  (!compareOnly || (!process.argv.includes('--source=default') && captureDirectory))
) {
  throw new Error('Dark verification requires --compare. A custom capture directory also requires --source=default.')
}
// A retrying caller names a fresh file here. It receives the slugs whose pixels moved beyond the
// tolerance, and only when every other check passed; scripts/native-capture-retry.sh reads it.
const failuresPath = process.env.LUMEN_CAPTURE_FAILURES || undefined
if (
  failuresPath &&
  (!compareOnly ||
    !process.argv.some(argument => argument.startsWith('--platform=')) ||
    !process.argv.some(argument => argument.startsWith('--tolerance=')))
) {
  throw new Error('LUMEN_CAPTURE_FAILURES requires --compare, --platform, and --tolerance.')
}
const chartsOnly = process.argv.includes('--charts')
const darkOnly = process.argv.includes('--dark-only')
const metadataOnly = process.argv.includes('--metadata-only')
const platformArgument = process.argv.find(argument => argument.startsWith('--platform='))
const sourceArgument = process.argv.find(argument => argument.startsWith('--source='))
const toleranceArgument = process.argv.find(argument => argument.startsWith('--tolerance='))
const componentArgument = process.argv.find(argument => argument.startsWith('--components='))
const selectedComponents = componentArgument
  ? new Set(componentArgument.slice('--components='.length).split(',').filter(Boolean))
  : undefined
const selectedPlatform = platformArgument?.slice('--platform='.length)
const selectedSource = sourceArgument?.slice('--source='.length)
const visualTolerance = toleranceArgument ? Number(toleranceArgument.slice('--tolerance='.length)) : undefined
const knownPlatforms = ['react-native', 'apple', 'android']

if (
  metadataOnly &&
  (!selectedPlatform ||
    !selectedComponents ||
    checkOnly ||
    compareOnly ||
    chartsOnly ||
    sourceArgument ||
    toleranceArgument)
) {
  throw new Error(
    '--metadata-only requires --components and --platform, and cannot be combined with check, compare, charts, source, or tolerance modes.'
  )
}

// Playground-only previews have no documentation page, but each platform gallery that captures them
// still needs a committed reference. Names and slugs come from the generated capture catalog.
const previewCaptureCatalogs = {
  apple: join(repositoryRoot, 'apps/playground-apple/scripts/component-capture-catalog.generated.txt')
}
const playgroundCatalog = JSON.parse(
  await readFile(join(repositoryRoot, 'registry/native-playground-catalog.json'), 'utf8')
)
if (playgroundCatalog.schemaVersion !== 1 || !Array.isArray(playgroundCatalog.categories)) {
  throw new Error('Unsupported native playground catalog.')
}
const previewIds = playgroundCatalog.categories.flatMap(category => category.previewIds ?? [])
const previewComponents = Object.fromEntries(
  await Promise.all(
    knownPlatforms.map(async platform => {
      const catalogPath = previewCaptureCatalogs[platform]
      if (!catalogPath) return [platform, []]
      const captured = new Map(
        (await readFile(catalogPath, 'utf8'))
          .split(/\r?\n/u)
          .filter(Boolean)
          .map(name => [name.toLowerCase().replaceAll(' ', '-'), name])
      )
      const documented = new Set(getNativeComponentsForPlatform(platform).map(component => component.slug))
      const previews = previewIds.filter(slug => !documented.has(slug))
      const uncaptured = previews.filter(slug => !captured.has(slug))
      if (uncaptured.length > 0) {
        throw new Error(`The ${platform} capture catalog is missing playground previews: ${uncaptured.join(', ')}`)
      }
      return [platform, previews.map(slug => ({ name: captured.get(slug), slug }))]
    })
  )
)
const previewKeys = new Set(
  knownPlatforms.flatMap(platform => previewComponents[platform].map(component => `${platform}:${component.slug}`))
)

const getComponentsWithCapturesForPlatform = platform => [
  ...getNativeComponentsForPlatform(platform),
  ...previewComponents[platform]
]

const chartSlugs = new Set([
  'sparkline',
  'line-chart',
  'bar-chart',
  'pie-chart',
  'scatter-chart',
  'waterfall-chart',
  'calendar-heatmap',
  'funnel-chart',
  'box-plot',
  'bullet-chart',
  'lollipop-chart',
  'dumbbell-chart',
  'histogram',
  'heatmap',
  'range-chart',
  'combo-chart'
])

if (selectedComponents && (selectedComponents.size === 0 || chartsOnly || checkOnly)) {
  throw new Error('--components requires non-empty slugs and cannot be combined with --charts or --check.')
}

if (selectedComponents) {
  const available = new Set(
    knownPlatforms.flatMap(platform => getComponentsWithCapturesForPlatform(platform).map(component => component.slug))
  )

  for (const slug of selectedComponents) {
    if (!available.has(slug)) throw new Error(`Unknown native component slug: ${slug}`)
  }
}

if (checkOnly && compareOnly) throw new Error('Choose either --check or --compare.')

if (darkOnly && (!selectedComponents || !selectedPlatform || checkOnly || compareOnly || chartsOnly)) {
  throw new Error(
    '--dark-only requires --components and --platform, and cannot be combined with check or compare modes.'
  )
}

if (checkOnly && chartsOnly) throw new Error('--charts is available only when syncing or comparing.')

if (selectedPlatform && !knownPlatforms.includes(selectedPlatform)) {
  throw new Error(`Unsupported native capture platform: ${selectedPlatform}`)
}

if (selectedSource && !['default', 'special'].includes(selectedSource)) {
  throw new Error(`Unsupported native capture source: ${selectedSource}`)
}

if (
  visualTolerance !== undefined &&
  (!Number.isFinite(visualTolerance) || visualTolerance < 0 || visualTolerance > 1)
) {
  throw new Error('--tolerance must be a number from 0 through 1.')
}

if (!compareOnly && (selectedSource || (selectedPlatform && !selectedComponents))) {
  throw new Error('--platform requires --components or --compare; --source requires --compare.')
}

if (!compareOnly && visualTolerance !== undefined) {
  throw new Error('--tolerance is available only with --compare.')
}

const platformSources = {
  android: {
    default: join(repositoryRoot, 'apps/playground-android/build/screenshots/phone'),
    device: 'Android phone emulator',
    mappings: {
      'wearable-action': ['wear', 'action-button.png', 'Wear OS emulator'],
      'wearable-action-row': ['wear', 'action-row.png', 'Wear OS emulator'],
      'wearable-toggle': ['wear', 'toggle.png', 'Wear OS emulator'],
      'wearable-value-stepper': ['wear', 'value-stepper.png', 'Wear OS emulator'],
      'wearable-list-row': ['wear', 'list-row.png', 'Wear OS emulator'],
      'wearable-metric': ['wear', 'metric.png', 'Wear OS emulator'],
      'wearable-progress': ['wear', 'progress-ring.png', 'Wear OS emulator'],
      'wearable-status': ['wear', 'status.png', 'Wear OS emulator']
    },
    variants: {
      wear: join(repositoryRoot, 'apps/playground-android/build/screenshots/wear')
    }
  },
  apple: {
    default: join(repositoryRoot, 'apps/playground-apple/Screenshots'),
    device: 'iPhone simulator',
    mappings: {
      'widget-text': ['widgetHost', 'widget-text.png', 'iPhone simulator (WidgetKit Home Screen)'],
      'widget-icon': ['widgetHost', 'widget-icon.png', 'iPhone simulator (WidgetKit Home Screen)'],
      'widget-badge': ['widgetHost', 'widget-badge.png', 'iPhone simulator (WidgetKit Home Screen)'],
      'widget-compact-stat': ['widgetHost', 'widget-compact-stat.png', 'iPhone simulator (WidgetKit Home Screen)'],
      'widget-progress': ['widgetHost', 'widget-progress.png', 'iPhone simulator (WidgetKit Home Screen)'],
      'shortcut-recorder': ['macos', 'shortcut-recorder.png', 'macOS'],
      'symbol-picker': ['macos', 'symbol-picker.png', 'macOS'],
      'wearable-action': ['watchos', 'wearable-action.png', 'watchOS simulator'],
      'wearable-action-row': ['watchos', 'wearable-action-row.png', 'watchOS simulator'],
      'wearable-toggle': ['watchos', 'wearable-toggle.png', 'watchOS simulator'],
      'wearable-value-stepper': ['watchos', 'wearable-value-stepper.png', 'watchOS simulator'],
      'wearable-list-row': ['watchos', 'wearable-list-row.png', 'watchOS simulator'],
      'wearable-metric': ['watchos', 'wearable-metric.png', 'watchOS simulator'],
      'wearable-progress': ['watchos', 'wearable-progress.png', 'watchOS simulator'],
      'wearable-status': ['watchos', 'wearable-status.png', 'watchOS simulator']
    },
    variants: {
      widgetHost: join(repositoryRoot, 'apps/playground-apple/Screenshots/widget-host'),
      macos: join(repositoryRoot, 'apps/playground-apple/Screenshots/macOS'),
      watchos: join(repositoryRoot, 'apps/playground-apple/Screenshots/watchOS')
    }
  },
  'react-native': {
    default: join(repositoryRoot, 'test-results/react-native-components'),
    device: 'Expo web renderer',
    mappings: {},
    variants: {}
  }
}

const exists = async path => {
  try {
    await access(path)

    return true
  } catch {
    return false
  }
}

const sourceFor = (platform, slug) => {
  const configuration = platformSources[platform]
  const mapping = configuration.mappings[slug]

  if (!mapping) {
    return {
      device: configuration.device,
      path: join(captureDirectory ?? configuration.default, `${slug}.png`)
    }
  }

  const [variant, filename, device] = mapping

  return { device, path: join(configuration.variants[variant], filename) }
}

// Only publication sync may reuse an encoding. Comparisons always process the fresh PNG.
const cachePath = join(repositoryRoot, '.cache/native-component-encodings.json')
const syncing = !checkOnly && !compareOnly && !metadataOnly
const encodingCache = new Map()
if (syncing && (await exists(cachePath))) {
  try {
    for (const [key, value] of JSON.parse(await readFile(cachePath, 'utf8'))) encodingCache.set(key, value)
  } catch {
    encodingCache.clear()
  }
}
const recipe = syncing
  ? createHash('sha256')
      .update(await readFile(import.meta.filename))
      .update(JSON.stringify(sharp.versions))
      .digest('hex')
  : ''
const readCapture = async sourcePath => {
  const bytes = await readFile(sourcePath)
  const image = sharp(bytes)
  const metadata = await image.metadata()
  if (!metadata.width || !metadata.height) throw new Error(`Missing capture dimensions: ${sourcePath}`)
  const width = Math.min(metadata.width, 900)
  const height = Math.round(metadata.height * (width / metadata.width))
  return { bytes, image, width, height }
}

const encode = async ({ bytes, image, width, height }, outputPath) => {
  const key = relative(publicRoot, outputPath)
  const source = createHash('sha256').update(recipe).update(bytes).digest('hex')
  const cached = encodingCache.get(key)
  if (syncing && cached?.source === source && (await exists(outputPath))) {
    const digest = createHash('sha256')
      .update(await readFile(outputPath))
      .digest('hex')
    if (digest === cached.digest) return { width, height, digest }
  }
  const rendered = await image.resize({ width, withoutEnlargement: true }).webp({ effort: 5, quality: 82 }).toBuffer()
  const digest = createHash('sha256').update(rendered).digest('hex')
  if (syncing) {
    await mkdir(dirname(outputPath), { recursive: true })
    await writeFile(outputPath, rendered)
    encodingCache.set(key, { source, digest })
  }
  return { width, height, digest }
}

const renderDarkCapture = async (platform, slug, sourcePath) => {
  const darkSource = join(dirname(sourcePath), 'dark', `${slug}.png`)
  if (!(await exists(darkSource))) return

  const outputPath = join(publicRoot, platform, `${slug}-dark.webp`)
  const { width, height, digest } = await encode(await readCapture(darkSource), outputPath)
  return { src: `/native-components/${platform}/${slug}-dark.webp`, sha256: digest, width, height }
}

const isDefaultSource = (platform, slug) => !platformSources[platform].mappings[slug]
let comparedCaptures = new Map()
// Pixel differences beyond the tolerance. Every other comparison failure stops at once.
const mismatches = []

const normalizedVisualDifference = async (source, baseline) => {
  const normalize = bytes =>
    sharp(bytes).resize(360, 800, { background: '#ffffff', fit: 'contain' }).ensureAlpha().raw().toBuffer()

  const [left, right] = await Promise.all([normalize(source), normalize(baseline)])
  let difference = 0
  let peak = 0
  // Accumulate one 40 x 40 RGBA tile at a time, without dividing for each channel.
  for (let top = 0; top < 800; top += 40) {
    for (let x = 0; x < 360; x += 40) {
      let tile = 0
      for (let y = top; y < top + 40; y++) {
        const start = (y * 360 + x) * 4
        for (let index = start; index < start + 40 * 4; index++) {
          tile += Math.abs(left[index] - right[index])
        }
      }
      difference += tile
      peak = Math.max(peak, tile)
    }
  }

  // Only a mismatch needs a diagnostic image.
  const delta = () =>
    left.map((value, index) => (index % 4 === 3 ? 255 : Math.min(255, Math.abs(value - right[index]) * 4)))
  return { difference: difference / (left.length * 255), peak: peak / (40 * 40 * 4 * 255), delta }
}

const compareCapture = async ({ capture, platform, slug, sourcePath, outputPath }) => {
  const { width, height: renderedHeight } = capture
  const entry = comparedCaptures.get(`${platform}:${slug}`)
  const expected = compareDark ? entry?.dark : entry

  if (!expected) throw new Error(`Missing committed native capture: ${platform}:${slug}`)

  const committedPath = join(docsRoot, 'public', expected.src)
  const baseline = await readFile(committedPath)
  if (createHash('sha256').update(baseline).digest('hex') !== expected.sha256)
    throw new Error(`Stale baseline digest: ${expected.src}`)
  const exactMatch = async () =>
    expected.width === width &&
    expected.height === renderedHeight &&
    expected.sha256 === (await encode(capture, outputPath)).digest

  if (visualTolerance === undefined) {
    if (await exactMatch()) return
    throw new Error(`Native capture changed: ${platform}:${slug}`)
  }

  const { difference, peak, delta } = await normalizedVisualDifference(capture.bytes, baseline)
  const aspect = (width * expected.height) / (renderedHeight * expected.width)
  const review = peak > 0.2 || Math.abs(aspect - 1) > 0.01
  const mismatch = difference > visualTolerance || !Number.isFinite(aspect)
  // Encoding a full WebP cannot change a clean pixel verdict. Preserve the exact-match
  // exemption before reporting differences introduced by lossy encoding or resizing.
  if (!review && !mismatch) return
  if (await exactMatch()) return
  if (review)
    process.stdout.write(
      `Review ${expected.src} (peak tile ${peak.toFixed(4)}, aspect ratio factor ${aspect.toFixed(4)})\n`
    )
  if (mismatch) {
    const directory = join(dirname(sourcePath), 'differences')
    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, `${slug}-expected.webp`), baseline)
    await sharp(delta(), { raw: { width: 360, height: 800, channels: 4 } })
      .png()
      .toFile(join(directory, `${slug}-diff.png`))
    mismatches.push({
      slug,
      message:
        `Native capture changed beyond tolerance: ${platform}:${slug} ` +
        `(difference ${difference.toFixed(4)}, tolerance ${visualTolerance})`
    })
  }
}

let checkedCount = 0
let refreshedMetadataCount = 0

if (checkOnly) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

  const expectedKeys = new Set(
    ['react-native', 'apple', 'android'].flatMap(platform =>
      getComponentsWithCapturesForPlatform(platform).map(component => `${platform}:${component.slug}`)
    )
  )

  const actualKeys = manifest.captures.map(capture => `${capture.platform}:${capture.slug}`)

  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.captures)) {
    throw new Error('Unsupported native component capture manifest.')
  }

  if (new Set(actualKeys).size !== actualKeys.length) {
    throw new Error('The native component capture manifest contains duplicate entries.')
  }

  if (actualKeys.length !== expectedKeys.size || actualKeys.some(key => !expectedKeys.has(key))) {
    throw new Error('The native component capture manifest does not match the documented catalog.')
  }

  const chartCaptureDigests = new Map()

  for (const capture of manifest.captures) {
    const outputPath = join(docsRoot, 'public', capture.src)
    const contents = await readFile(outputPath)
    const digest = createHash('sha256').update(contents).digest('hex')
    const metadata = await sharp(contents).metadata()

    if (digest !== capture.sha256) {
      throw new Error(`Native capture digest is stale: ${relative(repositoryRoot, outputPath)}`)
    }

    if (metadata.width !== capture.width || metadata.height !== capture.height) {
      throw new Error(`Native capture dimensions are stale: ${relative(repositoryRoot, outputPath)}`)
    }

    if (capture.dark) {
      const darkPath = join(docsRoot, 'public', capture.dark.src)
      const darkContents = await readFile(darkPath)
      const darkMetadata = await sharp(darkContents).metadata()
      if (
        createHash('sha256').update(darkContents).digest('hex') !== capture.dark.sha256 ||
        darkMetadata.width !== capture.dark.width ||
        darkMetadata.height !== capture.dark.height
      ) {
        throw new Error(`Native dark capture metadata is stale: ${relative(repositoryRoot, darkPath)}`)
      }
    }

    if (chartSlugs.has(capture.slug) || previewKeys.has(`${capture.platform}:${capture.slug}`)) {
      const digestKey = `${capture.platform}:${digest}`
      const duplicateSlug = chartCaptureDigests.get(digestKey)

      if (duplicateSlug) {
        throw new Error(
          `Native chart captures must be visually distinct: ${capture.platform}:${duplicateSlug} ` +
            `and ${capture.platform}:${capture.slug}`
        )
      }

      chartCaptureDigests.set(digestKey, capture.slug)
    }
  }

  const publicPlatforms = await readdir(publicRoot, { withFileTypes: true })
  const expectedPaths = new Set(
    manifest.captures.flatMap(capture =>
      [capture.src, ...(capture.dark ? [capture.dark.src] : [])].map(src => join(docsRoot, 'public', src))
    )
  )

  for (const platformDirectory of publicPlatforms.filter(entry => entry.isDirectory())) {
    const directory = join(publicRoot, platformDirectory.name)

    for (const filename of await readdir(directory)) {
      const path = join(directory, filename)

      if (!expectedPaths.has(path) && (await stat(path)).isFile()) {
        throw new Error(`Unexpected native capture: ${relative(repositoryRoot, path)}`)
      }
    }
  }

  checkedCount = manifest.captures.length
}

const existingManifest =
  !checkOnly && !compareOnly && (chartsOnly || selectedComponents || (await exists(manifestPath)))
    ? JSON.parse(await readFile(manifestPath, 'utf8'))
    : undefined
const existingCaptures = new Map(
  existingManifest?.captures.map(capture => [`${capture.platform}:${capture.slug}`, capture]) ?? []
)

const captureEntries =
  chartsOnly || selectedComponents
    ? (existingManifest?.captures.filter(capture =>
        selectedComponents
          ? !selectedComponents.has(capture.slug) || (selectedPlatform && capture.platform !== selectedPlatform)
          : !chartSlugs.has(capture.slug)
      ) ?? [])
    : []

const missing = []
const comparedManifest = compareOnly ? JSON.parse(await readFile(manifestPath, 'utf8')) : undefined

comparedCaptures = new Map(
  comparedManifest?.captures.map(capture => [`${capture.platform}:${capture.slug}`, capture]) ?? []
)

let comparedCount = 0

if (!checkOnly)
  for (const platform of knownPlatforms) {
    if (selectedPlatform && platform !== selectedPlatform) continue

    for (const component of getComponentsWithCapturesForPlatform(platform)) {
      if (chartsOnly && !chartSlugs.has(component.slug)) continue

      if (selectedComponents && !selectedComponents.has(component.slug)) continue

      if (selectedSource === 'default' && !isDefaultSource(platform, component.slug)) continue

      if (selectedSource === 'special' && isDefaultSource(platform, component.slug)) continue
      const source = sourceFor(platform, component.slug)
      if (compareDark) {
        if (selectedSource === 'special' && !comparedCaptures.get(`${platform}:${component.slug}`)?.dark) continue
        source.path = join(dirname(source.path), 'dark', `${component.slug}.png`)
      }
      const outputPath = join(publicRoot, platform, `${component.slug}.webp`)

      if (metadataOnly) {
        const previous = existingCaptures.get(`${platform}:${component.slug}`)
        if (!previous) throw new Error(`Missing light gallery capture: ${platform}:${component.slug}`)
        const selected = darkOnly ? previous.dark : previous
        if (!selected) throw new Error(`Missing dark gallery capture: ${platform}:${component.slug}`)
        const contents = await readFile(join(docsRoot, 'public', selected.src))
        const metadata = await sharp(contents).metadata()
        if (!metadata.width || !metadata.height) {
          throw new Error(`Missing capture dimensions: ${selected.src}`)
        }
        const refreshed = {
          ...selected,
          sha256: createHash('sha256').update(contents).digest('hex'),
          width: metadata.width,
          height: metadata.height
        }
        captureEntries.push(darkOnly ? { ...previous, dark: refreshed } : refreshed)
        refreshedMetadataCount += 1
        continue
      }

      if (darkOnly) {
        const previous = existingCaptures.get(`${platform}:${component.slug}`)
        if (!previous) throw new Error(`Missing light gallery capture: ${platform}:${component.slug}`)
        const dark = await renderDarkCapture(platform, component.slug, source.path)
        if (!dark) {
          missing.push(relative(repositoryRoot, join(dirname(source.path), 'dark', `${component.slug}.png`)))
          continue
        }
        captureEntries.push({ ...previous, dark })
        continue
      }

      if (!(await exists(source.path))) {
        missing.push(relative(repositoryRoot, source.path))

        continue
      }

      const capture = await readCapture(source.path)
      if (compareOnly) {
        await compareCapture({ capture, platform, slug: component.slug, sourcePath: source.path, outputPath })
        comparedCount += 1
        continue
      }

      const { width, height: renderedHeight, digest } = await encode(capture, outputPath)
      // Source PNGs are ignored; a fresh worktree can refresh light captures without having
      // the original dark inputs. Keep the committed companion until a new dark capture exists.
      const dark =
        (await renderDarkCapture(platform, component.slug, source.path)) ??
        existingCaptures.get(`${platform}:${component.slug}`)?.dark

      captureEntries.push({
        alt: `${component.name} rendered in the ${source.device} Lumen playground`,
        device: source.device,
        ...(dark ? { dark } : {}),
        height: renderedHeight,
        platform,
        sha256: digest,
        slug: component.slug,
        src: `/native-components/${platform}/${component.slug}.webp`,
        width
      })
    }
  }

if (!checkOnly && missing.length > 0) {
  throw new Error(`Native component capture coverage is incomplete:\n${missing.map(path => `- ${path}`).join('\n')}`)
}

captureEntries.sort((left, right) => left.platform.localeCompare(right.platform) || left.slug.localeCompare(right.slug))

const manifest = `${JSON.stringify({ schemaVersion: 1, captures: captureEntries }, undefined, 2)}\n`

if (!checkOnly && !compareOnly) {
  await mkdir(dirname(manifestPath), { recursive: true })

  if (!(await exists(manifestPath)) || (await readFile(manifestPath, 'utf8')) !== manifest)
    await writeFile(manifestPath, manifest)
  if (syncing) {
    await mkdir(dirname(cachePath), { recursive: true })
    await writeFile(cachePath, JSON.stringify([...encodingCache]))
  }

  if (!metadataOnly)
    for (const platform of ['react-native', 'apple', 'android']) {
      const directory = join(publicRoot, platform)

      const expected = new Set(
        captureEntries
          .filter(capture => capture.platform === platform)
          .flatMap(capture => [`${capture.slug}.webp`, ...(capture.dark ? [`${capture.slug}-dark.webp`] : [])])
      )

      if (!(await exists(directory))) continue

      for (const filename of await readdir(directory)) {
        if (!expected.has(filename)) await rm(join(directory, filename))
      }
    }
}

let action = 'Synced'
let finalCount = captureEntries.length

if (checkOnly) {
  action = 'Checked'

  finalCount = checkedCount
} else if (compareOnly) {
  action = 'Compared'

  if (!comparedCount) throw new Error('No captures were compared.')
  if (selectedPlatform && selectedComponents && comparedCount !== selectedComponents.size)
    throw new Error('Not every selected component was compared.')
  if (mismatches.length > 0) {
    const slugs = mismatches.map(mismatch => mismatch.slug)
    if (slugs.some(slug => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) || new Set(slugs).size !== slugs.length) {
      throw new Error('Native capture mismatches have invalid or duplicate slugs.')
    }
    // `wx` refuses an existing file, so a caller never reads a list from an earlier run.
    if (failuresPath) await writeFile(failuresPath, `${slugs.join('\n')}\n`, { flag: 'wx' })
    throw new Error(mismatches.map(mismatch => mismatch.message).join('\n'))
  }
  finalCount = comparedCount
} else if (metadataOnly) {
  action = 'Refreshed metadata for'
  finalCount = refreshedMetadataCount
}

process.stdout.write(`${action} ${finalCount} native component captures.\n`)
