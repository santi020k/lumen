import { describe, expect, test as it } from 'vitest'

import {
  addLumenFilterNode,
  countLumenFilterConditions,
  createLumenFilterCondition,
  createLumenFilterGroup,
  createLumenFilterUrl,
  createLumenSavedFiltersStorageKey,
  filterLumenRecords,
  findLumenFilterNode,
  findLumenSavedFilter,
  getLumenFilterOperators,
  isLumenFilterEqual,
  type LumenFilterField,
  type LumenFilterGroup,
  loadLumenSavedFilters,
  matchLumenFilter,
  moveLumenFilterNode,
  parseLumenFilter,
  parseLumenSavedFilters,
  readLumenFilterSearchParams,
  removeLumenFilterNode,
  removeLumenSavedFilter,
  saveLumenFilter,
  serializeLumenFilter,
  storeLumenSavedFilters,
  updateLumenFilterNode,
  validateLumenFilter,
  writeLumenFilterSearchParams
} from './filter-builder.js'

const fields: LumenFilterField[] = [
  { key: 'customer', label: 'Customer', type: 'text' },
  { key: 'total', label: 'Total', type: 'decimal' },
  { key: 'placed', label: 'Placed', type: 'date' },
  { key: 'paid', label: 'Paid', type: 'boolean' },
  {
    key: 'status',
    label: 'Status',
    type: 'enum',
    options: [
      { label: 'Open', value: 'open' },
      { label: 'Closed', value: 'closed' }
    ]
  }
]

const orders = [
  { id: 'a', customer: 'Ada Lovelace', total: '9007199254740993.01', placed: '2026-12-01', paid: true, status: 'open' },
  { id: 'b', customer: 'Grace Hopper', total: '9007199254740993', placed: '2026-11-15', paid: false, status: 'closed' },
  { id: 'c', customer: 'Alan Turing', total: '12.50', placed: '2026-12-20', paid: true, status: 'closed' }
]

const condition = (
  field: string,
  operator: Parameters<typeof createLumenFilterCondition>[0]['operator'],
  value?: string | string[]
) => createLumenFilterCondition({ field, ...(operator ? { operator } : {}), ...(value === undefined ? {} : { value }) })

const ids = (root: LumenFilterGroup) => filterLumenRecords(orders, root, fields).map(order => order.id)

describe('filter tree editing', () => {
  it('adds, updates, moves and removes nodes immutably', () => {
    const root = createLumenFilterGroup({ id: 'root' })
    const nested = createLumenFilterGroup({ id: 'nested', combinator: 'or' })
    const first = createLumenFilterCondition({ id: 'first', field: 'customer' }, fields)
    let next = addLumenFilterNode(addLumenFilterNode(root, 'root', nested), 'root', first, 0)

    expect(root.children).toHaveLength(0)
    expect(next.children.map(child => child.id)).toEqual(['first', 'nested'])
    expect(first.operator).toBe('contains')

    next = updateLumenFilterNode(next, 'first', { operator: 'equals', value: 'Ada' })

    expect(findLumenFilterNode(next, 'first')).toMatchObject({ operator: 'equals', value: 'Ada' })

    next = updateLumenFilterNode(next, 'first', { value: undefined })

    expect(findLumenFilterNode(next, 'first')).not.toHaveProperty('value')

    next = updateLumenFilterNode(next, 'nested', { negate: true })

    expect(findLumenFilterNode(next, 'nested')).toMatchObject({ negate: true, combinator: 'or' })

    next = moveLumenFilterNode(next, 'first', 'nested')

    expect(next.children.map(child => child.id)).toEqual(['nested'])
    expect(countLumenFilterConditions(next)).toBe(1)

    expect(moveLumenFilterNode(next, 'nested', 'nested')).toBe(next)
    expect(moveLumenFilterNode(next, 'root', 'nested')).toBe(next)
    expect(removeLumenFilterNode(next, 'root')).toEqual(next)
    expect(countLumenFilterConditions(removeLumenFilterNode(next, 'nested'))).toBe(0)
  })

  it('offers operators by field type and field restrictions', () => {
    expect(getLumenFilterOperators({ key: 'paid', label: 'Paid', type: 'boolean' })).toEqual([
      'equals',
      'isEmpty',
      'isNotEmpty'
    ])
    expect(
      getLumenFilterOperators({ key: 'total', label: 'Total', type: 'decimal', operators: ['between', 'contains'] })
    ).toEqual(['between'])
  })
})

