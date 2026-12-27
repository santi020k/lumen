import { dotDetailWeight } from './dot-clock.js'
import { createDotLayer, type DotLayer, type DotScene, markDots, watchDotFonts } from './dot-engine.js'
import { layoutDotPattern } from './dot-field-pattern.js'
import {
  type DotFieldRipple,
  dotFieldAlpha,
  dotFieldMotion,
  dotFieldRadius,
  layoutDotField,
  liftDotField,
  nearDotField
} from './dot-model.js'
import { normalizeLumenDotDensity, normalizeLumenDotFieldPattern } from './dot-options.js'
import { readDotQuietRects } from './dot-regions.js'

/** Follows a mouse or pen over an area and reports clicks, including ones made from the keyboard. */
const trackPointer = (
  area: HTMLElement,
  origin: HTMLElement,
  onMove: (x: number, y: number) => void,
  onClick: (x: number, y: number, triggered: boolean) => void
): (() => void) => {
  const abort = new AbortController()
  const { signal } = abort

  const from = (x: number, y: number): [number, number] => {
    const bounds = origin.getBoundingClientRect()

    return [x - bounds.left, y - bounds.top]
  }

  area.addEventListener(
    'pointermove',
    event => {
      if (event.pointerType !== 'touch') onMove(...from(event.clientX, event.clientY))
    },
    { passive: true, signal }
  )

  area.addEventListener(
    'pointerleave',
    () => {
      onMove(Number.NaN, Number.NaN)
    },
    { signal }
  )

  area.addEventListener(
    'click',
    event => {
      const trigger = event.target instanceof Element ? event.target.closest('[data-ui-dot-ripple]') : null

      if (trigger && area.contains(trigger)) {
        const box = trigger.getBoundingClientRect()

        onClick(...from(box.left + box.width / 2, box.top + box.height / 2), true)

        return
      }

      if (event.detail > 0 || !(event.target instanceof Element)) {
        onClick(...from(event.clientX, event.clientY), false)

        return
      }

      const bounds = event.target.getBoundingClientRect()

      onClick(...from(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2), false)
    },
    { signal }
  )

  return () => {
    abort.abort()
  }
}

/** Runs `onChange` at most five times a second while an area's content changes. */
const watchContent = (area: HTMLElement, skip: HTMLElement, onChange: () => void): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined

  const observer = new MutationObserver(records => {
    if (timer !== undefined || records.every(record => skip.contains(record.target))) return

    timer = setTimeout(() => {
      timer = undefined

      onChange()
    }, 200)
  })

  observer.observe(area, { characterData: true, childList: true, subtree: true })

  return () => {
    observer.disconnect()

    clearTimeout(timer)
  }
}

