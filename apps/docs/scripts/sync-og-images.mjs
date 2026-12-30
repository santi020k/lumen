import { copyFile, lstat, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { getRouteManifestImage } from '@santi020k/og'

import { versionSocialImageUrls } from './social-image-urls.mjs'

const defaultConcurrency = 16

/** Run `task` for every item with at most `limit` tasks in flight, preserving result order. */
export const mapWithConcurrency = async (items, limit, task) => {
  const list = [...items]
  const results = Array.from({ length: list.length })
  const workers = Math.max(1, Math.min(Math.floor(limit) || 1, list.length))
  let next = 0

  const work = async () => {
    while (next < list.length) {
      const index = next
      next += 1

      results[index] = await task(list[index], index)
    }
  }

  await Promise.all(Array.from({ length: workers }, work))

  return results
}

const entryType = entry => {
  if (entry.isDirectory()) return 'directory'

  return entry.isFile() ? 'file' : 'other'
}

/** List every entry below `directory` as relative path → type; a missing directory is empty. */
const listTree = async directory => {
  const entries = new Map()
  const pending = ['']

  while (pending.length > 0) {
    const relative = pending.pop()
    let children

    try {
      children = await readdir(path.join(directory, relative), { withFileTypes: true })
    } catch (error) {
      if (relative === '' && error?.code === 'ENOENT') return entries

      throw error
    }

    for (const child of children) {
      const childPath = relative ? path.join(relative, child.name) : child.name
      const type = entryType(child)

      entries.set(childPath, type)

      if (type === 'directory') pending.push(childPath)
    }
  }

  return entries
}

const sameFileContents = async (sourcePath, destinationPath) => {
  const [sourceStats, destinationStats] = await Promise.all([lstat(sourcePath), lstat(destinationPath)])

  if (sourceStats.size !== destinationStats.size) return false

  const [sourceBytes, destinationBytes] = await Promise.all([readFile(sourcePath), readFile(destinationPath)])

  return sourceBytes.equals(destinationBytes)
}

const isWithin = (ancestor, candidate) => candidate.startsWith(`${ancestor}${path.sep}`)

/**
 * Make `destination` an exact copy of `source`, touching only what differs: stale entries are
 * removed, changed or new files are copied, and identical files are left in place.
 */
export const syncDirectory = async (source, destination, { concurrency = defaultConcurrency } = {}) => {
  const sourceRoot = path.resolve(source)
  const destinationRoot = path.resolve(destination)

  if (sourceRoot === destinationRoot || isWithin(sourceRoot, destinationRoot) || isWithin(destinationRoot, sourceRoot))
    throw new Error('The social image source and destination must not overlap.')

  const sourceStats = await lstat(sourceRoot)

  if (!sourceStats.isDirectory()) throw new Error(`Missing social image directory ${sourceRoot}`)

  const destinationStats = await lstat(destinationRoot).catch(error => {
    if (error?.code === 'ENOENT') return null

    throw error
  })

  if (destinationStats && !destinationStats.isDirectory()) await rm(destinationRoot, { force: true, recursive: true })

  const [sourceTree, destinationTree] = await Promise.all([
    listTree(sourceRoot),
    destinationStats?.isDirectory() ? listTree(destinationRoot) : new Map()
  ])

  // Generated cards must be regular files. Never copy a symlink target into public output.
  for (const [relative, type] of sourceTree) {
    if (type === 'other') throw new Error(`Unexpected social image entry: ${relative}`)
  }

  // Removing a stale directory already removes its descendants. Only visit children
  // whose parent remains a directory in the source.
  const removals = [...destinationTree].filter(([relative, type]) => {
    const parent = path.dirname(relative)
    return (parent === '.' || sourceTree.get(parent) === 'directory') && sourceTree.get(relative) !== type
  })
  await mapWithConcurrency(removals, concurrency, ([relative]) =>
    rm(path.join(destinationRoot, relative), { force: true, recursive: true })
  )

  await mkdir(destinationRoot, { recursive: true })

  const directories = [...sourceTree].filter(([, type]) => type === 'directory').map(([relative]) => relative)

  await mapWithConcurrency(directories, concurrency, relative =>
    mkdir(path.join(destinationRoot, relative), { recursive: true })
  )

  const files = [...sourceTree].filter(([, type]) => type === 'file')
  let copied = 0
  let unchanged = 0

  await mapWithConcurrency(files, concurrency, async ([relative]) => {
    const sourcePath = path.join(sourceRoot, relative)
    const destinationPath = path.join(destinationRoot, relative)

    if (destinationTree.get(relative) === 'file' && (await sameFileContents(sourcePath, destinationPath))) {
      unchanged += 1

      return
    }

    await copyFile(sourcePath, destinationPath)

    copied += 1
  })

  return { copied, removed: removals.length, unchanged }
}

/** Write `contents` only when they differ from the file on disk. Returns whether it wrote. */
export const writeFileIfChanged = async (filePath, contents, current) => {
  const existing = current ?? (await readFile(filePath, 'utf8'))

  if (existing === contents) return false

  await writeFile(filePath, contents)

  return true
}

/**
 * Apply every content-versioned image URL in the route manifest to the built HTML, rewriting a
 * page only when its markup changes. Every route is validated before any page is written.
 */
export const syncRouteSocialImages = async ({
  concurrency = defaultConcurrency,
  manifest,
  outputDirectory,
  siteUrl
}) => {
  const pages = new Map()

  for (const route of Object.values(manifest.routes)) {
    const image = getRouteManifestImage(manifest, route.pathname, { format: 'webp' })

    if (!image?.url) throw new Error(`Missing generated social image for ${route.pathname}`)

    const pathname = route.pathname.replace(/^\/+|\/+$/gu, '')
    const htmlPath = path.resolve(outputDirectory, pathname, 'index.html')
    if (!isWithin(path.resolve(outputDirectory), htmlPath)) throw new Error('Social image route escapes output')
    const imageUrl = new URL(image.url, siteUrl).href

    pages.set(htmlPath, [...(pages.get(htmlPath) ?? []), imageUrl])
  }

  const writes = await mapWithConcurrency(pages, concurrency, async ([htmlPath, imageUrls]) => {
    const html = await readFile(htmlPath, 'utf8')
    const versioned = imageUrls.reduce((markup, imageUrl) => versionSocialImageUrls(markup, imageUrl), html)

    return writeFileIfChanged(htmlPath, versioned, html)
  })

  const updated = writes.filter(Boolean).length

  return { unchanged: writes.length - updated, updated }
}

const main = async () => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const outputDirectory = path.resolve(root, process.env.LUMEN_DOCS_OUT_DIR ?? 'dist')
  const destination = path.join(outputDirectory, 'og')
  const source = path.join(root, 'public/og')

  if (destination === source) throw new Error('The docs output directory must differ from public assets.')

  // Astro has already copied public assets. Bring that copy up to date with the freshly generated
  // cards, copying only changed files and removing cards that no longer exist.
  const files = await syncDirectory(source, destination)

  // Image generation discovers final HTML routes. Apply each generated content-versioned URL
  // after generation so a changed title, asset or renderer invalidates social-client caches.
  const manifest = JSON.parse(await readFile(path.join(source, 'manifest.json'), 'utf8'))

  const pages = await syncRouteSocialImages({
    manifest,
    outputDirectory,
    siteUrl: process.env.PUBLIC_SITE_URL ?? 'https://lumen.santi020k.com'
  })

  process.stdout.write(
    `Social images: ${files.copied} copied, ${files.removed} removed, ${files.unchanged} unchanged; ` +
      `${pages.updated} pages updated, ${pages.unchanged} unchanged.\n`
  )
}

if (import.meta.main === undefined)
  throw new Error('Social image synchronization requires a supported Node.js version.')
if (import.meta.main) await main()
