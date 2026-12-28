import {
  type DotComposition,
  type DotProject,
  dotFrameAt,
  dotPlaybackPosition,
  dotProjectDuration
} from './dot-composition.js'
import { clampDot, easeDot, rampDot } from './dot-model.js'
import { maxPictureDots } from './dot-picture.js'
import { createDotProjector, type DotParticle, type DotPoint, sampleDotParticles } from './dot-points.js'

export interface DotInk {
  x: number
  y: number
  radius: number
  alpha: number
  paint: string
  shape: DotComposition['shape']
  /** The layer's connecting stroke follows its last dot in vector exports. */
  network?: { segments: [number, number, number, number][]; paint: string; alpha: number; width: number }
  /** Translation in canvas pixels relative to the first frame of an image loop. */
  drift?: (seconds: number) => { x: number; y: number }
  /** Shared by every glyph of a lit image layer, including bright centers. */
  lighting?: { span: number; glow: number; bloom: number; tint: number; color: number }
}
interface Touch {
  x: number
  y: number
  age: number
}
type Surface = HTMLCanvasElement | OffscreenCanvas
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
interface PenSource {
  getContext(id: '2d', options?: CanvasRenderingContext2DSettings): Pen | null
}
const openPen = (source: PenSource, options?: CanvasRenderingContext2DSettings) => source.getContext('2d', options)
const buffer = (canvas: Surface) =>
  'ownerDocument' in canvas ? canvas.ownerDocument.createElement('canvas') : new OffscreenCanvas(1, 1)

