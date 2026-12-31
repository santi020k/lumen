import {
  compareLumenAmountValues,
  formatLumenAmountDraft,
  getLumenAmountValue,
  parseLumenAmountDraft
} from './amount-field.js'
import {
  formatLumenCurrencyDraft,
  type LumenCurrencyAmountOptions,
  normalizeLumenCurrencyValue,
  parseLumenCurrencyDraft
} from './currency-amount.js'

/**
 * Spreadsheet-style editing for editable data tables: tab-separated clipboard parsing, validated paste
 * plans, copy-on-write application and undo/redo history. Decimal, integer and currency cells are
 * stored as ASCII decimal strings so pasted amounts are never rounded.
 */
export type LumenGridColumnType = 'boolean' | 'currency' | 'date' | 'decimal' | 'enum' | 'integer' | 'text'

/** Values written by the grid. Empty cells become `null`. */
export type LumenGridValue = boolean | null | string

export type LumenGridRow = Readonly<Record<string, unknown>>

export interface LumenGridColumn<Row extends LumenGridRow = LumenGridRow> {
  key: string
  /** Defaults to `text`. */
  type?: LumenGridColumnType
  readOnly?: boolean
  required?: boolean
  /** Locale for decimal, integer and currency text. Malformed tags fall back to `en-US`. */
  locale?: string
  /** ISO 4217 code for currency columns. */
  currency?: string
  /** Digits after the decimal separator. Decimal defaults to 20, currency to its minor units. */
  fractionDigits?: number
  allowNegative?: boolean
  /** Inclusive ASCII decimal bound, or `YYYY-MM-DD` for dates. */
  min?: string
  /** Inclusive ASCII decimal bound, or `YYYY-MM-DD` for dates. */
  max?: string
  /** Maximum text length in code points. */
  maxLength?: number
  /** Allowed values for `enum` columns. */
  options?: readonly string[]
  /**
   * Extra validation after parsing. Return a message to reject the value. In a paste or edit plan,
   * `row` is the proposed row, including every value pasted into it.
   */
  validate?: (value: LumenGridValue, row: Row) => string | undefined
}

export type LumenGridCellErrorCode =
  'custom' | 'invalid' | 'notAnOption' | 'precision' | 'rangeOverflow' | 'rangeUnderflow' | 'required' | 'tooLong'

export type LumenGridCellResult =
  { ok: true; value: LumenGridValue } | { code: LumenGridCellErrorCode; message?: string; ok: false }

export interface LumenGridCellAddress {
  columnKey: string
  rowIndex: number
}

export interface LumenGridChange {
  columnKey: string
  next: LumenGridValue
  previous: unknown
  rowId: string
  rowIndex: number
}

export interface LumenGridCellIssue {
  /**
   * `ambiguousRowId` marks a row whose id is shared with another row, so no change can target it safely.
   * `rowIdChange` marks a value that would change its row's id, which would detach undo and redo.
   */
  code: LumenGridCellErrorCode | 'ambiguousRowId' | 'outOfRange' | 'readOnly' | 'rowIdChange'
  columnKey?: string
  message?: string
  rowIndex: number
  text: string
}

export interface LumenGridEditPlan {
  /** Cells that parsed, validated and differ from the current value. */
  changes: LumenGridChange[]
  /** Cells with invalid text, an ambiguous row ID or a row ID change. Apply nothing for an atomic paste. */
  errors: LumenGridCellIssue[]
  /** Cells outside the table or in read-only columns. */
  skipped: LumenGridCellIssue[]
  /** True when the clipboard exceeded the limits and was cut short or rejected. */
  truncated: boolean
}

export interface LumenGridClipboardLimits {
  maxCells?: number
  maxColumns?: number
  /** Maximum clipboard length in UTF-16 units. Longer text is rejected. */
  maxLength?: number
  maxRows?: number
}

export interface LumenGridClipboard {
  cells: string[][]
  truncated: boolean
}