describe('filter validation', () => {
  it('reports each invalid node', () => {
    const root = createLumenFilterGroup({
      children: [
        createLumenFilterCondition({ id: 'unknown', field: 'missing' }),
        createLumenFilterCondition({ id: 'operator', field: 'paid', operator: 'contains', value: 'x' }),
        createLumenFilterCondition({ id: 'empty', field: 'customer', operator: 'contains' }),
        createLumenFilterCondition({ id: 'decimal', field: 'total', operator: 'greaterThan', value: '1e3' }),
        createLumenFilterCondition({ id: 'range', field: 'total', operator: 'between', value: ['10', '2'] }),
        createLumenFilterCondition({ id: 'date', field: 'placed', operator: 'equals', value: '2026-02-30' }),
        createLumenFilterCondition({ id: 'option', field: 'status', operator: 'in', value: ['open', 'lost'] }),
        createLumenFilterGroup({ id: 'hollow' })
      ]
    })

    expect(validateLumenFilter(root, fields)).toEqual([
      { code: 'unknownField', id: 'unknown' },
      { code: 'unsupportedOperator', id: 'operator' },
      { code: 'missingValue', id: 'empty' },
      { code: 'invalidValue', id: 'decimal' },
      { code: 'invalidValue', id: 'range' },
      { code: 'invalidValue', id: 'date' },
      { code: 'invalidValue', id: 'option' },
      { code: 'emptyGroup', id: 'hollow' }
    ])
  })

  it('limits depth and size', () => {
    let deep = createLumenFilterGroup({ id: 'g5', children: [condition('customer', 'contains', 'a')] })

    for (let level = 4; level >= 1; level -= 1) deep = createLumenFilterGroup({ id: `g${level}`, children: [deep] })

    expect(validateLumenFilter(deep, fields)).toEqual([{ code: 'tooDeep', id: 'g5' }])

    const wide = createLumenFilterGroup({
      id: 'wide',
      children: Array.from({ length: 5 }, () => condition('customer', 'contains', 'a'))
    })

    expect(validateLumenFilter(wide, fields, { maxNodes: 3 })).toEqual([{ code: 'tooManyNodes', id: 'wide' }])
  })
})

describe('filter matching', () => {
  it('compares decimals exactly beyond float precision', () => {
    const root = createLumenFilterGroup({ children: [condition('total', 'greaterThan', '9007199254740993')] })

    expect(ids(root)).toEqual(['a'])

    const between = createLumenFilterGroup({
      children: [condition('total', 'between', ['12.5', '9007199254740993.00'])]
    })

    expect(ids(between)).toEqual(['b', 'c'])
  })

  it('combines nested AND, OR and negated groups', () => {
    const root = createLumenFilterGroup({
      combinator: 'and',
      children: [
        condition('paid', 'equals', 'true'),
        createLumenFilterGroup({
          combinator: 'or',
          children: [condition('customer', 'startsWith', 'ada'), condition('placed', 'greaterThan', '2026-12-10')]
        }),
        createLumenFilterGroup({ negate: true, children: [condition('status', 'equals', 'open')] })
      ]
    })

    expect(ids(root)).toEqual(['c'])
  })

  it('matches text case-insensitively and checks enum lists', () => {
    expect(ids(createLumenFilterGroup({ children: [condition('customer', 'contains', 'HOP')] }))).toEqual(['b'])
    expect(ids(createLumenFilterGroup({ children: [condition('status', 'notIn', ['open'])] }))).toEqual(['b', 'c'])
  })

  it('ignores incomplete conditions so editing never empties the table', () => {
    const root = createLumenFilterGroup({
      children: [condition('customer', 'contains'), condition('status', 'equals', 'closed'), createLumenFilterGroup()]
    })

    expect(ids(root)).toEqual(['b', 'c'])
    expect(matchLumenFilter({}, createLumenFilterGroup(), fields)).toBe(true)
  })

  it('reads only own record properties', () => {
    const root = createLumenFilterGroup({ children: [condition('customer', 'isNotEmpty')] })
    const record = Object.create({ customer: 'inherited' }) as Record<string, unknown>

    expect(matchLumenFilter(record, root, [{ key: 'customer', label: 'Customer', type: 'text' }])).toBe(false)
  })
})

