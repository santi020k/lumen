// An opt-in local probe for comparing mobile interaction performance before and after a change.
// It serves only the local Dots and docs builds, blocks every other origin, and never gates CI.
import { readFile, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

import {
  compareReports,
  formatComparison,
  formatFixture,
  isLocalRequest,
  medianMetrics,
  memoryGrowth,
  mobileProfile,
  ProbeError,
  parseProbeArgs,
  probeUsage,
  readReport,
  sites,
  staticCandidates,
  summarizeFrames,
  summarizeLatencies
} from './lib/mobile-interactions.mjs'

/**
 * @typedef {import('./lib/mobile-interactions.mjs').Fixture} Fixture
 * @typedef {import('./lib/mobile-interactions.mjs').RunResult} RunResult
 * @typedef {{ opening: number[], openingDone: boolean, recording: number[] | null, latencies: number[],
 *   pointerStart: number | null }} Probe
 */

/** @param {unknown} error */
const message = error => (error instanceof Error ? error.message : String(error))

const root = fileURLToPath(new URL('../', import.meta.url))
/** @type {ReturnType<typeof parseProbeArgs>} */
let options

try {
  options = parseProbeArgs(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`${message(error)}\n`)
  process.exit(2)
}

const timeout = 30_000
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

if (options.help) {
  process.stdout.write(`${probeUsage}\n`)
  process.exit(0)
}

/**
 * Serves one build directory on a random local port.
 * @param {string} directory
 */
const serve = async directory => {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)

      for (const file of staticCandidates(directory, pathname)) {
        try {
          const body = await readFile(file)

          response.setHeader('Content-Type', Reflect.get(mime, path.extname(file)) ?? 'application/octet-stream')
          response.end(body)

          return
        } catch {
          // Try the next candidate, such as `/route/index.html` after `/route.html`.
        }
      }

      response.writeHead(404).end()
    } catch {
      response.writeHead(400).end()
    }
  })

  await new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve(undefined))
  })

  const address = server.address()

  if (!address || typeof address === 'string') throw new Error('Cannot resolve the local server address.')

  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve(undefined)))
      })
  }
}

/** @param {Fixture} fixture */
const requireBuild = async fixture => {
  const site = sites[fixture.site]
  const directory = path.join(root, site.directory)

  for (const file of staticCandidates(directory, fixture.route)) {
    try {
      await stat(file)

      return directory
    } catch {
      // Check the next candidate.
    }
  }

  throw new ProbeError(
    `${fixture.id}: ${fixture.route} is missing from ${site.directory}. Build it first with: ${site.build}`
  )
}

/**
 * Runs in the page before its own scripts. Times are milliseconds from navigation start.
 * @param {number} openingMs
 */
const installProbe = openingMs => {
  /** @type {Probe} */
  const probe = { opening: [], openingDone: false, recording: null, latencies: [], pointerStart: null }

  Object.defineProperty(window, '__lumenProbe', { value: probe })

  /** @param {number} time */
  const opening = time => {
    probe.opening.push(time)
    if (time < openingMs) requestAnimationFrame(opening)
    else probe.openingDone = true
  }

  requestAnimationFrame(opening)

  // The task after the next frame approximates paint time. This probe does not compute field INP.
  // Capture listeners see the tap even if a handler stops it.
  addEventListener(
    'pointerdown',
    event => {
      probe.pointerStart = event.timeStamp
    },
    { capture: true }
  )

  addEventListener(
    'click',
    event => {
      const start = probe.pointerStart ?? event.timeStamp

      probe.pointerStart = null

      requestAnimationFrame(() => {
        const channel = new MessageChannel()

        channel.port1.onmessage = () => {
          probe.latencies.push(performance.now() - start)
        }

        channel.port2.postMessage(undefined)
      })
    },
    { capture: true }
  )
}

/**
 * @param {import('@playwright/test').CDPSession} cdp
 * @returns {Promise<import('./lib/mobile-interactions.mjs').MemorySample | { unavailable: string }>}
 */
