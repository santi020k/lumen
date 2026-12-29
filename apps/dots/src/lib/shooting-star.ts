import { meteorTime } from './meteor-time'

const tau = Math.PI * 2

const dot = (path: Path2D, x: number, y: number, r: number) => {
  path.moveTo(x + r, y)
  path.arc(x, y, r, 0, tau)
}

const passes = [
  { x: -0.48, y: -0.34, dx: 0.51, dy: 0.27 },
  { x: 0.46, y: -0.32, dx: -0.39, dy: 0.32 },
  { x: 0.08, y: 0.05, dx: -0.5, dy: 0.26 }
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
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.fillStyle = '#93ceff'
  ctx.fill(tail)
  ctx.fillStyle = '#fff8e1'
  ctx.fill(head)
  ctx.restore()
}
