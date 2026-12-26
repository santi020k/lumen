import { dotDetailWeight } from './dot-clock.js'
import { bindDotConstellation } from './dot-constellation.js'
import { bindDotDrawing } from './dot-drawing.js'
import { createDotLayer, type DotFrame, type DotScene } from './dot-engine.js'
import { bindDotLettering } from './dot-lettering.js'
import { mountDotEditor } from './dot-mount.js'
import { bindDotPoster, bindDotReading, bindDotSurfaceEffect } from './dot-scenes.js'
import { watchDotTap } from './dot-tap.js'
import { getLumenWorkflowTiming, isLumenWorkflowMotionReduced } from './motion-workflows.js'

const turn = 2 * Math.PI
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const idle = () => undefined

interface Point {
  x: number
  y: number
}

// Sample at layout time. No SVG markup is parsed or inserted into the document.
export const sampleDotOutline = (doc: Document, path: string, count: number): Point[] => {
  if (!path || path.length > 4096 || count < 2 || count > 1200) return []

  const outline = doc.createElementNS('http://www.w3.org/2000/svg', 'path')

  outline.setAttribute('d', path)
  try {
    const length = outline.getTotalLength()

    if (!Number.isFinite(length) || !length) return []

    return Array.from({ length: count }, (_, i) => {
      const point = outline.getPointAtLength((length * i) / (count - 1))

      return { x: point.x, y: point.y }
    })
  } catch {
    return []
  }
}

const bindPath = (root: HTMLElement, trail: boolean) => {
  const view = root.ownerDocument.defaultView
  let paths: Point[][] = []
  let progress = 0
  let source = ''
  let position = 0

  const update = () => {
    const value = root.dataset.progress

    if (value !== undefined) {
      progress = clamp(Number(value) || 0)
      return
    }

    const rect = root.getBoundingClientRect()

    progress = clamp(((view?.innerHeight ?? 0) - rect.top) / Math.max(1, rect.height + (view?.innerHeight ?? 0)))
  }

  const scene: DotScene = {
    layout: () => {
      const data = (trail ? root.dataset.path : root.dataset.paths) ?? ''

      if (source !== data) {
        source = data
        paths =
          data.length > 32768
            ? []
            : data
                .split('|', trail ? 1 : 8)
                .map(path => sampleDotOutline(root.ownerDocument, path, trail ? 180 : 280))
                .filter(path => path.length)
      }
      if (!trail) update()
    },
    draw: ({ color, elapsed, height, still, width }, batch) => {
      const ink = color('ui-dot-tone')
      const scale = Math.min(width, height) / 100
      const step = progress * Math.max(0, paths.length - 1)
      const start = Math.floor(step)
      const from = paths[start]
      const to = paths[start + 1] ?? from

      if (!from || !to) return 'rest'

      if (trail) position = still ? 1 : (position + elapsed * 0.48) % 1.25
      const amount = still ? Math.round(step - start) : (1 - Math.cos(Math.PI * (step - start))) / 2

      for (const [i, point] of from.entries()) {
        const next = to[i]

        if (!next) continue
        if (trail) {
          const tail = clamp(1 - (position - i / (from.length - 1)) * 3.8)
          const bright = i / (from.length - 1) <= position ? tail : 0

          if (!bright && i % 6) continue
          batch.add(ink, 0.2 + bright * 0.8, (point.x * width) / 100, (point.y * height) / 100, 1.35 + 2.5 * bright)
        } else {
          const scatter = Math.sin(amount * Math.PI) * 4
          const x = point.x + (next.x - point.x) * amount + Math.sin(i * 7) * scatter
          const y = point.y + (next.y - point.y) * amount + Math.cos(i * 5) * scatter

          batch.add(
            ink,
            0.7 + 0.25 * Math.sin(i * 0.08),
            width / 2 + (x - 50) * scale,
            height / 2 + (y - 50) * scale,
            Math.max(1.2, 0.63 * scale)
          )
        }
      }

      return trail ? 'drift' : 'rest'
    }
  }
  const layer = createDotLayer(root, scene)

  if (!layer) return idle

  const move = () => {
    const previous = progress

    update()
    if (progress === previous) return
    layer.wake()
  }
  const observer = new MutationObserver(records => {
    if (records.some(item => item.attributeName !== 'data-progress')) layer.refresh()
    else move()
  })

  observer.observe(root, { attributeFilter: ['data-path', 'data-paths', 'data-progress'] })
  if (!trail) {
    view?.addEventListener('scroll', move, { passive: true })
    view?.addEventListener('resize', move)
  }

  return () => {
    observer.disconnect()
    view?.removeEventListener('scroll', move)
    view?.removeEventListener('resize', move)
    layer.destroy()
  }
}

