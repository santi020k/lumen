import { createDotRandom, rampDot } from '@santi020k/lumen-core/dot-model'
import { encodePicture } from '@santi020k/lumen-core/dot-studio'
import { type DotScrollFrame, DotSequence, type DotSequenceFrame, mountDots } from '@santi020k/lumen-dots'

import { createWarmup } from './flight-warmup'
import { journeyTransitions, sceneFlight } from './scene-flight'

const sparks = ['#ffab61', '#ff7644', '#ff6561', '#ff4f89', '#d378f7', '#b690ff']
const circle = Math.PI * 2

// Sample the line breaks and font metrics of the real heading. The canvas is
// decorative and hands the letters back to the selectable HTML as they settle.
const sampleHeading = (heading: HTMLElement, rect: DOMRect, spacing?: number) => {
  const buffer = document.createElement('canvas')
  const pad = 32
  buffer.width = Math.ceil(rect.width) + pad * 2
  buffer.height = Math.ceil(rect.height) + pad * 2
  const ink = buffer.getContext('2d', { willReadFrequently: true })
  if (!ink) return []
  const nodes = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    if (!node.parentElement) continue
    const style = getComputedStyle(node.parentElement)
    ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    ink.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
    ink.fillStyle = style.color
    for (const word of (node.textContent ?? '').matchAll(/\S+/gu)) {
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      const line = range.getBoundingClientRect()
      const metrics = ink.measureText(word[0])
      const baseline = metrics.fontBoundingBoxAscent || line.height * 0.8
      ink.fillText(word[0], pad + line.left - rect.left, pad + line.top - rect.top + baseline)
    }
  }
  const { width, height } = buffer
  const pixels = ink.getImageData(0, 0, width, height).data
  const random = createDotRandom(599)
  const points = []
  const step = spacing ?? Math.max(2, Math.round(Math.sqrt((rect.width * rect.height) / 12500)))
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (x + y * width) * 4
      if ((pixels[i + 3] ?? 0) < 120) continue
      const hue = `rgb(${pixels[i]},${pixels[i + 1]},${pixels[i + 2]})`
      points.push({
        x: x - pad,
        y: y - pad,
        hue,
        delay: (0.22 * x) / width + random() * 0.26,
        phase: random() * circle,
        depth: random(),
        size: step * (0.26 + 0.21 * random())
      })
    }
  }
  return points
}

// Pack the tip of the italic word as a Dot Studio image. Its layout follows the
// actual type on the visitor's device, including the fallback serif face.
const bindSignature = (root: HTMLElement) => {
  const ink = root.querySelector<HTMLElement>('[data-letter-dust]')
  const word = ink?.previousElementSibling
  if (!ink || !(word instanceof HTMLElement) || typeof ResizeObserver === 'undefined') return
  let dispose: (() => void) | undefined
  const redraw = () => {
    const bounds = word.getBoundingClientRect()
    const frame = ink.getBoundingClientRect()
    if (!frame.width || !bounds.width) return
    const scale = 1023 / frame.width
    const pitch = Math.max(1, Math.round(bounds.width / 99))
    const points = sampleHeading(word, bounds, pitch).flatMap(dot => {
      const t = dot.x / bounds.width
      if (dot.depth > rampDot(0.08, 0.8, t)) return []
      const start = scale * (bounds.left - frame.left + dot.x)
      const row = scale * (bounds.top - frame.top + dot.y)
      const wake = dot.depth ** 5 * 300 * t
      const radius = (0.43 + 0.08 * Math.cos(dot.phase)) * pitch * scale
      const ember = t < 0.59 ? 0xff9e63 : 0xff676a
      const rgb = dot.phase < 1.4 ? 0xffdfad : ember
      const point = { x: start, y: row, radius, rgb, glint: 0.5 }
      if (wake < 5) return [point]
      return [
        point,
        { ...point, x: start + wake, y: row + Math.sin(dot.phase) * wake * 0.54 - 0.18 * wake, radius: radius * 0.74 }
      ]
    })
    const pixels = encodePicture(points)
    if (!pixels) return
    dispose?.()
    dispose = mountDots(ink, { pattern: 'image', pixels, scale: 1 / 0.812, size: 1.8, gesture: 'none', flow: 0.025 })
  }
  const observer = new ResizeObserver(redraw)
  observer.observe(ink)
  return () => {
    observer.disconnect()
    dispose?.()
  }
}