const sampleMemory = async cdp => {
  try {
    await cdp.send('HeapProfiler.enable')

    await cdp.send('HeapProfiler.collectGarbage')

    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    const { metrics } = await cdp.send('Performance.getMetrics')
    /** @param {string} name */
    const read = name => metrics.find(metric => metric.name === name)?.value ?? Number.NaN

    return { usedHeapBytes: usedSize, nodes: read('Nodes'), listeners: read('JSEventListeners') }
  } catch (error) {
    return { unavailable: `Chromium heap sampling failed: ${message(error)}` }
  }
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {Fixture} fixture
 * @param {import('./lib/mobile-interactions.mjs').Interaction} interaction
 * @param {number} count latencies expected after this tap
 */
const interact = async (page, fixture, interaction, count) => {
  const target = page.locator(interaction.selector)
  const found = await target.count()

  if (found !== 1) throw new ProbeError(`${fixture.id}: expected one ${interaction.selector}, found ${found}.`)

  try {
    await target.tap({ timeout })
  } catch (error) {
    throw new ProbeError(`${fixture.id}: cannot tap ${interaction.selector}: ${message(error)}`, { cause: error })
  }

  try {
    await page.waitForFunction(
      ([expect, total]) => {
        const element = document.querySelector(expect.selector)
        /** @type {Probe} */
        const probe = Reflect.get(window, '__lumenProbe')
        const actual = expect.attribute ? element?.getAttribute(expect.attribute) : element?.textContent?.trim()

        return actual === (expect.attribute ? expect.value : expect.text) && probe.latencies.length >= total
      },
      /** @type {const} */ ([interaction.expect, count]),
      { timeout }
    )
  } catch (error) {
    const state = await page.evaluate(
      ([expect]) => {
        const element = document.querySelector(expect.selector)
        /** @type {Probe} */
        const probe = Reflect.get(window, '__lumenProbe')

        return {
          actual: expect.attribute ? element?.getAttribute(expect.attribute) : element?.textContent?.trim(),
          latencies: probe.latencies.length
        }
      },
      /** @type {const} */ ([interaction.expect])
    )
    const wanted = interaction.expect.attribute
      ? `${interaction.expect.attribute}="${interaction.expect.value}"`
      : `text "${interaction.expect.text}"`

    throw new ProbeError(
      `${fixture.id}: tapping ${interaction.selector} did not give ${interaction.expect.selector} ${wanted} ` +
        `(found ${JSON.stringify(state.actual ?? null)}, ${state.latencies} of ${count} paint samples).`,
      { cause: error }
    )
  }
}

/**
 * One fresh mobile page load: opening frames, a touch scroll, then repeated taps.
 * @param {import('@playwright/test').Browser} browser
 * @param {Fixture} fixture
 * @param {string} origin
 * @param {Set<string>} blocked
 * @returns {Promise<RunResult>}
 */
const measureRun = async (browser, fixture, origin, blocked) => {
  const context = await browser.newContext({
    ...mobileProfile,
    reducedMotion: 'no-preference',
    serviceWorkers: 'block'
  })
  /** @type {string[]} */
  const errors = []

  try {
    await context.route('**/*', route => {
      const url = route.request().url()

      if (isLocalRequest(url, origin)) return route.continue()

      blocked.add(URL.canParse(url) ? new URL(url).origin : url)

      return route.abort('blockedbyclient')
    })

    await context.addInitScript(installProbe, options.openingMs)

    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)

    page.on('pageerror', error => errors.push(error.message))

    page.on('response', response => {
      const type = response.request().resourceType()

      if (response.status() >= 400 && ['document', 'script', 'stylesheet'].includes(type))
        errors.push(`${response.status()} for ${type} ${response.url()}`)
    })

    const assertHealthy = () => {
      if (errors.length > 0) throw new ProbeError(`${fixture.id}: the page failed: ${errors.join('; ')}`)
    }

    await cdp.send('Performance.enable')

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: options.cpuSlowdown })

    const response = await page.goto(origin + fixture.route, { waitUntil: 'domcontentloaded', timeout })

    if (!response?.ok())
      throw new ProbeError(`${fixture.id}: ${fixture.route} returned ${response?.status() ?? 'nothing'}.`)

    try {
      await page.waitForSelector(fixture.ready, { state: 'attached', timeout })
    } catch (error) {
      assertHealthy()
      throw new ProbeError(`${fixture.id}: ${fixture.ready} did not appear within ${timeout} ms.`, { cause: error })
    }

    await page.waitForFunction(
      () => /** @type {Probe} */ (Reflect.get(window, '__lumenProbe')).openingDone,
      undefined,
      {
        timeout: options.openingMs + timeout
      }
    )

    const opening = summarizeFrames(
      await page.evaluate(() => /** @type {Probe} */ (Reflect.get(window, '__lumenProbe')).opening),
      `${fixture.id} opening`
    )

    assertHealthy()

    await page.evaluate(() => {
      /** @type {Probe} */
      const probe = Reflect.get(window, '__lumenProbe')
      const frames = /** @type {number[]} */ ([])

      probe.recording = frames

      /** @param {number} time */
      const tick = time => {
        if (probe.recording !== frames) return
        frames.push(time)
        requestAnimationFrame(tick)
      }

      requestAnimationFrame(tick)
    })

    const { width, height } = mobileProfile.viewport
    const before = await page.evaluate(() => window.scrollY)

    await cdp.send('Input.synthesizeScrollGesture', {
      x: Math.round(width / 2),
      y: Math.round(height * 0.6),
      yDistance: -fixture.scrollViewports * height,
      speed: 1500,
      gestureSourceType: 'touch'
    })

    const { frames, moved } = await page.evaluate(start => {
      /** @type {Probe} */
      const probe = Reflect.get(window, '__lumenProbe')
      const recorded = probe.recording ?? []

      probe.recording = null

      return { frames: recorded, moved: window.scrollY - start }
    }, before)

    if (moved < height)
      throw new ProbeError(
        `${fixture.id}: the touch scroll moved ${Math.round(moved)} px, less than one ${height} px viewport.`
      )

    const scroll = summarizeFrames(frames, `${fixture.id} touch scroll`)

    assertHealthy()

    if (fixture.prepare) {
      await page.locator(fixture.prepare.scrollTo).scrollIntoViewIfNeeded({ timeout })

      try {
        await page.waitForSelector(fixture.prepare.ready, { state: 'attached', timeout })
      } catch (error) {
        assertHealthy()
        throw new ProbeError(`${fixture.id}: ${fixture.prepare.ready} did not appear within ${timeout} ms.`, {
          cause: error
        })
      }
    }

    let taps = 0
    const cycle = async () => {
      for (const interaction of fixture.interactions) await interact(page, fixture, interaction, ++taps)
    }

    // The warm-up cycle loads lazy code and leaves the page in the state the measured cycles start from.
    await cycle()

    const warmTaps = taps
    const memoryBefore = await sampleMemory(cdp)

    for (let index = 0; index < options.cycles; index++) await cycle()

    const memoryAfter = await sampleMemory(cdp)
    const latencies = await page.evaluate(() => /** @type {Probe} */ (Reflect.get(window, '__lumenProbe')).latencies)

    assertHealthy()

    return {
      opening,
      scroll,
      latency: summarizeLatencies(latencies.slice(warmTaps)),
      memory: memoryGrowth(memoryBefore, memoryAfter, options.cycles)
    }
  } finally {
    await context.close()
  }
}

