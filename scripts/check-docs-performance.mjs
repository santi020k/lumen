import { spawn } from 'node:child_process'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

import { chromium } from '@playwright/test'

import {
  buildCommands,
  calibrateCpuSlowdown,
  confirmRouteTiming,
  dotsLcpLimits,
  evaluateSample,
  formatMiss,
  isStarterRoute,
  lcpLimits,
  maxTotalBlockingTime,
  measurePageSizes,
  parsePerformanceArgs,
  readBenchmarkIndex,
  readCpuSlowdown,
  rerunCommand,
  standardCpuSlowdown,
  summarizeMainThread
} from './lib/docs-performance.mjs'
import { recordResult } from './quality-test-reporter.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
// Without arguments this is the required audit: every route at Lighthouse's standard mobile profile.
// `--dots` audits the built Dots site with the same budgets. `--route`, `--calibrate` and
// `--cpu-slowdown` select an opt-in local diagnostic that never replaces the required audit.
const options = parsePerformanceArgs(process.argv.slice(2))
const { dots } = options
const site = dots ? 'dots' : 'docs'
const siteName = dots ? 'Dots' : 'Docs'
const directory = path.join(root, dots ? 'apps/dots/dist' : 'apps/docs/cloudflare/dist')
const baseReports = path.join(root, dots ? 'apps/dots/.astro/lighthouse' : 'apps/docs/.astro/lighthouse')
// Diagnostic reports stay in a subfolder, so they never mix with required-audit artifacts.
const reports = options.diagnostic ? path.join(baseReports, 'diagnostic') : baseReports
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

try {
  await stat(path.join(directory, 'index.html'))
} catch (error) {
  throw new Error(`${siteName} build output is missing at ${directory}. Build it first with: ${buildCommands[site]}`, {
    cause: error
  })
}

await mkdir(reports, { recursive: true })

const sizeStart = performance.now()
const pages = await measurePageSizes(directory, dots)
const regressions = pages.filter(page => page.bytes >= page.limit)
if (!options.diagnostic)
  recordResult('gzip budgets', regressions.length > 0 ? 'failed' : 'passed', performance.now() - sizeStart)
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

/**
 * Runs one cold Lighthouse audit in a fresh Chrome profile.
 * @param {string} route
 * @param {string} reportPath
 * @param {{ categories: string, saveAssets: boolean, cpuSlowdown?: number }} settings
 */
