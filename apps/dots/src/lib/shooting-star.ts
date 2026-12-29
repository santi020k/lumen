import { burnout, meteorLight, meteorTime } from './meteor-time'

const tau = Math.PI * 2
const dot = (path: Path2D, x: number, y: number, r: number) => {
  path.moveTo(x + r, y)
  path.arc(x, y, r, 0, tau)
}

const passes = [
  { x: -0.48, y: -0.34, dx: 0.51, dy: 0.27, ice: '#a8eaff', dust: '#8f86ff' },
  { x: 0.46, y: -0.32, dx: -0.39, dy: 0.32, ice: '#b9dcff', dust: '#789cff' },
  { x: 0.08, y: 0.05, dx: -0.5, dy: 0.26, ice: '#ffdba6', dust: '#ff83af' }
]

export const drawShootingStar = (
  ctx: CanvasRenderingContext2D,
  time: number,
  width: number,
  height: number,
  opacity: number
) => {
  const pass = meteorTime(time)
  if (!pass) return
  const route = passes[pass.index]
  if (!route) return
  const t = pass.progress
  const span = Math.min(width, height * 1.7)
  const scale = Math.min(1.2, Math.max(0.78, span / 1280))
  const dx = span * route.dx
  const dy = height * route.dy
  const length = Math.hypot(dx, dy)
  if (!length) return
  const head = new Path2D()
  const wake = new Path2D()
  const embers = new Path2D()
  const light = meteorLight(t)
  const x = span * route.x + (dx * t) / burnout
  const y = height * route.y + (dy * t) / burnout

  // Sample the luminous center of the trail in screen space so the dots stay distinct on phones.
  const spacing = 2.9 * scale
  for (let distance = spacing; distance < length * 0.32; distance += spacing) {
    const age = distance / length
    const energy = meteorLight(t - age * burnout) * (1 - age / 0.32)
    if (energy > 0.05) dot(wake, x - dx * age, y - dy * age, scale * 1.48 * energy)
  }

  // Each spark has a fixed emission point. It drifts sideways as it cools, even after the head fades.
  for (let i = 0; i < 360; i++) {
    const emitted = i / 360
    const age = (t - emitted * burnout) / 0.38
    if (age < 0 || age >= 1) continue
    const strength = meteorLight(emitted * burnout) * (1 - age) * (0.6 + 0.4 * Math.cos(i * 13 + age * 9))
    const scatter = Math.sin(i * 47) * Math.cos(i * 3.9) * scale * age * 42
    const along = emitted + 0.027 * age * Math.sin(i * 5)
    dot(
      i % 4 ? embers : wake,
      span * route.x + dx * along - (dy / length) * scatter,
      height * route.y + dy * along + (dx / length) * scatter,
      scale * (0.28 + strength * 1.38)
    )
  }

  // A small four-point glint built from separate dots.
  if (light > 0) {
    const flare = scale * light * (1 + 0.12 * Math.sin(t * 23))
    dot(head, x, y, 3.35 * flare)
    for (let axis = 0; axis < 4; axis++) {
      const angle = (axis * Math.PI) / 2 + 0.18
      for (let i = 0; i < 4; i++) {
        const reach = flare * (5 + i * 2.7) * (axis % 2 ? 1 : 0.81)
        dot(head, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, flare * (1.18 - i * 0.22))
      }
    }
  }
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = opacity * Math.min(1, (1 - t) * 7)
  ctx.fillStyle = route.dust
  ctx.fill(embers)
  ctx.shadowColor = route.dust
  ctx.shadowBlur = 6 * scale
  ctx.fillStyle = route.ice
  ctx.fill(wake)
  ctx.shadowColor = route.ice
  ctx.shadowBlur = 13 * scale
  ctx.fillStyle = '#fffaf0'
  ctx.fill(head)
  ctx.restore()
}