export type LumenGridRowId<Row extends LumenGridRow> = (row: Row, index: number) => string

const defaultClipboardLimits = { maxCells: 20000, maxColumns: 200, maxLength: 2000000, maxRows: 2000 } as const

/** Ceilings for caller limits, so a huge limit cannot remove the bound. */
const hardClipboardLimits = { maxCells: 1000000, maxColumns: 10000, maxLength: 50000000, maxRows: 100000 } as const

type ResolvedLimits = Readonly<Required<LumenGridClipboardLimits>>

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0

/** Positive integer limits capped at the ceilings; anything else falls back to the default. */
const resolveLimits = (limits: LumenGridClipboardLimits | undefined): ResolvedLimits => {
  const pick = (key: keyof LumenGridClipboardLimits): number => {
    const value: unknown = limits?.[key]

    return isCount(value) ? Math.min(value, hardClipboardLimits[key]) : defaultClipboardLimits[key]
  }

  return {
    maxCells: pick('maxCells'),
    maxColumns: pick('maxColumns'),
    maxLength: pick('maxLength'),
    maxRows: pick('maxRows')
  }
}

/** Uses `row.id` when it is a string or number, else the row index. */
export const getLumenGridRowId = (row: LumenGridRow, index: number): string => {
  const id = Object.hasOwn(row, 'id') ? row.id : undefined

  return typeof id === 'string' || typeof id === 'number' ? String(id) : String(index)
}

interface ClipboardScan extends LumenGridClipboard {
  unterminated: boolean
}

const scanClipboard = (text: string, limits: ResolvedLimits, quotes: boolean): ClipboardScan => {
  const { maxCells, maxColumns, maxRows } = limits
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  let cellStart = true
  let cellCount = 0
  let truncated = false

  const pushCell = () => {
    if (row.length < maxColumns && cellCount < maxCells) {
      row.push(cell)

      cellCount += 1
    } else truncated = true

    cell = ''

    cellStart = true
  }

  const pushRow = (): boolean => {
    pushCell()

    if (rows.length >= maxRows) {
      truncated = true

      return false
    }

    rows.push(row)

    row = []

    return true
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index)

    if (quoted) {
      if (character !== '"') cell += character
      else if (text.charAt(index + 1) === '"') {
        cell += '"'

        index += 1
      } else quoted = false

      continue
    }

    if (quotes && character === '"' && cellStart) {
      quoted = true

      cellStart = false

      continue
    }

    if (character === '\t') {
      pushCell()

      continue
    }

    if (character === '\n' || character === '\r') {
      if (character === '\r' && text.charAt(index + 1) === '\n') index += 1

      if (index === text.length - 1) break

      if (!pushRow()) return { cells: rows, truncated, unterminated: false }

      continue
    }

    cell += character

    cellStart = false
  }

  if (quoted) return { cells: [], truncated: false, unterminated: true }

  if (text !== '') pushRow()

  return { cells: rows, truncated, unterminated: false }
}

/**
 * Parses spreadsheet clipboard text: tab-separated cells, CRLF/LF/CR rows and double-quoted cells
 * with `""` escapes. A single trailing line break does not add a row. Text with an unterminated
 * quote is read with literal quotes. Runs in linear time.
 */
export const parseLumenGridClipboard = (text: string, limits?: LumenGridClipboardLimits): LumenGridClipboard => {
  const resolved = resolveLimits(limits)

  if (typeof text !== 'string' || text.length > resolved.maxLength) return { cells: [], truncated: true }

  const scan = scanClipboard(text, resolved, true)
  const { cells, truncated } = scan.unterminated ? scanClipboard(text, resolved, false) : scan

  return { cells, truncated }
}

/** Source cells for a paste; `undefined` marks a hole or a non-string cell, which is left alone. */
interface PasteCells {
  cells: (string | undefined)[][]
  truncated: boolean
}

