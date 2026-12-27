/**
 * Where every DotStatus dot sits, when it lights up and which result it draws. The SVG adapters
 * group these dots into paths; the native adapters draw them one by one.
 */

export type DotStatusPatternName = 'orbit' | 'ripple' | 'scan'

export interface DotStatusLatticeDot {
  column: number
  /** Whether this dot draws the cross. */
  error: boolean
  row: number
  /** Position in the loading loop; `-1` rests. */
  step: number
  /** Whether this dot draws the check. */
  success: boolean
}

export interface DotStatusLattice {
  dots: DotStatusLatticeDot[]
  /** Dots per side. */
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

const patternStep = (pattern: DotStatusPatternName, column: number, row: number, grid: number): number => {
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

const patternSteps = (pattern: DotStatusPatternName, grid: number): number => {
  if (pattern === 'orbit') return orbitSteps

  return pattern === 'scan' ? grid : Math.round(Math.hypot(grid - 1, grid - 1)) + 1
}

/** Lists the lattice row by row. The small size keeps five dots a side so it reads inline. */
export const createDotStatusLattice = (pattern: DotStatusPatternName, isSmall: boolean): DotStatusLattice => {
  const grid = isSmall ? 5 : 9
  const { error, success } = marks[grid]
  const dots: DotStatusLatticeDot[] = []

  for (let row = 0; row < grid; row += 1) {
    for (let column = 0; column < grid; column += 1) {
      dots.push({
        column,
        error: error[row]?.[column] === '#',
        row,
        step: patternStep(pattern, column, row, grid),
        success: success[row]?.[column] === '#'
      })
    }
  }

  return { dots, grid, steps: patternSteps(pattern, grid) }
}
