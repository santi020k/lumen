// node scripts/benchmark-dots.mjs <baseline commit> [chrome]
// Compare the same browser, device and viewport. Timings measure script and Canvas
// submission, excluding deferred rasterization, display refresh and the pixel checks.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { chromium } from '@playwright/test'

const revision = process.argv[2]
if (!revision) throw new Error('Supply the baseline commit to compare against')
const base = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`], {
  encoding: 'utf8'
}).trim()
const browser = await chromium.launch(process.argv[3] ? { channel: process.argv[3] } : {})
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
    const result = await page.evaluate(async width => {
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
        ['wave', 4000, 'circle']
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
          const [before, after] = versions.map(({ canvas }, j) => {
            pair[j](canvas, time, time ? { x: 0.45, y: 0.55, age: 0.25 } : undefined)
            return canvas.toDataURL()
          })
          if (before !== after) throw new Error(`Canvas mismatch at ${width}px for ${pattern} at ${time}s`)
          frames++
        }
      }
      return { timings, frames }
    }, width)
    process.stdout.write(`${width}px ${result.frames} matching frames\n`)
    process.stdout.write(`${JSON.stringify(result.timings, null, 2)}\n`)
  }
} finally {
  await browser.close()
}
