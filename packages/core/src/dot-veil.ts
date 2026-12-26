import { createDotLayer, type DotLayer, type DotScene, markDots } from './dot-engine.js'
import { clampDot, type DotRect, followDot } from './dot-model.js'
import { readDotQuietRects } from './dot-regions.js'
import {
  type DotVeilMoment,
  type DotVeilPlacement,
  dotVeilMotion,
  layoutDotVeil,
  openDotVeil,
  placeDotVeilDot
} from './dot-veil-model.js'

interface VeilPoint {
  x: number
  y: number
}

interface VeilOptions {
  /** The element the dots cover. It also holds the canvas. */
  frame: HTMLElement
  isClosed: () => boolean
  /** Where the opening starts, measured from the frame. */
  readOrigin: () => VeilPoint
  /** Shown through the opening while it grows. */
  revealed: HTMLElement | null
  root: HTMLElement
  /** The text and pictures the dots take the place of. */
  source: HTMLElement
}

/** The closest point of the frame to a control beside it. */
const pointToward = (frame: HTMLElement, control: Element | null): VeilPoint => {
  const bounds = frame.getBoundingClientRect()
  const target = control?.getBoundingClientRect() ?? bounds

  return {
    x: clampDot(target.left + target.width / 2 - bounds.left, 0, bounds.width),
    y: clampDot(target.top + target.height / 2 - bounds.top, 0, bounds.height)
  }
}

const farthestCorner = ({ x, y }: VeilPoint, width: number, height: number): number =>
  Math.hypot(Math.max(x, width - x), Math.max(y, height - y))

/** Covers a source with loose dots while it is closed, and clears them from one point when it opens. */
const createVeil = ({ frame, isClosed, readOrigin, revealed, root, source }: VeilOptions): (() => void) => {
  const placed: DotVeilPlacement = { alpha: 0, radius: 0, x: 0, y: 0 }
  let closed = isClosed()
  let cover = closed ? 1 : 0
  let age = 0
  let origin: VeilPoint = { x: 0, y: 0 }
  let reach = 0
  let veil: ReturnType<typeof layoutDotVeil> = { dots: [], gap: 1 }

  const showAll = (): void => {
    revealed?.style.removeProperty('clip-path')
  }

  /** The content shows through the same circle that pushes the dots away. */
  const showInside = (radius: number): void => {
    if (!revealed) return

    const bounds = frame.getBoundingClientRect()
    const own = revealed.getBoundingClientRect()
    const x = origin.x + bounds.left - own.left
    const y = origin.y + bounds.top - own.top

    revealed.style.setProperty('clip-path', `circle(${Math.max(0, radius)}px at ${x}px ${y}px)`)
  }

  const finish = (): void => {
    cover = closed ? 1 : 0

    showAll()

    markDots(root, closed ? 'live' : 'settled')
  }

  const scene: DotScene = {
    draw: (frameState, batch) => {
      const { color, elapsed, still, time } = frameState

      if (still) finish()

      if (closed) cover = followDot(cover, 1, frameState, dotVeilMotion.gatherRate)

      if (!closed && cover === 0) return 'rest'

      if (!closed) age += elapsed

      const radius = openDotVeil(closed ? 0 : age, reach)
      const moment: DotVeilMoment = { cover, gap: veil.gap, originX: origin.x, originY: origin.y, radius, time }

      if (!closed) {
        if (age >= dotVeilMotion.openSeconds) {
          finish()

          return 'rest'
        }

        showInside(radius)
      }

      markDots(root, 'live')

      const tone = color('ui-dot-tone')

      for (const dot of veil.dots) {
        placeDotVeilDot(dot, moment, placed)

        batch.add(tone, placed.alpha, placed.x, placed.y, placed.radius)
      }

      return closed && cover === 1 ? 'drift' : 'move'
    },
    layout: (width, height) => {
      const rects: DotRect[] = readDotQuietRects(source, frame, null)

      // A source that is gone while its value shows keeps the dots it had.
      if (rects.length === 0 && veil.dots.length > 0) return

      veil = layoutDotVeil(rects.length > 0 ? rects : [{ bottom: height, left: 0, right: width, top: 0 }])
    },
    leave: finish
  }

  const layer: DotLayer | undefined = createDotLayer(frame, scene, { bleed: 0.05 })

  if (!layer) return () => undefined

  if (!closed) markDots(root, 'settled')

  const state = new MutationObserver(() => {
    if (isClosed() === closed) return

    closed = !closed

    if (closed) {
      cover = 0

      showAll()
    } else {
      cover = 1

      age = 0

      origin = readOrigin()

      reach = farthestCorner(origin, frame.clientWidth, frame.clientHeight)

      // The first frame can come later than the paint that shows the content.
      showInside(0)
    }

    layer.wake()
  })

  const content = new MutationObserver(() => {
    layer.refresh()
  })

  state.observe(root, { attributeFilter: ['data-state'], attributes: true })

  content.observe(source, { characterData: true, childList: true, subtree: true })

  return () => {
    state.disconnect()

    content.disconnect()

    layer.destroy()

    showAll()

    delete root.dataset.dots
  }
}

