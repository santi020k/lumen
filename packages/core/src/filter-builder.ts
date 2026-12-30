import { compareLumenAmountValues, getLumenAmountValue } from './amount-field.js'
import { createDataViewStorageKey, type LumenKeyValueReader, type LumenKeyValueWriter } from './data.js'

/**
 * A nested filter model for data tables: groups combine conditions with AND or OR, can be negated and
 * nest to a bounded depth. Values are strings so decimals and dates survive URLs and storage exactly.
 */
export type LumenFilterFieldType = 'boolean' | 'date' | 'decimal' | 'enum' | 'text'

export type LumenFilterOperator =
  | 'between'
  | 'contains'
  | 'endsWith'
  | 'equals'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'in'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'notContains'
  | 'notEquals'
  | 'notIn'
  | 'startsWith'

export type LumenFilterCombinator = 'and' | 'or'

export interface LumenFilterFieldOption {
  label: string
  value: string
}

export interface LumenFilterField {
  key: string
  label: string
  type: LumenFilterFieldType
  /** Restricts the operators offered and accepted for this field. */
  operators?: readonly LumenFilterOperator[]
  /** Allowed values for `enum` fields. */
  options?: readonly LumenFilterFieldOption[]
}

export interface LumenFilterCondition {
  kind: 'condition'
  id: string
  field: string
  operator: LumenFilterOperator
  /** A string for single-value operators, a pair for `between`, a list for `in` and `notIn`. */
  value?: string | readonly string[]
}

export interface LumenFilterGroup {
  kind: 'group'
  id: string
  combinator: LumenFilterCombinator
  negate?: boolean
  children: readonly LumenFilterNode[]
}

export type LumenFilterNode = LumenFilterCondition | LumenFilterGroup

export type LumenFilterIssueCode =
  'emptyGroup' | 'invalidValue' | 'missingValue' | 'tooDeep' | 'tooManyNodes' | 'unknownField' | 'unsupportedOperator'

export interface LumenFilterIssue {
  code: LumenFilterIssueCode
  id: string
}

export interface LumenFilterLimits {
  /** Maximum group nesting, counting the root as depth 1. Defaults to 4. */
  maxDepth?: number
  /** Maximum groups plus conditions. Defaults to 200. */
  maxNodes?: number
}

export type LumenFilterRecord = Readonly<Record<string, unknown>>

export const lumenFilterOperators: readonly LumenFilterOperator[] = [
  'equals',
  'notEquals',
  'contains',
  'notContains',
  'startsWith',
  'endsWith',
  'greaterThan',
  'greaterThanOrEqual',
  'lessThan',
  'lessThanOrEqual',
  'between',
  'in',
  'notIn',
  'isEmpty',
  'isNotEmpty'
]

const presenceOperators: readonly LumenFilterOperator[] = ['isEmpty', 'isNotEmpty']
const orderedOperators: readonly LumenFilterOperator[] = [
  'equals',
  'notEquals',
  'greaterThan',
  'greaterThanOrEqual',
  'lessThan',
  'lessThanOrEqual',
  'between',
  ...presenceOperators
]

export const lumenFilterTypeOperators: Readonly<Record<LumenFilterFieldType, readonly LumenFilterOperator[]>> = {
  boolean: ['equals', ...presenceOperators],
  date: orderedOperators,
  decimal: orderedOperators,
  enum: ['equals', 'notEquals', 'in', 'notIn', ...presenceOperators],
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', ...presenceOperators]
}

const defaultLimits = { maxDepth: 4, maxNodes: 200 } as const
const serializedLimit = 8192
const valueLimit = 1024
const listLimit = 100

let filterIdCounter = 0

const nextFilterId = (): string => {
  filterIdCounter += 1

  return `lumen-filter-${filterIdCounter}`
}

/** Operators accepted for a field: its own list intersected with the operators its type supports. */
export const getLumenFilterOperators = (field: LumenFilterField): readonly LumenFilterOperator[] => {
  const supported = lumenFilterTypeOperators[field.type]

  return field.operators ? supported.filter(operator => field.operators?.includes(operator)) : supported
}

