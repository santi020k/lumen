/** Localizable presentation shared by controlled native data surfaces. */
export class LumenDataLabels {
  empty = 'No items available.'
  invalid = 'Data is invalid.'
  loading = 'Loading…'
  missing = 'Not available'
  selectAll = 'Select all available rows'
  source = 'Available'
  target = 'Selected'
  moveToTarget = 'Add selected items'
  moveToSource = 'Remove selected items'
  back = 'Back'
  unknown = 'Selection unavailable'
  clear = 'Clear selection'
  moveUp = 'Move up'
  moveDown = 'Move down'
  formatSelect: (label: string) => string = (label: string): string => `Select ${label}`
  formatExpand: (label: string, expanded: boolean) => string = (label: string, expanded: boolean): string =>
    `${expanded ? 'Collapse' : 'Expand'} ${label}`
  formatDepth: (depth: number) => string = (depth: number): string => `Level ${depth + 1}`
  formatSort: (label: string, direction: string) => string = (label: string, direction: string): string =>
    `${label}: ${direction || 'not sorted'}. Change sorting.`
  formatMove: (card: string, column: string) => string = (card: string, column: string): string =>
    `Move ${card} to ${column}`
}

export enum LumenTreeSelection {
  None,
  Single,
  Multiple
}
export enum LumenTableLayout {
  Records,
  Scroll
}
