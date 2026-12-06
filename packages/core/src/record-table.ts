// cspell:words rowspan

type RecordTableView = NonNullable<Document['defaultView']>

interface TableSection {
  group: HTMLTableSectionElement | undefined
  kind: 'body' | 'foot' | 'head'
  rows: readonly HTMLTableRowElement[]
}

interface PlacedCell {
  cell: HTMLTableCellElement
  column: number
  span: number
}

/** One header cell; columns that share it compare by identity, not by text. */
interface ColumnHeader {
  label: string
}

interface AttributeOwner {
  /** Starts a pass. */
  begin: () => void
  /** Ends a pass and removes the values this owner wrote to elements the pass didn't reach. */
  end: () => void
  /** Writes `value`, or removes the owner's earlier value when it's empty. Authored values are kept. */
  write: (element: Element, value: string | undefined) => void
}

interface RecordTableBinding {
  count: number
  destroy: () => void
}

const labelAttribute = 'data-label'

/** HTML clamps colspan to 1000. Wider grids aren't record tables, and the cap bounds the work. */
const maxColumns = 1000
const maxRowSpan = 65_534

const structureSelector = 'table, thead, tbody, tfoot, tr, th, td, .ui-table__label'

const bindings = new WeakMap<HTMLElement, RecordTableBinding>()

const isElement = (node: Node): node is Element => node.nodeType === 1

const clamp = (value: number, min: number, max: number): number =>
  Number.isFinite(value) ? Math.min(Math.max(Math.trunc(value), min), max) : min

const createAttributeOwner = (name: string): AttributeOwner => {
  // The values this owner wrote. An attribute that no longer matches its entry belongs to the author.
  const owned = new Map<Element, string>()
  let reached = new Set<Element>()

  return {
    begin: () => {
      reached = new Set()
    },
    end: () => {
      for (const [element, value] of owned) {
        if (reached.has(element)) continue

        if (element.getAttribute(name) === value) element.removeAttribute(name)

        owned.delete(element)
      }
    },
    write: (element, value) => {
      reached.add(element)

      const current = element.getAttribute(name)
      const previous = owned.get(element)
      const ours = previous !== undefined && current === previous

      if (current !== null && !ours) {
        owned.delete(element)

        return
      }

      if (!value) {
        if (ours) element.removeAttribute(name)

        owned.delete(element)

        return
      }

      if (current !== value) element.setAttribute(name, value)

      owned.set(element, value)
    }
  }
}

const sectionKind = (group: HTMLTableSectionElement): TableSection['kind'] => {
  if (group.localName === 'thead') return 'head'

  if (group.localName === 'tfoot') return 'foot'

  return 'body'
}

/** Row groups in source order. Rows placed directly in the table form an implicit body group. */
const readSections = (table: HTMLTableElement, view: RecordTableView): TableSection[] => {
  const sections: TableSection[] = []
  let loose: HTMLTableRowElement[] | undefined

  for (const child of table.children) {
    if (child instanceof view.HTMLTableRowElement) {
      if (!loose) {
        loose = []

        sections.push({ group: undefined, kind: 'body', rows: loose })
      }

      loose.push(child)

      continue
    }

    loose = undefined

    if (child instanceof view.HTMLTableSectionElement) {
      sections.push({ group: child, kind: sectionKind(child), rows: [...child.rows] })
    }
  }

  return sections
}

/** The thead rows, or else a leading body row made only of `th` cells. */
const readHeaderRows = (sections: readonly TableSection[]): readonly HTMLTableRowElement[] => {
  const head = sections.find(section => section.kind === 'head' && section.rows.length > 0)

  if (head) return head.rows

  const first = sections.find(section => section.kind === 'body')?.rows[0]

  if (!first || first.cells.length === 0) return []

  return [...first.cells].every(cell => cell.localName === 'th') ? [first] : []
}

/** Places each cell on the column grid, honoring colspan and rowspans from earlier rows in the group. */
const placeRows = (rows: readonly HTMLTableRowElement[]): PlacedCell[][] => {
  // Column index to the last row index that a rowspan from an earlier row still covers.
  const covered = new Map<number, number>()

  return rows.map((row, rowIndex) => {
    const placed: PlacedCell[] = []
    let column = 0

    for (const cell of row.cells) {
      while (column < maxColumns && (covered.get(column) ?? -1) >= rowIndex) column += 1

      if (column >= maxColumns) break

      const span = Math.min(clamp(cell.colSpan, 1, maxColumns), maxColumns - column)
      const rowSpan = cell.rowSpan === 0 ? rows.length - rowIndex : clamp(cell.rowSpan, 1, maxRowSpan)

      placed.push({ cell, column, span })

      for (let offset = 0; rowSpan > 1 && offset < span; offset += 1) {
        covered.set(column + offset, rowIndex + rowSpan - 1)
      }

      column += span
    }

    return placed
  })
}

