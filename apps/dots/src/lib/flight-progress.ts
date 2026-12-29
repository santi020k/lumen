// Time constant of the follower in milliseconds.
const smoothingMs = 85
// Distance at which the follower lands exactly on its target.
const settleDistance = 0.001
// Jumps longer than this many chapters snap instead of sweeping across the journey.
const snapDistance = 1.5

/**
 * Move a displayed flight progress toward the scroll target with frame-rate independent
 * exponential smoothing. The result never passes the target, lands on it exactly once
 * within 0.001, and snaps across jumps longer than 1.5 chapters.
 */
export const followFlight = (current: number, target: number, elapsedMs: number): number => {
  if (!Number.isFinite(target)) return current
  if (!Number.isFinite(current)) return target

  const distance = target - current

  if (Math.abs(distance) > snapDistance) return target
  if (!(elapsedMs > 0)) return Math.abs(distance) <= settleDistance ? target : current

  const next = current + distance * (1 - Math.exp(-elapsedMs / smoothingMs))

  return Math.abs(target - next) <= settleDistance ? target : next
}
