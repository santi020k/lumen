import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { assetReferences, planLiveBuild, verifyLiveBuild, waitForLiveBuild } from '../../scripts/live-build.mjs'

const origin = 'https://dots.example.test'
const pages = ['/', '/docs']
const files = ['release.json']
const home = '<script src="/_astro/app.abc.js"></script><link href="/_astro/app.abc.css">'
const docs = '<script src="/_astro/docs.def.js"></script>'

let dist = ''

const write = async (path: string, content: string): Promise<void> => {
  await mkdir(dirname(join(dist, path)), { recursive: true })
  await writeFile(join(dist, path), content)
}

beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'dots-live-'))
  await write('index.html', home)
  await write('docs/index.html', docs)
  await write('_astro/app.abc.js', 'bundle')
  await write('release.json', '{"revision":"abc"}')
})

afterEach(async () => {
  await rm(dist, { force: true, recursive: true })
})

type Site = Record<string, { status?: number; body?: string }>

const healthy = (): Site => ({
  '/': { body: home },
  '/docs': { body: docs },
  '/_astro/app.abc.js': { body: 'bundle' },
  '/release.json': { body: '{"revision":"abc"}' }
})

const fakeFetch = (site: Site, wait = 5) => {
  const requested: string[] = []
  let inFlight = 0
  let peak = 0

  const fetch = async (url: URL, init: RequestInit): Promise<Response> => {
    requested.push(url.pathname)
    inFlight += 1
    peak = Math.max(peak, inFlight)

    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, wait)

        init.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          reject(new Error('Request aborted'))
        })
      })

      const entry = site[url.pathname]

      return new Response(entry?.body ?? 'missing', { status: entry ? (entry.status ?? 200) : 404 })
    } finally {
      inFlight -= 1
    }
  }

  return { fetch, requested, peak: () => peak }
}

test('assetReferences collects unique bundle paths in a linear scan', () => {
  expect(assetReferences(home + home)).toEqual(['/_astro/app.abc.js', '/_astro/app.abc.css'])
  expect(assetReferences('/_astro/'.repeat(20_000))).toHaveLength(1)
})

test('planLiveBuild reads the build once and adds the first home asset', async () => {
  const checks = await planLiveBuild({ dist, pages, files })

  expect(checks.map(check => check.path)).toEqual(['/', '/docs', '/_astro/app.abc.js', '/release.json'])
})

test('planLiveBuild fails before any request when the build is incomplete', async () => {
  await write('index.html', '<p>No bundles</p>')
  await expect(planLiveBuild({ dist, pages, files })).rejects.toThrow('references no bundled assets')
  await expect(planLiveBuild({ dist, pages: ['/missing'], files })).rejects.toThrow()
})

test('verifyLiveBuild requests every check once within the concurrency limit', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const site = fakeFetch(healthy())

  expect(await verifyLiveBuild(checks, { origin, concurrency: 2, fetch: site.fetch })).toBe(4)
  expect([...site.requested].sort()).toEqual(['/', '/_astro/app.abc.js', '/docs', '/release.json'])
  expect(site.peak()).toBe(2)
})

test('verifyLiveBuild reports stale pages, assets and files', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const cases: [Site, string][] = [
    [{ ...healthy(), '/docs': { body: '<script src="/_astro/docs.old.js"></script>' } }, '/docs does not reference'],
    [{ ...healthy(), '/_astro/app.abc.js': { body: 'old' } }, '/_astro/app.abc.js differs from this build'],
    [{ ...healthy(), '/release.json': { body: '{}' } }, 'Live release.json differs from this build'],
    [{ ...healthy(), '/release.json': { status: 503 } }, '/release.json answered 503']
  ]

  for (const [site, message] of cases) {
    await expect(verifyLiveBuild(checks, { origin, concurrency: 4, fetch: fakeFetch(site).fetch })).rejects.toThrow(
      message
    )
  }
})

test('verifyLiveBuild stops starting requests after the first failure', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const site = fakeFetch({ ...healthy(), '/': { status: 500 } })

  await expect(verifyLiveBuild(checks, { origin, concurrency: 1, fetch: site.fetch })).rejects.toThrow('/ answered 500')
  expect(site.requested).toEqual(['/'])
})

test('verifyLiveBuild reports the earliest failure in plan order', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const site = { ...healthy(), '/': { status: 500 }, '/docs': { status: 502 } }

  await expect(verifyLiveBuild(checks, { origin, concurrency: 4, fetch: fakeFetch(site, 0).fetch })).rejects.toThrow(
    '/ answered 500'
  )
})

test('waitForLiveBuild retries until the build is live', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const stale = fakeFetch({ ...healthy(), '/release.json': { body: '{}' } })
  const live = fakeFetch(healthy())
  const logs: string[] = []
  let calls = 0

  const result = await waitForLiveBuild(checks, {
    origin,
    attempts: 3,
    log: message => logs.push(message),
    sleep: () => Promise.resolve(),
    fetch: (url, init) => {
      calls += 1

      return (calls <= 4 ? stale : live).fetch(url, init)
    }
  })

  expect(result.attempts).toBe(2)
  expect(result.requests).toBeLessThanOrEqual(8)
  expect(logs).toEqual(['Attempt 1 of 3: Live release.json differs from this build. Retrying.'])
})

test('waitForLiveBuild keeps every attempt within the shared request budget', async () => {
  const checks = await planLiveBuild({ dist, pages, files })
  const site = fakeFetch({ ...healthy(), '/release.json': { status: 404 } })

  await expect(
    waitForLiveBuild(checks, {
      origin,
      attempts: 5,
      maxRequests: 6,
      concurrency: 1,
      sleep: () => Promise.resolve(),
      fetch: site.fetch
    })
  ).rejects.toThrow()
  expect(site.requested.length).toBeLessThanOrEqual(6)
})
