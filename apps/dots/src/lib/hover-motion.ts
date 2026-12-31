/** Offsets for a hovering flyer, relative to its wingspan, at one moment in time. */
interface HoverMotion {
  /** Horizontal drift as a fraction of the wingspan, within ±0.045. */
  x: number
  /** Vertical drift as a fraction of the wingspan, within ±0.035. */
  y: number
  /** Body pitch in radians, within ±0.05. */
  pitch: number
  /** Wing beat phase from -1 to 1 at about 3 Hz. */
  beat: number
}

const TAU = Math.PI * 2
const DRIFT_X = 0.045
const DRIFT_Y = 0.035
const PITCH = 0.05
const BEAT_HZ = 3
/** Length of one pause-and-dart cycle in seconds. */
const RHYTHM_SECONDS = 2.6
/** How far the drift clock slows (pauses) and speeds up (darts); below 1 keeps it monotonic. */
const RHYTHM_DEPTH = 0.85

/**
 * Warps time so the drift lingers, then darts. The rate is 1 - depth·cos(ωt),
 * so the clock nearly stops once per cycle and runs almost twice as fast half a cycle later.
 */
const driftClock = (seconds: number): number => {
  const omega = TAU / RHYTHM_SECONDS

  return seconds - (RHYTHM_DEPTH / omega) * Math.sin(omega * seconds)
}

/**
 * Returns a smooth, deterministic hover pose for a time in seconds. Every value is zero at time zero.
 * Different frequencies keep the path asymmetric and slow to repeat.
 */
export const hoverMotion = (seconds: number): HoverMotion => {
  if (!Number.isFinite(seconds)) return { x: 0, y: 0, pitch: 0, beat: 0 }

  const clock = driftClock(seconds)
  const x = DRIFT_X * (0.55 * Math.sin(clock * 0.83) + 0.3 * Math.sin(clock * 1.91) + 0.15 * Math.sin(clock * 3.7))
  const y = DRIFT_Y * (0.6 * Math.sin(clock * 1.13) + 0.4 * Math.sin(clock * 2.47))
  const pitch = PITCH * (0.7 * Math.sin(clock * 0.97) + 0.3 * Math.sin(clock * 2.29))
  const beat = Math.sin(TAU * BEAT_HZ * seconds)

  return { x, y, pitch, beat }
}