/** Draws a DotField and updates its pattern when the options change. */
export const bindLumenDotField = (root: HTMLElement): (() => void) => {
  // A backdrop fills its parent, so the parent's content and pointer are the ones that matter.
  const area = root.hasAttribute('data-backdrop') ? (root.parentElement ?? root) : root
  const layerHost = root.querySelector<HTMLElement>(':scope > .ui-dot-field__dots') ?? root
  const isOn = (name: 'calm' | 'interactive'): boolean => root.dataset[name] !== 'false'
  let ripples: DotFieldRipple[] = []
  let phase: number | undefined
  let field: ReturnType<typeof layoutDotField | typeof layoutDotPattern> = { dots: [], gap: 16 }
  let pointerX = Number.NaN
  let pointerY = Number.NaN

  const scene: DotScene = {
    draw: ({ color, detail, elapsed, still, time: clock }, batch) => {
      // Integrate speed changes so moving the slider never jumps to another position.
      const speed = Number(root.dataset.speed)
      const rate = Number.isFinite(speed) ? Math.max(0.25, Math.min(2, speed)) : 1

      phase = still ? clock : (phase ?? clock) + elapsed * rate

      const time = phase

      markDots(root, 'live')

      if ('project' in field) field.project(elapsed * rate, time, still, detail)

      const { dots, gap } = field
      const tone = color('ui-dot-tone')
      const quietColor = color('ink-muted')
      const hovering = isOn('interactive') && !still && !Number.isNaN(pointerX)

      for (const ripple of ripples) ripple.age += elapsed

      ripples = still ? [] : ripples.filter(ripple => ripple.age < dotFieldMotion.rippleSeconds)

      const settle = still ? 1 : 1 - Math.exp(-elapsed * dotFieldMotion.pushRate)
      let moving = ripples.length > 0

      let index = 0
      for (const dot of dots) {
        // On a slow device the field thins out. A skipped dot costs nothing; a fading one keeps
        // its full motion so it reappears in place.
        const weight = dotDetailWeight(detail, index)
        index += 1

        if (weight === 0) continue

        let lift = liftDotField(dot.x, dot.y, time, ripples)

        const awayX = hovering ? dot.x - pointerX : 0
        const awayY = hovering ? dot.y - pointerY : 0
        const reach = hovering ? Math.hypot(awayX, awayY) || 1 : 1
        const near = hovering ? nearDotField(reach) : 0
        const dx = (awayX / reach) * near * dotFieldMotion.pushDistance - dot.pushX
        const dy = (awayY / reach) * near * dotFieldMotion.pushDistance - dot.pushY

        dot.pushX += dx * settle

        dot.pushY += dy * settle

        lift += near * 0.7

        // A resting pointer can keep the dots displaced at the slower background rate.
        if (Math.abs(dx) + Math.abs(dy) > 0.2) moving = true

        if ('depth' in dot) {
          // Front-facing strands carry the most ink. Keep the back of the mesh translucent.
          batch.add(
            tone,
            (0.12 + dot.depth * 0.88) * weight,
            dot.x + dot.pushX,
            dot.y + dot.pushY,
            dot.presence * gap * (0.15 + dot.depth * 0.35 + lift * 0.15)
          )

          continue
        }

        const lit = lift > dotFieldMotion.litLift

        batch.add(
          lit ? tone : quietColor,
          dotFieldAlpha(lift) * weight,
          dot.x + dot.pushX,
          dot.y + dot.pushY,
          dotFieldRadius(dot.presence, gap, lift)
        )
      }

      return moving ? 'move' : 'drift'
    },
    layout: (width, height) => {
      const quiet = isOn('calm') ? readDotQuietRects(area, layerHost, area === root ? layerHost : root) : []

      const density = normalizeLumenDotDensity(root.dataset.density)
      const pattern = normalizeLumenDotFieldPattern(root.dataset.pattern)

      const previous = 'project' in field && field.pattern !== pattern ? field.transitionDots() : []

      field =
        pattern === 'lattice'
          ? layoutDotField(width, height, density, quiet)
          : layoutDotPattern(pattern, width, height, density, quiet, previous)
    }
  }

  const layer: DotLayer | undefined = createDotLayer(layerHost, scene)

  if (!layer) return () => undefined

  const cleanups = [
    trackPointer(
      area,
      layerHost,
      (x, y) => {
        if (!isOn('interactive')) return

        pointerX = x

        pointerY = y

        layer.wake()
      },
      (x, y, triggered) => {
        if (!triggered && !isOn('interactive')) return

        ripples = [...ripples.slice(1 - dotFieldMotion.rippleLimit), { age: 0, x, y }]

        layer.wake()
      }
    ),
    watchContent(area, layerHost, layer.refresh),
    // Text lines move when web fonts arrive. Only a calm field reads them.
    watchDotFonts(root, () => {
      if (isOn('calm')) layer.refresh()
    })
  ]

  const options = new MutationObserver(layer.refresh)

  options.observe(root, {
    attributeFilter: ['data-calm', 'data-density', 'data-pattern', 'data-tone'],
    attributes: true
  })

  return () => {
    for (const cleanup of cleanups) cleanup()

    options.disconnect()

    layer.destroy()

    delete root.dataset.dots
  }
}
