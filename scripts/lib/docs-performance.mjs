// cspell:words bootup
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

import { JSDOM } from 'jsdom'

// Mobile Lighthouse 13.9.1 at v6.1.0 (4118695d9), rounded up to whole milliseconds.
// Cover the docs entry points, each starter layout and a post with sharing controls.
export const lcpLimits = new Map([
  ['/', 2104],
  ['/docs/icons', 1955],
  ['/docs/components/button', 2105],
  ['/guides/build-ui-with-ai', 1953],
  ['/starters/astro', 1207],
  ['/starters/astro/blog', 1203],
  ['/starters/astro/blog/accessible-defaults', 1203],
  ['/starters/astro/dashboard', 1358],
  ['/starters/astro/ecommerce', 1204],
  ['/starters/astro/portfolio', 1203]
])

// Keep all five Dots entry points within the 2.5 second mobile LCP target.
export const dotsLcpLimits = new Map([
  ['/', 2500],
  ['/showcase', 2500],
  ['/studio', 2500],
  ['/docs', 2500],
  ['/explore', 2500]
])

// The shared limit is the smallest v6.1 response (/404). For the routes that outgrew
// their v6.1 limits, see the 7.1 and 7.2 measurements in docs/import-and-icon-performance.md.
const pageLimits = new Map([
  ['/changelog', 228234],
  ['/docs/components', 179350],
  ['/docs/components/button', 161200],
  ['/docs/components/data-table', 145250],
  ['/docs/components/line-chart', 138900],
  ['/docs/components/phone-input', 140700],
  ['/docs/components/qrcode', 153400],
  ['/docs/components/seat-map', 151050],
  ['/docs/components/table', 158650],
  ['/docs/components/world-map', 515350],
  ['/docs/forms', 145050],
  ['/docs/motion-playground', 148950],
  ['/docs/parity', 147200],
  ['/docs/web/consumer-workflows', 144500],
  ['/docs/web/world-map', 249662],
  ['/docs/web/world-map/destinations', 257602],
  ['/playground', 186150],
  ['/starters/astro', 100700],
  ['/starters/astro/blog', 73750],
  ['/starters/astro/blog/a-design-process-that-fits-on-one-page', 77750],
  ['/starters/astro/blog/accessible-defaults', 78000],
  ['/starters/astro/blog/start-with-the-page-you-need', 77700],
  ['/starters/astro/blog/theme-with-semantic-tokens', 77950],
  ['/starters/astro/blog/write-posts-in-markdown', 77950],
  ['/starters/astro/dashboard', 101400],
  ['/starters/astro/ecommerce', 85650],
  ['/starters/astro/portfolio', 91700]
])

// Dots HTML and linked CSS measured in the 7.2 production build, with room for copy changes.
// Home measured 34 KB, Studio 49 KB, Docs 29 KB and component guides at most 44 KB.
const dotsPageLimits = new Map([
  ['/', 40000],
  ['/studio', 55000],
  ['/docs', 34000],
  ['/explore', 50000]
])

/** @param {string} directory Static site output. */
export const measurePageSizes = async (directory, dots = false) => {
  /** @type {Map<string, number>} */
  const styles = new Map()
  const pages = []

  for (const file of await readdir(directory, { recursive: true })) {
    const relative = file.split(path.sep).join('/')
    if (!relative.endsWith('.html') || relative.startsWith('internal/') || relative.startsWith('native-previews/'))
      continue

    const pathName = relative === 'index.html' ? '/' : `/${relative.slice(0, -5)}`
    const route = dots && pathName.endsWith('/index') ? pathName.slice(0, -6) : pathName
    const html = await readFile(path.join(directory, file), 'utf8')
    const end = html.indexOf('</head>')
    const head = JSDOM.fragment(end < 0 ? html : html.slice(0, end))
    const hrefs = new Set(
      Array.from(head.querySelectorAll('link[rel="stylesheet"][href]'), link => link.getAttribute('href'))
    )
    let bytes = gzipSync(html).length

    for (const href of hrefs) {
      if (!href || !/^\/_astro\/[\w.-]+\.css$/u.test(href)) continue
      let size = styles.get(href)
      if (size === undefined) {
        size = gzipSync(await readFile(path.join(directory, href))).length
        styles.set(href, size)
      }
      bytes += size
    }

    pages.push({ route, bytes, limit: dots ? (dotsPageLimits.get(route) ?? 50000) : (pageLimits.get(route) ?? 132036) })
  }

  return pages
}

