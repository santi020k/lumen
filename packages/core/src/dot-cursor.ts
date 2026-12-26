import { createDotLayer, type DotScene } from './dot-engine.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

interface TrailPoint {
  age: number
  x: number
  y: number
}

const lifetime = 0.42

/** A short, bounded trace within one region. Allocate the canvas only after pointer input. */
export const bindLumenDotCursor = (root: HTMLElement): (() => void) => {
  const points: TrailPoint[] = []
  let layer: ReturnType<typeof createDotLayer>
  const clear = (): void => {
    points.length = 0
  }
  const scene: DotScene = {
    layout: clear,
    leave: clear,
    draw: ({ color, elapsed, still }, batch) => {
      if (still) clear()

      for (const point of points) {
        point.age += elapsed

        const strength = Math.max(0, 1 - point.age / lifetime)

        if (strength) batch.add(color('ui-dot-tone'), strength * 0.68, point.x, point.y, 3 * strength)
      }

      while (points.length && (points[0]?.age ?? 0) >= lifetime) points.shift()

      return points.length ? 'move' : 'rest'
    }
  }

  const move = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || isLumenWorkflowMotionReduced(root)) return

    const existing = layer

    layer ??= createDotLayer(root, scene)

    if (!layer) return

    const box = root.getBoundingClientRect()
    const x = event.clientX - box.left - root.clientLeft
    const y = event.clientY - box.top - root.clientTop
    const last = points.at(-1)
    const distance = last ? Math.hypot(x - last.x, y - last.y) : 0

    if (last && distance < 7) return

    // Interpolate fast motion, without connecting separate visits across the region.
    const steps = Math.min(8, Math.max(1, Math.floor(distance / 8)))

    for (let i = 1; i <= steps; i += 1) {
      points.push({
        age: 0,
        x: last ? last.x + ((x - last.x) * i) / steps : x,
        y: last ? last.y + ((y - last.y) * i) / steps : y
      })
    }

    if (points.length > 24) points.splice(0, points.length - 24)

    existing?.wake()
  }

  root.addEventListener('pointermove', move, { passive: true })
  root.addEventListener('pointerleave', clear)
  root.addEventListener('pointercancel', clear)

  return () => {
    root.removeEventListener('pointermove', move)
    root.removeEventListener('pointerleave', clear)
    root.removeEventListener('pointercancel', clear)
    layer?.destroy()
  }
}
