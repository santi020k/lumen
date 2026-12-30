'use client'

import './records-workspace.css'

import {
  addLumenFilterNode,
  applyLumenGridChanges,
  countLumenFilterConditions,
  createLumenFilterCondition,
  createLumenFilterGroup,
  createLumenFilterPredicate,
  createLumenFilterUrl,
  createLumenGridHistory,
  createLumenSavedFiltersStorageKey,
  findLumenSavedFilter,
  formatLumenCurrencyDraft,
  getLumenFilterOperators,
  type LumenFilterCondition,
  type LumenFilterField,
  type LumenFilterGroup,
  type LumenFilterIssueCode,
  type LumenFilterOperator,
  type LumenGridCellIssue,
  type LumenGridColumn,
  type LumenGridEditPlan,
  type LumenGridHistory,
  type LumenGridRow,
  type LumenSavedFilter,
  loadLumenSavedFilters,
  lumenFilterOperators,
  planLumenGridEdit,
  planLumenGridPaste,
  readLumenFilterSearchParams,
  recordLumenGridTransaction,
  redoLumenGridHistory,
  removeLumenFilterNode,
  saveLumenFilter,
  storeLumenSavedFilters,
  undoLumenGridHistory,
  updateLumenFilterNode,
  validateLumenFilter
} from '@santi020k/lumen-core'
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Checkbox,
  Collapsible,
  FieldError,
  FieldGroup,
  Input,
  Label,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Timeline,
  TimelineItem
} from '@santi020k/lumen-react'
import {
  type ClipboardEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore
} from 'react'

interface Customer extends LumenGridRow {
  id: string
  name: string
  email: string
  plan: string
  mrr: string
  renewal: string | null
  active: boolean
}

interface Activity {
  id: string
  customerId: string
  date: string
  summary: string
}

interface GridState {
  rows: Customer[]
  history: LumenGridHistory
}
type FilterUpdate = (update: (root: LumenFilterGroup) => LumenFilterGroup) => void

const currency = 'USD'
const filterParam = 'filters'
/**
 * Marks a filter the user cleared on purpose. Serialized filters are JSON, so this value never
 * collides with one, and a missing parameter can keep meaning "show the default view".
 */
const clearedFilterValue = 'none'
const storageKey = createLumenSavedFiltersStorageKey('records-workspace')
const plans = ['starter', 'growth', 'enterprise']

const locales = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'de-DE', label: 'Deutsch' },
  { value: 'fr-FR', label: 'Français' }
]

const initialCustomers: Customer[] = [
  {
    id: 'c-101',
    name: 'Northwind Clinics',
    email: 'ops@northwind.example',
    plan: 'enterprise',
    mrr: '12480.00',
    renewal: '2027-03-01',
    active: true
  },
  {
    id: 'c-102',
    name: 'Harbor Freight Co-op',
    email: 'billing@harbor.example',
    plan: 'growth',
    mrr: '2350.50',
    renewal: '2027-01-15',
    active: true
  },
  {
    id: 'c-103',
    name: 'Juniper Studio',
    email: 'hello@juniper.example',
    plan: 'starter',
    mrr: '189.00',
    renewal: '2026-12-31',
    active: false
  },
  {
    id: 'c-104',
    name: 'Atlas Field Services',
    email: 'finance@atlas.example',
    plan: 'growth',
    mrr: '4120.75',
    renewal: '2027-06-30',
    active: true
  },
  {
    id: 'c-105',
    name: 'Meridian Schools',
    email: 'it@meridian.example',
    plan: 'enterprise',
    mrr: '8900.00',
    renewal: null,
    active: true
  },
  {
    id: 'c-106',
    name: 'Pine Hill Bakery',
    email: 'owner@pinecrest.example',
    plan: 'starter',
    mrr: '49.00',
    renewal: '2027-02-10',
    active: true
  }
]

