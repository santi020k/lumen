'use client'

import { type CSSProperties, useState } from 'react'

export interface DataTableLayoutState {
  order: string[]
  widths: Record<string, number>
  pinned: Record<string, 'start' | 'end'>
}

export interface DataTableLayoutOptions {
  state?: DataTableLayoutState
  defaultState?: DataTableLayoutState
  onChange?: (state: DataTableLayoutState) => void
  labels?: Partial<{
    region: string
    width: string
    earlier: string
    later: string
    pinStart: string
    pinEnd: string
    unpin: string
  }>
}

const emptyLayout = (): DataTableLayoutState => ({ order: [], widths: {}, pinned: {} })
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const readOrder = (value: unknown): string[] => {
  if (!Array.isArray(value)) throw new TypeError('Invalid table column order.')

  const order: string[] = []

  for (const key of value) {
    if (typeof key !== 'string' || !key.trim()) throw new TypeError('Invalid table column key.')

    order.push(key)
  }

  if (new Set(order).size !== order.length) throw new TypeError('Duplicate table column key.')

  return order
}

const readWidths = (value: unknown): Record<string, number> => {
  if (!record(value)) throw new TypeError('Invalid table column widths.')

  const widths: Record<string, number> = {}

  for (const [key, width] of Object.entries(value)) {
    if (!key.trim() || typeof width !== 'number' || !Number.isFinite(width) || width < 64 || width > 1200)
      throw new RangeError('Column widths must be between 64 and 1200 pixels.')

    Object.defineProperty(widths, key, { value: width, enumerable: true, configurable: true, writable: true })
  }

  return widths
}

const readPinned = (value: unknown): Record<string, 'start' | 'end'> => {
  if (!record(value)) throw new TypeError('Invalid table column pins.')

  const pinned: Record<string, 'start' | 'end'> = {}

  for (const [key, side] of Object.entries(value)) {
    if (!key.trim() || (side !== 'start' && side !== 'end')) throw new TypeError('Invalid column pin position.')

    Object.defineProperty(pinned, key, { value: side, enumerable: true, configurable: true, writable: true })
  }

  return pinned
}

/** Read only column preferences. No row values, selection or executable content is retained. */
export const parseDataTableLayoutState = (value: unknown): DataTableLayoutState => {
  if (!record(value)) throw new TypeError('Invalid table column layout.')

  return { order: readOrder(value.order), widths: readWidths(value.widths), pinned: readPinned(value.pinned) }
}

export interface DataTableLayoutResult {
  state: DataTableLayoutState
  columnKeys: readonly string[]
  style: (key: string) => CSSProperties
  resize: (key: string, width: number) => void
  move: (key: string, direction: -1 | 1) => void
  pin: (key: string, side: 'start' | 'end' | undefined) => void
}

/** Opt-in layout state. Consumers apply columnKeys to headers/cells and style to both. */
export const useDataTableLayout = (
  keys: readonly string[],
  options?: DataTableLayoutOptions,
  disabled = false
): DataTableLayoutResult => {
  const [local, setLocal] = useState(() => parseDataTableLayoutState(options?.defaultState ?? emptyLayout()))
  const state = parseDataTableLayoutState(options?.state ?? local)
  const available = new Set(keys)
  const ordered = [...state.order.filter(key => available.has(key)), ...keys.filter(key => !state.order.includes(key))]
  const pinned = (key: string) => (Object.hasOwn(state.pinned, key) ? state.pinned[key] : undefined)
  const width = (key: string) => (Object.hasOwn(state.widths, key) ? (state.widths[key] ?? 180) : 180)
  const columnKeys = [
    ...ordered.filter(key => pinned(key) === 'start'),
    ...ordered.filter(key => !pinned(key)),
    ...ordered.filter(key => pinned(key) === 'end')
  ]

  const update = (next: DataTableLayoutState) => {
    if (disabled) return

    if (options?.state === undefined) setLocal(next)

    options?.onChange?.(next)
  }

  return {
    state,
    columnKeys,
    style: key => {
      const side = pinned(key)
      const index = columnKeys.indexOf(key)
      const neighbors = side === 'start' ? columnKeys.slice(0, index) : columnKeys.slice(index + 1)
      const offset = neighbors.filter(item => pinned(item) === side).reduce((sum, item) => sum + width(item), 0)

      return {
        width: width(key),
        minWidth: width(key),
        maxWidth: width(key),
        ...(side
          ? {
              position: 'sticky',
              zIndex: 1,
              background: 'hsl(var(--surface))',
              [side === 'start' ? 'insetInlineStart' : 'insetInlineEnd']: offset
            }
          : {})
      }
    },
    resize: (key, size) => {
      if (available.has(key) && Number.isFinite(size) && size >= 64 && size <= 1200)
        update({ ...state, widths: { ...state.widths, [key]: size } })
    },
    move: (key, direction) => {
      const index = columnKeys.indexOf(key)
      const neighbor = columnKeys[index + direction]

      if (!neighbor || pinned(neighbor) !== pinned(key)) return

      const order = [...columnKeys]

      order[index] = neighbor

      order[index + direction] = key

      update({ ...state, order })
    },
    pin: (key, side) => {
      if (!available.has(key)) return

      const next = Object.fromEntries(Object.entries(state.pinned).filter(([item]) => item !== key))

      if (side) Object.defineProperty(next, key, { value: side, enumerable: true, configurable: true, writable: true })

      update({ ...state, order: columnKeys, pinned: next })
    }
  }
}