/**
 * Runs a DotVeil: loose dots cover its content while `data-state` is `closed`. Pressing the veil
 * presses its button, so the component that owns the button decides what happens.
 */
export const bindLumenDotVeil = (root: HTMLElement): (() => void) => {
  const frame = root.querySelector<HTMLElement>(':scope > .ui-dot-veil__frame')
  const content = frame?.querySelector<HTMLElement>(':scope > .ui-dot-veil__content')
  const toggle = root.querySelector<HTMLElement>(':scope > .ui-dot-veil__toggle')

  if (!frame || !content) return () => undefined

  const isClosed = (): boolean => root.dataset.state !== 'open'
  let press: VeilPoint | undefined

  const onPress = (event: MouseEvent): void => {
    if (!isClosed() || !toggle) return

    const bounds = frame.getBoundingClientRect()

    press = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }

    toggle.click()

    // A controlled veil can refuse this press. A later keyboard opening starts at the button.
    queueMicrotask(() => {
      if (isClosed()) press = undefined
    })
  }

  // CSS hides closed content. `inert` also covers a child that sets its own visibility.
  const syncInert = (): void => {
    const closed = isClosed()
    const scope = root.getRootNode()
    const view = root.ownerDocument.defaultView

    if (
      closed &&
      view &&
      (scope instanceof view.Document || scope instanceof view.ShadowRoot) &&
      content.contains(scope.activeElement)
    ) {
      toggle?.focus()
    }

    content.toggleAttribute('inert', closed)
  }

  const observer = new MutationObserver(syncInert)

  const stop = createVeil({
    frame,
    isClosed,
    readOrigin: () => {
      const origin = press ?? pointToward(frame, toggle)

      press = undefined

      return origin
    },
    revealed: content,
    root,
    source: content
  })

  syncInert()

  observer.observe(root, { attributeFilter: ['data-state'], attributes: true })

  frame.addEventListener('click', onPress)

  return () => {
    observer.disconnect()

    frame.removeEventListener('click', onPress)

    content.removeAttribute('inert')

    stop()
  }
}

/**
 * Draws the mask of a SecretValue as loose dots. They cover the mask's own characters, whose number
 * the author chooses, so they say nothing about the value.
 */
export const bindLumenSecretValueDots = (root: HTMLElement): (() => void) => {
  const frame = root.querySelector<HTMLElement>(':scope > .ui-secret-value__display')
  const mask = frame?.querySelector<HTMLElement>(':scope > .ui-secret-value__mask')

  if (!frame || !mask) return () => undefined

  return createVeil({
    frame,
    isClosed: () => root.dataset.state !== 'revealed',
    readOrigin: () => pointToward(frame, root.querySelector(':scope > .ui-secret-value__actions')),
    revealed: frame.querySelector<HTMLElement>(':scope > .ui-secret-value__text'),
    root,
    source: mask
  })
}