export const createLumenFilterGroup = (input: Partial<Omit<LumenFilterGroup, 'kind'>> = {}): LumenFilterGroup => ({
  kind: 'group',
  id: input.id ?? nextFilterId(),
  combinator: input.combinator === 'or' ? 'or' : 'and',
  ...(input.negate ? { negate: true } : {}),
  children: input.children ?? []
})

export const createLumenFilterCondition = (
  input: Pick<LumenFilterCondition, 'field'> & Partial<Omit<LumenFilterCondition, 'field' | 'kind'>>,
  fields: readonly LumenFilterField[] = []
): LumenFilterCondition => {
  const field = fields.find(candidate => candidate.key === input.field)
  const operator = input.operator ?? (field ? getLumenFilterOperators(field)[0] : undefined) ?? 'equals'

  return {
    kind: 'condition',
    id: input.id ?? nextFilterId(),
    field: input.field,
    operator,
    ...(input.value === undefined ? {} : { value: input.value })
  }
}

export const findLumenFilterNode = (root: LumenFilterGroup, id: string): LumenFilterNode | undefined => {
  const stack: LumenFilterNode[] = [root]

  while (stack.length) {
    const node = stack.pop()

    if (!node) break

    if (node.id === id) return node

    if (node.kind === 'group') stack.push(...node.children)
  }

  return undefined
}

const mapGroups = (
  group: LumenFilterGroup,
  transform: (group: LumenFilterGroup) => LumenFilterGroup
): LumenFilterGroup => {
  let changed = false

  const children = group.children.map(child => {
    if (child.kind !== 'group') return child

    const next = mapGroups(child, transform)

    if (next !== child) changed = true

    return next
  })

  return transform(changed ? { ...group, children } : group)
}

const clampIndex = (index: number | undefined, length: number): number =>
  index === undefined || !Number.isInteger(index) ? length : Math.min(Math.max(index, 0), length)

/** Inserts a node into the group with `parentId`. Returns the original root when the parent is missing. */
export const addLumenFilterNode = (
  root: LumenFilterGroup,
  parentId: string,
  node: LumenFilterNode,
  index?: number
): LumenFilterGroup =>
  mapGroups(root, group => {
    if (group.id !== parentId) return group

    const children = [...group.children]

    children.splice(clampIndex(index, children.length), 0, node)

    return { ...group, children }
  })

/** Condition fields apply to conditions and group fields to groups; other fields are ignored. */
export interface LumenFilterNodePatch {
  combinator?: LumenFilterCombinator
  field?: string
  negate?: boolean
  operator?: LumenFilterOperator
  /** Present with `undefined` to clear the value. */
  value?: string | readonly string[] | undefined
}

const patchGroup = (group: LumenFilterGroup, patch: LumenFilterNodePatch): LumenFilterGroup => {
  const next: LumenFilterGroup = {
    kind: 'group',
    id: group.id,
    combinator: patch.combinator ?? group.combinator,
    children: group.children
  }

  return (patch.negate ?? group.negate) ? { ...next, negate: true } : next
}

const patchCondition = (condition: LumenFilterCondition, patch: LumenFilterNodePatch): LumenFilterCondition => {
  const value = Object.hasOwn(patch, 'value') ? patch.value : condition.value

  const next: LumenFilterCondition = {
    kind: 'condition',
    id: condition.id,
    field: patch.field ?? condition.field,
    operator: patch.operator ?? condition.operator
  }

  return value === undefined ? next : { ...next, value }
}

/** Updates a condition's field, operator or value, or a group's combinator or negation. */
export const updateLumenFilterNode = (
  root: LumenFilterGroup,
  id: string,
  patch: LumenFilterNodePatch
): LumenFilterGroup => {
  if (root.id === id) return patchGroup(root, patch)

  return mapGroups(root, group => {
    const index = group.children.findIndex(child => child.id === id)
    const child = group.children[index]

    if (!child) return group

    const children = [...group.children]

    children[index] = child.kind === 'group' ? patchGroup(child, patch) : patchCondition(child, patch)

    return { ...group, children }
  })
}