const activities: Activity[] = [
  { id: 'a-1', customerId: 'c-101', date: '2026-12-18', summary: 'Expanded to 40 additional seats.' },
  { id: 'a-2', customerId: 'c-104', date: '2026-12-11', summary: 'Opened a billing question about prorated invoices.' },
  { id: 'a-3', customerId: 'c-103', date: '2026-12-02', summary: 'Paused the subscription during a studio move.' },
  { id: 'a-4', customerId: 'c-102', date: '2026-11-24', summary: 'Upgraded from Starter to Growth.' },
  { id: 'a-5', customerId: 'c-105', date: '2026-11-09', summary: 'Requested a security review before renewal.' },
  { id: 'a-6', customerId: 'c-106', date: '2026-11-03', summary: 'Signed up after a free trial.' },
  { id: 'a-7', customerId: 'c-101', date: '2026-10-21', summary: 'Quarterly business review completed.' }
]

const headers: Record<string, string> = {
  name: 'Customer',
  email: 'Billing email',
  plan: 'Plan',
  mrr: 'Monthly revenue',
  renewal: 'Renewal date',
  active: 'Active'
}

const gridColumns = (locale: string): LumenGridColumn<Customer>[] => [
  { key: 'name', required: true, maxLength: 80 },
  {
    key: 'email',
    required: true,
    maxLength: 120,
    validate: value => {
      const at = typeof value === 'string' ? value.indexOf('@') : -1

      return typeof value === 'string' && at > 0 && at < value.length - 1 && !value.includes(' ')
        ? undefined
        : 'Enter an email address such as name@company.com.'
    }
  },
  { key: 'plan', type: 'enum', required: true, options: plans },
  { key: 'mrr', type: 'currency', currency, locale, min: '0', required: true },
  { key: 'renewal', type: 'date', min: '2025-01-01', max: '2030-12-31' },
  { key: 'active', type: 'boolean', required: true }
]

const cellMessages: Record<LumenGridCellIssue['code'], string> = {
  ambiguousRowId: 'More than one row has this ID.',
  custom: 'Check this value.',
  invalid: 'This value has the wrong format.',
  notAnOption: `Use one of: ${plans.join(', ')}.`,
  outOfRange: 'Outside the table.',
  precision: 'Too many decimal places.',
  rangeOverflow: 'This value is too large or too late.',
  rangeUnderflow: 'This value is too small or too early.',
  readOnly: 'This column is read-only.',
  required: 'This value is required.',
  rowIdChange: 'This value would change the row ID.',
  tooLong: 'This value is too long.'
}

const issueMessage = (issue: LumenGridCellIssue): string => issue.message ?? cellMessages[issue.code]

const filterFields: LumenFilterField[] = [
  { key: 'name', label: 'Customer', type: 'text' },
  { key: 'plan', label: 'Plan', type: 'enum', options: plans.map(plan => ({ label: plan, value: plan })) },
  { key: 'mrr', label: 'Monthly revenue', type: 'decimal' },
  { key: 'renewal', label: 'Renewal date', type: 'date' },
  { key: 'active', label: 'Active', type: 'boolean' }
]

const operatorLabels: Record<LumenFilterOperator, string> = {
  between: 'is between',
  contains: 'contains',
  endsWith: 'ends with',
  equals: 'is',
  greaterThan: 'is more than',
  greaterThanOrEqual: 'is at least',
  in: 'is any of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  lessThan: 'is less than',
  lessThanOrEqual: 'is at most',
  notContains: 'does not contain',
  notEquals: 'is not',
  notIn: 'is none of',
  startsWith: 'starts with'
}

const filterIssueLabels: Record<LumenFilterIssueCode, string> = {
  emptyGroup: 'the group has no conditions',
  invalidValue: 'the value does not fit this field',
  missingValue: 'a value is missing',
  tooDeep: 'groups are nested too deeply',
  tooManyNodes: 'the filter is too large',
  unknownField: 'the field no longer exists',
  unsupportedOperator: 'the comparison does not apply to this field'
}

// Fixed ids keep server and client markup identical before the URL is read.
const defaultFilter = (): LumenFilterGroup =>
  createLumenFilterGroup({
    id: 'root',
    children: [
      createLumenFilterCondition({ id: 'plan', field: 'plan', operator: 'in', value: ['growth', 'enterprise'] }),
      createLumenFilterGroup({
        id: 'health',
        combinator: 'or',
        children: [
          createLumenFilterCondition({ id: 'revenue', field: 'mrr', operator: 'greaterThanOrEqual', value: '1000' }),
          createLumenFilterCondition({ id: 'active', field: 'active', operator: 'equals', value: 'true' })
        ]
      })
    ]
  })

