import { createDotRandom, rampDot } from '@santi020k/lumen-core/dot-model'
import { createDotTracks, primeDotFrame, readDotFrame } from '@santi020k/lumen-core/dot-studio'
import type { DotScrollFrame, DotSequenceFrame } from '@santi020k/lumen-dots'
import { flightGPU } from './flight-gpu'
import { createWarmup, type WarmJob, type Warmup } from './flight-warmup'

type Snapshot = NonNullable<ReturnType<typeof readDotFrame>>

/** A scene's dots as sampled, before they are ranked into tracks. */
interface Sample extends Snapshot {
  /** The node's layout version when sampled. */
  version: number
  /** The hold during which the suspended tide was sampled. */
  hold?: number | undefined
}

// Keep the same index through all six scenes. At the ends the original interactive
// scenes take over again, with their clocks, pointer effects and full lighting intact.
interface Anchor {
  points: Float32Array
  /** Canvas size of the sampled frame, in device pixels. */
  width: number
  height: number
  version: number
  hold?: number | undefined
}

const mobileWidth = 760
const mobileCount = 4800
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

// Leave the controls live at each stop. The last interval lands on the editable project.
export const journeyTransitions = [
  { start: 0.1, end: 0.845 },
  { start: 0.12, end: 0.865 },
  { start: 0.12, end: 0.865 },
  { start: 0.12, end: 0.865 },
  { start: 0.12, end: 0.865 }
] as const

/** Viewports narrower than the desktop layout, matching `DotScrollFrame.width < 760`. */
export const journeyQuery = `(max-width: ${mobileWidth - 1}px)`

// A phone shows one full-height section at a time, so a desktop-length pause
// leaves an empty screen between scenes. Fly almost from center to center, but
// keep a short still band at each stop so the controls stay usable at rest.
const mobileWindow = { start: 0.05, end: 0.95 } as const
export const mobileJourneyTransitions = journeyTransitions.map(() => mobileWindow)

/** The windows for `DotSequence` at the current viewport. Desktop timing stays unchanged. */
export const transitionsFor = (phone: boolean) => (phone ? mobileJourneyTransitions : journeyTransitions)

// The scroll canvas owns the motion during a swipe. Keep the last painted
// frame through the crossfade, but always let an incoming scene paint once.
// Write attributes and styles only when they change. Each attribute write
// queues mutation records for the scene runtimes, even with the same value.
export const sceneLayers = (nodes: HTMLElement[], onWake?: () => void) => {
  const hidden = new Set<HTMLElement>()
  const weights = new Map<HTMLElement, number>()
  let timer = 0
  const sync = (node: HTMLElement) => {
    const suspended = hidden.has(node) || (timer !== 0 && node.dataset.dots === 'live')
    if (node.hasAttribute('data-dot-suspended') !== suspended) node.toggleAttribute('data-dot-suspended', suspended)
  }
  const release = () => {
    if (!timer) return
    clearTimeout(timer)
    timer = 0
    for (const node of nodes) sync(node)
    onWake?.()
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
    if (weights.get(node) === weight) return
    weights.set(node, weight)
    if (weight === 1) node.style.removeProperty('opacity')
    else node.style.opacity = String(weight)
  }
  return { hold, release, layer, held: () => timer !== 0 }
}

/** Largest change in aspect ratio, as a natural log, that a resized box may stretch its old tracks across. */
const stretchLimit = 0.12