/**
 * One cold run normally suffices. A timing miss needs two consecutive clean
 * measurements on that route. Other failures and thrown errors are final.
 * @param {(attempt: number) => Promise<'pass' | 'timing' | 'fail'>} measure
 */
export const confirmRouteTiming = async measure => {
  const first = await measure(1)
  if (first !== 'timing') return first === 'pass'
  return (await measure(2)) === 'pass' && (await measure(3)) === 'pass'
}

/** Lighthouse's default mobile CPU slowdown. Required audits always use it. */
export const standardCpuSlowdown = 4

// GitHub-hosted ubuntu-latest runners reported a Lighthouse 13.9.1 benchmarkIndex near 2500 in
// Docs Performance runs, while a fast workstation reports about 4500 and so hides blocking time.
export const githubBenchmarkIndex = 2500

export const maxTotalBlockingTime = 200

// Fast local diagnosis covers the routes that missed CI budgets most often: the largest
// component guide, the Astro starter and the Dots home page.
export const diagnosticRoutes = { docs: ['/docs/components/button', '/starters/astro'], dots: ['/'] }

export const buildCommands = {
  docs: 'pnpm run docs:build',
  dots: 'pnpm exec turbo run build --filter=@santi020k/lumen-dots-site'
}

/** @param {string} route */
export const isStarterRoute = route => route === '/starters/astro' || route.startsWith('/starters/astro/')

/**
 * Estimate the runner's mobile profile from the local and hosted benchmark scores.
 * This changes the CPU multiplier only. It cannot reproduce runner load or disk timing.
 * @param {number} localIndex
 * @param {number} [targetIndex]
 */
export const calibrateCpuSlowdown = (localIndex, targetIndex = githubBenchmarkIndex) => {
  if (!Number.isFinite(localIndex) || localIndex <= 0) throw new Error(`Invalid local benchmarkIndex: ${localIndex}`)
  if (!Number.isFinite(targetIndex) || targetIndex <= 0)
    throw new Error(`Invalid target benchmarkIndex: ${targetIndex}`)
  const scaled = Math.round(((standardCpuSlowdown * localIndex) / targetIndex) * 100) / 100
  return Math.min(20, Math.max(standardCpuSlowdown, scaled))
}

/**
 * @param {string} name
 * @param {string} value
 * @param {number} min
 * @param {number} max
 */
const readNumber = (name, value, min, max) => {
  if (!/^\d{1,6}(?:\.\d{1,2})?$/u.test(value))
    throw new Error(`${name} must be a number, got ${JSON.stringify(value)}.`)
  const number = Number(value)
  if (number < min || number > max) throw new Error(`${name} must be between ${min} and ${max}, got ${number}.`)
  return number
}

/**
 * Parses `check-docs-performance.mjs` arguments. Without arguments the script runs the required
 * full audit. `--route`, `--cpu-slowdown` and `--calibrate` select an opt-in diagnostic run.
 * @param {string[]} argv
 */
