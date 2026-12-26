import { createDotLayer } from './dot-engine.js'
import { createDotRandom } from './dot-model.js'
import { watchDotTap } from './dot-tap.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'

const idle = () => undefined
const tau = 2 * Math.PI

/** A bounded, stable seed keeps each article's composition consistent across visits. */
export const posterSeed = (label: string) => {
  let seed = 7

  for (const character of label.slice(0, 256)) seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0
  return seed || 1
}

export const bindDotPoster = (root: HTMLElement) => {
  const layer = createDotLayer(root, {
    layout: idle,
    draw({ width, height, color }, batch) {
      const random = createDotRandom(posterSeed(root.dataset.seed ?? ''))
      const phase = random() * tau
      const twist = 0.8 + random() * 0.75
      const bend = 0.11 + random() * 0.2
      const bands = Math.min(32, Math.max(9, Math.round(height / 6)))
      const columns = Math.min(190, Math.max(25, Math.round(width / 6)))
      const radius = Math.min(2.9, (width / columns) * 0.39)

      for (let row = 0; row < bands; row++) {
        const v = row / bands
        const ink = row < bands * 0.65 ? color('ui-dot-tone') : color('accent')

        for (let col = 0; col <= columns; col++) {
          const x = col / columns
          const wave = x * tau * twist + phase
          const y = 0.5 + Math.sin(wave + v * 1.75) * bend + (v - 0.5) * (0.38 + 0.16 * Math.cos(wave * 2))
          const focus = 0.5 + 0.5 * Math.cos(wave - v * 4)

          batch.add(ink, 0.34 + 0.64 * focus, x * width, y * height, radius * (0.46 + 0.54 * focus))
        }
      }
      return 'rest'
    }
  })
  if (!layer) return idle
  const observer = new MutationObserver(layer.wake)

  observer.observe(root, { attributeFilter: ['data-seed'] })
  return () => {
    observer.disconnect()
    layer.destroy()
  }
}

export const readingFraction = (top: number, height: number, viewport: number) =>
  height <= viewport ? Number(top <= 0) : Math.max(0, Math.min(1, -top / (height - viewport)))

export const bindDotReading = (root: HTMLElement) => {
  const doc = root.ownerDocument
  const view = doc.defaultView

  if (!view) return idle
  let progress = 0
  let pending = 0
  const layer = createDotLayer(root, {
    layout: idle,
    draw({ width, height, color }, batch) {
      const count = Math.min(300, Math.max(2, Math.floor(width / 9)))
      const radius = Math.min(2.4, height / 2)
      const filled = Math.round(progress * count)
      const ink = color('ui-dot-tone')

      for (let i = 0; i < count; i++) {
        batch.add(ink, i < filled ? 1 : 0.18, radius + (i / (count - 1)) * (width - 2 * radius), height / 2, radius)
      }
      return 'rest'
    }
  })
  if (!layer) return idle
  const update = () => {
    pending = 0
    const article = doc.getElementById(root.dataset.target ?? '')
    const box = article?.getBoundingClientRect()

    progress = readingFraction(
      box?.top ?? -view.scrollY,
      box?.height ?? doc.documentElement.scrollHeight,
      view.innerHeight
    )
    layer.wake()
  }
  const schedule = () => {
    if (!pending) pending = view.requestAnimationFrame(update)
  }
  const resize = new ResizeObserver(schedule)
  const track = () => {
    resize.disconnect()
    resize.observe(doc.getElementById(root.dataset.target ?? '') ?? doc.body)
    schedule()
  }
  const observer = new MutationObserver(track)

  observer.observe(root, { attributeFilter: ['data-target'] })
  view.addEventListener('scroll', schedule, { passive: true })
  view.addEventListener('resize', schedule)
  track()
  return () => {
    view.cancelAnimationFrame(pending)
    resize.disconnect()
    observer.disconnect()
    view.removeEventListener('resize', schedule)
    view.removeEventListener('scroll', schedule)
    layer.destroy()
  }
}

/** Only mask the real surface. Preserve hit targets, focus and the original source. */
export const bindDotSurfaceEffect = (root: HTMLElement, dissolve: boolean) => {
  const abort = new AbortController()
  const options = { signal: abort.signal }
  let animation: Animation | undefined
  let delay: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(delay)
    delay = undefined
    animation?.cancel()
  }
  const play = (reverse: boolean) => {
    stop()
    if (isLumenWorkflowMotionReduced(root) || !root.animate) return
    const steps = Array.from({ length: 24 }, (_, i) => {
      const t = i / 23
      const radius = 1.2 + t * 8

      return {
        maskImage: `radial-gradient(circle, black ${radius}px, transparent ${radius + 0.8}px)`,
        maskSize: '12px 12px',
        opacity: 0.48 + 0.52 * t
      }
    })

    animation = root.animate(steps, {
      duration: reverse ? 320 : 610,
      direction: reverse ? 'reverse' : 'normal',
      fill: reverse ? 'forwards' : 'none',
      easing: 'ease-in-out'
    })
  }
  const enter = () => {
    play(dissolve)
  }
  const restore = () => {
    play(false)
  }
  const observer = new MutationObserver(records => {
    if (isLumenWorkflowMotionReduced(root)) stop()
    else if (records.some(record => record.attributeName === 'data-phase')) restore()
  })
  let visibility: IntersectionObserver | undefined

  if (!dissolve && typeof IntersectionObserver !== 'undefined') {
    visibility = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        visibility?.disconnect()
        restore()
      }
    })
    visibility.observe(root)
  }
  const trigger = root.closest('a,button') ?? root

  const stopTaps = watchDotTap(root, () => {
    enter()
    if (dissolve && !isLumenWorkflowMotionReduced(root)) delay = setTimeout(restore, 550)
  })
  root.addEventListener(
    'pointerenter',
    event => {
      if (event.pointerType !== 'touch') enter()
    },
    options
  )
  trigger.addEventListener(
    'focusin',
    () => {
      // A tap can also focus a link. Keep the pending restore in that case.
      if (delay === undefined) enter()
    },
    options
  )
  if (dissolve) {
    root.addEventListener(
      'pointerleave',
      event => {
        if (event.pointerType !== 'touch') restore()
      },
      options
    )
    trigger.addEventListener('focusout', restore, options)
    root.addEventListener(
      'pointercancel',
      event => {
        if (event.pointerType !== 'touch') restore()
      },
      options
    )
  }
  root.ownerDocument.defaultView
    ?.matchMedia('(prefers-reduced-motion: reduce)')
    .addEventListener('change', stop, options)
  observer.observe(root, { attributeFilter: ['data-phase', 'data-ui-motion'] })
  observer.observe(root.ownerDocument.documentElement, { attributeFilter: ['data-ui-motion'] })
  return () => {
    stopTaps()
    stop()
    observer.disconnect()
    visibility?.disconnect()
    abort.abort()
  }
}