/** Removes a node and its descendants. The root group itself cannot be removed. */
export const removeLumenFilterNode = (root: LumenFilterGroup, id: string): LumenFilterGroup =>
  mapGroups(root, group =>
    group.children.some(child => child.id === id)
      ? { ...group, children: group.children.filter(child => child.id !== id) }
      : group
  )

/**
 * Moves a node into another group. Moving the root or moving a group into itself or one of its
 * descendants returns the original root.
 */
export const moveLumenFilterNode = (
  root: LumenFilterGroup,
  id: string,
  targetParentId: string,
  index?: number
): LumenFilterGroup => {
  const node = findLumenFilterNode(root, id)

  if (!node || node === root) return root

  if (node.kind === 'group' && findLumenFilterNode(node, targetParentId)) return root

  const target = findLumenFilterNode(root, targetParentId)

  if (target?.kind !== 'group') return root

  return addLumenFilterNode(removeLumenFilterNode(root, id), targetParentId, node, index)
}

const isDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false

  const date = new Date(`${value}T00:00:00Z`)

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

const isValidScalar = (value: string, field: LumenFilterField): boolean => {
  if (value.length > valueLimit) return false

  switch (field.type) {
    case 'boolean':
      return value === 'true' || value === 'false'
    case 'date':
      return isDate(value)
    case 'decimal':
      return getLumenAmountValue(value) !== undefined
    case 'enum':
      return !field.options || field.options.some(option => option.value === value)
    default:
      return true
  }
}

/** Exact order for decimals; ISO dates and other strings order lexically. NaN for incomparable decimals. */
const compareScalars = (left: string, right: string, field: LumenFilterField): number => {
  if (field.type === 'decimal') return compareLumenAmountValues(left, right) ?? Number.NaN

  if (left === right) return 0

  return left < right ? -1 : 1
}

const isValueList = (value: LumenFilterCondition['value']): value is readonly string[] => typeof value === 'object'

const valueIssue = (condition: LumenFilterCondition, field: LumenFilterField): LumenFilterIssueCode | undefined => {
  const { operator, value } = condition

  if (presenceOperators.includes(operator)) return undefined

  if (operator === 'between') {
    if (!isValueList(value) || value.length !== 2 || value.some(item => item === '')) return 'missingValue'

    const [low = '', high = ''] = value

    if (!isValidScalar(low, field) || !isValidScalar(high, field)) return 'invalidValue'

    return compareScalars(low, high, field) > 0 ? 'invalidValue' : undefined
  }

  if (operator === 'in' || operator === 'notIn') {
    if (!isValueList(value) || value.length === 0) return 'missingValue'

    return value.length > listLimit || value.some(item => !isValidScalar(item, field)) ? 'invalidValue' : undefined
  }

  if (typeof value !== 'string' || value === '') return 'missingValue'

  return isValidScalar(value, field) ? undefined : 'invalidValue'
}

/**
 * Lists every problem in a filter tree. Conditions with issues are ignored by `matchLumenFilter`,
 * so a half-edited filter never empties the table.
 */
export const validateLumenFilter = (
  root: LumenFilterGroup,
  fields: readonly LumenFilterField[],
  limits: LumenFilterLimits = {}
): LumenFilterIssue[] => {
  const maxDepth = limits.maxDepth ?? defaultLimits.maxDepth
  const maxNodes = limits.maxNodes ?? defaultLimits.maxNodes
  const issues: LumenFilterIssue[] = []
  const stack: { depth: number; node: LumenFilterNode }[] = [{ depth: 1, node: root }]
  let count = 0

  while (stack.length) {
    const entry = stack.pop()

    if (!entry) break

    const { depth, node } = entry

    count += 1

    if (count > maxNodes) {
      issues.push({ code: 'tooManyNodes', id: root.id })

      break
    }

    if (node.kind === 'group') {
      if (depth > maxDepth) issues.push({ code: 'tooDeep', id: node.id })
      else if (node.children.length === 0 && node !== root) issues.push({ code: 'emptyGroup', id: node.id })

      if (depth <= maxDepth) {
        for (let index = node.children.length - 1; index >= 0; index -= 1) {
          const child = node.children[index]

          if (child) stack.push({ depth: depth + 1, node: child })
        }
      }

      continue
    }

    const field = fields.find(candidate => candidate.key === node.field)

    if (!field) {
      issues.push({ code: 'unknownField', id: node.id })

      continue
    }

    if (!getLumenFilterOperators(field).includes(node.operator)) {
      issues.push({ code: 'unsupportedOperator', id: node.id })

      continue
    }

    const code = valueIssue(node, field)

    if (code) issues.push({ code, id: node.id })
  }

  return issues
}

