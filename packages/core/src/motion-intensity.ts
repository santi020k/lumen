import { lumenDurations } from './durations.generated.js'
import type { LumenSpringName } from './foundations.generated.js'
import { lumenPresetMotionIntensities } from './motion-presets.generated.js'
import { motionParent } from './motion-scope.js'

/**
 * How much a subtree moves. On the web it is `data-ui-motion` on any element, alongside
 * `data-ui-motion="reduce"`; native adapters read the same model from their environment.
 */
export type LumenMotionIntensity = 'calm' | 'standard' | 'expressive'

export const lumenMotionIntensities = [
  'calm',
  'standard',
  'expressive'
] as const satisfies readonly LumenMotionIntensity[]

export interface LumenMotionIntensityModel {
  /** Multiplies every duration token: fast, standard, slow, entrance and scene. */
  durationScale: number
  /** Pixels an interactive card rises on hover; 0 keeps it still. */
  hoverLift: number
  /** Spring behind spatial movement such as overlays, toasts and interactive cards. */
  moveSpring: LumenSpringName
  /** Scale a pressed control settles at. */
  pressScale: number
  /** Spring behind press feedback and its release. */
  pressSpring: LumenSpringName
}

/** The web stylesheet mirrors these values; a test keeps the two in step. */
export const lumenMotionIntensityModels: Readonly<Record<LumenMotionIntensity, Readonly<LumenMotionIntensityModel>>> = {
  calm: { durationScale: 0.75, hoverLift: 0, moveSpring: 'fast', pressScale: 0.985, pressSpring: 'fast' },
  expressive: { durationScale: 1.2, hoverLift: 4, moveSpring: 'bouncy', pressScale: 0.95, pressSpring: 'bouncy' },
  standard: { durationScale: 1, hoverLift: 2, moveSpring: 'standard', pressScale: 0.975, pressSpring: 'fast' }
}

/** Style presets with a motion character of their own; every other preset is standard. */
export { lumenPresetMotionIntensities }

const isLumenMotionIntensity = (value: unknown): value is LumenMotionIntensity =>
  typeof value === 'string' && (lumenMotionIntensities as readonly string[]).includes(value)

/** Accepts an intensity from props or attributes; anything else, `reduce` included, is standard. */
export const normalizeLumenMotionIntensity = (value: unknown): LumenMotionIntensity =>
  isLumenMotionIntensity(value) ? value : 'standard'

/**
 * Resolves the intensity a style preset starts with. An explicit intensity wins, as
 * `data-ui-motion` on the same element wins over the preset in CSS.
 */
export const resolveLumenMotionIntensity = (
  options: { intensity?: unknown; preset?: string | null | undefined } = {}
): LumenMotionIntensity => {
  if (isLumenMotionIntensity(options.intensity)) return options.intensity

  const preset = options.preset ?? ''

  return Object.hasOwn(lumenPresetMotionIntensities, preset)
    ? lumenPresetMotionIntensities[preset as keyof typeof lumenPresetMotionIntensities]
    : 'standard'
}

/** Scales one duration token in milliseconds, rounded to a whole millisecond. */
export const resolveLumenMotionDuration = (
  duration: keyof typeof lumenDurations,
  intensity: LumenMotionIntensity = 'standard'
): number => Math.round(lumenDurations[duration] * lumenMotionIntensityModels[intensity].durationScale)

/**
 * Reads the intensity that applies to an element on the web: the nearest `data-ui-motion` with an
 * intensity, or the nearest preset with a default. `reduce` is a separate preference and reads as
 * the intensity around it; check it with `isLumenWorkflowMotionReduced`.
 */
export const readLumenMotionIntensity = (element: Element): LumenMotionIntensity => {
  for (let current: Element | null = element; current; current = motionParent(current)) {
    const value = current.getAttribute('data-ui-motion')

    if (isLumenMotionIntensity(value)) return value

    if (current.hasAttribute('data-lumen-preset') && value === null)
      return resolveLumenMotionIntensity({ preset: current.getAttribute('data-lumen-preset') })
  }

  return 'standard'
}