export const sceneFlight = (root: HTMLElement, refresh: () => void, warmup?: Warmup) => {
  if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return
  const tide = root.querySelector<HTMLElement>('[data-tide]')
  const portrait = root.querySelector<HTMLElement>('[data-afterglow]')
  const lettering = root.querySelector<HTMLElement>('[data-lettering]')
  const study = root.querySelector<HTMLElement>('[data-work]')
  if (!tide || !portrait || !lettering || !study) return
  const surface = root.querySelector<HTMLCanvasElement>('[data-flight-gpu]')
  const gpu = surface && flightGPU(surface, refresh)
  const sound = root.querySelector<HTMLElement>('[data-sound]')
  const form = root.querySelector<HTMLElement>('[data-form]')
  const finale = root.querySelector<HTMLElement>('[data-finale]')
  if (!sound || !form || !finale) return
  const sequence = [tide, portrait, lettering, sound, form, finale]
  const nodes = [...sequence, study]
  // Every hold freezes the live tide at the clock of its last painted frame.
  // A sample taken during the same hold matches the first flight frame exactly.
  let holdEpoch = 0
  const { hold, release, layer, held } = sceneLayers(nodes, () => {
    holdEpoch++
  })
  const anchors = new Map<HTMLElement, Anchor>()
  // Sampling the dots and ranking them into tracks are separate jobs, so
  // neither has to share a frame with the other.
  const pending = new Map<HTMLElement, Sample>()
  // Resizes and edits bump a node's version; samples remember the version they saw.
  const versions = new Map<HTMLElement, number>()
  // Reads that returned nothing and first paints already tried, until the page moves.
  const missing = new Set<HTMLElement>()
  const primed = new Set<HTMLElement>()
  let seeds: ReturnType<typeof pathSeeds> = []
  let leg = 0
  let middle: HTMLElement | undefined
  let state: DotSequenceFrame | undefined
  let lastProgress = 0
  let interrupted: number | undefined
  let caption: string | undefined
  let scene: string | undefined
  const warm = warmup ?? createWarmup()
  const version = (node: HTMLElement) => versions.get(node) ?? 0
  const bump = (node: HTMLElement) => {
    versions.set(node, version(node) + 1)
    pending.delete(node)
    missing.delete(node)
    primed.delete(node)
  }
  const frozen = () => held() && tide.hasAttribute('data-dot-suspended')
  const heldSample = (entry: { hold?: number | undefined } | undefined) =>
    entry?.hold !== undefined && entry.hold === holdEpoch && frozen()
  const size = window.matchMedia(`${journeyQuery} and (prefers-reduced-motion: no-preference)`)
  const budget = () => {
    if (size.matches) tide.dataset.dotLimit = String(mobileCount)
    else tide.removeAttribute('data-dot-limit')
  }
  budget()
  size.addEventListener('change', budget)
  const reset = () => {
    if (!leg) return
    gpu?.hide()
    for (const node of nodes) layer(node, 1)
    root.removeAttribute('data-flight')
    root.style.removeProperty('--scene-light')
    root.style.removeProperty('--caption-light')
    caption = undefined
    scene = undefined
    middle = undefined
    leg = 0
  }
  const reseed = (count: number) => {
    anchors.clear()
    seeds = pathSeeds(count)
  }
  const resize = new ResizeObserver(entries => {
    // Mobile browsers resize the viewport as the address bar retracts. Keep the
    // old tracks, which stretch with their boxes, and resample in the background.
    release()
    for (const { target } of entries) if (target instanceof HTMLElement) bump(target)
    warm.wake()
  })
  const invalidation = new MutationObserver(records => {
    release()
    for (const { target } of records) {
      if (!(target instanceof HTMLElement)) continue
      // An edited scene must never fly with its old dots.
      bump(target)
      anchors.delete(target)
    }
    if (leg) refresh()
    else warm.wake()
  })
  // If the visitor operates a control partway through the transition, hand the
  // stage back immediately. Resume after the next deliberate scroll.
  const interrupt = (event: Event) => {
    // A swipe can start over a control. Wait for focus, input or a tap before
    // leaving the flight, so touching down alone never snaps to the live scenes.
    if (event.type === 'pointerdown' && 'pointerType' in event && event.pointerType === 'touch') return
    if (
      !leg ||
      !(event.target instanceof Element) ||
      !event.target.closest(
        '.switcher,.settings,.sound-study :is(button,input,audio,label),.forms,.reel,.swatches,.ui-image-comparison__caption'
      )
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
  // A finger lands before Safari sends its first scroll event. Keep the last
  // full-resolution frame so a live portrait redraw can't delay the handoff.
  root.addEventListener(
    'pointerdown',
    event => {
      if (canHold && event.pointerType === 'touch' && event.isPrimary) hold()
    },
    { signal: abort.signal, passive: true }
  )
  for (const name of ['pointerdown', 'focusin', 'input', 'click'])
    root.addEventListener(name, interrupt, { signal: abort.signal, passive: true })
  for (const node of nodes) {
    resize.observe(node)
    invalidation.observe(node, { attributeFilter: ['data-config', 'data-dot-limit'] })
  }
  const sample = (node: HTMLElement) => {
    const snapshot = readDotFrame(node)
    if (!snapshot?.width || !snapshot.height || !snapshot.particles.length) {
      missing.add(node)
      return
    }
    const entry: Sample = {
      ...snapshot,
      version: version(node),
      hold: node === tide && frozen() ? holdEpoch : undefined
    }
    pending.set(node, entry)
    return entry
  }
  const track = (node: HTMLElement, { particles, width, height, version: seen, hold: epoch }: Sample) => {
    pending.delete(node)
    const entry: Anchor = {
      points: createDotTracks(particles, width, height, seeds.length),
      width,
      height,
      version: seen,
      hold: epoch
    }
    anchors.set(node, entry)
    return entry
  }
  const stretches = (saved: Anchor, rect: DOMRect) =>
    rect.height > 0 && Math.abs(Math.log((saved.width / saved.height) * (rect.height / rect.width))) < stretchLimit
  // The first frame of a leg uses a prepared anchor unless its box changed shape.
  // A leg in progress keeps its tracks, which stretch with the boxes.
  const anchor = (node: HTMLElement, rect: DOMRect, continuing: boolean) => {
    const saved = anchors.get(node)
    if (saved && (continuing || saved.version === version(node) || stretches(saved, rect))) return saved
    const ready = pending.get(node)
    const snapshot = ready?.version === version(node) ? ready : sample(node)
    return snapshot ? track(node, snapshot) : undefined
  }
  // The most urgent preparation for one scene, or nothing.
  const prepare = (node: HTMLElement, phone: boolean, pair: number): WarmJob | undefined => {
    const tideNext = node === tide && pair === 0
    // The live tide only holds still during a swipe. Until then its flight samples it at the start.
    if (tideNext && !frozen()) return
    const saved = anchors.get(node)
    const current = saved?.version === version(node) && (!tideNext || heldSample(saved))
    if (!current) {
      const ready = pending.get(node)
      if (ready?.version === version(node) && (!tideNext || heldSample(ready)))
        return () => {
          const tracks = track(node, ready)
          // Upload the next pair while the GPU surface is still hidden. A
          // reversal can reuse the same tracks in the opposite buffer.
          if (phone && (node === sequence[pair] || node === sequence[pair + 1]))
            gpu?.preload(tracks, node === sequence[pair])
        }
      if (missing.has(node)) return
      return () => {
        sample(node)
      }
    }
    // Snapshots are enough to start the first flight. Avoid a second full
    // render of each offscreen canvas until the reader starts scrolling.
    if (state?.progress === 0 && !frozen()) return
    if (!phone || node === tide || node.dataset.dots === 'live' || primed.has(node)) return
    return () => {
      primed.add(node)
      primeDotFrame(node)
    }
  }
  const nextJob = (): WarmJob | undefined => {
    const frame = state
    if (
      !frame ||
      leg ||
      frame.reduced ||
      frame.intro < 1 ||
      interrupted !== undefined ||
      frame.progress > journeyTransitions.length
    )
      return
    const count = frame.width < mobileWidth ? mobileCount : desktopCount
    if (seeds.length !== count)
      return () => {
        reseed(count)
      }
    if (frame.transition) return
    const phone = frame.width < mobileWidth
    if (phone && gpu && !gpu.prepared(seeds))
      return () => {
        gpu.prepare(seeds, frame)
      }
    // Only prepare neighbors. A fast flick can land on any chapter.
    const stop = Math.round(frame.progress)
    const pair = Math.min(stop, sequence.length - 2)
    const order = stop === 0 ? [0, 1, 2] : [stop, stop + 1, stop - 1]
    for (const index of order) {
      const node = sequence[index]
      if (!node) continue
      const job = prepare(node, phone, pair)
      if (job) return job
    }
    return undefined
  }
  const removeSource = warm.add(nextJob)
  const draw = (ctx: CanvasRenderingContext2D, frame: DotSequenceFrame, stages: Map<HTMLElement, DOMRect>) => {
    const { width, progress } = frame
    if (lastProgress !== progress) {
      // Retry empty reads and first paints once the page has moved.
      missing.clear()
      primed.clear()
    }
    lastProgress = progress
    state = frame
    if (interrupted !== undefined && Math.abs(progress - interrupted) > 0.04) interrupted = undefined
    const route = frame.transition
    const center = stages.get(study)?.width ? study : portrait
    sequence[1] = center
    const continuing = leg !== 0 && leg === route?.leg && center === middle
    // Switch directly between legs on a flick. Resetting here would briefly wake
    // the shared scene and clear the canvas before its next frame.
    if (!route) reset()
    if (!frame.reduced && width < mobileWidth) gpu?.sample(frame)
    const count = width < mobileWidth ? mobileCount : desktopCount
    canHold =
      width < mobileWidth &&
      progress <= journeyTransitions.length &&
      !frame.reduced &&
      frame.intro === 1 &&
      interrupted === undefined
    if (frame.reduced || frame.intro < 1 || interrupted !== undefined) {
      release()
      reset()
      return
    }
    if (!canHold) release()
    // The sequence may coast for a few frames after native scrolling stops.
    else if (route && frame.settling) hold()
    if (seeds.length !== count) reseed(count)
    if (width >= mobileWidth) gpu?.hide()
    else if (route) gpu?.prepare(seeds, frame)
    if (!route) {
      // Only the tide needs a fresh snapshot when its live wave reappears. A
      // sample from the current hold already shows the frozen wave.
      if (frame.position === 0) {
        if (!heldSample(anchors.get(tide))) anchors.delete(tide)
        if (!heldSample(pending.get(tide))) pending.delete(tide)
      }
      warm.wake()
      return
    }
    const source = sequence[route.leg - 1]
    const target = sequence[route.leg]
    if (!source || !target) {
      reset()
      return
    }
    const a = stages.get(source)
    const b = stages.get(target)
    if (!a?.width || !b?.width) {
      reset()
      return
    }
    // A quick reversal can reenter the opening leg at its far end, where the
    // tide fades back in. Fly from the wave this hold froze, not from the one
    // an earlier swipe left behind.
    if (!continuing && source === tide && width < mobileWidth && frozen()) {
      if (!heldSample(anchors.get(tide))) anchors.delete(tide)
      if (!heldSample(pending.get(tide))) pending.delete(tide)
    }
    middle = center
    leg = route.leg
    const first = anchor(source, a, continuing)
    const last = anchor(target, b, continuing)
    if (!first || !last) {
      reset()
      return
    }
    const { t } = route
    const fadeIn = rampDot(0, 0.13, t)
    const fadeOut = rampDot(1, 0.87, t)
    const light = fadeIn * fadeOut
    if (root.dataset.flight !== String(leg)) root.dataset.flight = String(leg)
    // Compare with the last written values instead of reading inline styles back.
    const nextCaption = rampDot(0.38, 0.03, t).toFixed(3)
    const nextScene = (leg === 1 ? 1 - fadeOut : 1 - fadeIn).toFixed(3)
    if (caption !== nextCaption) {
      caption = nextCaption
      root.style.setProperty('--caption-light', caption)
    }
    if (scene !== nextScene) {
      scene = nextScene
      root.style.setProperty('--scene-light', scene)
    }
    layer(source, 1 - fadeIn)
    layer(target, 1 - fadeOut)
    // After a handoff, show the scenes the previous leg faded out. Unchanged
    // layers write nothing.
    if (!continuing) {
      for (const node of nodes) {
        if (node !== source && node !== target) layer(node, 1)
      }
    }
    const writing = target === lettering || target === finale
    const hasPortrait = source === portrait || target === portrait
    if (width >= mobileWidth || !gpu?.draw(frame, a, first, b, last, t, light, writing, hasPortrait)) {
      paint(ctx, frame, seeds, a, first, b, last, t, light, writing, hasPortrait)
    }
  }
  return {
    draw,
    dispose: () => {
      release()
      abort.abort()
      gpu?.dispose()
      removeSource()
      if (!warmup) warm.dispose()
      size.removeEventListener('change', budget)
      invalidation.disconnect()
      resize.disconnect()
      reset()
      anchors.clear()
      pending.clear()
      state = undefined
      seeds = []
    }
  }
}

// At mid-scroll neighboring dots stretch into seven braided filaments. The varying
// travel time makes the outline form in waves. Each frame depends on the position shown.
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
  writing: boolean,
  hasPortrait: boolean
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
    const mask = hasPortrait ? mix(writing ? portraitMask : 1, writing ? 1 : portraitMask, n) : 1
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