const runLighthouse = async (route, reportPath, { categories, saveAssets, cpuSlowdown }) => {
  const args = [
    '--filter',
    '@santi020k/lumen-docs',
    'run',
    'audit:lighthouse',
    `http://127.0.0.1:${address.port}${route}`,
    `--chrome-path=${chromePath}`,
    '--chrome-flags=--headless --no-sandbox',
    `--only-categories=${categories}`,
    '--output=json',
    `--output-path=${reportPath}`,
    ...(saveAssets ? ['--save-assets'] : []),
    // Only diagnostic runs change the CPU slowdown. Required audits keep Lighthouse's default.
    ...(cpuSlowdown === undefined ? [] : [`--throttling.cpuSlowdownMultiplier=${cpuSlowdown}`]),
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

  return report
}

if (options.diagnostic && options.routes.length < routeLimits.size)
  process.stdout.write(`Selected ${options.routes.length} of ${routeLimits.size} ${siteName} routes.\n`)

/** @type {number | undefined} */
let cpuSlowdown = options.cpuSlowdown
/** @type {number | undefined} */
let localBenchmark

/** @typedef {{ route: string, healthy: boolean, metrics?: import('./lib/docs-performance.mjs').RouteMetrics, lcpLimit: number, benchmarkIndex?: number }} RouteResult */
/** @type {RouteResult[]} */
const results = []

try {
  if (options.calibrate) {
    // A performance-only probe at the standard profile measures this machine's benchmarkIndex.
    const probe = await runLighthouse(options.routes[0], path.join(reports, 'calibration.json'), {
      categories: 'performance',
      saveAssets: false
    })
    localBenchmark = readBenchmarkIndex(probe)
    if (localBenchmark === undefined) throw new Error('The calibration report has no environment.benchmarkIndex.')
    cpuSlowdown = calibrateCpuSlowdown(localBenchmark, options.targetBenchmark)
  }

  if (options.diagnostic) {
    const profile =
      localBenchmark === undefined
        ? `CPU slowdown ${cpuSlowdown ?? standardCpuSlowdown}x`
        : `CPU slowdown ${cpuSlowdown}x, calibrated from local benchmarkIndex ${Math.round(localBenchmark)} to target ${options.targetBenchmark}`
    process.stdout.write(
      `DIAGNOSTIC ${siteName} ${options.routes.join(', ')} with ${profile}. ` +
        `The required audit still runs every route at ${standardCpuSlowdown}x.\n`
    )
  }

  for (const route of options.routes) {
    const lcpLimit = routeLimits.get(route) ?? 0
    const name = route === '/' ? 'home' : route.slice(1).replaceAll('/', '-')
    /** @type {RouteResult} */
    const entry = { route, healthy: false, lcpLimit }
    results.push(entry)
    const routeStart = performance.now()
    const healthy = await confirmRouteTiming(async attempt => {
      const suffix = attempt === 1 ? '' : `-attempt-${attempt}`
      const reportPath = path.join(reports, `${name}${suffix}.json`)
      const report = await runLighthouse(route, reportPath, {
        categories: 'performance,accessibility,best-practices,seo',
        cpuSlowdown,
        saveAssets: true
      })

      const metrics = {
        accessibility: readMetric(report, ['categories', 'accessibility', 'score']),
        bestPractices: readMetric(report, ['categories', 'best-practices', 'score']),
        cls: readMetric(report, ['audits', 'cumulative-layout-shift', 'numericValue']),
        lcp: readMetric(report, ['audits', 'largest-contentful-paint', 'numericValue']),
        performance: readMetric(report, ['categories', 'performance', 'score']),
        seo: readMetric(report, ['categories', 'seo', 'score']),
        tbt: readMetric(report, ['audits', 'total-blocking-time', 'numericValue'])
      }
      const benchmarkIndex = readBenchmarkIndex(report)
      const appliedSlowdown = readCpuSlowdown(report)
      if (cpuSlowdown !== undefined && cpuSlowdown !== appliedSlowdown)
        throw new Error(`Lighthouse did not apply the requested ${cpuSlowdown}x CPU slowdown.`)

      entry.benchmarkIndex = benchmarkIndex
      entry.metrics = metrics

      const { misses, stable, timely } = evaluateSample(metrics, { route, lcpLimit })
      process.stdout.write(
        `Sample ${attempt} ${route} ${JSON.stringify({ ...metrics, lcpLimit, benchmarkIndex, cpuSlowdown: appliedSlowdown })}\n`
      )
      for (const miss of misses) process.stdout.write(`  MISS ${route} ${formatMiss(miss)}\n`)
      if (misses.some(miss => miss.metric === 'tbt' || miss.metric === 'performance')) {
        const { scriptCosts, longTasks } = summarizeMainThread(report)
        if (longTasks.length > 0) process.stdout.write(`  Longest tasks: ${longTasks.join('; ')}\n`)
        if (scriptCosts.length > 0) process.stdout.write(`  Most script time: ${scriptCosts.join('; ')}\n`)
      }
      if (misses.length > 0) process.stdout.write(`  Report: ${path.relative(root, reportPath)}\n`)
      if (!stable) return 'fail'
      if (!timely && attempt === 1) process.stdout.write(`Timing miss on ${route}. Both fresh samples must pass.\n`)
      return timely ? 'pass' : 'timing'
    })

    entry.healthy = healthy
    process.stdout.write(`${healthy ? 'PASS' : 'FAIL'} ${route}\n`)
    if (!healthy) {
      const rerun = rerunCommand({
        calibrate: options.calibrate,
        cpuSlowdown: options.cpuSlowdown,
        dots,
        route,
        targetBenchmark: options.targetBenchmark
      })
      process.stdout.write(`  Repeat this route: ${rerun}\n`)
      if (!options.diagnostic)
        process.stdout.write(`  Repeat it with CPU calibration: ${rerunCommand({ calibrate: true, dots, route })}\n`)
    }
    if (!options.diagnostic) recordResult(route, healthy ? 'passed' : 'failed', performance.now() - routeStart)
    if (!healthy) failed = true
  }
} finally {
  await new Promise((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()))
  })

  if (results.length > 0) {
    process.stdout.write(`\n${siteName} mobile summary (measured / target):\n`)
    for (const { route, healthy, metrics, lcpLimit, benchmarkIndex } of results) {
      const detail = metrics
        ? `performance ${metrics.performance} / ${isStarterRoute(route) ? 0.95 : 0.9}, ` +
          `LCP ${Math.round(metrics.lcp)} / ${lcpLimit} ms, TBT ${Math.round(metrics.tbt)} / ${maxTotalBlockingTime} ms, ` +
          `benchmarkIndex ${benchmarkIndex === undefined ? 'unknown' : Math.round(benchmarkIndex)}`
        : 'no completed sample'
      process.stdout.write(`  ${healthy ? 'PASS' : 'FAIL'} ${route}: ${detail}\n`)
    }
  }
}

if (failed) {
  const scope = options.diagnostic ? `${siteName} diagnostic` : siteName
  throw new Error(`${scope} performance budgets failed. Inspect reports in ${reports}.`)
}
