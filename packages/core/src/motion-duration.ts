import type { lumenDurations } from './foundations.generated.js'
import { readLumenMotionIntensity, resolveLumenMotionDuration } from './motion-intensity.js'

const durationPattern = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/i

/** Respect concrete CSS times, including zero. Unregistered custom properties can retain
 * Lumen's unevaluated calc() expression, so fall back to the same preset and scale as CSS. */
export const readLumenDuration = (
  element: Element,
  style: CSSStyleDeclaration | undefined,
  duration: keyof typeof lumenDurations
): number => {
  const token = duration === 'standard' ? '--ui-duration' : `--ui-duration-${duration}`
  const match = durationPattern.exec(style?.getPropertyValue(token).trim() ?? '')

  if (match?.[1] && match[2]) {
    const milliseconds = Number(match[1]) * (match[2].toLowerCase() === 's' ? 1000 : 1)

    if (Number.isFinite(milliseconds)) return milliseconds
  }

  return resolveLumenMotionDuration(duration, readLumenMotionIntensity(element))
}
