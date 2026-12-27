import { bindDotScroll as bindCoreScroll, bindDotComposition } from '@santi020k/lumen-core/dot-studio'
import type { DotScrollFrame, DotsCleanup, DotsConfig } from './types.js'

export type {
  DotScrollFrame,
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