const isHiddenText = (element: Element): boolean =>
  element.hasAttribute('hidden') ||
  element.getAttribute('aria-hidden') === 'true' ||
  element.localName === 'desc' ||
  element.localName === 'script' ||
  element.localName === 'style' ||
  element.localName === 'template' ||
  element.localName === 'title'

/** A header's text without hidden parts, collapsed. Iterative, so deep header markup can't exhaust the stack. */
const readHeaderText = (cell: HTMLTableCellElement, view: RecordTableView): string => {
  const filter = view.NodeFilter

  const walker = cell.ownerDocument.createTreeWalker(cell, filter.SHOW_ELEMENT | filter.SHOW_TEXT, node =>
    isElement(node) && isHiddenText(node) ? filter.FILTER_REJECT : filter.FILTER_ACCEPT
  )

  let text = ''

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === 3) text += node.nodeValue ?? ''
  }

  return text.replace(/\s+/gu, ' ').trim()
}

/** Each column's header; a deeper header row names its columns more precisely than the row above. */
const readColumnHeaders = (
  rows: readonly HTMLTableRowElement[],
  view: RecordTableView
): (ColumnHeader | undefined)[] => {
  const columns: (ColumnHeader | undefined)[] = []

  for (const row of placeRows(rows)) {
    for (const { cell, column, span } of row) {
      const label = readHeaderText(cell, view)

      // An empty header, such as one over row actions, keeps the label of the header above it.
      if (!label) continue

      const header: ColumnHeader = { label }

      for (let offset = 0; offset < span; offset += 1) columns[column + offset] = header
    }
  }

  return columns
}

const hasAuthoredLabel = (cell: HTMLTableCellElement): boolean =>
  [...cell.children].some(child => child.classList.contains('ui-table__label'))

/** The label for a body cell, or undefined when the records layout shows none for it. */
const resolveCellLabel = (
  { cell, column, span }: PlacedCell,
  row: HTMLTableRowElement,
  columns: readonly (ColumnHeader | undefined)[]
): string | undefined => {
  if (cell.localName !== 'td' || hasAuthoredLabel(cell)) return undefined

  if (cell.classList.contains('ui-table__cell--actions') || row.hasAttribute('data-ui-datatable-detail')) {
    return undefined
  }

  const header = columns[column]

  // A cell that spans columns takes a label only when one header names all of them.
  for (let offset = 1; offset < span; offset += 1) {
    if (columns[column + offset] !== header) return undefined
  }

  return header?.label
}

const resolveCellRole = (cell: HTMLTableCellElement, inHeaderRow: boolean): string => {
  if (cell.localName !== 'th') return 'cell'

  const scope = cell.getAttribute('scope')?.trim().toLowerCase()

  if (scope === 'row' || scope === 'rowgroup') return 'rowheader'

  if (scope === 'col' || scope === 'colgroup') return 'columnheader'

  return inHeaderRow ? 'columnheader' : 'rowheader'
}

/** The wrapper's own tables, excluding tables nested inside their cells. */
const readOwnTables = (root: HTMLElement): HTMLTableElement[] =>
  [...root.querySelectorAll('table')].filter(table => {
    const outer = table.parentElement?.closest('table')

    return !outer || !root.contains(outer)
  })

const touchesStructure = (node: Node): boolean =>
  isElement(node) && (node.matches(structureSelector) || node.querySelector(structureSelector) !== null)

const isInsideHeader = (node: Node): boolean => {
  const element = isElement(node) ? node : node.parentElement

  return element ? element.closest('thead, th') !== null : false
}

/** The only classes that change a role or label. Selection, hover and other state classes don't. */
const labelClasses = ['ui-table__cell--actions', 'ui-table__label']

const hasClassToken = (value: string | null, token: string): boolean => value?.split(/\s+/u).includes(token) === true