export const parsePerformanceArgs = argv => {
  let dots = false
  let calibrate = false
  /** @type {number | undefined} */
  let cpuSlowdown
  /** @type {number | undefined} */
  let targetBenchmark
  /** @type {string[]} */
  const routes = []

  for (const argument of argv) {
    if (argument === '--') continue
    if (argument === '--dots') dots = true
    else if (argument === '--calibrate') calibrate = true
    else if (argument.startsWith('--route=')) routes.push(argument.slice('--route='.length))
    else if (argument.startsWith('--cpu-slowdown='))
      cpuSlowdown = readNumber('--cpu-slowdown', argument.slice('--cpu-slowdown='.length), standardCpuSlowdown, 20)
    else if (argument.startsWith('--target-benchmark='))
      targetBenchmark = readNumber('--target-benchmark', argument.slice('--target-benchmark='.length), 100, 100000)
    else throw new Error(`Unknown argument ${JSON.stringify(argument)}.`)
  }

  if (calibrate && cpuSlowdown !== undefined) throw new Error('Use either --calibrate or --cpu-slowdown, not both.')
  if (targetBenchmark !== undefined && !calibrate) throw new Error('--target-benchmark needs --calibrate.')

  const limits = dots ? dotsLcpLimits : lcpLimits
  for (const route of routes) {
    if (!limits.has(route))
      throw new Error(
        `Unknown ${dots ? 'Dots' : 'Docs'} route ${JSON.stringify(route)}. Use one of ${[...limits.keys()].join(', ')}.`
      )
  }

  const selected = routes.length > 0 ? [...new Set(routes)] : [...limits.keys()]

  return {
    calibrate,
    cpuSlowdown,
    diagnostic: routes.length > 0 || calibrate || cpuSlowdown !== undefined,
    dots,
    routes: selected,
    targetBenchmark: targetBenchmark ?? githubBenchmarkIndex
  }
}

/**
 * @typedef {{ accessibility: number, bestPractices: number, cls: number, lcp: number, performance: number, seo: number, tbt: number }} RouteMetrics
 * @typedef {{ metric: string, measured: number, target: string, kind: 'stable' | 'timing' }} BudgetMiss
 */

/**
 * Applies the required budgets to one Lighthouse sample and lists every miss with its target.
 * @param {RouteMetrics} metrics
 * @param {{ route: string, lcpLimit: number }} budget
 */
export const evaluateSample = (metrics, { route, lcpLimit }) => {
  const starter = isStarterRoute(route)
  const minimumPerformance = starter ? 0.95 : 0.9
  /** @type {BudgetMiss[]} */
  const misses = []
  /**
   * @param {boolean} ok
   * @param {string} metric
   * @param {number} measured
   * @param {string} target
   * @param {'stable' | 'timing'} kind
   */
  const expect = (ok, metric, measured, target, kind) => {
    if (!ok) misses.push({ metric, measured, target, kind })
  }

  if (starter) expect(metrics.bestPractices === 1, 'best-practices', metrics.bestPractices, '1', 'stable')
  expect(metrics.accessibility === 1, 'accessibility', metrics.accessibility, '1', 'stable')
  expect(metrics.seo === 1, 'seo', metrics.seo, '1', 'stable')
  expect(metrics.cls <= 0.1, 'cls', metrics.cls, 'at most 0.1', 'stable')
  expect(
    metrics.performance >= minimumPerformance,
    'performance',
    metrics.performance,
    `at least ${minimumPerformance}`,
    'timing'
  )
  expect(metrics.lcp <= lcpLimit, 'lcp', metrics.lcp, `at most ${lcpLimit} ms`, 'timing')
  expect(metrics.tbt <= maxTotalBlockingTime, 'tbt', metrics.tbt, `at most ${maxTotalBlockingTime} ms`, 'timing')

  return {
    misses,
    stable: misses.every(miss => miss.kind !== 'stable'),
    timely: misses.every(miss => miss.kind !== 'timing')
  }
}

/** @param {BudgetMiss} miss */
export const formatMiss = ({ metric, measured, target }) => {
  const value = ['lcp', 'tbt'].includes(metric)
    ? `${Math.round(measured)} ms`
    : String(Math.round(measured * 1000) / 1000)
  return `${metric} measured ${value}, target ${target}`
}

/**
 * @param {unknown} value
 * @param {string[]} keys
 * @returns {unknown}
 */
const pick = (value, keys) => {
  let current = value
  for (const key of keys) {
    if (typeof current !== 'object' || current === null) return
    current = Reflect.get(current, key)
  }
  return current
}

/** @param {unknown} report */
export const readBenchmarkIndex = report => {
  const index = pick(report, ['environment', 'benchmarkIndex'])
  return typeof index === 'number' && Number.isFinite(index) && index > 0 ? index : undefined
}

/**
 * The CPU slowdown Lighthouse applied, which confirms that a diagnostic profile took effect.
 * @param {unknown} report
 */
