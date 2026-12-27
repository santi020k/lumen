// Post-deploy checks for the public Dots site: page availability, internal links and social images.
// Read-only and bounded: it plans every request from the local build first, refuses to start when the
// plan exceeds the request budget, and only sends GET requests to the site origin and, optionally, the
// Cloudflare Pages project domain. External links are never requested.
import { readdir, readFile } from 'node:fs/promises'
import { join, sep } from 'node:path'

import { JSDOM } from 'jsdom'

import { socialImageType } from '../src/lib/social.ts'

/** Path that must not exist, so a catch-all fallback cannot hide broken links. */
export const missingProbePath = '/__lumen-dots-deploy-check-missing'

/** @type {Readonly<Record<string, readonly string[]>>} */
const linkAttributes = {
  a: ['href'],
  audio: ['src'],
  iframe: ['src'],
  img: ['src', 'srcset'],
  link: ['href'],
  script: ['src'],
  source: ['src', 'srcset'],
  video: ['src', 'poster']
}

const socialProperties = new Set(['og:image', 'og:image:url', 'og:image:secure_url', 'twitter:image'])

/** Read HTML as data, without running page scripts or loading its resources. */
export const scanHtml = html => {
  const document = JSDOM.fragment(html)
  const links = []
  const socialImages = []

  for (const node of document.querySelectorAll('meta,a,audio,iframe,img,link,script,source,video')) {
    const name = node.localName
    if (name === 'meta') {
      const property = node.getAttribute('property') ?? node.getAttribute('name') ?? ''
      const content = node.getAttribute('content')?.trim()
      if (socialProperties.has(property.toLowerCase()) && content) socialImages.push(content)
      continue
    }
    for (const attribute of linkAttributes[name] ?? []) {
      const value = node.getAttribute(attribute)?.trim()
      if (!value) continue
      if (attribute === 'srcset') {
        for (const candidate of value.split(',')) {
          const url = candidate.trim().split(' ', 1)[0]
          if (url) links.push(url)
        }
      } else links.push(value)
    }
  }

  const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? ''
  return { links, socialImages, indexable: !robots.toLowerCase().includes('noindex') }
}

/**
 * The pathname a link points to when it stays on the site origin, without query or fragment.
 * External links, fragments, `mailto:` and Cloudflare's own `/cdn-cgi/` paths return `undefined`.
 *
 * @param {string} value
 * @param {string | URL} pageUrl
 * @param {string} origin
 * @returns {string | undefined}
 */
export const internalPath = (value, pageUrl, origin) => {
  if (!value || value.startsWith('#')) return

  let url

  try {
    url = new URL(value, pageUrl)
  } catch {
    return
  }

  if (url.origin !== origin || url.pathname.startsWith('//') || url.pathname.startsWith('/cdn-cgi/')) return

  return url.pathname
}

/**
 * The public path of a built HTML file: `index.html` is `/` and `docs/api/index.html` is `/docs/api`.
 *
 * @param {string} file A path relative to the build directory.
 */
export const pagePath = file => {
  const path = file.split(sep).join('/')

  if (path === 'index.html') return '/'

  if (path.endsWith('/index.html')) return `/${path.slice(0, -'/index.html'.length)}`

  return `/${path.slice(0, -'.html'.length)}`
}

/**
 * @param {number} limit
 * @param {readonly T[]} items
 * @param {(item: T) => Promise<void>} worker
 * @template T
 */