/**
 * Copies already parsed cells within the same limits as clipboard text. Only the rows and columns
 * inside the limits are read, so sparse or oversized arrays cost no more than the limits allow.
 */
const boundCells = (data: unknown, limits: ResolvedLimits): PasteCells => {
  const source: readonly unknown[] = Array.isArray(data) ? data : []
  const cells: (string | undefined)[][] = []
  let truncated = source.length > limits.maxRows
  let count = 0
  let length = 0

  for (let rowIndex = 0; rowIndex < Math.min(source.length, limits.maxRows); rowIndex += 1) {
    const value: unknown = source[rowIndex]
    const row: readonly unknown[] = Array.isArray(value) ? value : []
    const width = Math.min(row.length, limits.maxColumns, limits.maxCells - count)
    const line: (string | undefined)[] = []

    if (width < row.length) truncated = true

    for (let columnIndex = 0; columnIndex < width; columnIndex += 1) {
      const cell: unknown = row[columnIndex]
      const text = typeof cell === 'string' ? cell : undefined

      length += text?.length ?? 0

      // Matches clipboard text: content longer than the limit is rejected, not cut.
      if (length > limits.maxLength) return { cells: [], truncated: true }

      line.push(text)
    }

    count += width

    cells.push(line)
  }

  return { cells, truncated }
}

