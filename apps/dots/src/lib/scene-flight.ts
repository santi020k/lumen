import { createDotRandom, rampDot } from '@santi020k/lumen-core/dot-model'
import { createDotTracks, primeDotFrame, readDotFrame } from '@santi020k/lumen-core/dot-studio'
import type { DotScrollFrame } from '@santi020k/lumen-dots'

// Keep the same index through all three shapes. At the ends the original interactive
// scenes take over again, with their clocks, pointer effects and full lighting intact.
interface Anchor {
  points: Float32Array
  width: number
}

const mobileWidth = 760
const mobileCount = 9600
const desktopCount = 16800
const colors = Array.from({ length: 4096 }, (_, i) => `#${i.toString(16).padStart(3, '0')}`)
const channel = (n: number) => Math.min(15, Math.max(0, Math.round(n / 17)))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

const pathSeeds = (count: number) => {
  const random = createDotRandom(8827)
  return Array.from({ length: count }, () => ({
    delay: random(),
    flare: random() ** 8,
    spread: random() - 0.5,
    strand: Math.floor(random() * 7)
  }))
}

export const flightPosition = (progress: number) => {
  const leg = progress < 1 ? 1 : 2
  const start = leg === 1 ? 0.1 : 1.12
  const duration = 0.745
  if (progress <= start || progress >= start + duration) return
  return { leg, t: (progress - start) / duration }
}

// The scroll canvas owns the motion during a swipe. Keep the last painted
// frame through the crossfade, but always let an incoming scene paint once.
export const sceneLayers = (nodes: HTMLElement[]) => {
  const hidden = new Set<HTMLElement>()
  let timer = 0
  const sync = (node: HTMLElement) => {
    const held = timer !== 0 && node.dataset.dots === 'live'
    node.toggleAttribute('data-dot-suspended', hidden.has(node) || held)
  }
  const release = () => {
    if (!timer) return
    clearTimeout(timer)
    timer = 0
    for (const node of nodes) sync(node)
  }
  const hold = () => {
    clearTimeout(timer)
    timer = window.setTimeout(release, 125)
    for (const node of nodes) sync(node)
  }
  const layer = (node: HTMLElement, weight: number) => {
    if (weight === 0) hidden.add(node)
    else hidden.delete(node)
    sync(node)
    if (weight === 1) node.style.removeProperty('opacity')
    else node.style.opacity = String(weight)
  }
  return { hold, release, layer }
}

// Split the two snapshots and first paints across idle periods. On browsers
// without idle callbacks, give the next scroll a chance to cancel each step.
const prepareFrames = (steps: Array<() => void>) => {
  let cancel: (() => void) | undefined
  const queue = () => {
    const step = steps.shift()
    if (!step) return
    const run = () => {
      if (document.hidden) return
      step()
      queue()
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run)
      cancel = () => { window.cancelIdleCallback(id); }
    } else {
      const id = window.setTimeout(run, 100)
      cancel = () => { clearTimeout(id); }
    }
  }
  queue()
  return () => cancel?.()
}

