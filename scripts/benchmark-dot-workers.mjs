// node scripts/benchmark-dot-workers.mjs <baseline commit> [chrome] [--software]
// Use --software to compare both paths with deterministic software rasterization.
// The normal run also measures the browser's default presentation path.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { chromium } from '@playwright/test'

const revision = process.argv[2]
if (!revision) throw new Error('Supply the baseline commit')
const base = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`], {
  encoding: 'utf8'
}).trim()
const channel = process.argv.slice(3).find(arg => arg !== '--software')
const browser = await chromium.launch({
  ...(channel ? { channel } : {}),
  args: process.argv.includes('--software') ? ['--disable-accelerated-2d-canvas'] : []
})
try {
  const page = await browser.newPage()
  let samplers = 0
  page.on('worker', worker => {
    if (worker.url().endsWith('studio-sampling.worker.ts')) samplers++
  })
  page.on('pageerror', error => process.stderr.write(`${error.message}\n`))
  await page.route('http://dots.test/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Workers</title>' })
    const match = /^\/(before|after)\/([a-z-]+(?:\.generated|\.worker)?)\.[jt]s$/.exec(path)
    if (!match) return route.abort()
    const folder = match[2].startsWith('studio-') ? 'apps/docs/src/lib' : 'packages/core/src'
    const file = `${folder}/${match[2]}.ts`
    const source =
      match[1] === 'before'
        ? execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8' })
        : readFileSync(file, 'utf8')
    return route.fulfill({
      contentType: 'text/javascript',
      body: stripTypeScriptTypes(source).replaceAll('@santi020k/lumen-core/dot-studio', './dot-sampling.js')
    })
  })
  await page.goto('http://dots.test/')
  process.stdout.write(`${browser.version()} baseline ${base}\n`)
  const metrics = await page.evaluate(async () => {
    const { readDotProject } = await import(new URL('/after/dot-composition.js', location.origin).href)
    const { encodePicture } = await import(new URL('/after/dot-picture.js', location.origin).href)
    const { createDotRenderer } = await import(new URL('/before/dot-renderer.js', location.origin).href)
    const { startDotWorker } = await import(new URL('/after/dot-worker.js', location.origin).href)
    const picture = {
      pattern: 'image',
      density: 20000,
      flow: 0.55,
      brilliance: 0.65,
      gesture: 'swirl',
      pixels: encodePicture(
        Array.from({ length: 20000 }, (_, i) => ({
          x: (i % 160) * 6.4,
          y: Math.floor(i / 160) * 8,
          radius: 2 + (i % 4),
          glint: i % 5 ? 0 : 0.8,
          rgb: (i * 7841) % 16777216
        }))
      )
    }
    const ribbon = { pattern: 'ribbon', density: 20000 }
    const results = []
    const median = list => Number(list.sort((a, b) => a - b)[Math.floor(list.length / 2)].toFixed(2))
    for (const width of [1120, 390]) {
      const height = width === 390 ? 390 : 620
      for (const [name, config] of [
        ['ribbon', ribbon],
        ['picture', picture],
        ['transition', { scenes: [ribbon, picture] }]
      ]) {
        const project = readDotProject(config)
        const before = createDotRenderer(project)
        const control = createDotRenderer(project)
        const surfaces = [0, 1, 2].map(() => {
          const c = document.createElement('canvas')
          c.width = width
          c.height = height
          return c
        })
        const ctx = surfaces[1].getContext('2d')
        const sync = [],
          main = [],
          wall = []
        let done
        let presentCost = 0
        const worker = startDotWorker(project, undefined, bitmap => {
          const start = performance.now()
          ctx.globalCompositeOperation = 'copy'
          ctx.drawImage(bitmap, 0, 0)
          presentCost = performance.now() - start
          done()
        })
        if (!worker) throw new Error('Worker unavailable')
        let mismatches = 0,
          differingPixels = 0,
          controlPixels = 0
        try {
          for (let i = 0; i < 36; i++) {
            const time = 2 + i / 30
            const touch = { x: 0.34, y: 0.48, age: i / 100 }
            const ready = new Promise(resolve => {
              done = resolve
            })
            const request = { width, height, time, touch }
            let start = performance.now()
            before(surfaces[0], time, touch)
            if (i >= 6) sync.push(performance.now() - start)
            start = performance.now()
            while (!worker.draw(request)) {
              if (performance.now() - start > 3000) throw new Error('Worker failed to start')
              await new Promise(resolve => setTimeout(resolve, 5))
            }
            const submit = performance.now() - start
            const timeout = setTimeout(() => done(false), 3000)
            if ((await ready) === false) throw new Error('Worker timed out')
            clearTimeout(timeout)
            if (i >= 6) {
              wall.push(performance.now() - start)
              main.push(submit + presentCost)
            }
            if (i % 7 === 0) {
              control(surfaces[2], time, touch)
              const [a, b, c] = surfaces.map(c => {
                const copy = document.createElement('canvas')
                copy.width = width
                copy.height = height
                const pixels = copy.getContext('2d', { willReadFrequently: true })
                pixels.drawImage(c, 0, 0)
                return new Uint32Array(pixels.getImageData(0, 0, width, height).data.buffer)
              })
              let count = 0
              for (let j = 0; j < a.length; j++) {
                if (a[j] !== b[j]) count++
                if (a[j] !== c[j]) controlPixels++
              }
              if (count) mismatches++
              differingPixels += count
            }
          }
        } finally {
          worker.stop()
        }
        results.push({
          name,
          width,
          sync: median(sync),
          main: median(main),
          wall: median(wall),
          mismatches,
          differingPixels,
          controlPixels
        })
      }
    }
    return results
  })
  process.stdout.write(`${JSON.stringify(metrics)}\n`)
  if (metrics.some(row => row.mismatches)) process.exitCode = 1
  const sampling = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 1024
    const context = canvas.getContext('2d')
    const gradient = context.createRadialGradient(400, 500, 10, 512, 512, 600)
    gradient.addColorStop(0, '#ffd688')
    gradient.addColorStop(1, '#281160')
    context.fillStyle = gradient
    context.fillRect(0, 0, 1024, 1024)
    const file = await new Promise(resolve => canvas.toBlob(resolve))
    const results = []
    for (const style of ['photo', 'afterglow']) {
      let expected
      for (const version of ['before', 'after']) {
        const { samplePhoto } = await import(`/${version}/studio-input.js`)
        const gaps = []
        const times = []
        for (let i = 0; i < 4; i++) {
          const start = performance.now()
          let last = start,
            gap = 0
          const sample = () => {
            const now = performance.now()
            gap = Math.max(gap, now - last)
            last = now
          }
          const interval = setInterval(sample, 4)
          const result = await samplePhoto(file, style)
          sample()
          clearInterval(interval)
          if (!expected) expected = result
          if (expected.pixels !== result.pixels || expected.density !== result.density)
            throw new Error('Sampling mismatch')
          if (i) {
            times.push(last - start)
            gaps.push(gap)
          }
        }
        const median = list => Math.round(list.sort((a, b) => a - b)[1])
        results.push({
          style,
          version,
          totalMs: median(times),
          longestTimerGapMs: median(gaps),
          density: expected.density
        })
      }
    }
    return results
  })
  if (samplers !== 8) throw new Error('Photo worker did not start for each import')
  process.stdout.write(`${JSON.stringify(sampling)}\n`)

  for (const width of [1120, 390]) {
    await page.setViewportSize({ width, height: 800 })
    for (const mode of ['normal', 'blocked', 'unavailable']) {
      await page.goto('http://dots.test/')
      const metrics = await page.evaluate(async mode => {
        const { bindDotComposition, readDotFrame } = await import(new URL('/after/dot-studio.js', location.origin).href)
        const root = document.createElement('div')
        root.innerHTML = '<button>Play the particle animation from the beginning</button>'
        root.style.height = '360px'
        root.dataset.config = JSON.stringify({ pattern: 'ribbon', density: 20000 })
        document.body.append(root)
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
        const WorkerImpl = window.Worker
        let starts = 0,
          ends = 0,
          messages = 0
        window.Worker =
          mode === 'unavailable'
            ? undefined
            : class extends WorkerImpl {
                constructor(...args) {
                  if (mode === 'blocked') throw new Error('Blocked worker')
                  super(...args)
                  starts++
                  this.addEventListener('message', () => messages++)
                }
                terminate() {
                  ends++
                  super.terminate()
                }
              }
        const stop = bindDotComposition(root)
        await wait(800)
        const canvas = root.querySelector('canvas')
        if (root.dataset.dots !== 'live' || readDotFrame(root).particles.length !== 20000)
          throw new Error('Missing live scene')
        if (mode === 'normal' && messages < 3) throw new Error('Worker inactive')
        root.dataset.position = '0.37'
        await wait(150)
        const still = canvas.toDataURL()
        await wait(120)
        if (still !== canvas.toDataURL() || starts !== ends) throw new Error('Seek overwritten')
        delete root.dataset.position
        await wait(220)
        root.dataset.uiMotion = 'reduce'
        await wait(180)
        const reduced = canvas.toDataURL()
        await wait(100)
        if (reduced !== canvas.toDataURL() || starts !== ends) throw new Error('Reduced motion failure')
        root.querySelector('button').focus()
        if (document.activeElement.tagName !== 'BUTTON') throw new Error('lost focus')
        stop()
        if (root.querySelector('canvas') || readDotFrame(root) || starts !== ends) throw new Error('Cleanup failure')
        return { mode, starts, ends, messages }
      }, mode)
      process.stdout.write(`${JSON.stringify({ width, ...metrics })}\n`)
    }
  }
} finally {
  await browser.close()
}