const serializeCell = (cell: string): string => (/[\t\n\r"]/u.test(cell) ? `"${cell.split('"').join('""')}"` : cell)

/**
 * Serializes cells as tab-separated text that spreadsheets paste back into the same cells. A last row
 * holding one empty cell is written as `""`, because bare empty text or a trailing line break would
 * otherwise read back as no row at all.
 */
export const serializeLumenGridClipboard = (cells: readonly (readonly string[])[]): string =>
  cells
    .map((row, index) =>
      index === cells.length - 1 && row.length === 1 && row[0] === '' ? '""' : row.map(serializeCell).join('\t')
    )
    .join('\n')

const isDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false

  const date = new Date(`${value}T00:00:00Z`)

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const failure = (code: LumenGridCellErrorCode, message?: string): LumenGridCellResult =>
  message === undefined ? { ok: false, code } : { ok: false, code, message }

/** Column settings used by the parsers; `validate` stays with the typed column. */
type ColumnShape = Omit<LumenGridColumn, 'validate'>

/** Complete ASCII decimal text, accepted alongside localized text so canonical values paste back. */
const canonicalDecimal = (text: string): string | undefined =>
  getLumenAmountValue(text) === undefined ? undefined : text

const decimalBounds = (value: string, column: ColumnShape): LumenGridCellResult => {
  if (!column.allowNegative && (compareLumenAmountValues(value, '0') ?? 0) < 0) return failure('rangeUnderflow')

  if (column.min !== undefined && (compareLumenAmountValues(value, column.min) ?? 0) < 0)
    return failure('rangeUnderflow')

  if (column.max !== undefined && (compareLumenAmountValues(value, column.max) ?? 0) > 0)
    return failure('rangeOverflow')

  return { ok: true, value }
}

const trimDecimal = (draft: string): string => (draft.endsWith('.') ? draft.slice(0, -1) : draft)

const parseDecimalCell = (text: string, column: ColumnShape, integer: boolean): LumenGridCellResult => {
  const options = { locale: column.locale ?? 'en-US', allowNegative: true }
  const fractionDigits = integer ? 0 : Math.min(column.fractionDigits ?? 20, 20)
  const localized = parseLumenAmountDraft(text, { ...options, fractionDigits })
  const draft = localized === undefined ? canonicalDecimal(text) : trimDecimal(localized)

  if (draft === undefined || getLumenAmountValue(draft) === undefined) {
    const wide = parseLumenAmountDraft(text, { ...options, fractionDigits: 20 })

    return failure(wide === undefined || getLumenAmountValue(trimDecimal(wide)) === undefined ? 'invalid' : 'precision')
  }

  if ((draft.split('.')[1] ?? '').length > fractionDigits) return failure('precision')

  return decimalBounds(draft, column)
}

const parseCurrencyCell = (text: string, column: ColumnShape): LumenGridCellResult => {
  if (!column.currency) return failure('invalid')

  const options: LumenCurrencyAmountOptions = {
    currency: column.currency,
    locale: column.locale ?? 'en-US',
    allowNegative: true,
    ...(column.fractionDigits === undefined ? {} : { fractionDigits: column.fractionDigits })
  }

  const localized = parseLumenCurrencyDraft(text, options)
  const parsed = localized === undefined ? canonicalDecimal(text) : trimDecimal(localized)

  if (parsed === undefined || getLumenAmountValue(parsed) === undefined) {
    const wide = parseLumenCurrencyDraft(text, { ...options, fractionDigits: 20 })

    return failure(wide === undefined || getLumenAmountValue(trimDecimal(wide)) === undefined ? 'invalid' : 'precision')
  }

  const value = normalizeLumenCurrencyValue(parsed, options)

  return value === undefined ? failure('precision') : decimalBounds(value, column)
}

const booleanText = new Map([
  ['true', true],
  ['yes', true],
  ['1', true],
  ['false', false],
  ['no', false],
  ['0', false]
])

const isHighSurrogate = (code: number): boolean => code >= 0xd8_00 && code <= 0xdb_ff
const isLowSurrogate = (code: number): boolean => code >= 0xdc_00 && code <= 0xdf_ff

/** Counts Unicode code points in one linear pass; a lone surrogate counts as one. */
const codePointLength = (text: string): number => {
  let count = text.length

  for (let index = 1; index < text.length; index += 1) {
    if (isLowSurrogate(text.charCodeAt(index)) && isHighSurrogate(text.charCodeAt(index - 1))) count -= 1
  }

  return count
}

const parseTypedCell = (text: string, column: ColumnShape): LumenGridCellResult => {
  switch (column.type ?? 'text') {
    case 'boolean': {
      const value = booleanText.get(text.toLowerCase())

      return value === undefined ? failure('invalid') : { ok: true, value }
    }
    case 'currency':
      return parseCurrencyCell(text, column)
    case 'date':
      if (!isDate(text)) return failure('invalid')

      if (column.min !== undefined && text < column.min) return failure('rangeUnderflow')

      if (column.max !== undefined && text > column.max) return failure('rangeOverflow')

      return { ok: true, value: text }
    case 'decimal':
      return parseDecimalCell(text, column, false)
    case 'integer':
      return parseDecimalCell(text, column, true)
    case 'enum':
      return column.options && !column.options.includes(text) ? failure('notAnOption') : { ok: true, value: text }
    default:
      return column.maxLength !== undefined && codePointLength(text) > column.maxLength
        ? failure('tooLong')
        : { ok: true, value: text }
  }
}

/** Parses one cell's text without the custom validator. */
const parseCellText = (text: string, column: ColumnShape): LumenGridCellResult => {
  const type = column.type ?? 'text'
  const source = type === 'text' ? text : text.trim()

  if (source === '' && column.required) return failure('required')

  return source === '' ? { ok: true, value: null } : parseTypedCell(source, column)
}

const runValidator = <Row extends LumenGridRow>(
  result: LumenGridCellResult,
  column: LumenGridColumn<Row>,
  row: Row | undefined
): LumenGridCellResult => {
  if (!result.ok || !column.validate || row === undefined) return result

  const message = column.validate(result.value, row)

  return message === undefined ? result : failure('custom', message)
}

/**
 * Parses and validates one cell's text for a column. Non-text cells are trimmed; empty cells become
 * `null` unless the column is required. With a row, the custom validator also sees cleared cells.
 */
export const parseLumenGridCell = <Row extends LumenGridRow>(
  text: string,
  column: LumenGridColumn<Row>,
  row?: Row
): LumenGridCellResult => runValidator(parseCellText(text, column), column, row)

export interface LumenGridPasteInput<Row extends LumenGridRow> {
  columns: readonly LumenGridColumn<Row>[]
  rows: readonly Row[]
  /** Top-left target cell. */
  anchor: LumenGridCellAddress
  /** Clipboard text or already parsed cells. */
  data: string | readonly (readonly string[])[]
  /** Selected block starting at the anchor. Clipboard cells repeat to fill it when it is an exact multiple. */
  selection?: { columnCount: number; rowCount: number }
  getRowId?: LumenGridRowId<Row>
  limits?: LumenGridClipboardLimits
}

/**
 * The block to fill. A selection tiles only when both counts are positive integers, exact multiples
 * of the clipboard and within the limits; a larger selection marks the plan truncated.
 */
const targetSize = (
  cells: readonly (readonly (string | undefined)[])[],
  limits: ResolvedLimits,
  selection?: { columnCount: number; rowCount: number }
) => {
  const rows = cells.length
  const columns = cells.reduce((widest, row) => Math.max(widest, row.length), 0)
  // `sourceColumns` is the widest clipboard row, so tiled ragged rows repeat on the block's width.
  const plain = { columns, rows, sourceColumns: columns, tile: false, truncated: false }

  if (!selection || rows === 0 || columns === 0) return plain

  const { columnCount, rowCount }: { columnCount: unknown; rowCount: unknown } = selection

  if (!isCount(rowCount) || !isCount(columnCount) || rowCount % rows !== 0 || columnCount % columns !== 0) return plain

  if (rowCount > limits.maxRows || columnCount > limits.maxColumns || rowCount * columnCount > limits.maxCells) {
    return { ...plain, truncated: true }
  }

  return { columns: columnCount, rows: rowCount, sourceColumns: columns, tile: true, truncated: false }
}

const readCell = (row: LumenGridRow | undefined, key: string): unknown =>
  row && Object.hasOwn(row, key) ? row[key] : undefined

// Keep duplicate IDs in the map so a third occurrence cannot become unique again.
const indexRows = <Row extends LumenGridRow>(rows: readonly Row[], getRowId: LumenGridRowId<Row>) => {
  const indexes = new Map<string, number | undefined>()

  rows.forEach((row, index) => {
    const id = getRowId(row, index)
    indexes.set(id, indexes.has(id) ? undefined : index)
  })

  return indexes
}

/** Writes one cell copy-on-write, unless the write would change the row's id. */
const writeCell = <Row extends LumenGridRow>(
  rows: Row[],
  index: number,
  write: { columnKey: string; rowId: string; value: unknown },
  getRowId: LumenGridRowId<Row>
): boolean => {
  const row = rows[index]

  if (!row) return false

  const next: Row = { ...row, [write.columnKey]: write.value }

  if (getRowId(next, index) !== write.rowId) return false

  rows[index] = next

  return true
}

/** A planned cell awaiting its row validator, or an issue found while parsing. */
type PendingCell<Row extends LumenGridRow> =
  { column: LumenGridColumn<Row>; text: string; value: LumenGridValue } | { issue: LumenGridCellIssue }

const cellIssue = (
  result: { code: LumenGridCellErrorCode; message?: string },
  columnKey: string,
  rowIndex: number,
  text: string
): LumenGridCellIssue => ({
  code: result.code,
  columnKey,
  rowIndex,
  text,
  ...(result.message === undefined ? {} : { message: result.message })
})

/**
 * Plans a paste without changing rows. Custom validators receive the proposed row: the current row
 * with every parsed value pasted into it, so cross-field rules hold in any column order. Read-only and out-of-range cells are skipped. Invalid
 * values, ambiguous row IDs and values that would change a row's id are reported as errors so
 * atomic pastes can reject the block.
 */
export const planLumenGridPaste = <Row extends LumenGridRow>(input: LumenGridPasteInput<Row>): LumenGridEditPlan => {
  const { anchor, columns, rows } = input
  const getRowId = input.getRowId ?? getLumenGridRowId
  let indexes: ReadonlyMap<string, number | undefined> | undefined
  const limits = resolveLimits(input.limits)
  const clipboard: PasteCells =
    typeof input.data === 'string' ? parseLumenGridClipboard(input.data, limits) : boundCells(input.data, limits)

  const plan: LumenGridEditPlan = { changes: [], errors: [], skipped: [], truncated: clipboard.truncated }
  const startColumn = columns.findIndex(column => column.key === anchor.columnKey)

  if (startColumn === -1 || !Number.isSafeInteger(anchor.rowIndex) || anchor.rowIndex < 0) {
    plan.skipped.push({ code: 'outOfRange', rowIndex: anchor.rowIndex, text: '' })

    return plan
  }

  const size = targetSize(clipboard.cells, limits, input.selection)

  if (size.truncated) plan.truncated = true

  for (let rowOffset = 0; rowOffset < size.rows; rowOffset += 1) {
    const sourceRow = clipboard.cells[size.tile ? rowOffset % clipboard.cells.length : rowOffset] ?? []
    const rowIndex = anchor.rowIndex + rowOffset
    const row = rows[rowIndex]
    const width = size.tile ? size.columns : sourceRow.length
    // Cells in clipboard order, so errors keep their order after the validators run.
    const pending: PendingCell<Row>[] = []
    // Parsed values for the proposed row; a Map keeps keys such as `__proto__` as plain data.
    const proposedValues = new Map<string, LumenGridValue>()
    let rowId: string | undefined
    let ambiguous = false

    // Pass 1: parse every cell so validators can see the complete proposed row. Tiling repeats on
    // the whole block's width, so cells missing from a short row stay holes in every repeat.
    for (let columnOffset = 0; columnOffset < width; columnOffset += 1) {
      const text = sourceRow[size.tile ? columnOffset % size.sourceColumns : columnOffset]

      if (text === undefined) continue

      const column = columns[startColumn + columnOffset]

      if (!row || !column) {
        plan.skipped.push({ code: 'outOfRange', rowIndex, text, ...(column ? { columnKey: column.key } : {}) })

        continue
      }

      if (column.readOnly) {
        plan.skipped.push({ code: 'readOnly', columnKey: column.key, rowIndex, text })

        continue
      }

      if (rowId === undefined) {
        rowId = getRowId(row, rowIndex)
        indexes ??= indexRows(rows, getRowId)
        ambiguous = indexes.get(rowId) !== rowIndex
      }

      if (ambiguous) {
        pending.push({ issue: { code: 'ambiguousRowId', columnKey: column.key, rowIndex, text } })

        continue
      }

      const result = parseCellText(text, column)

      if (!result.ok) {
        pending.push({ issue: cellIssue(result, column.key, rowIndex, text) })

        continue
      }

      proposedValues.set(column.key, result.value)
      pending.push({ column, text, value: result.value })
    }

    if (!row || rowId === undefined || pending.length === 0) continue

    const proposed: Row = proposedValues.size === 0 ? row : { ...row, ...Object.fromEntries(proposedValues) }
    let planned = row

    // Pass 2: run validators against the proposed row, then keep composite IDs stable.
    for (const entry of pending) {
      if ('issue' in entry) {
        plan.errors.push(entry.issue)

        continue
      }

      const { column, text } = entry
      const result = runValidator({ ok: true, value: entry.value }, column, proposed)

      if (!result.ok) {
        plan.errors.push(cellIssue(result, column.key, rowIndex, text))

        continue
      }

      const previous = readCell(row, column.key)

      if (Object.is(previous, result.value) || (previous === undefined && result.value === null)) continue

      // Check the cumulative row so composite IDs stay stable after every prefix of a paste.
      const candidate: Row = { ...planned, [column.key]: result.value }

      if (getRowId(candidate, rowIndex) !== rowId) {
        plan.errors.push({ code: 'rowIdChange', columnKey: column.key, rowIndex, text })

        continue
      }

      planned = candidate
      plan.changes.push({ columnKey: column.key, next: result.value, previous, rowId, rowIndex })
    }
  }

  return plan
}

export interface LumenGridEditInput<Row extends LumenGridRow> {
  columns: readonly LumenGridColumn<Row>[]
  rows: readonly Row[]
  address: LumenGridCellAddress
  /** The typed cell text; tabs and line breaks are kept as text. */
  text: string
  getRowId?: LumenGridRowId<Row>
}

/** Plans a single typed edit with the same validation as paste. */
export const planLumenGridEdit = <Row extends LumenGridRow>(input: LumenGridEditInput<Row>): LumenGridEditPlan =>
  planLumenGridPaste({
    columns: input.columns,
    rows: input.rows,
    anchor: input.address,
    data: [[input.text]],
    ...(input.getRowId ? { getRowId: input.getRowId } : {})
  })

/**
 * Applies changes copy-on-write, skipping absent and ambiguous row IDs and any change that would
 * give its row a different id, so recorded history keeps pointing at the same rows.
 */
export const applyLumenGridChanges = <Row extends LumenGridRow>(
  rows: readonly Row[],
  changes: readonly LumenGridChange[],
  getRowId: LumenGridRowId<Row> = getLumenGridRowId
): Row[] => {
  const indexes = indexRows(rows, getRowId)
  const next = [...rows]

  for (const change of changes) {
    const index = indexes.get(change.rowId)

    if (index !== undefined) {
      writeCell(next, index, { columnKey: change.columnKey, rowId: change.rowId, value: change.next }, getRowId)
    }
  }

  return next
}

export interface LumenGridTransaction {
  changes: readonly LumenGridChange[]
  label?: string
}

export interface LumenGridHistory {
  future: readonly LumenGridTransaction[]
  limit: number
  past: readonly LumenGridTransaction[]
}

export interface LumenGridHistoryStep<Row extends LumenGridRow> {
  /**
   * Cells skipped because their current value no longer matches the transaction, their row is gone,
   * their row id is shared by more than one row or the write would change their row's id.
   */
  conflicts: LumenGridChange[]
  history: LumenGridHistory
  rows: Row[]
  transaction?: LumenGridTransaction
}

export const createLumenGridHistory = (limit = 100): LumenGridHistory => ({
  future: [],
  limit: Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 1000) : 100,
  past: []
})

/** Records an applied transaction and clears redo. Empty transactions are ignored. */
export const recordLumenGridTransaction = (
  history: LumenGridHistory,
  transaction: LumenGridTransaction
): LumenGridHistory => {
  if (transaction.changes.length === 0) return history

  return { ...history, future: [], past: [...history.past, transaction].slice(-history.limit) }
}

const replay = <Row extends LumenGridRow>(
  rows: readonly Row[],
  transaction: LumenGridTransaction,
  direction: 'redo' | 'undo',
  getRowId: LumenGridRowId<Row>
): { conflicts: LumenGridChange[]; rows: Row[] } => {
  const indexes = indexRows(rows, getRowId)
  const ordered = direction === 'undo' ? [...transaction.changes].reverse() : transaction.changes
  const next = [...rows]
  const conflicts: LumenGridChange[] = []

  for (const change of ordered) {
    const index = indexes.get(change.rowId)
    // Earlier changes in this transaction are already in `next`, so repeated cells chain correctly.
    const row = index === undefined ? undefined : next[index]
    const current = readCell(row, change.columnKey)
    const expected = direction === 'undo' ? change.next : change.previous
    const matches = Object.is(current, expected) || (current === undefined && expected === null)
    // Undo restores the original value exactly, including numbers or other types the grid never writes.
    const value = direction === 'undo' ? change.previous : change.next

    // A missing or ambiguous row id never resolves to an index, and a write that would change the
    // row's id is refused, so both are reported instead of written.
    if (
      index === undefined ||
      !matches ||
      !writeCell(next, index, { columnKey: change.columnKey, rowId: change.rowId, value }, getRowId)
    ) {
      conflicts.push(change)
    }
  }

  return { conflicts, rows: next }
}

/** Reverts the latest transaction. Cells edited since then are reported as conflicts and left alone. */
export const undoLumenGridHistory = <Row extends LumenGridRow>(
  history: LumenGridHistory,
  rows: readonly Row[],
  getRowId: LumenGridRowId<Row> = getLumenGridRowId
): LumenGridHistoryStep<Row> => {
  const transaction = history.past.at(-1)

  if (!transaction) return { conflicts: [], history, rows: [...rows] }

  const result = replay(rows, transaction, 'undo', getRowId)

  return {
    ...result,
    history: { ...history, future: [transaction, ...history.future], past: history.past.slice(0, -1) },
    transaction
  }
}

/** Reapplies the latest undone transaction with the same conflict rules as undo. */
export const redoLumenGridHistory = <Row extends LumenGridRow>(
  history: LumenGridHistory,
  rows: readonly Row[],
  getRowId: LumenGridRowId<Row> = getLumenGridRowId
): LumenGridHistoryStep<Row> => {
  const [transaction, ...future] = history.future

  if (!transaction) return { conflicts: [], history, rows: [...rows] }

  const result = replay(rows, transaction, 'redo', getRowId)

  return { ...result, history: { ...history, future, past: [...history.past, transaction] }, transaction }
}

export interface LumenGridCopyInput<Row extends LumenGridRow> {
  columns: readonly LumenGridColumn<Row>[]
  rows: readonly Row[]
  anchor: LumenGridCellAddress
  columnCount: number
  rowCount: number
}

const copyText = (value: unknown, column: ColumnShape): string => {
  if (value === null || value === undefined) return ''

  if (typeof value === 'boolean') return value ? 'true' : 'false'

  const text = typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint' ? String(value) : ''

  if (getLumenAmountValue(text) === undefined) return text

  // Formatting never rounds: the precision is the stored value's own fraction length.
  const fractionDigits = (text.split('.')[1] ?? '').length

  try {
    if (column.type === 'currency' && column.currency) {
      return formatLumenCurrencyDraft(text, {
        currency: column.currency,
        locale: column.locale ?? 'en-US',
        allowNegative: true,
        fractionDigits
      })
    }

    if ((column.type === 'decimal' || column.type === 'integer') && column.locale) {
      return formatLumenAmountDraft(text, { locale: column.locale, allowNegative: true, fractionDigits })
    }
  } catch {
    return text
  }

  return text
}

/**
 * Copies a block as tab-separated text. Localized decimal and currency columns copy their localized
 * display so pasting into the same grid restores the exact value.
 */
export const copyLumenGridRange = <Row extends LumenGridRow>(input: LumenGridCopyInput<Row>): string => {
  const startColumn = input.columns.findIndex(column => column.key === input.anchor.columnKey)

  if (startColumn === -1) return ''

  const cells: string[][] = []
  const rowCount = Math.min(Math.max(0, Math.trunc(input.rowCount)), defaultClipboardLimits.maxRows)
  const columnCount = Math.min(Math.max(0, Math.trunc(input.columnCount)), defaultClipboardLimits.maxColumns)

  for (let rowOffset = 0; rowOffset < rowCount; rowOffset += 1) {
    const row = input.rows[input.anchor.rowIndex + rowOffset]

    if (!row) break

    const line: string[] = []

    for (let columnOffset = 0; columnOffset < columnCount; columnOffset += 1) {
      const column = input.columns[startColumn + columnOffset]

      if (!column) break

      line.push(copyText(readCell(row, column.key), column))
    }

    cells.push(line)
  }

  return serializeLumenGridClipboard(cells)
}
