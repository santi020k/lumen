/**
 * The DotStatus lattice. The same dots draw the loading pattern, the check and the cross, so a
 * result replaces the loader without moving anything. Every adapter renders these paths, and CSS
 * alone animates them.
 */
import { createDotStatusLattice } from './dot-status-lattice.js'

export const lumenDotStatuses = ['pending', 'success', 'error'] as const
export type LumenDotStatus = (typeof lumenDotStatuses)[number]

export const lumenDotStatusPatterns = ['ripple', 'orbit', 'scan'] as const
export type LumenDotStatusPattern = (typeof lumenDotStatusPatterns)[number]

export const lumenDotStatusSizes = ['sm', 'md', 'lg'] as const
export type LumenDotStatusSize = (typeof lumenDotStatusSizes)[number]

/** `semantic` uses the brand, success and danger colors; `inherit` uses the text color, as in a button. */
export type LumenDotStatusTone = 'inherit' | 'semantic'

export const normalizeLumenDotStatus = (value: unknown): LumenDotStatus =>
  lumenDotStatuses.find(status => status === value) ?? 'pending'

export const normalizeLumenDotStatusPattern = (value: unknown): LumenDotStatusPattern =>
  lumenDotStatusPatterns.find(pattern => pattern === value) ?? 'ripple'

export const normalizeLumenDotStatusSize = (value: unknown): LumenDotStatusSize =>
  lumenDotStatusSizes.find(size => size === value) ?? 'md'

export const normalizeLumenDotStatusTone = (value: unknown): LumenDotStatusTone =>
  value === 'inherit' ? 'inherit' : 'semantic'

/** Dots that share a step and a role, drawn as one path of round-capped points. */
export interface LumenDotStatusGroup {
  /** One zero-length segment per dot, centered in its lattice cell. */
  d: string
  /** Whether these dots draw the cross. */
  error: boolean
  /** Position in the loading loop; `-1` rests. */
  step: number
  /** Whether these dots draw the check. */
  success: boolean
}

export interface LumenDotStatusModel {
  groups: readonly LumenDotStatusGroup[]
  /** Dots per side; also the side of the square view box. */
  grid: number
  /** Steps in one loop. */
  steps: number
}

/** Groups the lattice for a pattern and size, one path for each step and role. */
export const createLumenDotStatusModel = (options: { pattern?: unknown; size?: unknown } = {}): LumenDotStatusModel => {
  const { dots, grid, steps } = createDotStatusLattice(
    normalizeLumenDotStatusPattern(options.pattern),
    normalizeLumenDotStatusSize(options.size) === 'sm'
  )
  const groups = new Map<string, LumenDotStatusGroup>()

  for (const { column, error, row, step, success } of dots) {
    const key = `${step}:${error}:${success}`
    const dot = `M${column + 0.5} ${row + 0.5}h.01`
    const group = groups.get(key)

    if (group) group.d += dot
    else groups.set(key, { d: dot, error, step, success })
  }

  return { grid, groups: [...groups.values()], steps }
}
