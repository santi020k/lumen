import { spawn } from 'node:child_process'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

import { chromium } from '@playwright/test'

import { confirmRouteTiming, dotsLcpLimits, lcpLimits, measurePageSizes } from './lib/docs-performance.mjs'
import { recordResult } from './quality-test-reporter.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
// `--dots` audits the built dots site with the same Lighthouse budgets.
const dots = process.argv.slice(2).includes('--dots')
const siteName = dots ? 'Dots' : 'Docs'
const directory = path.join(root, dots ? 'apps/dots/dist' : 'apps/docs/cloudflare/dist')
const reports = path.join(root, dots ? 'apps/dots/.astro/lighthouse' : 'apps/docs/.astro/lighthouse')
const routeLimits = dots ? dotsLcpLimits : lcpLimits
const mime = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
}

await stat(path.join(directory, 'index.html'))

await mkdir(reports, { recursive: true })

const pages = await measurePageSizes(directory, dots)
const regressions = pages.filter(page => page.bytes >= page.limit)
recordResult('gzip budgets', regressions.length > 0 ? 'failed' : 'passed')
let failed = regressions.length > 0

process.stdout.write(`Checked ${pages.length} pages against the ${siteName} gzip budgets.\n`)
for (const { route, bytes, limit } of regressions) {
  process.stderr.write(`FAIL ${route} HTML and linked CSS total ${bytes} gzip bytes, expected below ${limit}.\n`)
}

const chromePath = process.env.CHROME_PATH ?? chromium.executablePath()

// On fresh runners, Chromium can stall on its first font and locale lookups. Check those
// prerequisites offline in a disposable profile. Each Lighthouse audit still starts cold.
const preflight = await chromium.launch({ executablePath: chromePath })

try {
  const page = await preflight.newPage({ offline: true })

  await page.setContent('<span style="font:16px sans-serif">Sample text</span>')

  const ready = await page.evaluate(() => {
    const box = document.querySelector('span')?.getBoundingClientRect()
    const price = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' }).format(1234.5)

    return box && box.height > 0 && box.width > 0 && price === '$1,234.50'
  })

  if (!ready) throw new Error('Chromium failed the offline text and currency rendering check.')
} finally {
  await preflight.close()
}

/**
 * @param {import('node:http').IncomingMessage} request
 * @param {string} extension
 */
const supportsCompression = (request, extension) =>
  ['.html', '.css', '.js', '.json', '.svg'].includes(extension) && request.headers['accept-encoding']?.includes('gzip')

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
    const servingPath = pathname === '/' ? '/index.html' : pathname
    const filePath = path.extname(servingPath) ? servingPath : `${servingPath}.html`
    let file = path.resolve(directory, `.${filePath}`)

    if (!file.startsWith(`${directory}${path.sep}`)) {
      response.writeHead(403).end()

      return
    }

    /** @type {Buffer} */
    let body

    try {
      body = await readFile(file)
    } catch (error) {
      // Astro's directory build format writes `/route/index.html` instead of `/route.html`.
      if (path.extname(servingPath)) throw error
      file = path.resolve(directory, `.${servingPath}`, 'index.html')
      if (!file.startsWith(`${directory}${path.sep}`)) throw error
      body = await readFile(file)
    }

    const extension = path.extname(file)
    const compress = supportsCompression(request, extension)

    response.setHeader('Content-Type', mime[extension] ?? 'application/octet-stream')

    response.setHeader('Vary', 'Accept-Encoding')

    if (compress) response.setHeader('Content-Encoding', 'gzip')

    response.end(compress ? gzipSync(body) : body)
  } catch {
    response.writeHead(404).end()
  }
})

await new Promise(resolve => {
  server.listen(0, '127.0.0.1', resolve)
})

const address = server.address()

if (!address || typeof address === 'string') throw new Error('Cannot resolve performance server address.')

/**
 * @param {unknown} value
 * @param {string[]} keys
 * @returns {number}
 */
const readMetric = (value, keys) => {
  let current = value

  for (const key of keys) {
    if (typeof current !== 'object' || current === null) throw new Error(`Missing Lighthouse metric: ${keys.join('.')}`)

    /** @type {unknown} */
    const next = Reflect.get(current, key)

    current = next
  }

  if (typeof current !== 'number' || !Number.isFinite(current))
    throw new Error(`Invalid Lighthouse metric: ${keys.join('.')}`)

  return current
}

try {
  for (const [route, lcpLimit] of routeLimits) {
    const name = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-')
    const healthy = await confirmRouteTiming(async attempt => {
      const suffix = attempt === 1 ? '' : `-attempt-${attempt}`
      const reportPath = path.join(reports, `${name}${suffix}.json`)

      const args = [
        '--filter',
        '@santi020k/lumen-docs',
        'run',
        'audit:lighthouse',
        `http://127.0.0.1:${address.port}${route}`,
        `--chrome-path=${chromePath}`,
        '--chrome-flags=--headless --no-sandbox',
        '--only-categories=performance,accessibility,best-practices,seo',
        '--output=json',
        `--output-path=${reportPath}`,
        '--save-assets',
        '--quiet'
      ]

      const exitCode = await new Promise((resolve, reject) => {
        const child = spawn('pnpm', args, { cwd: root, stdio: 'inherit' })

        child.once('error', reject)

        child.once('exit', resolve)
      })

      if (exitCode !== 0) throw new Error(`Lighthouse failed for ${route}: ${exitCode}`)

      /** @type {unknown} */
      const report = JSON.parse(await readFile(reportPath, 'utf8'))

      const metrics = {
        accessibility: readMetric(report, ['categories', 'accessibility', 'score']),
        bestPractices: readMetric(report, ['categories', 'best-practices', 'score']),
        cls: readMetric(report, ['audits', 'cumulative-layout-shift', 'numericValue']),
        lcp: readMetric(report, ['audits', 'largest-contentful-paint', 'numericValue']),
        performance: readMetric(report, ['categories', 'performance', 'score']),
        seo: readMetric(report, ['categories', 'seo', 'score']),
        tbt: readMetric(report, ['audits', 'total-blocking-time', 'numericValue'])
      }

      const starter = route === '/starters/astro' || route.startsWith('/starters/astro/')
      const stable =
        (!starter || metrics.bestPractices === 1) &&
        metrics.accessibility === 1 &&
        metrics.seo === 1 &&
        metrics.cls <= 0.1
      const timely = metrics.performance >= (starter ? 0.95 : 0.9) && metrics.lcp <= lcpLimit && metrics.tbt <= 200
      process.stdout.write(`Sample ${attempt} ${route} ${JSON.stringify({ ...metrics, lcpLimit })}\n`)
      if (!stable) return 'fail'
      if (!timely && attempt === 1) process.stdout.write(`Timing miss on ${route}. Both fresh samples must pass.\n`)
      return timely ? 'pass' : 'timing'
    })

    process.stdout.write(`${healthy ? 'PASS' : 'FAIL'} ${route}\n`)
    recordResult(route, healthy ? 'passed' : 'failed')
    if (!healthy) failed = true
  }
} finally {
  await new Promise((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()))
  })
}

if (failed) throw new Error(`${siteName} performance budgets failed. Inspect reports in ${reports}.`)