const bindSpectrum = (root: HTMLElement) => {
  let time = 0

  const layer = createDotLayer(
    root,
    {
      layout: idle,
      draw: ({ color, detail, elapsed, height, still, width }, batch) => {
        const columns = Math.min(156, Math.max(24, Math.round(width / 7)))
        const rows = Math.min(28, Math.max(8, Math.round(height / 13)))
        const tones = [color('ui-dot-tone'), color('accent'), color('success')]
        const rate = Math.min(2, Math.max(0.25, Number(root.dataset.speed) || 1))

        time = still ? 0 : time + elapsed * rate

        // Eleven mixes per gradient half, built once per frame instead of once per dot.
        const mixes = [0, 1].map(index =>
          Array.from(
            { length: 11 },
            (_, step) => `color-mix(in srgb, ${tones[index + 1]} ${step * 10}%, ${tones[index]})`
          )
        )

        for (let col = 0; col < columns; col++) {
          const x = col / (columns - 1)

          for (let row = 0; row < rows; row++) {
            // A slow device draws a sparser ribbon with the same shape and colors.
            const keep = dotDetailWeight(detail, col * rows + row)

            if (keep === 0) continue

            const v = row / (rows - 1)
            const phase = x * turn * 1.26 + v * 2.8 - time
            const y = 0.5 + Math.sin(phase) * 0.21 + Math.cos(phase * 0.68 + time) * 0.09 + (v - 0.5) * 0.32
            const stop = (x + 0.15 * Math.sin(phase)) * 2
            const index = Math.min(1, Math.floor(Math.max(0, stop)))
            const paint = mixes[index]?.[Math.round(clamp(stop - index) * 10)] ?? tones[0] ?? ''

            batch.add(paint, (0.34 + v * 0.64) * keep, 4 + x * (width - 8), y * height, 0.85 + v * 1.7)
          }
        }
        return 'drift'
      }
    },
    { ripple: { area: root } }
  )

  return () => layer?.destroy()
}

const bindAction = (root: HTMLElement, border: boolean) => {
  let age = 1
  let phase = 0
  let highlight = 0
  let hovering = false
  let focused = false
  const abort = new AbortController()
  const options = { signal: abort.signal }

  const layer = createDotLayer(
    root,
    {
      layout: idle,
      draw: (frame: DotFrame, batch) => {
        const { color, elapsed, height, still, width } = frame
        const ink = color('ui-dot-tone')

        if (still) {
          highlight = 0
          return 'rest'
        }
        if (border) {
          highlight = Math.max(0, highlight - elapsed)
          if (!hovering && !focused && !highlight) return 'rest'
          phase += elapsed * 36
          const length = (width + height) * 2
          const count = Math.min(400, Math.ceil(length / 7))

          for (let i = 0; i < count; i++) {
            const distance = ((i * length) / count + phase) % length
            const forward = distance < width + height
            const edge = distance % (width + height)
            const x = Math.min(width, edge)
            const y = Math.max(0, edge - width)

            batch.add(ink, 0.6 + Math.cos(i * 0.3) * 0.35, forward ? x : width - x, forward ? y : height - y, 1.6)
          }

          return 'drift'
        }

        age = Math.min(1, age + elapsed * 1.7)
        for (let i = 0; i < 36 && age < 1; i++) {
          const angle = (turn * i) / 36
          const travel = (1 - (1 - age) ** 3) * (15 + (i % 7) * 4)

          batch.add(
            i % 3 ? ink : color('accent'),
            1 - age ** 2,
            width / 2 + Math.cos(angle) * (width / 2 + travel),
            height / 2 + Math.sin(angle) * (height / 2 + travel) + age ** 2 * 14,
            2.9 - age * 2
          )
        }
        return age < 1 ? 'move' : 'rest'
      }
    },
    { bleed: border ? 0.08 : 0.55 }
  )

  if (!layer) return idle

  if (border) {
    const stopTaps = watchDotTap(root, () => {
      focused = false
      highlight = 0.85
      layer.wake()
    })
    abort.signal.addEventListener('abort', stopTaps, { once: true })
    const change = (event: Event) => {
      if ('pointerType' in event && event.pointerType === 'touch') return
      if (event.type.startsWith('focus')) focused = event.type === 'focusin' && !highlight
      else hovering = event.type === 'pointerenter'

      layer.wake()
    }

    for (const type of ['pointerenter', 'pointerleave', 'focusin', 'focusout'])
      root.addEventListener(type, change, options)
  } else {
    root.addEventListener(
      'click',
      () => {
        age = 0
        layer.wake()
      },
      options
    )
  }

  return () => {
    abort.abort()
    layer.destroy()
  }
}