const listOperators = new Set<LumenFilterOperator>(['between', 'in', 'notIn'])

const toFilterValue = (text: string, operator: LumenFilterOperator): string | string[] | undefined => {
  if (!listOperators.has(operator)) return text.trim() || undefined

  const items = text
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)

  return items.length > 0 ? items : undefined
}

const valueText = (value: LumenFilterCondition['value']): string =>
  typeof value === 'string' ? value : (value ?? []).join(', ')

/** Drops conditions and groups that fail validation, repeating while removals empty their parents. */
const repairFilter = (root: LumenFilterGroup): LumenFilterGroup => {
  let next = root

  for (let pass = 0; pass < 4; pass += 1) {
    const ids = validateLumenFilter(next, filterFields)
      .map(issue => issue.id)
      .filter(id => id !== next.id)

    if (ids.length === 0) break

    next = ids.reduce((current, id) => removeLumenFilterNode(current, id), next)
  }

  return next
}

const cellKey = (rowId: string, columnKey: string): string => `${rowId}:${columnKey}`

const without = (record: Record<string, string>, keys: readonly string[]): Record<string, string> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)))

interface ConditionEditorProps {
  condition: LumenFilterCondition
  issue: LumenFilterIssueCode | undefined
  onChange: FilterUpdate
}

const ConditionEditor = ({ condition, issue, onChange }: ConditionEditorProps) => {
  const field = filterFields.find(candidate => candidate.key === condition.field)
  const operators = field ? getLumenFilterOperators(field) : []
  const errorId = useId()
  const dateHint = field?.type === 'date' ? 'YYYY-MM-DD' : ''
  const hint = listOperators.has(condition.operator) ? 'Separate values with commas' : dateHint

  return (
    <div className="lumen-records-workspace__condition" data-invalid={issue ? 'true' : undefined}>
      <Select
        aria-label="Field"
        options={filterFields.map(candidate => ({ label: candidate.label, value: candidate.key }))}
        placeholder="Unknown field"
        value={field ? condition.field : ''}
        onValueChange={value => {
          const next = filterFields.find(candidate => candidate.key === value)

          onChange(root =>
            updateLumenFilterNode(root, condition.id, {
              field: value,
              operator: (next ? getLumenFilterOperators(next)[0] : undefined) ?? 'equals',
              value: undefined
            })
          )
        }}
      />
      <Select
        aria-label="Comparison"
        options={operators.map(operator => ({ label: operatorLabels[operator], value: operator }))}
        value={condition.operator}
        onValueChange={value => {
          const operator = lumenFilterOperators.find(candidate => candidate === value)

          if (operator) onChange(root => updateLumenFilterNode(root, condition.id, { operator, value: undefined }))
        }}
      />
      {condition.operator === 'isEmpty' || condition.operator === 'isNotEmpty' ? null : (
        <Input
          // Uncontrolled, so typed text such as "a, " is never rewritten. It remounts on a new
          // field or comparison, and the whole editor remounts when a saved view is applied.
          key={JSON.stringify([condition.id, condition.field, condition.operator])}
          aria-label="Value"
          aria-invalid={issue ? true : undefined}
          aria-describedby={issue ? errorId : undefined}
          defaultValue={valueText(condition.value)}
          placeholder={hint}
          onChange={event => {
            const value = toFilterValue(event.currentTarget.value, condition.operator)

            onChange(root => updateLumenFilterNode(root, condition.id, { value }))
          }}
        />
      )}
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          onChange(root => removeLumenFilterNode(root, condition.id))
        }}
      >
        Remove
      </Button>
      {issue ? <FieldError id={errorId} message={`Ignored until fixed: ${filterIssueLabels[issue]}.`} /> : null}
    </div>
  )
}

interface GroupEditorProps {
  group: LumenFilterGroup
  isRoot: boolean
  issues: ReadonlyMap<string, LumenFilterIssueCode>
  onChange: FilterUpdate
}