const tau = 2 * Math.PI
const gradient = (colors: string[]) => {
  const stops = colors.map(color => [1, 3, 5].map(i => Number.parseInt(color.slice(i, i + 2), 16)))
  return Array.from({ length: 101 }, (_, i) => {
    const u = (i / 100) * (stops.length - 1),
      left = Math.floor(u)
    const a = stops[left] ?? [],
      b = stops[left + 1] ?? a
    return (
      '#' +
      a
        .map((channel, j) =>
          Math.round(channel + ((b[j] ?? channel) - channel) * (u - left))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    )
  })
}

const star = Array.from({ length: 10 }, (_, i) => {
  const angle = (i * tau) / 10 - Math.PI / 2
  return { cos: Math.cos(angle), sin: Math.sin(angle), scale: i % 2 ? 0.56 : 1.35 }
})

const draw = (ctx: Pen, x: number, y: number, r: number, shape: DotInk['shape'], alpha: number, paint: string) => {
  ctx.globalAlpha = alpha
  ctx.fillStyle = paint
  if (shape === 'square') {
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    return
  }
  ctx.beginPath()
  if (shape === 'diamond') {
    ctx.moveTo(x, y - 1.3 * r)
    ctx.lineTo(x + r, y)
    ctx.lineTo(x, y + 1.3 * r)
    ctx.lineTo(x - r, y)
  } else if (shape === 'cross') {
    ctx.rect(x - r, y - r * 0.33, r * 2, r * 0.66)
    ctx.rect(x - r * 0.33, y - r, r * 0.66, r * 2)
  } else if (shape === 'star') {
    for (const point of star) {
      const s = point.scale * r
      ctx.lineTo(x + s * point.cos, y + s * point.sin)
    }
  } else {
    ctx.arc(x, y, r, 0, tau)
    if (shape === 'ring') {
      ctx.moveTo(x + r * 0.56, y)
      ctx.arc(x, y, r * 0.56, 0, tau, true)
    }
  }
  ctx.fill()
}

const morph = (art: DotComposition, p: DotParticle, amount: number) => {
  let rank = Math.abs(0.5 - p.u) * 2
  if (art.direction === 'left') rank = p.u
  if (art.direction === 'right') rank = 1 - p.u
  if (art.direction === 'random') rank = p.a
  const f = clampDot((amount - art.stagger * rank) / (1 - art.stagger))
  if (art.ease === 'linear') return f
  if (art.ease === 'out') return 1 - (1 - f) ** 3
  if (art.ease === 'spring') return 1 - (1 - f) ** 3 * Math.cos(7 * f)
  return easeDot(f)
}

// Share a single downsample across the whole field, even while the pointer
// is moving. The bloom can follow local color or share a single tint.
const imageLighting = (art: DotComposition, shortSide: number) => {
  const strength = art.bloomTint ?? 1
  const bloom = art.bloom ?? 0
  // Keep more detail as local color increases so adjacent hues don't bleed
  // together. Bound the short side of the bloom buffer to 290 pixels.
  const spread = (shortSide / 145) * Math.max(0.5, strength)
  return {
    span: Math.max(2, ((art.glow * shortSide) / 550) * 1.6, bloom ? spread : 0),
    glow: Math.min(0.95, art.glow * 0.14),
    bloom,
    tint: strength,
    color: Number.parseInt((art.colors.at(-1) ?? '#ff481a').slice(1), 16)
  }
}
const lightImage = (
  pen: Pen,
  halo: Surface,
  { span, glow, bloom, tint: strength, color: tint }: NonNullable<DotInk['lighting']>
) => {
  const { width, height } = pen.canvas
  halo.width = Math.max(1, Math.round(width / span))
  halo.height = Math.max(1, Math.round(height / span))
  const blur = openPen(halo, { willReadFrequently: true })
  if (!blur) return
  blur.imageSmoothingQuality = 'high'
  blur.drawImage(pen.canvas, 0, 0, halo.width, halo.height)
  if (glow) {
    pen.save()
    pen.globalCompositeOperation = 'lighter'
    pen.globalAlpha = glow
    pen.drawImage(halo, 0, 0, width, height)
    pen.restore()
  }
  if (!bloom) return
  // Weight opacity by brightness so dark dots don't light up the shadows.
  const field = blur.getImageData(0, 0, halo.width, halo.height)
  const values = field.data
  for (let i = 0; i < values.length; i += 4) {
    const red = values[i] ?? 0
    const green = values[i + 1] ?? 0
    const blue = values[i + 2] ?? 0
    const energy = (red + green + blue) / 765
    const alpha = values[i + 3] ?? 0
    if (!alpha) continue
    // Isolated sparks retain their own hue longer than dense pools of light.
    const tinted = strength * alpha
    const mix = tinted / (tinted + (1 - strength) * (255 - alpha) || 1)
    const local = 1 - mix
    values[i + 3] = alpha * energy ** 2 * 2.2
    values[i] = red * local + (tint >>> 16) * mix
    values[i + 1] = green * local + ((tint >>> 8) & 255) * mix
    values[i + 2] = blue * local + (tint & 255) * mix
  }
  blur.putImageData(field, 0, 0)
  pen.save()
  pen.globalCompositeOperation = 'destination-over'
  pen.globalAlpha = bloom
  pen.drawImage(halo, 0, 0, width, height)
  pen.restore()
}

/** A canvas, SVG snapshot and exported animation all sample the same scene clock. */
export const createDotRenderer = (
  project: DotProject,
  limit = maxPictureDots
): ((
  canvas: HTMLCanvasElement,
  time: number,
  touch?: Touch,
  collect?: boolean | 'particles',
  head?: number,
  assembly?: number
) => DotInk[]) => createCanvasRenderer(project, limit)

export const createCanvasRenderer = (project: DotProject, limit = maxPictureDots) => {
  const samples = new Map<
    DotComposition,
    { points: DotParticle[]; palette: string[]; flares: Float64Array | undefined }
  >()
  // Reuse a still particle layer behind live effects. Keep a single surface per renderer.
  let surface: Surface | undefined
  let halo: Surface | undefined
  let still: { art: DotComposition; x: number | undefined; y: number | undefined } | undefined
  // A transition always samples its target at time zero. Only keep the latest destination.
  let incoming: { samples: DotParticle[]; key: string; points: DotPoint[] } | undefined
  const length = dotProjectDuration(project)
  const capacity = (item: DotComposition) =>
    Math.min(
      limit,
      Math.ceil(Math.max(item.density, ...item.keyframes.filter(k => k.property === 'density').map(k => k.value)))
    )
  const count = Math.max(...project.scenes.map(capacity))
  const backgrounds = project.layers.map(art => ({ art, capacity: capacity(art) }))
  const cache = (art: DotComposition, n: number) => {
    const existing = samples.get(art)
    if (existing && existing.points.length === n) return existing
    const palette = gradient(art.colors)
    const points = sampleDotParticles(art, n, palette)
    // The spark strength depends on the seeded sample, even while the ribbon folds.
    const flares = art.pattern === 'ribbon' ? Float64Array.from(points, point => point.c ** 36) : undefined
    const entry = { points, palette, flares }
    samples.set(art, entry)
    return entry
  }
  return (
    canvas: Surface,
    time: number,
    touch?: Touch,
    collect: boolean | 'particles' = false,
    head?: number,
    assembly = 1
  ) => {
    const context = openPen(canvas)
    const inks: DotInk[] = []
    if (!context) return inks
    const { width, height } = canvas
    const unit = Math.min(width, height) * 0.406
    if (!unit) return inks
    const aspect = width / Math.min(width, height)
    const pixels = clampDot(width / 550, 0.5, 5)
    // A scroll handoff samples the current frame without painting over the live scene.
    const sampleOnly = collect === 'particles'
    if (!sampleOnly) context.clearRect(0, 0, width, height)
    // Even the brightest dot falls below the drawing threshold at the start of assembly.
    const gatherAlpha = assembly < 1 ? rampDot(0, 0.48, assembly) : 1
    if (gatherAlpha < 0.01) return inks
    const progress = head === undefined ? dotPlaybackPosition(time, length, project.playback) : clampDot(head)
    const timeline = progress * length
    let local = timeline
    let index = 0
    for (const scene of project.scenes) {
      if (local < scene.seconds || index + 1 >= project.scenes.length) break
      local -= scene.seconds
      index++
    }
    const paint = (
      first: DotComposition,
      second: DotComposition | undefined,
      at: number,
      budget: number,
      background = false,
      motion?: number
    ) => {
      const a = dotFrameAt(first, at / first.seconds)
      const b = second ? dotFrameAt(second, 0) : a
      const fraction = second ? clampDot(1 - (a.seconds - at) / Math.min(a.seconds, b.duration)) : 0
      const n = !fraction && budget > 4000 ? capacity(first) : budget
      const layer = cache(first, n)
      const target = second && fraction > 0 ? cache(second, n) : layer
      const size = (a.size + (b.size - a.size) * fraction) * pixels
      const density = Math.min(n, a.density + (b.density - a.density) * fraction)
      const isNetwork = a.pattern === 'network'
      const continuous = !background && project.scenes.length === 1 && head === undefined && project.playback === 'loop'
      // Looping layers pass their own continuous clock so they don't jump at the project boundary.
      const now = motion ?? (continuous ? time : at)
      const nodes: DotInk[] = []
      const waves =
        collect === true && a.flow && project.scenes.length === 1 && !background
          ? new Map<NonNullable<DotParticle['wave']>, NonNullable<DotInk['drift']>>()
          : undefined
      const detailed = layer.points[0]?.radius !== undefined
      const pointer = a.gesture === 'none' ? undefined : touch
      const reusable =
        detailed &&
        !fraction &&
        !collect &&
        !a.keyframes.length &&
        assembly === 1 &&
        !a.flow &&
        !a.gravity &&
        !a.turbulence &&
        (!pointer || pointer.age < 0) &&
        (background || project.layers.length > 0 || project.scenes.length > 1)
      if (
        reusable &&
        still?.art === first &&
        still.x === pointer?.x &&
        still.y === pointer?.y &&
        surface?.width === width &&
        surface.height === height
      ) {
        context.drawImage(surface, 0, 0)
        return
      }
      const glow = a.glow * pixels
      const ribbon = a.pattern === 'ribbon'
      const lighting =
        (detailed || ribbon) && (a.glow || a.bloom) ? imageLighting(a, Math.min(width, height)) : undefined
      let pen = context
      if (reusable || (lighting && !collect)) {
        surface ??= buffer(canvas)
        if (surface.width !== width) surface.width = width
        if (surface.height !== height) surface.height = height
        const layerContext = openPen(surface)
        if (layerContext) {
          pen = layerContext
          pen.clearRect(0, 0, width, height)
        }
        still = reusable && layerContext ? { art: first, x: pointer?.x, y: pointer?.y } : undefined
      }
      if (!sampleOnly) pen.save()
      if (ribbon && !sampleOnly) pen.globalCompositeOperation = 'lighter'
      if (glow && !lighting && !sampleOnly) {
        pen.shadowBlur = glow
        pen.shadowColor = a.colors[0] ?? '#9281ff'
      }
      const age = Math.max(0, pointer?.age ?? 0)
      const response = Math.exp(-age * (1 + 4 * a.friction)) * (1 + a.elasticity * Math.sin(age * 16))
      const projectCurrent = createDotProjector(a, n, now, aspect)
      let destination: DotPoint[] | undefined
      if (fraction > 0) {
        // The sample array changes when a picture or ribbon changes capacity.
        const key = [
          aspect,
          n,
          b.pattern,
          b.scale,
          b.amplitude,
          b.gravity,
          b.turbulence,
          b.pattern === 'audio' ? b.levels : ''
        ].join('|')
        if (incoming?.samples !== target.points || incoming.key !== key) {
          const projectTarget = createDotProjector(b, n, 0, aspect)
          incoming = { samples: target.points, key, points: target.points.map(projectTarget) }
        }
        destination = incoming.points
      }
      const coverage = Math.sqrt(Math.max(1, a.density / n))
      const bead = Math.min(size * 1.65, 0.67)
      let particleIndex = 0
      for (const p of layer.points) {
        const i = particleIndex++
        if (p.a * n > density || (!fraction && p.radius === 0)) continue
        const q = target.points[i] ?? p
        const old = projectCurrent(p, i)
        const next = destination?.[i] ?? old
        const f = fraction ? morph(b, p, fraction) : 0
        const scatter = Math.sin(Math.PI * f) * b.scatter
        let x = width * 0.5 + unit * (old.x + (next.x - old.x) * f + scatter * (p.b - 0.5) * 3)
        let y = height * 0.5 + unit * (old.y + (next.y - old.y) * f + scatter * (p.c - 0.5) * 3)
        const z = old.z + (next.z - old.z) * f
        const point = f > p.b ? q : p
        if (point.radius === 0) continue
        const intensity = point.radius === undefined ? clampDot(0.75 + z * 0.35) : 1
        let alpha = clampDot((a.opacity + (b.opacity - a.opacity) * f) * intensity)
        if (fraction && b.effect === 'zoom') {
          x += (x - width / 2) * scatter * 3
          y += (y - height / 2) * scatter * 3
        }
        if (fraction && b.effect === 'fade') alpha *= Math.abs(2 * fraction - 1)
        if (fraction && b.effect === 'wipe') alpha *= clampDot(Math.abs(fraction - p.u) * 9)
        if (assembly < 1) {
          // The same particle follows the same arc when the user reverses a scroll.
          const delay = clampDot(x / width) * 0.24 + p.c * 0.32
          const gather = rampDot(delay, delay + 0.44, assembly)
          const spread = 1 - gather
          const path = (p.a - 0.5) * 7 + spread * 4
          x += width * spread * (0.19 * Math.cos(path) + (p.b - 0.5) * 0.69)
          y += height * spread * (0.3 * Math.sin(path) + (p.c - 0.27) * 0.95)
          alpha *= gatherAlpha * (0.52 + 0.48 * gather)
        }
        if (z <= -1.99 || alpha < 0.01) continue
        const radius =
          point.radius === undefined
            ? Math.max(0.15, size * (0.82 + p.c * 0.29 + z * 0.32))
            : Math.max(
                0.22,
                ((point.radius * unit * (a.scale + (b.scale - a.scale) * f)) / 511.5) * (size / pixels / 1.8) * coverage
              )
        if (pointer) {
          const dx = x - pointer.x * width,
            dy = y - pointer.y * height,
            d = Math.hypot(dx, dy) || 1
          if (detailed && a.gesture === 'swirl') {
            // Rotate about the pointer without punching a hole through the image.
            const near = Math.exp(-((d / unit) ** 2) * 3)
            const angle = 1.85 * near * near * near * response
            const cos = Math.cos(angle)
            const sin = Math.sin(angle)
            x += dx * (cos - 1) - dy * sin
            y += dx * sin + dy * (cos - 1)
          } else {
            let force: number
            if (a.gesture === 'ripple') force = unit * 0.13 * Math.exp(-(((d / unit - age * 1.85) * 7) ** 2))
            else {
              const near = Math.exp(-((d / unit) ** 2) * 3)
              force = near * 0.32 * unit
              if (a.gesture === 'magnet') force = -Math.min(force, d * 0.85)
              if (a.gesture === 'attract') force = -near * d * 1.12
              if (a.gesture === 'explode') force = near * unit * 1.65 * (0.6 + p.a)
            }
            const magnitude = (force * response) / d
            x += (a.gesture === 'swirl' ? -dy : dx) * magnitude
            y += (a.gesture === 'swirl' ? dx : dy) * magnitude
          }
        }
        const source = f > p.b ? target : layer
        let color =
          point.color ??
          source.palette[
            Math.round(
              100 *
                clampDot(
                  0.5 +
                    0.39 * (x / width - 0.5) * 2 +
                    0.17 * (y / height - 0.5) +
                    0.14 * Math.sin(p.u * tau + now * 0.35)
                )
            )
          ] ??
          '#ffffff'
        const shape = f > 0.5 ? b.shape : a.shape
        let drawnRadius = radius
        if (ribbon) {
          // Preserve fine strands at phone sizes. A few larger beads catch the light.
          const flare = layer.flares?.[i] ?? p.c ** 36
          drawnRadius = Math.max(radius, bead) * (1 + flare * 0.95) * coverage
          if (flare > 0.85) color = '#fff2dc'
        }
        const ink: DotInk | undefined =
          collect || (isNetwork && nodes.length < 100)
            ? { x, y, radius: drawnRadius, alpha, paint: color, shape }
            : undefined
        if (sampleOnly && ink) {
          inks.push(ink)
          continue
        }
        if (collect && ink) {
          if (lighting) ink.lighting = lighting
          const wave = point.wave
          if (waves && wave) {
            let drift = waves.get(wave)
            if (!drift) {
              drift = (seconds: number) => {
                const shift = wave(dotPlaybackPosition(seconds, length, project.playback) * length)
                return { x: shift.x * unit * a.scale, y: shift.y * unit * a.scale }
              }
              waves.set(wave, drift)
            }
            ink.drift = drift
          }
          inks.push(ink)
        }
        if (isNetwork && ink && nodes.length < 100) nodes.push(ink)
        draw(pen, x, y, drawnRadius, shape, alpha, color)
        // A small luminous center stays attached to its dot during swirls and
        // transitions. Collect the same highlight when exporting vector art.
        if (point.glint && shape === 'circle' && radius >= 0.45) {
          const gx = x - radius * 0.12
          const gy = y - radius * 0.15
          const gr = radius * (0.32 + 0.36 * point.glint)
          const paint = a.saturation === 0 ? '#ffffff' : '#fffaf3'
          const opacity = point.glint * alpha
          if (collect && ink) inks.push({ ...ink, x: gx, y: gy, radius: gr, paint, alpha: opacity })
          draw(pen, gx, gy, gr, shape, opacity, paint)
        }
      }
      if (sampleOnly) return
      if (isNetwork) {
        context.globalAlpha = 0.22
        context.strokeStyle = a.colors[0] ?? '#9281ff'
        context.lineWidth = pixels
        const segments: [number, number, number, number][] | undefined = collect ? [] : undefined
        context.beginPath()
        const reach = unit * 0.42
        for (const [i, node] of nodes.entries())
          for (let j = 0; j < i; j++) {
            const other = nodes[j]
            if (
              other &&
              Math.abs(other.x - node.x) < reach &&
              Math.abs(other.y - node.y) < reach &&
              Math.hypot(other.x - node.x, other.y - node.y) < reach
            ) {
              segments?.push([node.x, node.y, other.x, other.y])
              context.moveTo(node.x, node.y)
              context.lineTo(other.x, other.y)
            }
          }
        context.stroke()
        const last = inks.at(-1)
        if (segments?.length && last)
          last.network = { segments, paint: a.colors[0] ?? '#9281ff', alpha: context.globalAlpha, width: pixels }
      }
      pen.restore()
      if (surface && pen !== context) {
        if (lighting) {
          halo ??= buffer(canvas)
          lightImage(pen, halo, lighting)
        }
        context.drawImage(surface, 0, 0)
      }
    }
    // A manual seek, reverse playback and exported frames all use the same project time.
    // Looping layers keep moving across scene boundaries and resume from the selected time.
    const loop = project.playback === 'loop'
    const layerClock = loop && head === undefined ? Math.max(0, time) : timeline
    for (const { art, capacity: budget } of backgrounds) {
      const at = layerClock % art.seconds
      paint(
        art,
        undefined,
        !loop && progress === 1 && at === 0 ? art.seconds : at,
        budget,
        true,
        loop ? layerClock : undefined
      )
    }
    const scene = project.scenes[index]
    const next =
      project.scenes[index + 1] ??
      (project.playback === 'loop' && project.scenes.length > 1 ? project.scenes[0] : undefined)
    if (scene) paint(scene, next, local, count)
    return inks
  }
}
