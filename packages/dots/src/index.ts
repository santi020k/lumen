import { bindDotScroll as bindCoreScroll, bindDotComposition } from '@santi020k/lumen-core/dot-studio'
import type {
  DotScrollFrame,
  DotSequenceFrame,
  DotSequenceOptions,
  DotSequenceTransition,
  DotSequenceWindow,
  DotsCleanup,
  DotsConfig
} from './types.js'

export type {
  DotScrollFrame,
  DotSequenceFrame,
  DotSequenceOptions,
  DotSequenceTransition,
  DotSequenceWindow,
  DotsCleanup,
  DotsConfig,
  DotsGesture,
  DotsKeyframe,
  DotsPattern,
  DotsPlayback,
  DotsProject,
  DotsProperty,
  DotsScene,
  DotsShape
} from './types.js'

// The canvas sits behind the host's own content and never takes its pointer events.
const canvasStyle = 'position:absolute;inset:0;z-index:-1;display:block;width:100%;height:100%;pointer-events:none'

const mounted = new WeakMap<HTMLElement, DotsCleanup>()

const serialize = (config: DotsConfig): string => {
  if (typeof config === 'string') return config
  try {
    return JSON.stringify(config)
  } catch {
    // A cyclic object or a BigInt can't become JSON. Lumen draws its default scene instead.
    return '{}'
  }
}

// Plain JavaScript callers can pass anything, such as the null from a missed getElementById.
const isElement = (value: unknown): value is HTMLElement =>
  typeof value === 'object' && value !== null && 'nodeType' in value && value.nodeType === 1 && 'style' in value

const restoreAttribute = (element: HTMLElement, name: string, value: string | null) => {
  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

/**
 * Draw a Dot Studio scene or project on a canvas behind the content of `element`.
 *
 * The element keeps its children and listeners and should already have a size. The animation
 * follows the element's size, stops while it is off screen or the tab is hidden, holds still for
 * reduced motion or `data-paused`, and answers the pointer. Mounting the same element again
 * replaces the earlier animation.
 *
 * @returns A function that stops the animation and restores the element.
 */
export const mountDots = (element: HTMLElement, config: DotsConfig = {}): DotsCleanup => {
  if (typeof document === 'undefined') return () => undefined
  if (!isElement(element)) throw new TypeError('mountDots needs an HTML element to draw in.')
  mounted.get(element)?.()

  const { style } = element
  const saved = {
    config: element.getAttribute('data-config'),
    dots: element.getAttribute('data-dots'),
    isolation: style.isolation,
    position: style.position
  }
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element)
  // The canvas needs a positioned host to fill, and its own stacking context to sit behind the content.
  if (!computed?.position || computed.position === 'static') style.position = 'relative'
  if (computed?.isolation !== 'isolate') style.isolation = 'isolate'

  const before = element.firstElementChild
  element.setAttribute('data-config', serialize(config))
  const unbind = bindDotComposition(element)
  const canvas = element.firstElementChild
  if (canvas && canvas !== before && canvas.tagName === 'CANVAS') canvas.setAttribute('style', canvasStyle)

  let active = true
  const cleanup: DotsCleanup = () => {
    if (!active) return
    active = false
    if (mounted.get(element) === cleanup) mounted.delete(element)
    unbind()
    restoreAttribute(element, 'data-config', saved.config)
    restoreAttribute(element, 'data-dots', saved.dots)
    style.position = saved.position
    style.isolation = saved.isolation
  }
  mounted.set(element, cleanup)
  return cleanup
}

/**
 * Report a load intro and the reader's progress through the `[data-dot-stop]` sections inside
 * `root`. It draws nothing and only reads layout and scroll position.
 *
 * @returns A function that removes every listener and observer.
 */
export const bindDotScroll = (root: HTMLElement, update: (frame: DotScrollFrame) => void): DotsCleanup =>
  bindCoreScroll(root, update)

/** Distance followed directly in one 60 Hz frame, measured in transitions. */
const followStep = 0.08
/** A release this close to either end of a transition completes it. */
const settleEdge = 0.15
/** Quiet time after the last scroll reading that counts as a release, as in the homepage scenes. */
const restMs = 125
/** At three transitions a second, a full rest delay would visibly interrupt a flick. */
const flickSpeed = 3 / 1000
const easeMs = 110
/** Least easing speed in transitions per millisecond, so the tail ends promptly. */
const minSpeed = 0.0002
const frameMs = 1000 / 60
/** Longest clock step per eased frame, so a stalled frame can't skip the motion. */
const maxStepMs = 34

const isWindow = (value: unknown): value is DotSequenceWindow => {
  if (typeof value !== 'object' || value === null || !('start' in value) || !('end' in value)) return false
  const { start, end } = value
  return typeof start === 'number' && typeof end === 'number' && start >= 0 && start < end && end <= 1
}

// Array.from also exposes holes in sparse arrays to the validator.
const isWindowList = (value: unknown): boolean => Array.isArray(value) && Array.from<unknown>(value).every(isWindow)