const recordText = (value: unknown): string => {
  if (value === null || value === undefined) return ''

  if (typeof value === 'string') return value

  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') return String(value)

  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10)

  return ''
}

const fold = (value: string): string => value.normalize('NFKC').toLowerCase()

const textMatches = (operator: LumenFilterOperator, actual: string, expected: string): boolean => {
  const a = fold(actual)
  const e = fold(expected)

  switch (operator) {
    case 'contains':
      return a.includes(e)
    case 'notContains':
      return !a.includes(e)
    case 'startsWith':
      return a.startsWith(e)
    case 'endsWith':
      return a.endsWith(e)
    case 'notEquals':
      return a !== e
    default:
      return a === e
  }
}

const orderedMatches = (
  operator: LumenFilterOperator,
  actual: string,
  value: LumenFilterCondition['value'],
  field: LumenFilterField
): boolean => {
  if (!isValidScalar(actual, field)) return operator === 'notEquals'

  if (operator === 'between' && isValueList(value)) {
    const [low = '', high = ''] = value

    return compareScalars(actual, low, field) >= 0 && compareScalars(actual, high, field) <= 0
  }

  if (typeof value !== 'string') return false

  const order = compareScalars(actual, value, field)

  switch (operator) {
    case 'notEquals':
      return order !== 0
    case 'greaterThan':
      return order > 0
    case 'greaterThanOrEqual':
      return order >= 0
    case 'lessThan':
      return order < 0
    case 'lessThanOrEqual':
      return order <= 0
    default:
      return order === 0
  }
}

const conditionMatches = (record: LumenFilterRecord, condition: LumenFilterCondition, field: LumenFilterField) => {
  const actual = recordText(Object.hasOwn(record, field.key) ? record[field.key] : undefined)
  const { operator, value } = condition

  if (operator === 'isEmpty') return actual.trim() === ''

  if (operator === 'isNotEmpty') return actual.trim() !== ''

  if (operator === 'in' || operator === 'notIn') {
    const included = isValueList(value) && value.includes(actual)

    return operator === 'in' ? included : !included
  }

  if (field.type === 'decimal' || field.type === 'date') return orderedMatches(operator, actual, value, field)

  if (typeof value !== 'string') return true

  if (field.type === 'text') return textMatches(operator, actual, value)

  return operator === 'notEquals' ? actual !== value : actual === value
}

const groupMatches = (
  record: LumenFilterRecord,
  group: LumenFilterGroup,
  fields: ReadonlyMap<string, LumenFilterField>,
  invalid: ReadonlySet<string>
): boolean | undefined => {
  const results: boolean[] = []

  for (const child of group.children) {
    if (invalid.has(child.id)) continue

    if (child.kind === 'group') {
      const result = groupMatches(record, child, fields, invalid)
      if (result !== undefined) results.push(result)

      continue
    }

    const field = fields.get(child.field)

    if (field) results.push(conditionMatches(record, child, field))
  }

  // An unfinished group contributes nothing, even under OR or negation.
  if (!results.length) return undefined

  const matched = group.combinator === 'or' ? results.includes(true) : !results.includes(false)

  return group.negate ? !matched : matched
}

/** Builds a reusable predicate. Invalid conditions and empty groups are skipped rather than failing. */
export const createLumenFilterPredicate = (
  root: LumenFilterGroup,
  fields: readonly LumenFilterField[],
  limits: LumenFilterLimits = {}
): ((record: LumenFilterRecord) => boolean) => {
  const issues = validateLumenFilter(root, fields, limits)

  if (issues.some(issue => issue.code === 'tooManyNodes')) return () => true

  const invalid = new Set(issues.map(issue => issue.id))
  const byKey = new Map(fields.map(field => [field.key, field]))

  return record => groupMatches(record, root, byKey, invalid) ?? true
}