const GroupEditor = ({ group, isRoot, issues, onChange }: GroupEditorProps) => {
  const issue = issues.get(group.id)
  const negateId = useId()

  return (
    <FieldGroup
      className="lumen-records-workspace__group"
      legend={isRoot ? 'Show customers that match' : 'Nested group'}
    >
      <Stack direction="horizontal" wrap gap="related">
        <Select
          aria-label="Combine conditions"
          options={[
            { label: 'All conditions', value: 'and' },
            { label: 'Any condition', value: 'or' }
          ]}
          value={group.combinator}
          onValueChange={value => {
            onChange(root => updateLumenFilterNode(root, group.id, { combinator: value === 'or' ? 'or' : 'and' }))
          }}
        />
        <Checkbox
          id={negateId}
          checked={group.negate === true}
          onChange={event => {
            const negate = event.currentTarget.checked

            onChange(root => updateLumenFilterNode(root, group.id, { negate }))
          }}
        />
        <Label htmlFor={negateId}>Exclude matches</Label>
        {isRoot ? null : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onChange(root => removeLumenFilterNode(root, group.id))
            }}
          >
            Remove group
          </Button>
        )}
      </Stack>
      {issue ? <FieldError message={`Ignored until fixed: ${filterIssueLabels[issue]}.`} /> : null}
      {group.children.map(child =>
        child.kind === 'group' ? (
          <GroupEditor key={child.id} group={child} isRoot={false} issues={issues} onChange={onChange} />
        ) : (
          <ConditionEditor key={child.id} condition={child} issue={issues.get(child.id)} onChange={onChange} />
        )
      )}
      <Stack direction="horizontal" wrap gap="related">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            onChange(root =>
              addLumenFilterNode(root, group.id, createLumenFilterCondition({ field: 'name' }, filterFields))
            )
          }}
        >
          Add condition
        </Button>
        {isRoot ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const condition = createLumenFilterCondition({ field: 'mrr' }, filterFields)

              onChange(root =>
                addLumenFilterNode(root, group.id, createLumenFilterGroup({ combinator: 'or', children: [condition] }))
              )
            }}
          >
            Add group
          </Button>
        ) : null}
      </Stack>
    </FieldGroup>
  )
}

/**
 * An editable customer workspace. Rows render once and the records Table stacks them into cards
 * with CSS alone, so resizing keeps typed drafts, validation messages and the focused cell.
 */
const subscribe = () => () => undefined
const clientSnapshot = () => true
const serverSnapshot = () => false

export const RecordsWorkspace = () => {
  const ready = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot)

  return ready ? <CustomerEditor /> : <p>Loading customer records…</p>
}

const initialView = () => {
  const search = new URLSearchParams(window.location.search)

  if (search.get(filterParam) === clearedFilterValue) {
    return { initialFilter: createLumenFilterGroup({ id: 'root' }), urlRecovered: false }
  }

  const parsed = readLumenFilterSearchParams(search, { param: filterParam })

  return { initialFilter: parsed ?? defaultFilter(), urlRecovered: search.has(filterParam) && !parsed }
}

const savedViews = () => {
  try {
    return loadLumenSavedFilters(window.localStorage, storageKey)
  } catch {
    return []
  }
}