// A wave with matching vertex counts can interpolate smoothly at any aspect ratio.
const liquidReveal = (rtl: boolean): Keyframe[] => {
  const edge = rtl ? '100%' : '0%'

  return [-10, 28, 72, 110].map((progress, index) => {
    const points = Array.from({ length: 25 }, (_, i) => {
      const position = progress + 8 * Math.sin(turn * (i / 24 - index / 3))
      return `${(rtl ? 100 - position : position).toFixed(2)}% ${(100 * i) / 24}%`
    })
    return { clipPath: `polygon(${edge} 0%, ${points.join(', ')}, ${edge} 100%)` }
  })
}

const bindTransition = (root: HTMLElement) => {
  let animation: Animation | undefined
  const observer = new MutationObserver(() => {
    animation?.cancel()
    if (isLumenWorkflowMotionReduced(root) || typeof root.animate !== 'function') return

    if (root.hasAttribute('data-ui-liquid')) {
      if (root.matches(':focus-within')) return
      const timing = getLumenWorkflowTiming(root, 'slow')
      const rtl = root.ownerDocument.defaultView?.getComputedStyle(root).direction === 'rtl'
      animation = root.animate(liquidReveal(rtl), timing)
      return
    }

    animation = root.animate(
      Array.from({ length: 16 }, (_, i) => ({
        maskImage: `radial-gradient(circle, black ${i * 0.5}px, transparent ${i * 0.5 + 1}px)`,
        maskSize: '10px 10px',
        opacity: 0.45 + (0.55 * i) / 15
      })),
      { duration: 270, easing: 'ease-out' }
    )
  })

  const revealFocus = () => {
    if (root.hasAttribute('data-ui-liquid')) animation?.cancel()
  }
  root.addEventListener('focusin', revealFocus)
  observer.observe(root, { attributeFilter: ['data-phase'], childList: true, subtree: true, characterData: true })
  return () => {
    observer.disconnect()
    root.removeEventListener('focusin', revealFocus)
    animation?.cancel()
  }
}

/** Shared lazy entry for the studio primitives. Each root only binds its own behavior. */
export const bindLumenDotEffect = (root: HTMLElement): (() => void) => {
  switch (root.dataset.slot) {
    case 'dot-counter':
    case 'dot-magnet':
    case 'dot-page-transition':
    case 'dot-scramble':
    case 'dot-ticker':
    case 'dot-typography':
      return bindDotLettering(root)
    case 'dot-reading-progress':
      return bindDotReading(root)
    case 'dot-poster':
      return bindDotPoster(root)
    case 'dot-dissolve':
    case 'dot-reveal':
      return bindDotSurfaceEffect(root, root.dataset.slot === 'dot-dissolve')
    case 'dot-border':
      return bindAction(root, true)
    case 'dot-burst':
      return bindAction(root, false)
    case 'dot-constellation':
      return bindDotConstellation(root)
    case 'dot-drawing':
      return bindDotDrawing(root)
    case 'dot-scroll':
      return bindPath(root, false)
    case 'dot-scene':
    case 'dot-sequence':
    case 'dot-geometry':
    case 'dot-audio':
    case 'dot-physics':
    case 'dot-illustration':
    case 'dot-gradient':
    case 'dot-signature':
      return mountDotEditor(root, true)
    case 'animation-timeline':
    case 'keyframe-editor':
    case 'gradient-editor':
    case 'canvas-toolbar':
    case 'preset-gallery':
      return mountDotEditor(root, false)
    case 'dot-spectrum':
      return bindSpectrum(root)
    case 'dot-trail':
      return bindPath(root, true)
    case 'dot-transition':
      return bindTransition(root)
    default:
      return idle
  }
}