export const sceneFlight = (root: HTMLElement, refresh: () => void) => {
  if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return
  const tide = root.querySelector<HTMLElement>('[data-tide]')
  const portrait = root.querySelector<HTMLElement>('[data-afterglow]')
  const lettering = root.querySelector<HTMLElement>('[data-lettering]')
  const study = root.querySelector<HTMLElement>('[data-work]')
  if (!tide || !portrait || !lettering || !study) return
  const nodes = [tide, portrait, lettering, study]
  const { hold, release, layer } = sceneLayers(nodes)
  const anchors = new Map<HTMLElement, Anchor>()
  let seeds: ReturnType<typeof pathSeeds> = []
  let leg = 0
  const stale = new Set<HTMLElement>()
  let middle: HTMLElement | undefined
  let lastProgress = 0
  let interrupted: number | undefined
  let cancelWarm: (() => void) | undefined
  const stopPreparing = () => {
    cancelWarm?.()
    cancelWarm = undefined
  }
  const size = window.matchMedia(`(max-width: ${mobileWidth - 1}px)`)
  const budget = () => {
    if (size.matches) tide.dataset.dotLimit = String(mobileCount)
    else tide.removeAttribute('data-dot-limit')
  }
  budget()
  size.addEventListener('change', budget)
  const reset = () => {
    if (!leg) return
    for (const node of nodes) layer(node, 1)
    root.removeAttribute('data-flight')
    root.style.removeProperty('--scene-light')
    root.style.removeProperty('--caption-light')
    // Both legs share the very same portrait sample, including its track order.
    for (const node of stale) anchors.delete(node)
    stale.clear()
    middle = undefined
    leg = 0
  }
  const resize = new ResizeObserver(entries => {
    // Mobile browsers resize the viewport as the address bar retracts. Stretch
    // the existing tracks with their boxes until the handoff is complete.
    release()
    stopPreparing()
    for (const { target } of entries) {
      if (!(target instanceof HTMLElement)) continue
      if (leg) stale.add(target)
      else anchors.delete(target)
    }
  })
  const invalidation = new MutationObserver(records => {
    release()
    stopPreparing()
    for (const { target } of records) if (target instanceof HTMLElement) anchors.delete(target)
    if (leg) refresh()
  })
  // If the visitor operates a control partway through the transition, hand the
  // stage back immediately. Resume after the next deliberate scroll.
  const interrupt = (event: Event) => {
    if (
      !leg ||
      !(event.target instanceof Element) ||
      !event.target.closest('.settings,.reel,.ui-image-comparison__caption')
    )
      return
    release()
    interrupted = lastProgress
    refresh()
  }
  const abort = new AbortController()
  // Scroll events precede animation callbacks. Suspend the live canvases
  // before an already-queued portrait render can delay the first moving frame.
  let canHold = false
  window.addEventListener(
    'scroll',
    () => {
      if (canHold) hold()
    },
    { passive: true, signal: abort.signal }
  )
  for (const name of ['pointerdown', 'input', 'click'])
    root.addEventListener(name, interrupt, { signal: abort.signal, passive: true })
  for (const node of nodes) {
    resize.observe(node)
    invalidation.observe(node, { attributeFilter: ['data-config'] })
  }
  const anchor = (node: HTMLElement) => {
    const saved = anchors.get(node)
    if (saved) return saved
    const snapshot = readDotFrame(node)
    if (!snapshot?.width || !snapshot.height || !snapshot.particles.length) return
    const { particles, width, height } = snapshot
    const entry = { points: createDotTracks(particles, width, height, seeds.length), width }
    anchors.set(node, entry)
    return entry
  }
  const draw = (ctx: CanvasRenderingContext2D, frame: DotScrollFrame, stages: Map<HTMLElement, DOMRect>) => {
    const { width, progress } = frame
    const scrolling = lastProgress !== progress
    lastProgress = progress
    if (interrupted !== undefined && Math.abs(progress - interrupted) > 0.04) interrupted = undefined
    const route = flightPosition(progress)
    const center = stages.get(study)?.width ? study : portrait
    if (leg !== route?.leg || center !== middle) reset()
    const count = width < mobileWidth ? mobileCount : desktopCount
    if (scrolling || frame.reduced || seeds.length !== count) stopPreparing()
    canHold = width < mobileWidth && progress <= 2 && !frame.reduced && frame.intro === 1 && interrupted === undefined
    if (frame.reduced || frame.intro < 1 || interrupted !== undefined) {
      release()
      reset()
      return
    }
    if (!canHold) release()
    if (!leg && seeds.length !== count) {
      anchors.clear()
      seeds = pathSeeds(count)
    }
    if (!route) {
      // Only the tide needs a fresh snapshot when its live wave reappears.
      if (progress <= 0.1) anchors.delete(tide)
      if (!scrolling && !cancelWarm && progress <= 2) {
        const steps: Array<() => void> = []
        for (const node of [center, lettering]) {
          if (!anchors.has(node)) steps.push(() => anchor(node))
          if (width < mobileWidth && node.dataset.dots !== 'live') steps.push(() => primeDotFrame(node))
        }
        cancelWarm = prepareFrames(steps)
      }
      return
    }
    const source = route.leg === 1 ? tide : center
    const target = route.leg === 1 ? center : lettering
    const a = stages.get(source)
    const b = stages.get(target)
    if (!a?.width || !b?.width) {
      reset()
      return
    }
    middle = center
    leg = route.leg
    const first = anchor(source)
    const last = anchor(target)
    if (!first || !last) {
      reset()
      return
    }
    const { t } = route
    const fadeIn = rampDot(0, 0.13, t)
    const fadeOut = rampDot(1, 0.87, t)
    const light = fadeIn * fadeOut
    if (root.dataset.flight !== String(leg)) root.dataset.flight = String(leg)
    const caption = rampDot(0.38, 0.03, t).toFixed(3)
    const scene = (leg === 1 ? 1 - fadeOut : 1 - fadeIn).toFixed(3)
    if (root.style.getPropertyValue('--caption-light') !== caption) root.style.setProperty('--caption-light', caption)
    if (root.style.getPropertyValue('--scene-light') !== scene) root.style.setProperty('--scene-light', scene)
    layer(source, 1 - fadeIn)
    layer(target, 1 - fadeOut)
    paint(ctx, frame, seeds, a, first, b, last, t, light, leg === 2)
  }
  return {
    draw,
    dispose: () => {
      release()
      abort.abort()
      stopPreparing()
      size.removeEventListener('change', budget)
      invalidation.disconnect()
      resize.disconnect()
      reset()
      anchors.clear()
      seeds = []
    }
  }
}