const CustomerEditor = () => {
  const titleId = useId()
  const localeId = useId()
  const filterNameId = useId()
  const [locale, setLocale] = useState('en-US')
  const [grid, setGrid] = useState<GridState>(() => ({ rows: initialCustomers, history: createLumenGridHistory(50) }))
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [cellErrors, setCellErrors] = useState<Record<string, string>>({})
  const [pasteIssues, setPasteIssues] = useState<LumenGridCellIssue[]>([])
  const [notice, setNotice] = useState('')
  const [{ initialFilter, urlRecovered }] = useState(initialView)
  const [filter, setFilter] = useState(initialFilter)
  const [saved, setSaved] = useState<LumenSavedFilter[]>(savedViews)
  const [filterName, setFilterName] = useState('')
  // Bumped when a saved view replaces the filter, so value inputs reset even for the same node ids.
  const [filterRevision, setFilterRevision] = useState(0)

  const columns = useMemo(() => gridColumns(locale), [locale])
  const filterIssues = useMemo(() => validateLumenFilter(filter, filterFields), [filter])
  const issueById = useMemo(() => new Map(filterIssues.map(issue => [issue.id, issue.code])), [filterIssues])
  const visible = useMemo(() => grid.rows.filter(createLumenFilterPredicate(filter, filterFields)), [grid.rows, filter])
  const activeSaved = findLumenSavedFilter(saved, filter)

  const filterQuery = useMemo(() => createLumenFilterUrl('', filter, { param: filterParam }), [filter])
  const linkOmitted = !filterQuery && countLumenFilterConditions(filter) > 0

  useEffect(() => {
    const url = new URL(window.location.href)
    // A filter without conditions keeps the cleared marker so a reload does not restore the default;
    // an oversized filter still removes the parameter, so the link never points at an earlier filter.
    const value = linkOmitted ? null : (new URLSearchParams(filterQuery).get(filterParam) ?? clearedFilterValue)
    if (value === null) url.searchParams.delete(filterParam)
    else url.searchParams.set(filterParam, value)
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url.href)
  }, [filterQuery, linkOmitted])

  const persistSaved = (next: LumenSavedFilter[]) => {
    setSaved(next)

    try {
      storeLumenSavedFilters(window.localStorage, storageKey, next)
    } catch {
      setNotice('Saved filters are kept for this visit only.')
    }
  }

  const apply = (plan: LumenGridEditPlan, label: string) => {
    if (plan.changes.length === 0) return

    setGrid(current => ({
      rows: applyLumenGridChanges(current.rows, plan.changes),
      history: recordLumenGridTransaction(current.history, { changes: plan.changes, label })
    }))
  }

  const commitCell = (row: Customer, column: LumenGridColumn<Customer>, text: string) => {
    const key = cellKey(row.id, column.key)
    const plan = planLumenGridEdit({
      columns,
      rows: visible,
      address: { columnKey: column.key, rowIndex: visible.indexOf(row) },
      text
    })

    const [error] = plan.errors

    if (error) {
      setCellErrors(current => ({ ...current, [key]: issueMessage(error) }))

      return
    }

    apply(plan, `${headers[column.key]} for ${row.name}`)

    setDrafts(current => without(current, [key]))

    setCellErrors(current => without(current, [key]))
  }

  const pasteCells = (event: ClipboardEvent<HTMLInputElement>, row: Customer, column: LumenGridColumn<Customer>) => {
    const text = event.clipboardData.getData('text/plain')

    // Single values paste natively into the draft; blocks go through the grid plan.
    if (!/[\t\n\r]/u.test(text)) return

    event.preventDefault()

    const plan = planLumenGridPaste({
      columns,
      rows: visible,
      anchor: { columnKey: column.key, rowIndex: visible.indexOf(row) },
      data: text
    })

    setPasteIssues(plan.errors)

    // Atomic paste: one invalid cell rejects the whole block, so nothing is half-applied.
    if (plan.errors.length > 0) {
      setNotice(
        `Paste rejected. ${plan.errors.length} ${plan.errors.length === 1 ? 'cell needs' : 'cells need'} fixing. Nothing changed.`
      )

      return
    }

    apply(plan, 'Paste')

    const touched = plan.changes.map(change => cellKey(change.rowId, change.columnKey))

    setDrafts(current => without(current, touched))

    setCellErrors(current => without(current, touched))

    const skipped =
      plan.skipped.length > 0 || plan.truncated ? ` ${plan.skipped.length} cells fell outside the table.` : ''

    setNotice(`Pasted ${plan.changes.length} cells.${skipped}`)
  }

  const step = (direction: 'redo' | 'undo') => {
    const result = (direction === 'undo' ? undoLumenGridHistory : redoLumenGridHistory)(grid.history, grid.rows)

    if (!result.transaction) return

    setGrid({ rows: result.rows, history: result.history })

    const verb = direction === 'undo' ? 'Undid' : 'Redid'
    const kept = result.conflicts.length > 0 ? ` ${result.conflicts.length} cells edited since were kept.` : ''

    setNotice(`${verb} ${result.transaction.label ?? 'edit'}.${kept}`)
  }

  const handleShortcut = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase()

    if (!(event.metaKey || event.ctrlKey) || (key !== 'z' && key !== 'y')) return

    // A cell with an uncommitted draft keeps the browser's own text undo.
    if (event.target instanceof HTMLInputElement && drafts[event.target.dataset.cell ?? ''] !== undefined) return

    event.preventDefault()

    step(key === 'y' || event.shiftKey ? 'redo' : 'undo')
  }

  const display = (row: Customer, column: LumenGridColumn<Customer>): string => {
    const value = row[column.key]

    if (typeof value !== 'string') return ''

    if (column.type !== 'currency') return value

    try {
      return formatLumenCurrencyDraft(value, { currency, locale })
    } catch {
      return value
    }
  }

  const timeline = useMemo(() => {
    const ids = new Set(visible.map(row => row.id))
    const groups = new Map<string, Activity[]>()

    for (const activity of [...activities].sort((left, right) => right.date.localeCompare(left.date))) {
      if (!ids.has(activity.customerId)) continue

      const month = activity.date.slice(0, 7)

      groups.set(month, [...(groups.get(month) ?? []), activity])
    }

    return [...groups]
  }, [visible])

  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const dayFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const customerName = (id: string) => grid.rows.find(row => row.id === id)?.name ?? id

  return (
    <section className="lumen-records-workspace" aria-labelledby={titleId}>
      <Stack gap="group">
        <Stack direction="horizontal" wrap gap="related" className="lumen-records-workspace__bar">
          <h2 id={titleId}>Customer records</h2>
          <Badge variant="secondary">
            {visible.length} of {grid.rows.length}
          </Badge>
          <Label htmlFor={localeId}>Currency format</Label>
          <Select id={localeId} options={locales} value={locale} onValueChange={setLocale} />
          <Button
            variant="outline"
            disabled={grid.history.past.length === 0}
            onClick={() => {
              step('undo')
            }}
          >
            Undo
          </Button>
          <Button
            variant="outline"
            disabled={grid.history.future.length === 0}
            onClick={() => {
              step('redo')
            }}
          >
            Redo
          </Button>
        </Stack>

        {linkOmitted ? (
          <Alert variant="warning">
            <strong>This filter cannot be shared by link.</strong>
            <p>It still applies here. Shorten the values or remove conditions to include it in the address.</p>
          </Alert>
        ) : null}

        {urlRecovered && !linkOmitted ? (
          <Alert variant="warning">
            <strong>The filter link could not be read.</strong>
            <p>Showing the default view instead. The address now holds a working filter.</p>
          </Alert>
        ) : null}

        <Collapsible>
          <summary>Filter customers{filterIssues.length ? ' · Check conditions' : ''}</summary>
          <Stack gap="related">
            <GroupEditor
              key={filterRevision}
              group={filter}
              isRoot
              issues={issueById}
              onChange={update => {
                setFilter(update)
              }}
            />

            {filterIssues.length > 0 ? (
              <Alert variant="warning">
                <strong>
                  {filterIssues.length} filter {filterIssues.length === 1 ? 'part is' : 'parts are'} ignored.
                </strong>
                <p>The table uses the remaining conditions until these are fixed.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setFilter(repairFilter)
                  }}
                >
                  Remove invalid conditions
                </Button>
              </Alert>
            ) : null}

            <form
              className="lumen-records-workspace__save"
              onSubmit={event => {
                event.preventDefault()

                if (!filterName.trim()) return

                persistSaved(saveLumenFilter(saved, { name: filterName, filter }))

                setFilterName('')
              }}
            >
              <Label htmlFor={filterNameId}>Save this filter as</Label>
              <Input
                id={filterNameId}
                maxLength={120}
                value={filterName}
                onChange={event => {
                  setFilterName(event.currentTarget.value)
                }}
              />
              <Button type="submit" disabled={!filterName.trim()}>
                Save filter
              </Button>
            </form>
          </Stack>
        </Collapsible>

        {saved.length > 0 ? (
          <Stack direction="horizontal" wrap gap="related" aria-label="Saved filters" role="group">
            {saved.map(item => (
              <Stack key={item.id} direction="horizontal" gap="related">
                <Button
                  variant="outline"
                  size="sm"
                  aria-pressed={activeSaved?.id === item.id}
                  onClick={() => {
                    setFilter(item.filter)

                    setFilterRevision(revision => revision + 1)
                  }}
                >
                  {item.name}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete saved filter ${item.name}`}
                  onClick={() => {
                    persistSaved(saved.filter(entry => entry.id !== item.id))
                  }}
                >
                  Delete
                </Button>
              </Stack>
            ))}
          </Stack>
        ) : null}

        <p role="status" className="lumen-records-workspace__status">
          {notice}
        </p>

        {pasteIssues.length > 0 ? (
          <Alert variant="destructive">
            <strong>Fix these pasted values and paste again.</strong>
            <ul>
              {pasteIssues.slice(0, 6).map(issue => (
                <li key={`${issue.rowIndex}:${issue.columnKey ?? ''}`}>
                  Row {issue.rowIndex + 1}, {headers[issue.columnKey ?? ''] ?? 'cell'}: “{issue.text}”.{' '}
                  {issueMessage(issue)}
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        <Table layout="records" aria-label="Customer records" onKeyDown={handleShortcut}>
          <table>
            <TableHeader>
              <TableRow>
                {columns.map(column => (
                  <TableCell
                    key={column.key}
                    header
                    record={column.key === 'name' ? 'title' : undefined}
                    numeric={column.type === 'currency'}
                  >
                    {headers[column.key]}
                  </TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(row => (
                <TableRow key={row.id}>
                  {columns.map(column => {
                    const key = cellKey(row.id, column.key)
                    const error = cellErrors[key]
                    const label = `${headers[column.key]}, ${row.name}`

                    return (
                      <TableCell
                        key={column.key}
                        record={column.key === 'name' ? 'title' : undefined}
                        numeric={column.type === 'currency'}
                      >
                        {column.type === 'boolean' ? (
                          <Checkbox
                            aria-label={label}
                            checked={row.active}
                            onChange={event => {
                              commitCell(row, column, String(event.currentTarget.checked))
                            }}
                          />
                        ) : (
                          <Input
                            aria-label={label}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `${titleId}-${key}` : undefined}
                            data-cell={key}
                            inputMode={column.type === 'currency' ? 'decimal' : undefined}
                            placeholder={column.type === 'date' ? 'YYYY-MM-DD' : undefined}
                            value={drafts[key] ?? display(row, column)}
                            onBlur={() => {
                              const draft = drafts[key]

                              if (draft !== undefined) commitCell(row, column, draft)
                            }}
                            onChange={event => {
                              const text = event.currentTarget.value

                              setDrafts(current => ({ ...current, [key]: text }))
                            }}
                            onKeyDown={event => {
                              const draft = drafts[key]

                              if (event.key === 'Enter' && draft !== undefined) commitCell(row, column, draft)

                              if (event.key === 'Escape') {
                                setDrafts(current => without(current, [key]))

                                setCellErrors(current => without(current, [key]))
                              }
                            }}
                            onPaste={event => {
                              pasteCells(event, row, column)
                            }}
                          />
                        )}
                        {error ? <FieldError id={`${titleId}-${key}`} message={error} /> : null}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </table>
        </Table>

        <h3>Activity</h3>
        {timeline.length === 0 ? (
          <p>No activity for the customers in this view.</p>
        ) : (
          <Accordion>
            {timeline.map(([month, items], index) => (
              <details key={month} open={index === 0}>
                <summary>
                  {monthFormat.format(new Date(`${month}-01T00:00:00Z`))}{' '}
                  <Badge variant="outline">{items.length}</Badge>
                </summary>
                <Timeline>
                  {items.map(activity => (
                    <TimelineItem key={activity.id}>
                      <time dateTime={activity.date}>{dayFormat.format(new Date(`${activity.date}T00:00:00Z`))}</time>{' '}
                      <strong>{customerName(activity.customerId)}</strong>
                      <p>{activity.summary}</p>
                    </TimelineItem>
                  ))}
                </Timeline>
              </details>
            ))}
          </Accordion>
        )}
      </Stack>
    </section>
  )
}
