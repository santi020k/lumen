/**
 * The DotChart model: one dot for each item, gathered by any of the items' fields. Adapters embed the
 * items once, so a page can change the question and the same dots walk to their new groups.
 */

export type LumenDotChartValue = boolean | number | string | null | undefined

/** One item. Any field can group or color it; `label` names it and `pending` keeps its dot loose. */
export interface LumenDotChartItem {
  readonly [field: string]: LumenDotChartValue
  readonly label?: string
  readonly pending?: boolean
}

export interface LumenDotChartInput {
  /** Field that picks the dot's color and shape. */
  colorBy?: string | undefined
  data: unknown
  /** Field that gathers the dots. Without it they form one group. */
  groupBy?: string | undefined
  /** Name of an item without the field. */
  otherLabel?: string | undefined
  /** Name of the single group. */
  totalLabel?: string | undefined
}

export interface LumenDotChartGroup {
  /** Items in the group. */
  count: number
  name: string
}

export interface LumenDotChartModel {
  /** Largest first. */
  groups: LumenDotChartGroup[]
  /** Whether any dot is loose, so the legend can say what that means. */
  hasPending: boolean
  /** The group of each item, by position in `groups`. */
  memberships: number[]
  /** The values of `colorBy`, in the order their styles are given out. */
  series: string[]
  /** The style of each item, by position in `series`. */
  styles: number[]
}

/** More items than this are left out, so untrusted input can't request unbounded work. */
export const lumenDotChartLimit = 2000

/** Styles before they repeat: filled, ring and neutral in the main tone, then the same in the second. */
export const lumenDotChartStyleCount = 6

export const normalizeLumenDotChartData = (data: unknown): readonly LumenDotChartItem[] =>
  Array.isArray(data)
    ? data
        .slice(0, lumenDotChartLimit)
        .filter((item): item is LumenDotChartItem => typeof item === 'object' && item !== null && !Array.isArray(item))
    : []

const readField = (item: LumenDotChartItem, field: string, otherLabel: string): string => {
  // An item without `pending` is not pending, so it never falls into the group for unknown values.
  if (field === 'pending') return String(item.pending === true)

  const value = Object.hasOwn(item, field) ? item[field] : undefined

  return value === undefined || value === null || value === '' ? otherLabel : String(value)
}

/** Groups and colors the items. Groups of the same size keep the order they first appear in. */
export const createLumenDotChartModel = ({
  colorBy,
  data,
  groupBy,
  otherLabel = 'Other',
  totalLabel = 'Total'
}: LumenDotChartInput): LumenDotChartModel => {
  const items = normalizeLumenDotChartData(data)
  const names = items.map(item => (groupBy ? readField(item, groupBy, otherLabel) : totalLabel))
  const colors = items.map(item => (colorBy ? readField(item, colorBy, otherLabel) : ''))
  const counts = new Map<string, number>()

  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)

  const groups = [...counts]
    .map(([name, count]) => ({ count, name }))
    .sort((first, second) => second.count - first.count)
  const positions = new Map(groups.map((group, index) => [group.name, index]))
  const series = [...new Set(colors)]
  const seriesPositions = new Map(series.map((name, index) => [name, index]))

  return {
    groups,
    hasPending: items.some(item => item.pending === true),
    memberships: names.map(name => positions.get(name) ?? 0),
    series: colorBy ? series : [],
    styles: colors.map(color => seriesPositions.get(color) ?? 0)
  }
}

/** The items as they travel in the page: only the named fields, with repeated values stored once. */
interface EncodedChartData {
  count: number
  fields: Record<string, { names: string[]; of: number[] }>
  labels?: string[]
  pending: number[]
}

export interface LumenDotChartDataInput {
  data: unknown
  /** Fields the page can group or color by. Nothing else in the items reaches the page. */
  fields: readonly (string | undefined)[]
  otherLabel?: string | undefined
}

/** Encodes the items for the browser. Fields that aren't named here never leave the server. */
export const encodeLumenDotChartData = ({ data, fields, otherLabel = 'Other' }: LumenDotChartDataInput): string => {
  const items = normalizeLumenDotChartData(data)
  const encoded: EncodedChartData = {
    count: items.length,
    fields: {},
    pending: items.flatMap((item, index) => (item.pending === true ? [index] : []))
  }

  for (const field of new Set(fields)) {
    if (!field) continue

    const names = new Map<string, number>()
    const of = items.map(item => {
      const name = readField(item, field, otherLabel)
      const known = names.get(name) ?? names.size

      names.set(name, known)

      return known
    })

    encoded.fields[field] = { names: [...names.keys()], of }
  }

  const labels = items.map(item => (typeof item.label === 'string' ? item.label : ''))

  if (labels.some(Boolean)) encoded.labels = labels

  return JSON.stringify(encoded)
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(entry => typeof entry === 'string')

/** Reads the items back. Broken data gives an empty chart instead of an error. */
export const decodeLumenDotChartData = (source: string | null | undefined): LumenDotChartItem[] => {
  let parsed: unknown

  try {
    parsed = JSON.parse(source ?? '')
  } catch {
    return []
  }

  if (typeof parsed !== 'object' || parsed === null) return []

  const { count, fields, labels, pending } = parsed as Partial<Record<keyof EncodedChartData, unknown>>

  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return []

  const waiting = new Set(Array.isArray(pending) ? pending : [])
  const names = isStringList(labels) ? labels : []
  const columns = Object.entries(typeof fields === 'object' && fields !== null ? fields : {}).flatMap(
    ([field, column]: [string, unknown]) => {
      const { names: values, of } = (column ?? {}) as { names?: unknown; of?: unknown }

      return isStringList(values) && Array.isArray(of) ? [{ field, of: of as unknown[], values }] : []
    }
  )

  return Array.from({ length: Math.min(count, lumenDotChartLimit) }, (_, index) => ({
    ...Object.fromEntries(columns.map(({ field, of, values }) => [field, values[Number(of[index])] ?? ''])),
    ...(names[index] ? { label: names[index] } : {}),
    pending: waiting.has(index)
  }))
}
