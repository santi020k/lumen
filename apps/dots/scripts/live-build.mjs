// Confirms that the public Dots site serves a given local build. Read-only: it only sends GET requests.
// The local build is read once; each attempt then requests every planned path in a bounded pool, stops
// starting new requests after the first failure, and never exceeds the request budget across attempts.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

/** Pages whose bundled asset references tie the live site to this build. */
export const livePages = ['/', '/showcase', '/studio', '/explore', '/docs', '/docs/components']

/** Files whose live bytes must equal this build. */
export const liveFiles = [
  'release.json',
  'sitemap-index.xml',
  'robots.txt',
  'llms.txt',
  'og/pages/home.webp',
  'og/pages/studio.webp'
]

/** @param {string} path */
const localPage = path => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`)

/**
 * Hashed bundle paths in a page. They change with every source change, so matching them ties the live
 * page to this build. A linear scan, so hostile input cannot cause backtracking.
 *
 * @param {string} html
 * @returns {string[]}
 */
export const assetReferences = html => {
  const references = new Set()
  let start = html.indexOf('/_astro/')

  while (start !== -1) {
    let end = start

    while (end < html.length && !'"\' )>'.includes(html[end])) end += 1
    references.add(html.slice(start, end))
    start = html.indexOf('/_astro/', end)
  }

  return [...references]
}

/**
 * @typedef {{ path: string, kind: 'page', references: string[] } | { path: string, kind: 'file', expected: Buffer }} LiveCheck
 */

/**
 * Reads the local build once and plans one request per check. A missing local file fails here, before
 * any request, because retrying cannot fix it.
 *
 * @param {{ dist: string, pages?: readonly string[], files?: readonly string[] }} options
 * @returns {Promise<LiveCheck[]>}
 */
export const planLiveBuild = async ({ dist, pages = livePages, files = liveFiles }) => {
  const pageChecks = await Promise.all(
    pages.map(async path => ({
      path,
      kind: /** @type {const} */ ('page'),
      references: assetReferences(await readFile(join(dist, localPage(path)), 'utf8'))
    }))
  )
  const home = pageChecks.find(check => check.path === '/')
  /** @type {LiveCheck[]} */
  const checks = [...pageChecks]

  if (home) {
    if (home.references.length === 0) throw new Error('The built home page references no bundled assets')

    const asset = home.references[0]

    checks.push({ path: asset, kind: 'file', expected: await readFile(join(dist, asset)) })
  }

  for (const file of files) {
    checks.push({ path: `/${file}`, kind: 'file', expected: await readFile(join(dist, file)) })
  }

  return checks
}

/**
 * @typedef {object} LiveRequestOptions
 * @property {string} origin
 * @property {number} [concurrency] Requests in flight at once.
 * @property {number} [timeout] Per-request timeout in milliseconds, including the body.
 * @property {(url: URL, init: RequestInit) => Promise<Response>} [fetch]
 */

/**
 * Runs one attempt. Resolves with the number of requests sent, or rejects with the first failure in
 * plan order. The error carries the request count as `requests`.
 *
 * @param {readonly LiveCheck[]} checks
 * @param {LiveRequestOptions & { budget?: number }} options
 * @returns {Promise<number>}
 */
export const verifyLiveBuild = async (
  checks,
  { origin, concurrency = 6, timeout = 15_000, fetch: request = globalThis.fetch, budget = Number.POSITIVE_INFINITY }
) => {
  const stop = new AbortController()
  /** @type {Map<number, Error>} */
  const failures = new Map()
  let requests = 0

  /** @param {LiveCheck} check */
  const run = async check => {
    const response = await request(new URL(check.path, origin), {
      headers: { 'cache-control': 'no-cache' },
      signal: AbortSignal.any([AbortSignal.timeout(timeout), stop.signal])
    })

    if (response.status !== 200) {
      await response.body?.cancel().catch(() => {
        // Preserve the original HTTP status when the stream is already closed.
      })
      throw new Error(`${check.path} answered ${response.status}`)
    }

    if (check.kind === 'page') {
      const live = await response.text()

      for (const reference of check.references) {
        if (!live.includes(reference)) throw new Error(`${check.path} does not reference ${reference} from this build`)
      }

      return
    }

    const live = Buffer.from(await response.arrayBuffer())

    if (!live.equals(check.expected)) {
      const name = check.path.startsWith('/_astro/') ? check.path : `Live ${check.path.slice(1)}`

      throw new Error(`${name} differs from this build`)
    }
  }

  // Workers share one iterator, so each check runs at most once.
  const queue = checks.entries()

  const worker = async () => {
    for (const [index, check] of queue) {
      if (failures.size > 0) return

      if (requests >= budget) {
        failures.set(index, new Error('Request budget exceeded'))
        stop.abort()

        return
      }

      requests += 1

      try {
        await run(check)
      } catch (error) {
        // Requests aborted because another check failed are not failures of their own.
        if (stop.signal.aborted && failures.size > 0) return

        failures.set(index, error instanceof Error ? error : new Error(String(error)))
        stop.abort()
      }
    }
  }

  const size = Math.max(1, Math.min(concurrency, checks.length))

  await Promise.all(Array.from({ length: size }, worker))

  if (failures.size > 0) {
    const first = failures.get(Math.min(...failures.keys()))

    throw Object.assign(first ?? new Error('Live build check failed'), { requests })
  }

  return requests
}

/**
 * Retries until the live site serves this build or the attempts run out. The request budget covers all
 * attempts together.
 *
 * @param {readonly LiveCheck[]} checks
 * @param {LiveRequestOptions & {
 *   attempts?: number,
 *   retryDelay?: number,
 *   maxRequests?: number,
 *   log?: (message: string) => void,
 *   sleep?: (ms: number) => Promise<unknown>
 * }} options
 * @returns {Promise<{ attempts: number, requests: number }>}
 */
export const waitForLiveBuild = async (
  checks,
  { attempts = 10, retryDelay = 6_000, maxRequests = attempts * checks.length, log, sleep = delay, ...options }
) => {
  let requests = 0

  for (let attempt = 1; ; attempt += 1) {
    try {
      requests += await verifyLiveBuild(checks, { ...options, budget: maxRequests - requests })

      return { attempts: attempt, requests }
    } catch (error) {
      requests += typeof error?.requests === 'number' ? error.requests : 0

      if (attempt >= attempts || requests >= maxRequests) throw error

      log?.(`Attempt ${attempt} of ${attempts}: ${error instanceof Error ? error.message : String(error)}. Retrying.`)
      await sleep(retryDelay)
    }
  }
}