// Sample incoming text before the frame changes the canvas or heading styles.
const titleCloud = (heading: HTMLElement) => {
  let samples: ReturnType<typeof sampleHeading> | undefined
  let previousWidth = 0
  let previousHeight = 0
  let written: string | null | undefined
  const fade = (value: string | null) => {
    if (value === written) return
    written = value
    if (value === null) heading.style.removeProperty('opacity')
    else heading.style.opacity = value
  }
  const stale = (rect: DOMRect) => !samples || rect.width !== previousWidth || rect.height !== previousHeight
  const sample = (rect: DOMRect) => {
    samples = sampleHeading(heading, rect)
    previousWidth = rect.width
    previousHeight = rect.height
  }
  const prepare = (rect: DOMRect, amount: number, reduced: boolean) => {
    if (reduced || amount <= 0 || amount >= 1) return
    if (stale(rect)) sample(rect)
  }
  // Sample a heading that is about to arrive at a quiet moment, so its first
  // frame doesn't have to measure the words and read the pixels back.
  const warm = () => {
    if (!heading.isConnected) return
    const rect = heading.getBoundingClientRect()
    if (rect.width && stale(rect)) sample(rect)
  }
  const draw = (ctx: CanvasRenderingContext2D, rect: DOMRect, amount: number, frame: DotScrollFrame) => {
    if (amount >= 1 || frame.reduced) {
      fade(null)
      return
    }
    fade(String(0.06 + 0.94 * rampDot(0.57, 1, amount)))
    if (amount <= 0 || !samples) return
    const { width, height } = frame
    for (const dot of samples) {
      const settle = rampDot(dot.delay, dot.delay + 0.46, amount)
      const flight = 1 - settle
      const arc = dot.phase + flight * 2.8
      const x = rect.left + dot.x + flight * (Math.sin(arc) * 0.36 + 0.15 - dot.depth * 0.3) * width
      const y = rect.top + dot.y + flight * (0.14 + 0.42 * Math.cos(arc) + 0.18 * dot.depth) * height
      if (x < 0 || x > width || y < 0 || y > height) continue
      ctx.globalAlpha = (1 - rampDot(0.81, 1, amount)) * (0.72 + settle * 0.28) * rampDot(0, 0.11, amount)
      ctx.fillStyle = settle > 0.72 ? dot.hue : (sparks[Math.floor(dot.depth * sparks.length)] ?? '#ff7244')
      ctx.beginPath()
      ctx.arc(x, y, dot.size * (0.6 + 0.4 * settle), 0, circle)
      ctx.fill()
    }
  }
  return { prepare, draw, stale, warm }
}

const trail = () => {
  const random = createDotRandom(4703)
  return Array.from({ length: 3600 }, () => ({
    position: random(),
    distance: random() - 0.5,
    radius: 0.54 + random() ** 4 * 1.88,
    phase: random() * circle
  }))
}

// A curling stream spans adjacent canvases. Its position depends only on the
// scroll offset so reversing direction retraces the same strands.
const drawStream = (
  ctx: CanvasRenderingContext2D,
  dots: ReturnType<typeof trail>,
  frame: DotScrollFrame,
  edge: number,
  direction: number,
  energy: number
) => {
  const { width, height, progress } = frame
  const t = edge / height
  const weight = energy * rampDot(-0.06, 0.36, t) * (1 - rampDot(0.68, 1, t))
  if (!weight) return false
  const phase = progress * 4.8
  const count = width < 700 ? 1300 : dots.length
  for (let i = 0; i < count; i++) {
    const dot = dots[i]
    if (!dot) continue
    const v = dot.position
    const twist = v * 7.8 + phase
    const spread = dot.distance * (0.14 + 0.12 * Math.sin(twist + v * 3))
    const x = width * (direction === 1 ? v : 1 - v)
    const y = edge + height * (0.14 * Math.sin(twist + spread * 4) + spread + 0.015 * Math.cos(dot.phase + phase))
    if (y < 0 || y > height) continue
    ctx.globalAlpha = weight * (0.86 - 0.98 * Math.abs(dot.distance))
    ctx.fillStyle = sparks[Math.floor(v * sparks.length)] ?? '#ff7644'
    ctx.beginPath()
    ctx.arc(x, y, dot.radius, 0, circle)
    ctx.fill()
  }
  return true
}