export const readCpuSlowdown = report => {
  const multiplier = pick(report, ['configSettings', 'throttling', 'cpuSlowdownMultiplier'])
  return typeof multiplier === 'number' && Number.isFinite(multiplier) ? multiplier : undefined
}

/** @param {unknown} value */
const describeUrl = value => {
  if (typeof value !== 'string' || value.length === 0) return 'unattributed'
  try {
    const url = new URL(value)
    return url.pathname.length > 80 ? `…${url.pathname.slice(-79)}` : url.pathname
  } catch {
    return value.slice(0, 80)
  }
}

/**
 * Lists the largest main-thread costs from a Lighthouse report, so a blocking-time miss names
 * the scripts to inspect without opening the JSON.
 * @param {unknown} report
 * @param {number} [limit]
 */
export const summarizeMainThread = (report, limit = 3) => {
  /** @param {string} audit @param {string} field */
  const top = (audit, field) => {
    const items = pick(report, ['audits', audit, 'details', 'items'])
    if (!Array.isArray(items)) return []
    return items
      .map(item => ({ ms: Number(pick(item, [field])), url: describeUrl(pick(item, ['url'])) }))
      .filter(item => Number.isFinite(item.ms) && item.ms > 0)
      .sort((left, right) => right.ms - left.ms)
      .slice(0, limit)
      .map(item => `${item.url} ${Math.round(item.ms)} ms`)
  }

  return { scriptCosts: top('bootup-time', 'scripting'), longTasks: top('long-tasks', 'duration') }
}

/**
 * Builds the command that repeats one route. Routes come from the budget maps, never from input.
 * @param {{ dots: boolean, route: string, cpuSlowdown?: number, calibrate?: boolean, targetBenchmark?: number }} options
 */
export const rerunCommand = ({ dots, route, cpuSlowdown, calibrate, targetBenchmark }) => {
  const limits = dots ? dotsLcpLimits : lcpLimits
  if (!limits.has(route)) throw new Error(`Unknown route ${route}.`)
  const args = ['node', 'scripts/check-docs-performance.mjs']
  if (dots) args.push('--dots')
  args.push(`--route=${route}`)
  if (calibrate) {
    args.push('--calibrate')
    if (targetBenchmark !== undefined && targetBenchmark !== githubBenchmarkIndex)
      args.push(`--target-benchmark=${targetBenchmark}`)
  } else if (cpuSlowdown !== undefined) args.push(`--cpu-slowdown=${cpuSlowdown}`)
  return args.join(' ')
}

/**
 * Parses `diagnose-mobile-performance.mjs` arguments.
 * @param {string[]} argv
 */
export const parseDiagnosticArgs = argv => {
  /** @type {('docs' | 'dots')[]} */
  let sites = ['docs', 'dots']
  let build = false
  let standard = false
  /** @type {string[]} */
  const passthrough = []

  for (const argument of argv) {
    if (argument === '--') continue
    if (argument === '--build') build = true
    else if (argument === '--standard') standard = true
    else if (argument === '--site=docs') sites = ['docs']
    else if (argument === '--site=dots') sites = ['dots']
    else if (argument === '--site=all') sites = ['docs', 'dots']
    else if (argument.startsWith('--target-benchmark=') || argument.startsWith('--cpu-slowdown='))
      passthrough.push(argument)
    else throw new Error(`Unknown argument ${JSON.stringify(argument)}.`)
  }

  if (standard && passthrough.length > 0)
    throw new Error('--standard already uses the 4x CPU slowdown. Remove the CPU options.')
  /** @type {string[]} */
  let profile = []
  if (!standard) {
    const fixed = passthrough.some(argument => argument.startsWith('--cpu-slowdown='))
    profile = fixed ? passthrough : ['--calibrate', ...passthrough]
  }

  return sites.map(site => {
    const args = [
      ...(site === 'dots' ? ['--dots'] : []),
      ...diagnosticRoutes[site].map(route => `--route=${route}`),
      ...profile
    ]
    // Validate the combined arguments the same way the audit script will.
    parsePerformanceArgs(args)
    return { args, build, site }
  })
}
