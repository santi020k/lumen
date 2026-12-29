const meteorLoop = 12

const meteorPasses = [
  { start: 0.4, duration: 1.4 },
  { start: 4.2, duration: 1.2 },
  { start: 9.1, duration: 1.5 }
] as const

/** Returns the active shooting star pass and its 0..1 progress, or undefined while the sky is idle. */
export const meteorTime = (seconds: number): { index: number; progress: number } | undefined => {
  if (!Number.isFinite(seconds)) return undefined

  const time = ((seconds % meteorLoop) + meteorLoop) % meteorLoop

  for (const [index, pass] of meteorPasses.entries()) {
    const elapsed = time - pass.start
    const tolerance = 1e-12

    if (elapsed >= -tolerance && elapsed <= pass.duration + tolerance) {
      return { index, progress: Math.min(1, Math.max(0, elapsed / pass.duration)) }
    }
  }

  return undefined
}

// Reserve the end of the pass for the trail to fade after the head burns out.
export const burnout = 0.83

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))

  return t * t * (3 - 2 * t)
}

/** Returns a smooth 0..1 brightness for a pass: rising until 0.12, fading from 0.69 to 0.83, zero elsewhere. */
export const meteorLight = (progress: number): number => {
  if (!Number.isFinite(progress) || progress <= 0 || progress >= burnout) return 0

  return smoothstep(0, 0.12, progress) * (1 - smoothstep(0.69, burnout, progress))
}
