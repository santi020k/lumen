/**
 * Returns a centered cyclic offset in [-0.5, 0.5) for a drift that starts at
 * `phase` turns and completes one turn every `period` seconds.
 */
export const skyDrift = (time: number, phase: number, period: number): number => {
  const turns = phase + time / period

  if (!Number.isFinite(turns)) return 0

  const fraction = turns - Math.floor(turns)

  // A tiny negative input can round up to exactly 1.
  return (fraction >= 1 ? 0 : fraction) - 0.5
}
