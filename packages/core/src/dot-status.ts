/**
 * The DotStatus lattice. The same dots draw the loading pattern, the check and the cross, so a
 * result replaces the loader without moving anything. Every adapter renders these paths, and CSS
 * alone animates them.
 */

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

const marks = {
  5: {
    error: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    success: ['.....', '....#', '#..#.', '.##..', '.....']
  },
  9: {
    error: [
      '.........',
      '.#.....#.',
      '..#...#..',
      '...#.#...',
      '....#....',
      '...#.#...',
      '..#...#..',
      '.#.....#.',
      '.........'
    ],
    success: [
      '.........',
      '........#',
      '.......##',
      '......##.',
      '#....##..',
      '##..##...',
      '.####....',
      '..##.....',
      '.........'
    ]
  }
} as const

/** Steps of the clockwise orbit; the ring dots share them by angle. */
const orbitSteps = 16

const patternStep = (pattern: LumenDotStatusPattern, column: number, row: number, grid: number): number => {
  if (pattern === 'scan') return column

  const middle = (grid - 1) / 2
  const x = column - middle
  const y = row - middle
  const distance = Math.hypot(x, y)

  if (pattern === 'ripple') return Math.round(distance * 2)

  // The orbit is a ring: its corners and center rest.
  if (distance > middle + 0.5 || distance < middle * 0.45) return -1

  const turn = Math.atan2(x, -y) / (Math.PI * 2)

  return Math.floor((turn + 1 + 0.5 / orbitSteps) * orbitSteps) % orbitSteps
}

const patternSteps = (pattern: LumenDotStatusPattern, grid: number): number => {
  if (pattern === 'orbit') return orbitSteps

  return pattern === 'scan' ? grid : Math.round(Math.hypot(grid - 1, grid - 1)) + 1
}

/** Groups the lattice for a pattern and size. The small size keeps five dots a side so it reads inline. */
export const createLumenDotStatusModel = (options: { pattern?: unknown; size?: unknown } = {}): LumenDotStatusModel => {
  const pattern = normalizeLumenDotStatusPattern(options.pattern)
  const grid = normalizeLumenDotStatusSize(options.size) === 'sm' ? 5 : 9
  const { error, success } = marks[grid]
  const groups = new Map<string, LumenDotStatusGroup>()

  for (let row = 0; row < grid; row += 1) {
    for (let column = 0; column < grid; column += 1) {
      const step = patternStep(pattern, column, row, grid)
      const inError = error[row]?.[column] === '#'
      const inSuccess = success[row]?.[column] === '#'
      const key = `${step}:${inError}:${inSuccess}`
      const dot = `M${column + 0.5} ${row + 0.5}h.01`
      const group = groups.get(key)

      if (group) group.d += dot
      else groups.set(key, { d: dot, error: inError, step, success: inSuccess })
    }
  }

  return { grid, groups: [...groups.values()], steps: patternSteps(pattern, grid) }
}