/** @type {import('./lib/mobile-interactions.mjs').Report | undefined} */
let baseline

// Read the baseline first, so a bad path fails before minutes of measuring.
if (options.baseline) {
  try {
    baseline = readReport(await readFile(path.resolve(options.baseline), 'utf8'))
  } catch (error) {
    process.stderr.write(`Cannot read the baseline ${options.baseline}: ${message(error)}\n`)
    process.exit(2)
  }
}

const browser = await chromium.launch()
const profile = {
  browser: browser.version(),
  viewport: mobileProfile.viewport,
  deviceScaleFactor: mobileProfile.deviceScaleFactor,
  cpuSlowdown: options.cpuSlowdown,
  openingMs: options.openingMs,
  cycles: options.cycles,
  runs: options.runs
}
const report = {
  version: 1,
  generatedAt: new Date().toISOString(),
  profile,
  fixtures:
    /** @type {{ id: string, route: string, median: Record<string, number | null>, runs: RunResult[], blocked: string[] }[]} */ ([]),
  failures: /** @type {{ id: string, route: string, error: string }[]} */ ([])
}

try {
  for (const fixture of options.fixtures) {
    try {
      const server = await serve(await requireBuild(fixture))
      /** @type {Set<string>} */
      const blocked = new Set()
      /** @type {RunResult[]} */
      const runs = []

      try {
        for (let run = 1; run <= options.runs; run++) {
          if (!options.json) process.stdout.write(`${fixture.id} run ${run} of ${options.runs}\n`)
          runs.push(await measureRun(browser, fixture, server.origin, blocked))
        }
      } finally {
        await server.close()
      }

      const entry = { id: fixture.id, route: fixture.route, median: medianMetrics(runs), runs, blocked: [...blocked] }

      report.fixtures.push(entry)

      if (!options.json) process.stdout.write(`${formatFixture(entry)}\n`)
    } catch (error) {
      if (!(error instanceof ProbeError)) throw error
      report.failures.push({ id: fixture.id, route: fixture.route, error: error.message })
      process.stderr.write(`FAIL ${error.message}\n`)
    }
  }
} finally {
  await browser.close()
}

if (options.output) await writeFile(path.resolve(options.output), `${JSON.stringify(report, null, 2)}\n`)

if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)

if (baseline) {
  const comparison = formatComparison(compareReports(baseline, report))

  // Keep stdout pure JSON when --json is set.
  if (options.json) process.stderr.write(`${comparison}\n`)
  else process.stdout.write(`${comparison}\n`)
}

if (report.failures.length > 0) process.exitCode = 1