/** Body text updates, such as a live value, and state class toggles change no role or label and skip the pass. */
const affectsRecords = (record: MutationRecord): boolean => {
  const { target } = record

  if (record.type === 'characterData') return isInsideHeader(target)

  if (record.type === 'attributes') {
    if (!isElement(target)) return false

    if (record.attributeName === 'class') {
      return labelClasses.some(token => hasClassToken(record.oldValue, token) !== target.classList.contains(token))
    }

    return target.matches(structureSelector) || isInsideHeader(target)
  }

  return (
    isInsideHeader(target) ||
    [...record.addedNodes].some(touchesStructure) ||
    [...record.removedNodes].some(touchesStructure)
  )
}

const observedAttributes = [
  'aria-hidden',
  'class',
  'colspan',
  labelAttribute,
  'data-ui-datatable-detail',
  'hidden',
  'role',
  'rowspan',
  'scope'
]

const createBinding = (root: HTMLElement): (() => void) | undefined => {
  const view = root.ownerDocument.defaultView

  if (!view) return undefined

  const roles = createAttributeOwner('role')
  const labels = createAttributeOwner(labelAttribute)

  const syncTable = (table: HTMLTableElement): void => {
    const tableRole = table.getAttribute('role')
    // A grid, presentation, or other authored table role owns the semantics of every part.
    const writeRoles = tableRole === null || tableRole === 'table'
    const sections = readSections(table, view)
    const headerRows = new Set(readHeaderRows(sections))
    const columns = readColumnHeaders([...headerRows], view)

    if (writeRoles) roles.write(table, 'table')

    for (const section of sections) {
      if (writeRoles && section.group) roles.write(section.group, 'rowgroup')

      const placedRows = placeRows(section.rows)

      for (const [index, row] of section.rows.entries()) {
        const inHeaderRow = headerRows.has(row)

        if (writeRoles) {
          roles.write(row, 'row')

          for (const cell of row.cells) roles.write(cell, resolveCellRole(cell, inHeaderRow))
        }

        if (section.kind !== 'body' || inHeaderRow) continue

        for (const placed of placedRows[index] ?? []) labels.write(placed.cell, resolveCellLabel(placed, row, columns))
      }
    }
  }

  const sync = (): void => {
    roles.begin()

    labels.begin()

    for (const table of readOwnTables(root)) syncTable(table)

    roles.end()

    labels.end()
  }

  const observer = new view.MutationObserver(records => {
    if (!records.some(affectsRecords)) return

    sync()

    // Drop the records this pass wrote, so they don't start another one.
    observer.takeRecords()
  })

  sync()

  observer.observe(root, {
    attributeFilter: observedAttributes,
    // Class records compare the old value, so only a label class toggle starts a pass.
    attributeOldValue: true,
    characterData: true,
    childList: true,
    subtree: true
  })

  return () => {
    observer.disconnect()

    roles.begin()

    labels.begin()

    roles.end()

    labels.end()
  }
}

/**
 * Restores table semantics and cell labels for `Table layout="records"`.
 *
 * Below 48rem the records layout changes the table's display, which drops native table semantics in
 * some browsers, and each stacked cell needs its column's name. For the wrapper's own native table,
 * this sets `role` on the table, row groups, rows, header cells and cells that have none, and copies
 * each column header's text into the body cells' `data-label`, which the records CSS shows as the
 * cell's label. It follows colspan and rowspan, and skips cells with a hand-written
 * `.ui-table__label` child, `.ui-table__cell--actions` cells and DataTable detail rows. It never
 * replaces an authored role or `data-label`; a table whose role isn't `table`, such as a grid, keeps
 * the semantics of all its parts.
 *
 * It writes attributes only, never elements, so a framework that rewrites a cell's text keeps them.
 * Row and header changes apply as they happen. Binding a wrapper twice shares one observer; the last
 * cleanup disconnects it and removes the roles and labels the binding wrote.
 */
export const bindLumenRecordTable = (root: HTMLElement): (() => void) => {
  let binding = bindings.get(root)

  if (!binding) {
    const destroy = createBinding(root)

    if (!destroy) return () => undefined

    binding = { count: 0, destroy }

    bindings.set(root, binding)
  }

  const active = binding
  let released = false

  active.count += 1

  return () => {
    if (released) return

    released = true

    active.count -= 1

    if (active.count > 0) return

    active.destroy()

    if (bindings.get(root) === active) bindings.delete(root)
  }
}
