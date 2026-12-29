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