// At mid-scroll neighboring dots stretch into seven braided filaments. The varying
// travel time makes the outline form in waves. Each frame depends on scroll alone.
const paint = (
  ctx: CanvasRenderingContext2D,
  frame: DotScrollFrame,
  seeds: ReturnType<typeof pathSeeds>,
  a: DOMRect,
  first: Anchor,
  b: DOMRect,
  last: Anchor,
  t: number,
  light: number,
  writing: boolean
) => {
  const { width, height } = frame
  const start = first.points,
    end = last.points
  const strength = rampDot(0.14, 0.5, t) * rampDot(0.84, 0.5, t)
  const phone = width < mobileWidth
  const arc = Math.min(width * 0.54, height * 0.32)
  const middleY = height * (0.51 + (0.5 - t) * 0.94)
  const u = rampDot(0, 1, t)
  const sx = a.width / first.width,
    ex = b.width / last.width
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < seeds.length; i++) {
    const seed = seeds[i]
    if (!seed) continue
    const k = i * 7
    const ax = start[k] ?? 0,
      ay = start[k + 1] ?? 0,
      bx = end[k] ?? 0,
      by = end[k + 1] ?? 0
    const pos = writing ? bx : 1 - ax
    const delay = pos * 0.16 + seed.delay * 0.1
    // Peel away in groups, then send the leading particles to their letters
    // while the last strands still trace the loop above the heading.
    const gather = writing ? rampDot(0.07 + delay * 0.68, 0.29 + delay * 0.72, t) : 0
    const release = writing ? rampDot(0.5 + delay, 0.72 + delay * 0.73, t) : 0
    const n = writing ? (gather + release) * 0.5 : rampDot(0.075 + delay, 0.61 + delay, t)
    const pulse = 4 * n * (1 - n)
    const strand = seed.strand - 3
    const fraction = i / seeds.length
    const x0 = a.left + ax * a.width,
      y0 = a.top + ay * a.height
    const x1 = b.left + bx * b.width,
      y1 = b.top + by * b.height
    const sweep = writing ? 1 - fraction : fraction
    const twist = sweep * 7.8 + t * 4.6 + strand * 0.235
    const spread = seed.spread * (0.034 + 0.87 * seed.flare)
    const loop = writing ? sweep * 2 * Math.PI + t * 2.4 + strand * 0.1 : 0
    const loopX = writing ? Math.cos(loop) : 0
    const wave = writing ? 0 : Math.sin(twist)
    const span = 0.395 + strand * 0.022
    const coilX = writing
      ? width * (0.5 + span * loopX + spread * 0.36)
      : width * (0.035 + 0.93 * sweep + wave * 0.123 + spread * 0.4)
    const coilY = writing
      ? middleY + arc * (0.55 * Math.sin(2 * loop + strand * 0.15) + spread)
      : height * 0.39 + arc * (0.65 * wave + 0.084 * strand * Math.cos(twist + 1) + spread)
    const curl = strength * (0.98 + 0.02 * pulse)
    const lift = writing ? gather : curl
    const land = writing ? release : 0
    const startX = writing ? x0 : mix(x0, x1, n)
    const startY = writing ? y0 : mix(y0, y1, n)
    const bend = width * 0.85 * (gather * (1 - gather) + release * (1 - release))
    const x = mix(mix(startX, coilX, lift), x1, land) + bend * loopX
    const y = mix(mix(startY, coilY, lift), y1, land)
    if (x < 0 || x > width || y < 0 || y > height) continue
    const base = mix((start[k + 2] ?? 0) * sx, (end[k + 2] ?? 0) * ex, n)
    const radius = mix(base, (phone ? 0.65 : 1.12) + seed.flare * (phone ? 0.82 : 1.69), pulse)
    const tone = mix(start[k + 3] ?? 0, end[k + 3] ?? 0, n)
    const v = writing ? ay : by
    const portraitMask = rampDot(0.93, 0.61, v) * rampDot(0, 0.105, v)
    const mask = mix(writing ? portraitMask : 1, writing ? 1 : portraitMask, n)
    const opacity = light * mix(tone * mask, 0.67 + seed.flare * 0.3, pulse)
    if (opacity < 0.012 || radius <= 0) continue
    const hot = seed.flare * pulse
    const red = channel(mix(start[k + 4] ?? 0, end[k + 4] ?? 0, u) + 60 * pulse + 65 * hot)
    const green = channel(mix(start[k + 5] ?? 0, end[k + 5] ?? 0, u) + 14 * pulse + 100 * hot)
    const blue = channel(mix(start[k + 6] ?? 0, end[k + 6] ?? 0, u) + 38 * pulse + 70 * hot)
    ctx.fillStyle = colors[(red << 8) + (green << 4) + blue] ?? '#fff'
    ctx.globalAlpha = opacity
    if (radius < 1.24) ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    else {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}
