// node scripts/benchmark-dots.mjs <baseline commit> [chrome]
// Compare the same browser, device and viewport. Timings measure script and Canvas
// submission, excluding deferred rasterization, display refresh and the pixel checks.
// Add --live after the browser channel to also measure animation callback intervals.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { chromium } from '@playwright/test'

const revision = process.argv[2]
if (!revision) throw new Error('Supply the baseline commit to compare against')
const base = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`], {
  encoding: 'utf8'
}).trim()
const channel = process.argv.slice(3).find(arg => arg !== '--live')
const browser = await chromium.launch(channel ? { channel } : {})
try {
  const page = await browser.newPage()
  await page.route('http://dots.test/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Dot benchmark</title>' })
    const match = /^\/(before|after)\/(dot-[a-z-]+)\.js$/.exec(path)
    if (!match) return route.abort()
    const file = `packages/core/src/${match[2]}.ts`
    const source =
      match[1] === 'before'
        ? execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8' })
        : readFileSync(file, 'utf8')
    return route.fulfill({ contentType: 'text/javascript', body: stripTypeScriptTypes(source) })
  })
  await page.goto('http://dots.test/')
  process.stdout.write(`${browser.version()} ${base} vs working tree, median milliseconds\n`)
  for (const width of [1120, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 })
    const options = { width, live: process.argv.includes('--live') }
    const result = await page.evaluate(async ({ width, live }) => {
      const load = async version => {
        const prefix = `/${version}/`
        const { createDotRenderer } = await import(`${prefix}dot-renderer.js`)
        const { readDotProject, dotArtPatterns, dotBrushes } = await import(`${prefix}dot-composition.js`)
        const { layoutDotPattern } = await import(`${prefix}dot-field-pattern.js`)
        const { dotDetailWeight } = await import(`${prefix}dot-clock.js`)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = width === 390 ? 390 : 620
        return {
          canvas,
          dotArtPatterns,
          dotBrushes,
          layoutDotPattern,
          dotDetailWeight,
          renderer: config => createDotRenderer(readDotProject(config))
        }
      }
      const versions = await Promise.all(['before', 'after'].map(load))
      const { encodePicture } = await import(new URL('/before/dot-picture.js', location.origin).href)
      const picture = {
        pattern: 'image',
        imageStyle: 'afterglow',
        density: 20000,
        pixels: encodePicture(
          Array.from({ length: 20000 }, (_, i) => ({
            x: (i % 160) * 6.4,
            y: Math.floor(i / 160) * 8,
            rgb: (i * 7841) % 16777216,
            radius: 2 + (i % 4),
            glint: i % 5 ? 0 : 0.8
          }))
        ),
        brilliance: 0.7,
        flow: 0.65,
        flowDirection: 35,
        dispersion: 0.4,
        gesture: 'swirl'
      }
      const timings = {}
      const measure = (name, setup, loops = 1) => {
        const pair = versions.map(setup)
        const samples = [[], []]
        for (let frame = 0; frame < 65; frame++) {
          for (let step = 0; step < 2; step++) {
            const which = (frame + step) % 2
            const render = pair[which]
            const start = performance.now()
            for (let i = 0; i < loops; i++) render(frame)
            if (frame >= 15) samples[which].push((performance.now() - start) / loops)
          }
        }
        const [before, after] = samples.map(list => list.sort((a, b) => a - b)[25])
        timings[name] = { before: before.toFixed(3), after: after.toFixed(3) }
      }
      for (const [pattern, density, shape] of [
        ['sphere', 1000, 'circle'],
        ['globe', 4000, 'circle'],
        ['network', 4000, 'square'],
        ['galaxy', 4000, 'star'],
        ['orbit', 4000, 'ring'],
        ['knot', 4000, 'circle'],
        ['wave', 4000, 'circle'],
        ['ribbon', 20000, 'circle']
      ]) {
        measure(pattern, ({ canvas, renderer }) => {
          const scene = { pattern, shape, density, seconds: 3 }
          const morph = pattern === 'wave'
          const render = renderer({
            scenes: morph ? [scene, { ...scene, pattern: 'knot', duration: 1 }] : [scene],
            layers: pattern === 'knot' ? [scene, scene] : []
          })
          return frame => render(canvas, morph ? 2 + frame / 70 : frame / 30, { x: 0.4, y: 0.6, age: 0.12 })
        })
      }
      measure('flowing picture', ({ canvas, renderer }) => {
        const render = renderer(picture)
        return frame => render(canvas, frame / 30, { x: 0.45, y: 0.55, age: 0.25 })
      })
      measure('hidden scroll frame', ({ canvas, renderer }) => {
        const render = renderer(picture)
        return frame => render(canvas, frame / 30, undefined, false, 0.2, 0)
      })
      for (const detail of [1, 0.35])
        measure(
          `field ${detail}`,
          ({ layoutDotPattern, dotDetailWeight }) => {
            const field = layoutDotPattern('knot', width, width === 390 ? 390 : 620, 'high', [
              { left: 100, top: 100, right: 400, bottom: 400 }
            ])
            return frame => {
              field.project(0.033, frame / 30, false, detail)
              let total = 0
              for (let i = 0; i < field.dots.length; i++)
                if (dotDetailWeight(detail, i)) total += field.dots[i].presence
              if (!Number.isFinite(total)) throw new Error('Invalid projection')
            }
          },
          20
        )
      for (const pattern of ['wave', 'orbit', 'knot']) {
        const fields = versions.map(({ layoutDotPattern }) =>
          layoutDotPattern(pattern, width, 390, 'high', [{ left: 50, top: 100, right: 240, bottom: 280 }])
        )
        for (const detail of [1, 0.35, 0.72, 1]) {
          const [before, after] = fields.map(field => {
            field.project(0.033, detail * 5, false, detail)
            return JSON.stringify(field.dots.filter((_, i) => versions[0].dotDetailWeight(detail, i)))
          })
          if (before !== after) throw new Error(`Field mismatch for ${pattern} at detail ${detail}`)
        }
      }
      // Compare RGBA values on separate canvases after timing the renderer.
      const surfaces = versions.map(({ canvas }) => {
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        return copy
      })
      const pixels = canvas =>
        new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer)
      const matches = (a, b) => a.length === b.length && a.every((value, index) => value === b[index])
      let frames = 0
      const { dotArtPatterns, dotBrushes } = versions[0]
      for (const [i, pattern] of dotArtPatterns.entries()) {
        const scene = {
          pattern,
          shape: dotBrushes[i % dotBrushes.length],
          density: 1000,
          seconds: 3,
          glow: i === 2 ? 2 : 0
        }
        const pair = versions.map(({ renderer }) =>
          renderer({ scenes: [scene, { ...scene, pattern: 'knot', duration: 1 }] })
        )
        for (const time of [0, 1.4, 2.3, 2.7]) {
          const [before, after] = surfaces.map((canvas, j) => {
            pair[j](canvas, time, time ? { x: 0.45, y: 0.55, age: 0.25 } : undefined)
            return pixels(canvas)
          })
          if (!matches(before, after)) throw new Error(`Canvas mismatch at ${width}px for ${pattern} at ${time}s`)
          frames++
        }
      }
      // Exercise scroll sampling, export metadata, assembly, seeking and cached still layers.
      const photo = { ...picture, flow: 0, glow: 2, bloom: 0.6, bloomTint: 0.3 }
      const ribbon = {
        pattern: 'ribbon',
        density: 20000,
        seconds: 3,
        keyframes: [{ property: 'density', at: 1, value: 12000 }]
      }
      for (const config of [
        picture,
        photo,
        { scenes: [ribbon, picture], layers: [{ pattern: 'orbit' }], playback: 'reverse' },
        { scenes: [ribbon], layers: [photo] }
      ]) {
        const pair = versions.map(({ renderer }) => renderer(config))
        for (const [head, assembly, collect] of [
          [0, 1, false],
          [0.15, 0, false],
          [0.17, 0.02, false],
          [0.18, 0.05, false],
          [0.19, 0.07, false],
          [0.2, 1, false],
          [0.49, 0.7, false],
          [0.48, 0.45, 'particles'],
          [0.4, 1, true],
          [0.9, 1, false]
        ]) {
          const [before, after] = surfaces.map((canvas, j) => {
            const ink = pair[j](canvas, head * 3, { x: 0.4, y: 0.5, age: -1 }, collect, head, assembly)
            if (collect && !ink.length) throw new Error('Expected sampled particles')
            return {
              pixels: pixels(canvas),
              ink: JSON.stringify(ink, (key, value) => (key === 'drift' ? value(0.75) : value))
            }
          })
          if (before.ink !== after.ink || !matches(before.pixels, after.pixels))
            throw new Error(`Picture or ribbon mismatch at ${width}px and position ${head}`)
          frames++
        }
      }
      // Exercise layer clocks across a loop boundary, including network vector strokes.
      const layered = versions.map(({ renderer }) =>
        renderer({
          scenes: [{ pattern: 'network', density: 400, seconds: 2 }],
          layers: [{ pattern: 'ribbon', density: 4000, seconds: 3.5 }]
        })
      )
      for (const time of [0, 1.99, 2, 2.01, 3.5, 4.25]) {
        const [before, after] = surfaces.map((canvas, j) => {
          const ink = layered[j](canvas, time, undefined, true)
          if (!ink.at(-1)?.network?.segments.length) throw new Error('Missing network strokes')
          return { ink: JSON.stringify(ink), pixels: pixels(canvas) }
        })
        if (before.ink !== after.ink || !matches(before.pixels, after.pixels))
          throw new Error(`Layer mismatch at ${time}s`)
        frames++
      }
      const cadence = {}
      if (live) {
        // Keep one visible canvas at a time. Reverse the order on the second pass.
        for (const [name, config] of [
          ['ribbon', { pattern: 'ribbon', density: 20000 }],
          ['picture', picture]
        ]) {
          const samples = [[], []]
          for (const index of [0, 1, 1, 0]) {
            const { canvas, renderer } = versions[index]
            const render = renderer(config)
            document.body.replaceChildren(canvas)
            let previous
            for (let frame = 0; frame < 75; frame++) {
              const now = await new Promise(resolve => requestAnimationFrame(resolve))
              if (frame >= 15) samples[index].push(now - previous)
              previous = now
              render(canvas, frame / 60, { x: 0.45, y: 0.55, age: 0.25 })
            }
            canvas.remove()
          }
          const [before, after] = samples.map(list => {
            const mean = list.reduce((sum, ms) => sum + ms, 0) / list.length
            const sorted = list.sort((a, b) => a - b)
            return {
              callbacksPerSecond: Number((1000 / mean).toFixed(1)),
              p95IntervalMs: Number(sorted[Math.ceil(list.length * 0.95) - 1].toFixed(1))
            }
          })
          cadence[name] = { before, after }
        }
      }
      return { timings, frames, cadence }
    }, options)
    process.stdout.write(`${width}px ${result.frames} matching frames\n`)
    if (options.live) process.stdout.write(`Animation intervals ${JSON.stringify(result.cadence)}\n`)
    process.stdout.write(`${JSON.stringify(result.timings, null, 2)}\n`)
  }
} finally {
  await browser.close()
}
