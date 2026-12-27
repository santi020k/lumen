import {
  type DotComposition,
  type DotProject,
  dotFrameAt,
  dotPlaybackPosition,
  dotProjectDuration
} from './dot-composition.js'
import { clampDot, easeDot } from './dot-model.js'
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
}
interface Touch {
  x: number
  y: number
  age: number
}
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

const draw = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  shape: DotInk['shape'],
  alpha: number,
  paint: string
) => {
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

/** A canvas, SVG snapshot and exported animation all sample the same scene clock. */
export const createDotRenderer = (project: DotProject, limit = 4000) => {
  const samples = new Map<DotComposition, { points: DotParticle[]; palette: string[] }>()
  // Only the incoming scene stays at time zero. Keep at most one transition in memory.
  let incoming: { scene: DotComposition; key: string; points: DotPoint[] } | undefined
  const length = dotProjectDuration(project)
  const capacity = (item: DotComposition) =>
    Math.min(limit, Math.max(item.density, ...item.keyframes.filter(k => k.property === 'density').map(k => k.value)))
  const count = Math.max(...project.scenes.map(capacity))
  const layers = project.layers.map(layer => ({ layer, count: capacity(layer) }))
  const cache = (art: DotComposition, n: number) => {
    const existing = samples.get(art)
    if (existing) return existing
    const entry = { points: sampleDotParticles(art, Math.round(n)), palette: gradient(art.colors) }
    samples.set(art, entry)
    return entry
  }
  return (canvas: HTMLCanvasElement, time: number, touch?: Touch, collect = false, head?: number) => {
    const context = canvas.getContext('2d')
    const inks: DotInk[] = []
    if (!context) return inks
    const { width, height } = canvas
    const unit = Math.min(width, height) * 0.406
    if (!unit) return inks
    const aspect = width / Math.min(width, height)
    const pixels = clampDot(width / 550, 0.5, 5)
    context.clearRect(0, 0, width, height)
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
      n: number,
      motion?: number
    ) => {
      const a = dotFrameAt(first, at / first.seconds)
      const b = second ? dotFrameAt(second, 0) : a
      const fraction = second ? clampDot(1 - (a.seconds - at) / Math.min(a.seconds, b.duration)) : 0
      const layer = cache(first, n)
      const target = second && fraction > 0 ? cache(second, n) : layer
      const size = (a.size + (b.size - a.size) * fraction) * pixels
      const density = Math.min(n, a.density + (b.density - a.density) * fraction)
      const isNetwork = a.pattern === 'network'
      const continuous = project.scenes.length === 1 && head === undefined && project.playback === 'loop'
      const now = motion ?? (continuous ? time : at)
      const projectCurrent = createDotProjector(a, n, now, aspect)
      let destination: DotPoint[] | undefined
      if (second && fraction > 0) {
        // At time zero only these projection inputs can change, including live audio samples.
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
        if (incoming?.scene !== second || incoming.key !== key) {
          const projectTarget = createDotProjector(b, n, 0, aspect)
          incoming = { scene: second, key, points: layer.points.map((p, i) => projectTarget(target.points[i] ?? p, i)) }
        }
        destination = incoming.points
      }
      const nodes: DotInk[] = []
      context.save()
      const glow = a.glow * pixels
      if (glow) {
        context.shadowBlur = glow
        context.shadowColor = a.colors[0] ?? '#9281ff'
      }
      const age = Math.max(0, touch?.age ?? 0)
      const fade = Math.exp(-age * (1 + 4 * a.friction))
      const spring = 1 + a.elasticity * Math.sin(age * 16)
      let particleIndex = 0
      for (const p of layer.points) {
        const i = particleIndex++

        if (p.a * n > density) continue
        const q = target.points[i] ?? p
        const old = projectCurrent(p, i)
        const next = destination?.[i] ?? old
        const f = fraction ? morph(b, p, fraction) : 0
        const scatter = Math.sin(Math.PI * f) * b.scatter
        let x = width * 0.5 + unit * (old.x + (next.x - old.x) * f + scatter * (p.b - 0.5) * 3)
        let y = height * 0.5 + unit * (old.y + (next.y - old.y) * f + scatter * (p.c - 0.5) * 3)
        const z = old.z + (next.z - old.z) * f
        const intensity = clampDot(0.75 + z * 0.35)
        let alpha = clampDot((a.opacity + (b.opacity - a.opacity) * f) * intensity)
        if (fraction && b.effect === 'zoom') {
          x += (x - width / 2) * scatter * 3
          y += (y - height / 2) * scatter * 3
        }
        if (fraction && b.effect === 'fade') alpha *= Math.abs(2 * fraction - 1)
        if (fraction && b.effect === 'wipe') alpha *= clampDot(Math.abs(fraction - p.u) * 9)
        if (z <= -1.99 || alpha < 0.01) continue
        const radius = Math.max(0.15, size * (0.82 + p.c * 0.29 + z * 0.32))
        if (touch && a.gesture !== 'none') {
          const dx = x - touch.x * width,
            dy = y - touch.y * height,
            d = Math.hypot(dx, dy) || 1
          let force: number
          if (a.gesture === 'ripple') force = unit * 0.13 * Math.exp(-(((d / unit - age * 1.85) * 7) ** 2))
          else {
            const near = Math.exp(-((d / unit) ** 2) * 3)
            force = near * 0.32 * unit
            if (a.gesture === 'magnet') force = -Math.min(force, d * 0.85)
            if (a.gesture === 'attract') force = -near * d * 1.12
            if (a.gesture === 'explode') force = near * unit * 1.65 * (0.6 + p.a)
          }
          const magnitude = (force * fade * spring) / d
          x += (a.gesture === 'swirl' ? -dy : dx) * magnitude
          y += (a.gesture === 'swirl' ? dx : dy) * magnitude
        }
        const ramp = clampDot(
          0.5 + 0.39 * (x / width - 0.5) * 2 + 0.17 * (y / height - 0.5) + 0.14 * Math.sin(p.u * tau + now * 0.35)
        )
        const source = f > p.b ? target : layer
        const color = (f > p.b ? q : p).color ?? source.palette[Math.round(100 * ramp)] ?? '#ffffff'
        const shape = f > 0.5 ? b.shape : a.shape
        if (collect || (isNetwork && nodes.length < 100)) {
          const ink = { x, y, radius, alpha, paint: color, shape }
          if (collect) inks.push(ink)
          if (isNetwork && nodes.length < 100) nodes.push(ink)
        }
        draw(context, x, y, radius, shape, alpha, color)
      }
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
            if (other && (Math.abs(other.x - node.x) >= reach || Math.abs(other.y - node.y) >= reach)) continue
            if (other && Math.hypot(other.x - node.x, other.y - node.y) < unit * 0.42) {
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
      context.restore()
    }
    // Keep looping layers moving across scene boundaries and resume from the selected time.
    const loop = project.playback === 'loop'
    const layerClock = loop && head === undefined ? Math.max(0, time) : timeline
    for (const { layer, count } of layers) {
      const at = layerClock % layer.seconds
      paint(
        layer,
        undefined,
        !loop && progress === 1 && at === 0 ? layer.seconds : at,
        count,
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
