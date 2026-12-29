import { meteorTime } from './meteor-time'

const tau = Math.PI * 2
const worlds = [
  { distance: 1, period: 54, phase: 3.87, size: 1, colors: ['#9a535a', '#f19061', '#ffcb84', '#fff1cf'] },
  { distance: 0.71, period: 36, phase: 0.65, size: 0.72, colors: ['#34418f', '#507cff', '#5adaf3', '#c9fff6'] },
  { distance: 0.43, period: 21, phase: 5.65, size: 0.44, colors: ['#773171', '#c157ad', '#ff97c0', '#ffe0eb'] }
]

const dot = (path: Path2D, x: number, y: number, r: number) => {
  path.moveTo(x + r, y)
  path.arc(x, y, r, 0, tau)
}

export const orbits = (time: number, width: number, height: number, zoom: number) => {
  const span = Math.min(width, height * 1.65)
  const rise = Math.min(height * 0.298, width * 0.465)
  return worlds.map(({ distance, period, phase, size, colors }, index) => {
    const angle = phase + (tau * time) / period
    const depth = Math.sin(angle)
    const x = Math.cos(angle) * span * distance * 0.378
    const y = depth * rise * distance - x * 0.12
    const radius = Math.min(52, span * 0.049) * size * (1 + 0.13 * depth)
    return { x: x * zoom, y: y * zoom, radius: radius * zoom, colors, index }
  })
}

type Planet = ReturnType<typeof orbits>[number]

// Sample a hemisphere on a golden-angle spiral. Its illuminated side faces the galaxy core.
const drawPlanet = (ctx: CanvasRenderingContext2D, planet: Planet, time: number) => {
  const { x, y, radius, colors, index } = planet
  const distance = Math.hypot(x, y)
  const layers = colors.map(color => ({ path: new Path2D(), color }))
  const count = Math.max(60, Math.round(Math.min(radius, 58) ** 2 * 0.54))
  const spacing = radius / Math.sqrt(count)
  for (let i = 0; i < count; i++) {
    const radial = Math.sqrt((i + 0.5) / count)
    const angle = i * 2.39996323
    const u = radial * Math.cos(angle)
    const v = radial * Math.sin(angle)
    const z = Math.sqrt(1 - radial * radial)
    const light = 0.53 * z - (0.72 * (u * x + v * y)) / distance
    let texture = Math.sin(18 * (v + 0.26 * u) + 0.7 * Math.cos(4 * u + time * 0.6))
    if (index === 1) texture = Math.sin(8 * u + Math.cos(11 * v + time * 0.28) * 1.8 + 4 * z)
    if (index === 2) texture = Math.cos(12 * u) * Math.cos(11 * v)
    const tone = Math.max(0, Math.min(1, 0.28 + light * 0.72 + texture * 0.14))
    const layer = layers[Math.floor(tone * 3.99)]
    if (layer) dot(layer.path, x + u * radius, y + v * radius, spacing * (0.37 + 0.455 * tone))
  }
  if (index === 0) {
    const rim = new Path2D()
    const samples = Math.round(radius * 12)
    for (let i = 0; i < samples; i++) {
      const a = (tau * i) / samples
      const orbit = radius * (1.55 + 0.052 * Math.sin(i * 12.1) + 0.28 * (i % 2))
      const u = orbit * Math.cos(a)
      const v = orbit * Math.sin(a) * 0.33
      if (v < 0 && u * u + v * v < radius * radius) continue
      dot(rim, x + u * 0.94 + v * 0.34, y + v * 0.94 - u * 0.34, 0.94 + 0.21 * Math.cos(i * 3.5))
    }
    layers.push({ path: rim, color: '#ffdfab' })
  }
  for (const { path, color } of layers) {
    ctx.fillStyle = color
    ctx.fill(path)
  }
}

const passes = [
  { x: -0.48, y: -0.34, dx: 0.51, dy: 0.27 },
  { x: 0.46, y: -0.32, dx: -0.39, dy: 0.32 },
  { x: 0.08, y: 0.05, dx: -0.5, dy: 0.26 }
]

const shootingStar = (ctx: CanvasRenderingContext2D, time: number, width: number, height: number) => {
  const pass = meteorTime(time)
  if (!pass) return
  const route = passes[pass.index]
  if (!route) return
  const t = pass.progress
  const fade = Math.min(1, t * 7, (1 - t) * 5)
  const tail = new Path2D()
  const head = new Path2D()
  const span = Math.min(width, height * 1.7)
  for (let i = 0; i < 96; i++) {
    const lag = i / 96
    const at = t - lag * 0.27
    if (at < 0) break
    const x = span * (route.x + at * route.dx)
    const y = height * (route.y + at * route.dy)
    const spread = lag * lag * 14
    dot(
      i < 12 ? head : tail,
      x + Math.sin(i * 17) * spread,
      y + Math.sin(i * 5) * spread,
      fade * (1 - lag) * (i === 0 ? 3.7 : 1.48)
    )
  }
  ctx.fillStyle = '#93ceff'
  ctx.fill(tail)
  ctx.fillStyle = '#fff8e1'
  ctx.fill(head)
}

export const drawOrbits = (
  ctx: CanvasRenderingContext2D,
  planets: Planet[],
  time: number,
  width: number,
  height: number,
  opacity: number
) => {
  ctx.save()
  ctx.globalAlpha = opacity
  for (const planet of planets) drawPlanet(ctx, planet, time)
  shootingStar(ctx, time, width, height)
  ctx.restore()
}
