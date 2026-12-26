import { readLumenDuration } from './motion-duration.js'
import { getReducedMotionPreference, hasReducedMotionScope, watchReducedMotion } from './motion-scope.js'
import { lumenMotion } from './tokens.js'

export type LumenMotionPreset = 'fade' | 'slide-up' | 'scale'
export type LumenMotionDuration = 'fast' | 'standard' | 'slow' | 'entrance' | 'scene'
export type LumenMotionResult = 'finished' | 'cancelled' | 'skipped'

export interface LumenPresenceOptions {
  duration?: LumenMotionDuration
  phase?: 'enter' | 'exit'
  preset?: LumenMotionPreset
  signal?: AbortSignal
}

const activeAnimations = new WeakMap<HTMLElement, Animation>()

const presenceFrames = (style: CSSStyleDeclaration, preset: LumenMotionPreset): Keyframe[] => {
  const transform = style.transform || 'none'
  const baseTransform = transform === 'none' ? '' : `${transform} `
  let offsetTransform = transform

  if (preset === 'scale') offsetTransform = `${baseTransform}scale(0.96)`

  if (preset === 'slide-up') offsetTransform = `${baseTransform}translateY(0.75rem)`

  return [
    { opacity: '0', transform: offsetTransform },
    { opacity: style.opacity || '1', transform }
  ]
}

const settleAnimation = async (
  element: HTMLElement,
  animation: Animation,
  signal?: AbortSignal
): Promise<LumenMotionResult> => {
  const state = { reduced: false }

  const cancel = (): void => {
    animation.cancel()
  }

  // The user preference or a reduce scope on any ancestor can change while the animation runs.
  const stopWatching = watchReducedMotion(element, () => {
    state.reduced = true

    cancel()
  })

  signal?.addEventListener('abort', cancel, { once: true })

  if (signal?.aborted) cancel()

  try {
    await animation.finished

    return 'finished'
  } catch (error: unknown) {
    if (animation.playState === 'idle') return state.reduced ? 'skipped' : 'cancelled'

    throw error
  } finally {
    signal?.removeEventListener('abort', cancel)

    stopWatching()
  }
}

const motionContext = (element: HTMLElement) => {
  const view = element.ownerDocument.defaultView

  if (!view || !element.isConnected || typeof element.animate !== 'function') return

  const preference = getReducedMotionPreference(view)

  // Without a readable preference, presence stays still rather than risk unwanted motion.
  if (!preference || preference.matches || hasReducedMotionScope(element)) return

  return { style: view.getComputedStyle(element) }
}

const startPresence = (element: HTMLElement, style: CSSStyleDeclaration, options: LumenPresenceOptions) => {
  const duration = readLumenDuration(element, style, options.duration ?? 'standard')

  if (duration === 0) return

  const frames = presenceFrames(style, options.preset ?? 'fade')

  if (options.phase === 'exit') frames.reverse()

  return element.animate(frames, {
    duration,
    easing: style.getPropertyValue('--ui-ease-emphasized').trim() || lumenMotion.easeEmphasized
  })
}

/** Animate presentation only; consumers retain DOM, focus, and framework state ownership. */
export const animateLumenPresence = async (
  element: HTMLElement,
  options: LumenPresenceOptions = {}
): Promise<LumenMotionResult> => {
  // An aborted request must not cancel another caller's active animation.
  if (options.signal?.aborted) return 'cancelled'

  activeAnimations.get(element)?.cancel()

  const context = motionContext(element)

  if (!context) return 'skipped'

  const animation = startPresence(element, context.style, options)

  if (!animation) return 'skipped'

  activeAnimations.set(element, animation)

  try {
    return await settleAnimation(element, animation, options.signal)
  } finally {
    if (activeAnimations.get(element) === animation) activeAnimations.delete(element)
  }
}
