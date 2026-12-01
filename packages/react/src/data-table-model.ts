export interface DataTableSort {
  direction: 'ascending' | 'descending'
  key: string
}

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
)

export const validDataTableSort = (value: unknown): DataTableSort | null => (
  isRecord(value) && typeof value.key === 'string' &&
  (value.direction === 'ascending' || value.direction === 'descending') ?
    { key: value.key, direction: value.direction } :
    null
)

/** Valid, unique criteria in priority order; malformed entries are dropped. */
export const validDataTableSorting = (value: unknown): DataTableSort[] => {
  if (!Array.isArray(value)) return []

  const items: unknown[] = Array.from(value)
  const criteria: DataTableSort[] = []

  for (const item of items) {
    const sort = validDataTableSort(item)

    if (sort && !criteria.some(existing => existing.key === sort.key)) criteria.push(sort)
  }

  return criteria
}

/**
 * Header activation replaces the criteria with one column. Additive activation appends a new
 * ascending criterion or reverses an existing one without changing its priority.
 */
export const nextDataTableSorting = (
  current: readonly DataTableSort[],
  key: string,
  additive: boolean
): DataTableSort[] => {
  const reverse = (sort: DataTableSort): DataTableSort => ({
    key: sort.key, direction: sort.direction === 'ascending' ? 'descending' : 'ascending'
  })

  if (!additive) {
    const primary = current[0]

    return [primary?.key === key ? reverse(primary) : { key, direction: 'ascending' }]
  }

  return current.some(sort => sort.key === key) ?
    current.map(sort => sort.key === key ? reverse(sort) : sort) :
    [...current, { key, direction: 'ascending' }]
}

export const sameDataTableSort = (left: DataTableSort | undefined, right: DataTableSort | undefined): boolean => (
  left?.key === right?.key && left?.direction === right?.direction
)

export const toggleDataTableId = (ids: readonly string[], id: string): string[] => (
  ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]
)

/**
 * Toggle every rendered row. IDs outside the rendered rows, such as other server pages, are kept.
 */
export const toggleDataTableIds = (ids: readonly string[], rendered: readonly string[]): string[] => {
  const all = rendered.length > 0 && rendered.every(id => ids.includes(id))

  return all ?
    ids.filter(id => !rendered.includes(id)) :
    [...ids, ...rendered.filter(id => !ids.includes(id))]
}