export const matchLumenFilter = (
  record: LumenFilterRecord,
  root: LumenFilterGroup,
  fields: readonly LumenFilterField[]
): boolean => createLumenFilterPredicate(root, fields)(record)

export const filterLumenRecords = <T extends LumenFilterRecord>(
  records: readonly T[],
  root: LumenFilterGroup,
  fields: readonly LumenFilterField[]
): T[] => records.filter(createLumenFilterPredicate(root, fields))

export const countLumenFilterConditions = (root: LumenFilterGroup): number => {
  let count = 0
  const stack: LumenFilterNode[] = [...root.children]

  while (stack.length) {
    const node = stack.pop()

    if (node?.kind === 'group') stack.push(...node.children)
    else if (node) count += 1
  }

  return count
}

interface SerializedCondition {
  f: string
  o: LumenFilterOperator
  v?: string | string[]
}

interface SerializedGroup {
  c: SerializedNode[]
  g: LumenFilterCombinator
  n?: 1
}

type SerializedNode = SerializedCondition | SerializedGroup

const serializeNode = (node: LumenFilterNode): SerializedNode => {
  if (node.kind === 'group') {
    return { g: node.combinator, ...(node.negate ? { n: 1 as const } : {}), c: node.children.map(serializeNode) }
  }

  let value: string | string[] | undefined

  if (typeof node.value === 'string') value = node.value
  else if (node.value) value = [...node.value]

  return { f: node.field, o: node.operator, ...(value === undefined ? {} : { v: value }) }
}

/** Compact, id-free JSON. Equal filters serialize identically, so the output also works as a cache key. */
export const serializeLumenFilter = (root: LumenFilterGroup): string => JSON.stringify(serializeNode(root))

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isOperator = (value: unknown): value is LumenFilterOperator =>
  typeof value === 'string' && lumenFilterOperators.some(operator => operator === value)

const readValue = (value: unknown): LumenFilterCondition['value'] | null => {
  if (value === undefined) return undefined

  if (typeof value === 'string') return value.length <= valueLimit ? value : null

  if (Array.isArray(value) && value.length <= listLimit) {
    const items = value.filter((item): item is string => typeof item === 'string' && item.length <= valueLimit)

    return items.length === value.length ? items : null
  }

  return null
}

interface ParseBudget {
  maxDepth: number
  nodes: number
}

const readNode = (value: unknown, depth: number, budget: ParseBudget): LumenFilterNode | null => {
  budget.nodes -= 1

  if (budget.nodes < 0 || !isObject(value)) return null

  if (Object.hasOwn(value, 'g')) {
    const { c: children, g: combinator } = value

    if ((combinator !== 'and' && combinator !== 'or') || !Array.isArray(children) || depth > budget.maxDepth)
      return null

    const nodes: LumenFilterNode[] = []

    for (const child of children) {
      const node = readNode(child, depth + 1, budget)

      if (!node) return null

      nodes.push(node)
    }

    return createLumenFilterGroup({ combinator, negate: value.n === 1, children: nodes })
  }

  const { f: field, o: operator } = value
  const nodeValue = readValue(value.v)

  if (typeof field !== 'string' || field === '' || field.length > 128 || !isOperator(operator) || nodeValue === null)
    return null

  return createLumenFilterCondition({ field, operator, ...(nodeValue === undefined ? {} : { value: nodeValue }) })
}

/**
 * Parses `serializeLumenFilter` output from a URL. Returns `undefined` for malformed,
 * oversized or too deeply nested input. Parsed nodes get fresh ids; validate against your fields
 * before trusting field names.
 */
export const parseLumenFilter = (text: string, limits: LumenFilterLimits = {}): LumenFilterGroup | undefined =>
  parseFilterText(text, limits, serializedLimit)

const parseFilterText = (text: string, limits: LumenFilterLimits, maxLength: number): LumenFilterGroup | undefined => {
  if (text === '' || text.length > maxLength) return undefined

  let value: unknown

  try {
    value = JSON.parse(text)
  } catch {
    return undefined
  }

  const node = readNode(value, 1, {
    maxDepth: limits.maxDepth ?? defaultLimits.maxDepth,
    nodes: limits.maxNodes ?? defaultLimits.maxNodes
  })

  return node?.kind === 'group' ? node : undefined
}