/** Transitions played so far: whole numbers between windows, fractions inside one. */
const sequencePosition = (windows: readonly DotSequenceWindow[] | undefined, progress: number): number => {
  if (!windows) return Math.max(0, progress)
  const index = Math.floor(progress)
  const interval = windows[index]
  if (!interval) return progress <= 0 ? 0 : windows.length
  const from = index + interval.start
  const to = index + interval.end
  if (progress <= from) return index
  if (progress >= to) return index + 1
  return index + (progress - from) / (to - from)
}

const transitionAt = (position: number, count: number): DotSequenceTransition | undefined => {
  const whole = Math.floor(position)
  if (position <= 0 || position >= count || whole === position) return undefined
  return { leg: whole + 1, t: position - whole }
}

/** Where a release at `position` comes to rest. */
const restingPoint = (position: number): number => {
  const whole = Math.floor(position)
  const t = position - whole
  if (t > 0 && t < settleEdge) return whole
  if (t > 1 - settleEdge) return whole + 1
  return position
}

/**
 * Follow `bindDotScroll` and report which scroll-driven transition between `[data-dot-stop]`
 * sections is shown. Regular scrolling drives it directly in both directions. A faster leap eases
 * the shown position after the scroll, a jump of a whole transition or more finishes or resets the
 * transitions it passes, and a release near either end of a transition completes it. It never
 * scrolls, never blocks scrolling, and animates only while catching up. Reduced motion follows the
 * scroll without easing.
 *
 * @returns A function that removes every listener and observer and stops any easing.
 */
export const DotSequence = (
  root: HTMLElement,
  update: (frame: DotSequenceFrame) => void,
  options: DotSequenceOptions = {}
): DotsCleanup => {
  if (typeof update !== 'function') throw new TypeError('DotSequence needs an update function.')
  const { transitions } = options
  if (transitions !== undefined && !isWindowList(transitions))
    throw new TypeError('DotSequence needs transitions with 0 <= start < end <= 1.')
  const windows = transitions?.map(({ start, end }) => ({ start, end }))
  const count = windows?.length ?? Number.POSITIVE_INFINITY

  let source: DotScrollFrame | undefined
  let target = 0
  let shown = 0
  /** Which way the last reading moved the scroll position: -1, 0 or 1. */
  let direction = 0
  let resting = false
  let settling = false
  let active = true
  let frame = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let previous: number | undefined

  const goal = (reduced: boolean) => (resting && !reduced ? restingPoint(target) : target)

  const step = (now: number, scrolled: boolean): void => {
    const scroll = source
    if (!active || !scroll) return
    const before = shown
    const aim = goal(scroll.reduced)
    const gap = aim - shown
    const size = Math.abs(gap)
    // While the reader heads back toward the shown position, hold it until the scroll arrives.
    const held = !scroll.reduced && size >= 0.001 && gap * direction < 0

    if (!held) {
      if (scroll.reduced || size < 0.001 || scroll.progress > count) shown = aim
      // Finish or reset the transitions a jump passes, then ease only within the one it lands in.
      else if (size >= 1) shown = gap > 0 ? Math.floor(aim) : Math.ceil(aim)
      else {
        // At 30 Hz a swipe covers twice as much ground per reading as at 60 Hz.
        // Keep the direct part of the movement even when the rest needs easing.
        const elapsed = previous === undefined ? frameMs : Math.min(maxStepMs, Math.max(0, now - previous))
        const direct = scrolled ? followStep * Math.max(1, elapsed / frameMs) : 0
        const advance = Math.max(direct, size * (1 - Math.exp(-elapsed / easeMs)) + minSpeed * elapsed)
        shown = size <= advance ? aim : shown + Math.sign(gap) * advance
      }
    }

    const moving = !held && shown !== aim
    previous = moving || scrolled ? now : undefined
    if (moving) frame = requestAnimationFrame(continueMotion)
    const wasSettling = settling
    settling = shown !== aim
    if (!scrolled && shown === before && settling === wasSettling) return
    update({ ...scroll, transition: transitionAt(shown, count), position: shown, settling })
  }

  function continueMotion(): void {
    frame = 0
    step(performance.now(), false)
  }

  const rest = (): void => {
    timer = undefined
    resting = true
    direction = 0
    if (!frame) {
      previous = undefined
      frame = requestAnimationFrame(continueMotion)
    }
  }

  const unbind = bindCoreScroll(root, scroll => {
    const next = sequencePosition(windows, scroll.progress)
    // A page that opens partway down starts where it is.
    if (!source) {
      shown = next
      target = next
    }
    const now = performance.now()
    const delta = next - target
    const elapsed = previous === undefined ? frameMs : Math.max(frameMs, now - previous)
    direction = Math.sign(delta)
    if (next !== target) resting = false
    target = next
    source = scroll
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    frame = 0
    step(now, true)
    if (!active || scroll.reduced) return

    // Continue a quick flick on the next frame, without a pause at the edge.
    // The next native reading can still cancel it, including on reversal.
    const edge = restingPoint(target)
    if ((edge - target) * direction > 0 && Math.abs(delta) >= flickSpeed * elapsed) rest()
    else if (edge !== target || (shown - target) * direction > 0) timer = setTimeout(rest, restMs)
  })

  return () => {
    if (!active) return
    active = false
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    unbind()
  }
}
