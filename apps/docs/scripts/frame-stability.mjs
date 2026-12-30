import { basename } from 'node:path'

const continuous = new Set(['dot-field', 'dot-status', 'dot-surface', 'spinner', 'skeleton', 'progress'])
export const hasContinuousMotion = output => continuous.has(basename(output, '.png'))

// Classifies a finished capture loop. A deadline that expires after a screenshot timeout
// counts as a stalled simulator, so the caller can use its bounded hosted recovery.
// Unstable frames are never accepted, and instability without a timeout still fails.
export function captureOutcome({ stable, stalled, timeoutRetries }) {
  if (stalled) return 'stalled'
  if (stable >= 2) return 'stable'
  return timeoutRetries > 0 ? 'stalled-deadline' : 'unstable'
}

export function isSettled(content, previous, animated) {
  if (!previous || previous.length !== content.length) return false
  let changed = 0
  let total = 0
  let contrast = 0
  for (const [index, value] of content.entries()) {
    if (Math.abs(value - content[0]) > 24) contrast++
    const delta = Math.abs(value - previous[index])
    total += delta
    if (delta > 12) changed++
  }
  const settled = animated
    ? changed < content.length * 0.08 && total < content.length * 2
    : changed < content.length * 0.003
  return contrast > 100 && settled
}