export const isLumenFilterEqual = (left: LumenFilterGroup, right: LumenFilterGroup): boolean =>
  serializeLumenFilter(left) === serializeLumenFilter(right)

export interface LumenFilterUrlOptions extends LumenFilterLimits {
  /** Search parameter that holds the filter. Defaults to `filters`. */
  param?: string
}

const filterParam = (options: LumenFilterUrlOptions): string => options.param ?? 'filters'

/** Reads the filter from search parameters. Missing or malformed values return `undefined`. */
export const readLumenFilterSearchParams = (
  params: URLSearchParams | string,
  options: LumenFilterUrlOptions = {}
): LumenFilterGroup | undefined => {
  const search = typeof params === 'string' ? new URLSearchParams(params) : params
  const value = search.get(filterParam(options))

  return value ? parseLumenFilter(value, options) : undefined
}

/**
 * The serialized filter when `parseLumenFilter` reads it back unchanged with the same limits, so the
 * writer never produces a link the reader rejects: text over the URL length bound, values over the
 * value bound, or trees too deep or too large.
 */
const readableFilterText = (root: LumenFilterGroup, limits: LumenFilterLimits): string | undefined => {
  const text = serializeLumenFilter(root)
  const parsed = parseLumenFilter(text, limits)

  return parsed && serializeLumenFilter(parsed) === text ? text : undefined
}

/**
 * Returns new search parameters with the filter written, or removed when it has no conditions or
 * exceeds the limits `readLumenFilterSearchParams` accepts with the same options. Removing an oversized
 * filter keeps the URL from pointing at an earlier filter or at text that cannot be restored.
 */
export const writeLumenFilterSearchParams = (
  params: URLSearchParams | string,
  root: LumenFilterGroup | undefined,
  options: LumenFilterUrlOptions = {}
): URLSearchParams => {
  const next = new URLSearchParams(params)
  const name = filterParam(options)
  const text = root && countLumenFilterConditions(root) > 0 ? readableFilterText(root, options) : undefined

  if (text === undefined) next.delete(name)
  else next.set(name, text)

  return next
}

/**
 * Writes the filter into an absolute or relative URL, preserving other parameters and the fragment.
 * Use the result with `history.replaceState` for shareable filter links. A filter the reader would
 * reject, such as one over the URL length bound, is left out, as `writeLumenFilterSearchParams` does.
 */
export const createLumenFilterUrl = (
  href: string,
  root: LumenFilterGroup | undefined,
  options: LumenFilterUrlOptions = {}
): string => {
  const hashIndex = href.indexOf('#')
  const beforeHash = hashIndex < 0 ? href : href.slice(0, hashIndex)
  const hash = hashIndex < 0 ? '' : href.slice(hashIndex)
  const queryIndex = beforeHash.indexOf('?')
  const path = queryIndex < 0 ? beforeHash : beforeHash.slice(0, queryIndex)
  const query = queryIndex < 0 ? '' : beforeHash.slice(queryIndex + 1)
  const search = writeLumenFilterSearchParams(query, root, options).toString()

  return `${path}${search ? `?${search}` : ''}${hash}`
}

export interface LumenSavedFilter {
  id: string
  name: string
  filter: LumenFilterGroup
  /** ISO timestamp of the last save. */
  updatedAt: string
}

export interface LumenSaveFilterInput {
  /** Existing id to overwrite; otherwise a saved filter with the same trimmed name is replaced. */
  id?: string
  name: string
  filter: LumenFilterGroup
}

const savedFilterLimit = 100
const savedIdLimit = 128
// Bound the whole collection as before, without imposing the URL length limit on individual entries.
const storedFilterLimit = serializedLimit * savedFilterLimit
const nameLimit = 120

/**
 * A generated id no saved filter uses yet. The id counter restarts with each page load, so ids
 * persisted by an earlier visit could otherwise be handed out again. Ends after at most one more
 * attempt than there are saved filters.
 */
