export const lumenDotDrawingChangeEvent = 'ui:dot-drawing-change'

export interface LumenDotDrawingChangeDetail {
  value: string
  path: string
}

const grid = 36

/** A compact, bounded value. Each adjacent pair of base-36 digits addresses one cell. */
export const drawingCells = (value: string): Set<string> => {
  const cells = new Set<string>()

  for (let i = 0; i + 1 < Math.min(grid * grid * 2, value.length); i += 2) {
    const cell = value.slice(i, i + 2)

    if (/^[0-9a-z]{2}$/u.test(cell)) cells.add(cell)
  }
  return cells
}

export const drawingPath = (cells: Set<string>): string =>
  [...cells]
    .map(cell => `M${Number.parseInt(cell.charAt(0), grid)} ${Number.parseInt(cell.charAt(1), grid)}h1v1h-1Z`)
    .join('')

// Convert a saved drawing without loading the canvas runtime.
export const createLumenDotDrawingPath = (value: string): string => drawingPath(drawingCells(value))
