import { LumenMotion, type LumenSpring } from '../tokens/Tokens.generated'
import { presetMotionIntensity } from './MotionPresets.generated'

/**
 * How much Lumen components move. It matches lumen-core's `LumenMotionIntensity` and the web's
 * `data-ui-motion="calm|standard|expressive"`: calm shortens durations and drops the hover lift,
 * expressive lengthens them and swaps in the bouncy spring.
 */
export type LumenMotionIntensity = 'calm' | 'standard' | 'expressive'

export interface LumenMotionIntensityValues {
  /** Multiplies every duration token. */
  readonly durationScale: number
  /** Upward lift, in vp, of an interactive card on hover. */
  readonly hoverLift: number
  /** The spring for moves, such as a toast stack or a sheet. */
  readonly moveSpring: LumenSpring
  /** Scale of a pressed control. */
  readonly pressScale: number
  /** The spring for press feedback. */
  readonly pressSpring: LumenSpring
}

const intensityValues: Record<LumenMotionIntensity, LumenMotionIntensityValues> = {
  calm: {
    durationScale: 0.75,
    hoverLift: 0,
    moveSpring: LumenMotion.fastSpring,
    pressScale: 0.985,
    pressSpring: LumenMotion.fastSpring
  },
  expressive: {
    durationScale: 1.2,
    hoverLift: 4,
    moveSpring: LumenMotion.bouncySpring,
    pressScale: 0.95,
    pressSpring: LumenMotion.bouncySpring
  },
  standard: {
    durationScale: 1,
    hoverLift: 2,
    moveSpring: LumenMotion.standardSpring,
    pressScale: 0.975,
    pressSpring: LumenMotion.fastSpring
  }
}

/** An explicit intensity overrides the host application's named preset. */
export const normalizeLumenMotionIntensity = (value: unknown, preset?: string): LumenMotionIntensity =>
  value === 'calm' || value === 'standard' || value === 'expressive' ? value : presetMotionIntensity(preset)

export const lumenMotionIntensityValues = (value: unknown, preset?: string): LumenMotionIntensityValues =>
  intensityValues[normalizeLumenMotionIntensity(value, preset)]

/** A duration in milliseconds scaled by the intensity and rounded, never negative. */
export const lumenMotionIntensityDuration = (durationMillis: number, value: unknown, preset?: string): number =>
  Number.isFinite(durationMillis) && durationMillis > 0
    ? Math.round(durationMillis * lumenMotionIntensityValues(value, preset).durationScale)
    : 0