export const bindParticleJourney = (root: HTMLElement) => {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-particle-path]')
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-dot-stop]'))
  const titles = Array.from(root.querySelectorAll<HTMLElement>('h1,h2'), el => ({
    el,
    lead: el.tagName === 'H1',
    ...titleCloud(el)
  }))
  // Scene roles come from static markup, so resolve them once instead of per frame.
  const works = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="dot-scene"]'))
    .filter(el => !el.closest('.thumb'))
    .map(el => {
      const tide = el.hasAttribute('data-tide')
      const lettering = el.hasAttribute('data-lettering')
      const inFlight = lettering || el.matches('[data-afterglow],[data-work]')
      return { el, tide, inFlight, leaving: !tide && (!inFlight || lettering) }
    })
  const scenes = new Map<HTMLElement, DOMRect>()
  let arrivalValue: string | undefined
  let ready = false
  let current: DotSequenceFrame | undefined
  let refresh = 0
  // One queue prepares scene anchors first and upcoming headings after them,
  // so the two never compete for the same quiet moment.
  const warmup = createWarmup()
  const flight = sceneFlight(
    root,
    () => {
      if (refresh) return
      refresh = requestAnimationFrame(() => {
        refresh = 0
        if (current) paint(current, 1)
      })
    },
    warmup
  )
  const coming = new Set<(typeof titles)[number]>()
  warmup.add(() => {
    const frame = current
    // Wait for the real typeface, and never take time from a moving flight.
    if (!frame || frame.reduced || frame.intro < 1 || frame.transition) return
    const [title] = coming
    if (!title || document.fonts.status !== 'loaded') return
    return () => {
      coming.delete(title)
      title.warm()
    }
  })
  const dust = trail()
  const unbindSignature = bindSignature(root)
  const entered = new Map<HTMLElement, number>()
  let animation = 0
  let rest = 0
  const paint = (frame: DotSequenceFrame, settle: number) => {
    // The artwork follows the sequence. Headings and dust follow the page itself.
    // Once the visible headings have settled there is nothing left to redraw.
    let moving = false
    const arrival = (el: HTMLElement, rect: DOMRect, amount: number) => {
      if (rect.top >= frame.height || rect.bottom <= 0) {
        entered.delete(el)
        return 0
      }
      // Complete a visible section when scrolling stops. Reversing within it
      // should not take words away from someone who is reading them.
      const value = Math.max(entered.get(el) ?? 0, amount + (1 - amount) * settle)
      if (value < 1) moving = true
      entered.set(el, value)
      return value
    }
    const { width, height, reduced, intro } = frame
    const edges = sections.map(el => el.getBoundingClientRect().top)
    for (const { el } of works) scenes.set(el, el.getBoundingClientRect())
    const lines = titles.map(({ el }) => el.getBoundingClientRect())
    const entries = titles.map((title, i) => {
      const { el, lead, prepare } = title
      const rect = lines[i]
      if (!rect) return 0
      const entry = lead ? rampDot(-0.13, 0.92, intro) : arrival(el, rect, rampDot(1.04, 0.59, rect.top / height))
      prepare(rect, entry, reduced)
      // Queue headings within a viewport of their arrival.
      if (!lead && !reduced && entry <= 0 && rect.top < height * 2 && rect.bottom > -height && title.stale(rect))
        coming.add(title)
      return entry
    })
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2200000 / Math.max(1, width * height)))
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    ctx.clearRect(0, 0, width, height)
    flight?.draw(ctx, frame, scenes)
    if (!reduced && settle < 1) {
      for (const [i, edge] of edges.entries()) {
        if (i > 2 && drawStream(ctx, dust, frame, edge, i % 2 ? 1 : -1, 1 - settle)) moving = true
      }
    }
    for (const { el, tide, inFlight, leaving } of works) {
      const rect = scenes.get(el)
      if (!rect) continue
      if (reduced || !rect.width) {
        if (el.dataset.assembly !== undefined) el.removeAttribute('data-assembly')
        continue
      }
      let entry = 1
      if (tide) entry = intro
      else if (!inFlight) entry = arrival(el, rect, rampDot(1.06, 0.48, rect.top / height))
      const exit = leaving ? rampDot(-0.08, 0.52, rect.bottom / Math.min(height, rect.height * 1.4)) : 1
      const amount = (entry * exit).toFixed(3)
      if (el.dataset.assembly !== amount) el.dataset.assembly = amount
    }
    for (const [i, { draw }] of titles.entries()) {
      const rect = lines[i]
      if (rect) draw(ctx, rect, entries[i] ?? 0, frame)
    }
    const opacity = String(rampDot(0.32, 0.83, intro))
    if (arrivalValue !== opacity) {
      arrivalValue = opacity
      root.style.setProperty('--arrival', opacity)
    }
    if (!ready) {
      ready = true
      root.setAttribute('data-ready', '')
    }
    if (coming.size) warmup.wake()
    return moving
  }
  const cancel = () => {
    cancelAnimationFrame(animation)
    clearTimeout(rest)
  }
  const dispose = DotSequence(
    root,
    frame => {
      cancel()
      current = frame
      const moving = paint(frame, 0)
      if (!moving || frame.settling || frame.intro < 1 || frame.reduced || !frame.progress) return
      rest = window.setTimeout(() => {
        const start = performance.now()
        const tick = (now: number) => {
          const t = rampDot(0, 420, now - start)
          if (!current || current.settling) return
          const pending = paint(current, t)
          if (pending && t < 1 && !document.hidden) animation = requestAnimationFrame(tick)
        }
        animation = requestAnimationFrame(tick)
      }, 125)
    },
    { transitions: journeyTransitions }
  )
  document.addEventListener(
    'astro:before-swap',
    () => {
      cancel()
      dispose()
      flight?.dispose()
      warmup.dispose()
      coming.clear()
      cancelAnimationFrame(refresh)
      unbindSignature?.()
    },
    { once: true }
  )
}
