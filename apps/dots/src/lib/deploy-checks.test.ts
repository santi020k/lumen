import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { checkDeployment, internalPath, missingProbePath, pagePath, scanHtml } from '../../scripts/deploy-checks.mjs'

const origin = 'https://dots.example.test'
const pagesOrigin = 'https://lumen-dots.pages.dev'
const image = 'webp-bytes'
const release = '{"revision":"abc"}\n'

const page = (card: string, body: string): string =>
  `<html><head><meta property="og:image" content="${origin}${card}"><meta name="twitter:image" content="${origin}${card}"></head><body>${body}</body></html>`

let dist = ''

const write = async (path: string, content: string): Promise<void> => {
  await mkdir(dirname(join(dist, path)), { recursive: true })
  await writeFile(join(dist, path), content)
}

beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'dots-deploy-'))
  await write(
    'index.html',
    page(
      '/og/pages/home.webp',
      '<a href="/docs#top">Docs</a><a href="https://elsewhere.test/">Out</a><img src="/logo.svg">'
    )
  )
  await write('docs/index.html', page('/og/pages/docs.webp', '<a href="/">Home</a><a href="mailto:a@b.test">Mail</a>'))
  await write('404.html', '<a href="/">Home</a>')
  await write('og/pages/home.webp', image)
  await write('og/pages/docs.webp', image)
  await write('release.json', release)
})

afterEach(async () => {
  await rm(dist, { force: true, recursive: true })
})

type Site = Record<string, { status?: number; body?: string; type?: string }>

const healthy = (): Site => ({
  [`${origin}/`]: {},
  [`${origin}/docs`]: {},
  [`${origin}/logo.svg`]: {},
  [`${origin}/og/pages/home.webp`]: { body: image, type: 'image/webp' },
  [`${origin}/og/pages/docs.webp`]: { body: image, type: 'image/webp' },
  [`${pagesOrigin}/release.json`]: { body: release, type: 'application/json' }
})

const fakeFetch = (site: Site) => {
  const requested: string[] = []

  const fetch = async (url: URL): Promise<Response> => {
    requested.push(url.href)

    const entry = site[url.href]

    if (!entry) return new Response('missing', { status: 404 })

    return new Response(entry.body ?? 'ok', {
      status: entry.status ?? 200,
      headers: { 'content-type': entry.type ?? 'text/html' }
    })
  }

  return { fetch, requested }
}

test('the scanner finds links, srcset candidates and social images, but not script contents or comments', () => {
  const { links, socialImages } = scanHtml(
    `<!-- <a href="/commented"> --><a href='/a?x=1&amp;y=2'>A</a><img srcset="/s1.webp 1x, /s2.webp 2x">` +
      `<script>const s = '<a href="/in-script">'</script><link rel=canonical href=/canonical>` +
      `<meta property="og:image" content="https://x.test/card.webp"><meta name="twitter:image" content="https://x.test/t.webp">`
  )

  expect(links).toEqual(['/a?x=1&y=2', '/s1.webp', '/s2.webp', '/canonical'])
  expect(socialImages).toEqual(['https://x.test/card.webp', 'https://x.test/t.webp'])
})

test('redirects and embeds do not need a social card', () => {
  expect(scanHtml('<meta name="robots" content="noindex, follow">').indexable).toBe(false)
  expect(scanHtml('<meta name="robots" content="index, follow">').indexable).toBe(true)
})

test('only same-origin paths count as internal links', () => {
  const pageUrl = `${origin}/docs/web`

  expect(internalPath('/studio?scene=1#top', pageUrl, origin)).toBe('/studio')
  expect(internalPath('api', pageUrl, origin)).toBe('/docs/api')
  expect(internalPath(`${origin}/explore`, pageUrl, origin)).toBe('/explore')
  expect(internalPath('https://github.com/x', pageUrl, origin)).toBeUndefined()
  expect(internalPath('mailto:a@b.test', pageUrl, origin)).toBeUndefined()
  expect(internalPath('#section', pageUrl, origin)).toBeUndefined()
  expect(internalPath('/cdn-cgi/l/email-protection', pageUrl, origin)).toBeUndefined()
  expect(internalPath('http://[bad', pageUrl, origin)).toBeUndefined()
})

test('built files map to their public paths', () => {
  expect(pagePath('index.html')).toBe('/')
  expect(pagePath(join('docs', 'api', 'index.html'))).toBe('/docs/api')
  expect(pagePath('404.html')).toBe('/404')
})

test('a healthy deployment passes in a bounded number of requests', async () => {
  const { fetch, requested } = fakeFetch(healthy())
  const report = await checkDeployment({ origin, dist, pagesOrigin, fetch })

  expect(report.failures).toEqual([])
  expect(report).toMatchObject({ pages: 2, links: 1, images: 2, requests: 7 })
  expect(requested).toContain(`${origin}${missingProbePath}`)
  expect(requested.every(url => url.startsWith(origin) || url.startsWith(pagesOrigin))).toBe(true)
})

test('broken links, wrong social images, a catch-all fallback and another Pages release fail', async () => {
  const site = healthy()

  site[`${origin}/logo.svg`] = { status: 404 }
  site[`${origin}/og/pages/docs.webp`] = { body: 'other', type: 'image/png' }
  site[`${origin}${missingProbePath}`] = {}
  site[`${pagesOrigin}/release.json`] = { body: '{"revision":"old"}\n' }

  const report = await checkDeployment({ origin, dist, pagesOrigin, fetch: fakeFetch(site).fetch })

  expect(report.failures).toEqual(
    expect.arrayContaining([
      '/logo.svg answered 404 (linked from /)',
      '/og/pages/docs.webp is served as image/png, not image/webp',
      'Live /og/pages/docs.webp differs from this build',
      `${missingProbePath} answered 200, not 404, so broken links could go unnoticed`,
      `${pagesOrigin}/release.json does not match this build, so the Pages project may not be the one behind ${origin}`
    ])
  )
})

test('social images must use the public origin', async () => {
  await write('docs/index.html', '<meta property="og:image" content="https://lumen-dots.pages.dev/og/pages/docs.webp">')

  const report = await checkDeployment({ origin, dist, fetch: fakeFetch(healthy()).fetch })

  expect(report.failures).toContain(
    `/docs social image https://lumen-dots.pages.dev/og/pages/docs.webp is not an absolute URL on ${origin}`
  )
})

test('the check refuses to start when the plan exceeds the request budget', async () => {
  const { fetch, requested } = fakeFetch(healthy())
  const report = await checkDeployment({ origin, dist, pagesOrigin, fetch, maxRequests: 3 })

  expect(report.failures).toEqual(['The check needs 7 requests, above the limit of 3'])
  expect(requested).toEqual([])
})