const runPool = async (limit, items, worker) => {
  // Workers share one iterator, so each item runs exactly once.
  const queue = items.values()

  const run = async () => {
    for (const item of queue) await worker(item)
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
}

/**
 * @typedef {object} DeploymentCheckOptions
 * @property {string} origin Public site origin, such as `https://dots.santi020k.com`.
 * @property {string} dist The local build directory that was deployed.
 * @property {string} [pagesOrigin] Cloudflare Pages project origin, such as `https://lumen-dots.pages.dev`.
 * @property {number} [maxRequests] Request budget. The check refuses to start above it.
 * @property {number} [concurrency] Requests in flight at once.
 * @property {number} [timeout] Per-request timeout in milliseconds.
 * @property {(url: URL, init: RequestInit) => Promise<Response>} [fetch]
 */

/**
 * Checks that every built page answers, every internal link resolves on the live origin, a missing
 * path answers 404, each page's social image is on the public origin and matches this build, and
 * the Pages project domain serves the same release as the public origin.
 *
 * @param {DeploymentCheckOptions} options
 * @returns {Promise<{ failures: string[], requests: number, pages: number, links: number, images: number }>}
 */
export const checkDeployment = async ({
  origin,
  dist,
  pagesOrigin,
  maxRequests = 800,
  concurrency = 6,
  timeout = 15_000,
  fetch: request = globalThis.fetch
}) => {
  /** @type {string[]} */
  const failures = []
  const files = (await readdir(dist, { recursive: true })).filter(file => file.endsWith('.html')).sort()
  /** @type {Set<string>} */
  const pages = new Set()
  /** @type {Map<string, Set<string>>} */
  const links = new Map()
  /** @type {Map<string, Set<string>>} */
  const images = new Map()

  /** @param {Map<string, Set<string>>} map @param {string} key @param {string} source */
  const remember = (map, key, source) => {
    const sources = map.get(key) ?? new Set()

    sources.add(source)
    map.set(key, sources)
  }

  for (const file of files) {
    const page = pagePath(file)
    const isErrorPage = page === '/404'
    const pageUrl = new URL(page, origin)
    const { links: targets, socialImages, indexable } = scanHtml(await readFile(join(dist, file), 'utf8'))

    if (!isErrorPage) pages.add(page)

    for (const target of targets) {
      const path = internalPath(target, pageUrl, origin)

      if (path) remember(links, path, page)
    }

    if (isErrorPage || !indexable) continue

    if (socialImages.length === 0) failures.push(`${page} has no social image`)

    for (const image of socialImages) {
      if (!image.startsWith(`${origin}/`)) {
        failures.push(`${page} social image ${image} is not an absolute URL on ${origin}`)
        continue
      }

      const path = internalPath(image, pageUrl, origin)

      if (path) remember(images, path, page)
      else failures.push(`${page} social image ${image} is not a page path on ${origin}`)
    }
  }

  // Pages and images are requested once in their own role; links add only the remaining paths.
  const linkPaths = [...links.keys()].filter(path => !pages.has(path) && !images.has(path))
  const planned = pages.size + linkPaths.length + images.size + 1 + (pagesOrigin ? 1 : 0)

  if (planned > maxRequests) {
    return {
      failures: [`The check needs ${planned} requests, above the limit of ${maxRequests}`],
      requests: 0,
      pages: pages.size,
      links: linkPaths.length,
      images: images.size
    }
  }

  let requests = 0

  /** @param {string} base @param {string} path */
  const get = async (base, path, follow = true) => {
    if (requests >= maxRequests) throw new Error('Request budget exceeded')
    requests += 1

    const url = new URL(path, base)
    const response = await request(url, {
      headers: { 'cache-control': 'no-cache' },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeout)
    })

    // Pages may canonicalize a directory URL with a trailing slash.
    if (response.status >= 300 && response.status < 400 && response.headers.has('location')) {
      const location = new URL(response.headers.get('location'), url)
      if (follow && location.origin === url.origin && location.pathname === `${url.pathname}/`) {
        await response.body?.cancel()
        return get(base, location.pathname, false)
      }
    }
    return { response, final: response.url ? new URL(response.url) : url }
  }

  /** @param {Set<string> | undefined} sources */
  const linkedFrom = sources => {
    if (!sources) return ''

    const list = [...sources]

    return ` (linked from ${list.slice(0, 3).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''})`
  }

  /** @type {{ path: string, kind: 'page' | 'link' | 'image' }[]} */
  const targets = [
    ...[...pages].map(path => ({ path, kind: /** @type {const} */ ('page') })),
    ...linkPaths.map(path => ({ path, kind: /** @type {const} */ ('link') })),
    ...[...images.keys()].map(path => ({ path, kind: /** @type {const} */ ('image') }))
  ]

  await runPool(concurrency, targets, async ({ path, kind }) => {
    const sources = kind === 'image' ? images.get(path) : links.get(path)

    try {
      const { response, final } = await get(origin, path)

      if (final.origin !== origin) failures.push(`${path} redirected to ${final.origin}${linkedFrom(sources)}`)

      if (response.status !== 200) {
        await response.body?.cancel()
        failures.push(`${path} answered ${response.status}${linkedFrom(sources)}`)

        return
      }

      if (kind !== 'image') {
        await response.body?.cancel()

        return
      }

      const type = response.headers.get('content-type') ?? ''
      const live = Buffer.from(await response.arrayBuffer())

      if (!type.startsWith(socialImageType))
        failures.push(`${path} is served as ${type || 'no type'}, not ${socialImageType}`)

      let local

      try {
        local = await readFile(join(dist, path))
      } catch {
        failures.push(`${path} is not in this build${linkedFrom(sources)}`)

        return
      }

      if (!live.equals(local)) failures.push(`Live ${path} differs from this build`)
    } catch (error) {
      failures.push(`${path} failed: ${error instanceof Error ? error.message : String(error)}${linkedFrom(sources)}`)
    }
  })

  try {
    const { response } = await get(origin, missingProbePath)

    await response.body?.cancel()

    if (response.status !== 404) {
      failures.push(`${missingProbePath} answered ${response.status}, not 404, so broken links could go unnoticed`)
    }
  } catch (error) {
    failures.push(`${missingProbePath} failed: ${error instanceof Error ? error.message : String(error)}`)
  }

  if (pagesOrigin) {
    try {
      const expected = await readFile(join(dist, 'release.json'))
      const { response, final } = await get(pagesOrigin, '/release.json')
      const live = Buffer.from(await response.arrayBuffer())

      if (response.status !== 200 || final.origin !== new URL(pagesOrigin).origin || !live.equals(expected)) {
        failures.push(
          `${pagesOrigin}/release.json does not match this build, so the Pages project may not be the one behind ${origin}`
        )
      }
    } catch (error) {
      failures.push(`${pagesOrigin}/release.json failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return { failures, requests, pages: pages.size, links: linkPaths.length, images: images.size }
}