describe('filter serialization and URLs', () => {
  const root = createLumenFilterGroup({
    combinator: 'or',
    children: [
      condition('total', 'between', ['0.10', '9007199254740993.99']),
      createLumenFilterGroup({ negate: true, children: [condition('customer', 'contains', 'a&b=c #1')] })
    ]
  })

  it('round trips without ids and keeps decimal text exact', () => {
    const text = serializeLumenFilter(root)
    const parsed = parseLumenFilter(text)

    expect(text).not.toContain('lumen-filter-')
    expect(parsed && serializeLumenFilter(parsed)).toBe(text)
    expect(parsed && isLumenFilterEqual(parsed, root)).toBe(true)
    expect(text).toContain('9007199254740993.99')
  })

  it('rejects malformed, oversized and deeply nested input', () => {
    expect(parseLumenFilter('')).toBeUndefined()
    expect(parseLumenFilter('{')).toBeUndefined()
    expect(parseLumenFilter('[]')).toBeUndefined()
    expect(parseLumenFilter('{"f":"total","o":"equals","v":"1"}')).toBeUndefined()
    expect(parseLumenFilter('{"g":"xor","c":[]}')).toBeUndefined()
    expect(parseLumenFilter('{"g":"and","c":[{"f":"total","o":"drop"}]}')).toBeUndefined()
    expect(parseLumenFilter(`{"g":"and","c":[{"f":"a","o":"equals","v":"${'x'.repeat(9000)}"}]}`)).toBeUndefined()
    expect(parseLumenFilter(`${'{"g":"and","c":['.repeat(6)}${']}'.repeat(6)}`)).toBeUndefined()
  })

  it('ignores prototype keys in parsed input', () => {
    const parsed = parseLumenFilter('{"g":"and","__proto__":{"polluted":1},"c":[]}')

    expect(parsed?.children).toEqual([])
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('syncs filters into URLs while preserving other parameters and the fragment', () => {
    const href = createLumenFilterUrl('/orders?page=2#results', root)
    const query = href.slice(href.indexOf('?') + 1, href.indexOf('#'))
    const restored = readLumenFilterSearchParams(query)

    expect(href.startsWith('/orders?page=2&filters=')).toBe(true)
    expect(href.endsWith('#results')).toBe(true)
    expect(restored && isLumenFilterEqual(restored, root)).toBe(true)
    expect(createLumenFilterUrl(href, createLumenFilterGroup())).toBe('/orders?page=2#results')
    expect(createLumenFilterUrl('https://example.test/o', undefined)).toBe('https://example.test/o')
  })

  it('uses a custom parameter and drops empty filters', () => {
    const params = writeLumenFilterSearchParams('q=x', root, { param: 'where' })

    expect(params.get('q')).toBe('x')
    expect(readLumenFilterSearchParams(params, { param: 'where' })).toBeDefined()
    expect(writeLumenFilterSearchParams(params, createLumenFilterGroup(), { param: 'where' }).has('where')).toBe(false)
    expect(readLumenFilterSearchParams('filters=%7Bbroken')).toBeUndefined()
  })

  it('never writes a filter the reader rejects with the same limits', () => {
    const long = createLumenFilterGroup({
      children: Array.from({ length: 9 }, () => condition('customer', 'contains', 'a'.repeat(1000)))
    })
    const stale = writeLumenFilterSearchParams('page=2', root)

    expect(serializeLumenFilter(long).length).toBeGreaterThan(8192)
    expect(parseLumenFilter(serializeLumenFilter(long))).toBeUndefined()

    const params = writeLumenFilterSearchParams(stale, long)

    expect(params.has('filters')).toBe(false)
    expect(params.get('page')).toBe('2')
    expect(createLumenFilterUrl('/orders?filters=old#top', long)).toBe('/orders#top')

    const value = createLumenFilterGroup({ children: [condition('customer', 'contains', 'b'.repeat(1025))] })
    const wide = createLumenFilterGroup({
      children: Array.from({ length: 4 }, () => condition('customer', 'contains', 'c'))
    })

    expect(writeLumenFilterSearchParams('', value).has('filters')).toBe(false)
    expect(writeLumenFilterSearchParams('', wide, { maxNodes: 3 }).has('filters')).toBe(false)
    expect(
      readLumenFilterSearchParams(writeLumenFilterSearchParams('', wide, { maxNodes: 5 }), { maxNodes: 5 })
    ).toBeDefined()

    const fits = createLumenFilterGroup({
      children: Array.from({ length: 7 }, () => condition('customer', 'contains', 'd'.repeat(1000)))
    })
    const restored = readLumenFilterSearchParams(writeLumenFilterSearchParams('', fits))

    expect(restored && isLumenFilterEqual(restored, fits)).toBe(true)
  })
})

describe('saved filters', () => {
  const now = new Date('2026-12-26T10:00:00Z')
  const open = createLumenFilterGroup({ children: [condition('status', 'equals', 'open')] })
  const closed = createLumenFilterGroup({ children: [condition('status', 'equals', 'closed')] })

  it('skips unfinished subgroups before combining or negating their results', () => {
    const draft = createLumenFilterGroup({ children: [condition('customer', 'contains')] })
    const nested = createLumenFilterGroup({ children: [draft] })
    expect(ids(createLumenFilterGroup({ combinator: 'or', children: [open, nested] }))).toEqual(['a'])
    expect(ids(createLumenFilterGroup({ children: [open, { ...nested, negate: true }] }))).toEqual(['a'])
    expect(ids({ ...nested, negate: true })).toEqual(['a', 'b', 'c'])
  })

  it('round-trips large saved filters while keeping URL and storage limits separate', () => {
    const filter = createLumenFilterGroup({
      children: Array.from({ length: 9 }, () => condition('customer', 'contains', 'a'.repeat(1000)))
    })
    const saved = saveLumenFilter([], { name: 'Long', filter }, now)
    let text = ''
    const storage = {
      getItem: () => text,
      setItem: (_key: string, value: string) => {
        text = value
      }
    }
    expect(parseLumenFilter(serializeLumenFilter(filter))).toBeUndefined()
    storeLumenSavedFilters(storage, 'views', saved)
    expect(findLumenSavedFilter(loadLumenSavedFilters(storage, 'views'), filter)?.name).toBe('Long')
    const previous = text
    const tooLarge = Array.from({ length: 100 }, () => saved).flat()
    expect(() => {
      storeLumenSavedFilters(storage, 'views', tooLarge)
    }).toThrow(RangeError)
    expect(text).toBe(previous)
  })

  it('saves, replaces by name or id, finds and removes', () => {
    let saved = saveLumenFilter([], { name: '  Open orders ', filter: open }, now)

    expect(saved[0]).toMatchObject({ name: 'Open orders', updatedAt: '2026-12-26T10:00:00.000Z' })

    const id = saved[0]?.id ?? ''

    saved = saveLumenFilter(saved, { name: 'OPEN ORDERS', filter: closed }, now)

    expect(saved).toHaveLength(1)
    expect(saved[0]?.id).toBe(id)

    saved = saveLumenFilter(saved, { name: 'Open', filter: open }, now)
    saved = saveLumenFilter(saved, { id, name: 'Closed orders', filter: closed }, now)

    expect(saved.map(item => item.name)).toEqual(['Closed orders', 'Open'])
    expect(
      findLumenSavedFilter(saved, createLumenFilterGroup({ children: [condition('status', 'equals', 'open')] }))?.name
    ).toBe('Open')
    expect(removeLumenSavedFilter(saved, id).map(item => item.name)).toEqual(['Open'])
    expect(() => saveLumenFilter(saved, { name: '   ', filter: open })).toThrow(RangeError)
  })

  it('never reuses a persisted id for a new saved filter after a reload', () => {
    // A reload restarts the id counter, so stored ids can match the ones it generates next.
    const probe = Number(createLumenFilterGroup().id.replace('lumen-filter-', ''))
    const upcoming = Array.from({ length: 3 }, (_, index) => `lumen-filter-${String(probe + index + 1)}`)
    const restored = upcoming.map(id => ({ id, name: `View ${id}`, filter: open, updatedAt: '' }))

    const saved = saveLumenFilter(restored, { name: 'Fresh', filter: closed }, now)
    const savedIds = saved.map(item => item.id)
    expect(new Set(savedIds).size).toBe(savedIds.length)
    expect(savedIds.slice(1)).toEqual(upcoming)
    expect(upcoming).not.toContain(saved[0]?.id)

    // Updates by name or id keep the stored id.
    const renamed = saveLumenFilter(saved, { id: upcoming[1] ?? '', name: 'Renamed', filter: open }, now)
    expect(renamed[0]).toMatchObject({ id: upcoming[1], name: 'Renamed' })
    expect(renamed).toHaveLength(saved.length)
    const replaced = saveLumenFilter(renamed, { name: 'FRESH', filter: open }, now)
    expect(replaced[0]?.id).toBe(saved[0]?.id)
    expect(replaced).toHaveLength(saved.length)
  })

  it('persists through key-value storage and drops malformed entries', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      }
    }

    const key = createLumenSavedFiltersStorageKey('Orders Table')
    const saved = saveLumenFilter([], { name: 'Open', filter: open }, now)

    expect(key).toBe('lumen:data-view:orders-table:filters')

    storeLumenSavedFilters(storage, key, saved)

    const loaded = loadLumenSavedFilters(storage, key)

    expect(loaded).toHaveLength(1)
    expect(loaded[0] && isLumenFilterEqual(loaded[0].filter, open)).toBe(true)
    expect(loadLumenSavedFilters(storage, 'missing')).toEqual([])
    expect(parseLumenSavedFilters('not json')).toEqual([])
    expect(
      parseLumenSavedFilters(
        JSON.stringify([
          { id: 'x', name: 'Bad', filter: '{' },
          { id: 'y', name: '', filter: '{"g":"and","c":[]}' }
        ])
      )
    ).toEqual([])
  })
})