const unusedSavedId = (saved: readonly LumenSavedFilter[]): string => {
  const used = new Set(saved.map(item => item.id))
  let id = nextFilterId()

  while (used.has(id)) id = nextFilterId()

  return id
}

/**
 * Adds or replaces a saved filter, keeping the newest first. A new filter gets an id that no saved
 * filter uses. Blank names throw RangeError.
 */
export const saveLumenFilter = (
  saved: readonly LumenSavedFilter[],
  input: LumenSaveFilterInput,
  now: Date = new Date()
): LumenSavedFilter[] => {
  const name = input.name.trim().slice(0, nameLimit)

  if (!name) throw new RangeError('Saved filter name must not be blank.')

  const existing = saved.find(item => (input.id === undefined ? fold(item.name) === fold(name) : item.id === input.id))

  const entry: LumenSavedFilter = {
    id: existing?.id ?? input.id ?? unusedSavedId(saved),
    name,
    filter: input.filter,
    updatedAt: now.toISOString()
  }

  return [entry, ...saved.filter(item => item !== existing)].slice(0, savedFilterLimit)
}

export const removeLumenSavedFilter = (saved: readonly LumenSavedFilter[], id: string): LumenSavedFilter[] =>
  saved.filter(item => item.id !== id)

/** Finds the saved filter equal to the active one, for highlighting the current view. */
export const findLumenSavedFilter = (
  saved: readonly LumenSavedFilter[],
  root: LumenFilterGroup
): LumenSavedFilter | undefined => {
  const key = serializeLumenFilter(root)

  return saved.find(item => serializeLumenFilter(item.filter) === key)
}

export const serializeLumenSavedFilters = (saved: readonly LumenSavedFilter[]): string =>
  JSON.stringify(
    saved.map(item => ({
      id: item.id,
      name: item.name,
      updatedAt: item.updatedAt,
      filter: serializeLumenFilter(item.filter)
    }))
  )

/** Parses stored saved filters, dropping malformed entries instead of failing the whole list. */
export const parseLumenSavedFilters = (text: string, limits: LumenFilterLimits = {}): LumenSavedFilter[] => {
  if (text.length > storedFilterLimit) return []

  let value: unknown

  try {
    value = JSON.parse(text)
  } catch {
    return []
  }

  if (!Array.isArray(value)) return []

  const saved: LumenSavedFilter[] = []

  for (const item of value.slice(0, savedFilterLimit)) {
    if (!isObject(item)) continue

    const { filter, id, name, updatedAt } = item
    const parsed = typeof filter === 'string' ? parseFilterText(filter, limits, storedFilterLimit) : undefined

    if (typeof id !== 'string' || typeof name !== 'string' || !name.trim() || !parsed) continue

    saved.push({
      id: id.slice(0, savedIdLimit),
      name: name.trim().slice(0, nameLimit),
      filter: parsed,
      updatedAt: typeof updatedAt === 'string' ? updatedAt.slice(0, 64) : ''
    })
  }

  return saved
}

/** Storage key for a table's saved filters, alongside its data-view state key. */
export const createLumenSavedFiltersStorageKey = (name: string): string => `${createDataViewStorageKey(name)}:filters`

export const loadLumenSavedFilters = (
  storage: LumenKeyValueReader,
  key: string,
  limits: LumenFilterLimits = {}
): LumenSavedFilter[] => {
  const value = storage.getItem(key)

  return value ? parseLumenSavedFilters(value, limits) : []
}

/**
 * Writes saved filters to storage. The text is read back first with the same limits the loader uses,
 * and nothing is written when any entry would be dropped or changed: a list over 100 entries or the
 * storage bound, a filter too large, deep or wide, or an id over 128 characters throws a RangeError.
 */
export const storeLumenSavedFilters = (
  storage: LumenKeyValueWriter,
  key: string,
  saved: readonly LumenSavedFilter[],
  limits: LumenFilterLimits = {}
): void => {
  const text = serializeLumenSavedFilters(saved)
  const restored = parseLumenSavedFilters(text, limits)

  if (serializeLumenSavedFilters(restored) !== text) {
    throw new RangeError('Saved filters exceed the storage limits or contain invalid entries.')
  }

  storage.setItem(key, text)
}
