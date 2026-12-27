import {
  getLumenErrorSummaryMessage,
  type LumenFieldError,
  type LumenFormErrorInput,
  normalizeLumenFormErrors
} from '@santi020k/lumen-core/forms'
import { Children, isValidElement, type ReactNode } from 'react'

export interface LumenKeyedChild {
  key: string
  node: ReactNode
  position: number
}

/**
 * Flattens children for components that wrap each one in a cell, dropping empty nodes. Cells reuse the key
 * React gives each element, so a child keeps its state when a sibling is added or removed.
 */
export const resolveLumenKeyedChildren = (children: ReactNode): LumenKeyedChild[] =>
  Children.toArray(children).map((node, position) => ({
    key: isValidElement(node) && node.key !== null ? node.key : `text:${String(position)}`,
    node,
    position
  }))

/**
 * Returns a key maker that suffixes repeats with `#n`, so rows built from repeated content keep unique React
 * keys without dropping anything.
 */
export const createLumenUniqueKey = (): ((base: string) => string) => {
  const seen = new Map<string, number>()

  return base => {
    const occurrence = seen.get(base) ?? 0

    seen.set(base, occurrence + 1)

    return occurrence === 0 ? base : `${base}#${String(occurrence)}`
  }
}

/**
 * Keeps the first item for each key and drops later duplicates, so keyed rows and callback values stay
 * unambiguous. Nothing ever throws; SwiftUI and Compose drop duplicates the same way.
 */
export const resolveLumenUniqueItems = <Item>(items: readonly Item[], keyOf: (item: Item) => string): Item[] => {
  const seen = new Set<string>()
  const kept: Item[] = []

  for (const item of items) {
    const key = keyOf(item)

    if (!seen.has(key)) {
      seen.add(key)

      kept.push(item)
    }
  }

  return kept
}

/** One error summary row: form-level messages have no field; field errors keep their source error. */
export interface LumenErrorSummaryEntry {
  field: LumenFieldError | undefined
  key: string
  message: string
}

/**
 * Normalizes summary errors like the web ErrorSummary: messages are trimmed, blank entries dropped, and
 * form-level messages come before field errors. Keys stay unique when messages repeat.
 */
export const resolveLumenErrorSummaryEntries = (errors: LumenFormErrorInput): LumenErrorSummaryEntry[] => {
  const normalized = normalizeLumenFormErrors(errors)
  const keyOf = createLumenUniqueKey()

  return [
    ...normalized.form.map(message => ({ field: undefined, key: keyOf(`form:${message}`), message })),
    ...normalized.fields.map(field => ({
      field,
      key: keyOf(`${field.name}:${field.controlId ?? ''}:${field.message}`),
      message: getLumenErrorSummaryMessage(field)
    }))
  ]
}

/** A filter shown as an active pill under a FilterBar. Matches the web `LumenActiveFilter` shape. */
export interface LumenFilterBarFilter {
  id: string
  label: string
  value: string
}

/** The default accessible name of an active filter's remove control. */
export const formatLumenFilterBarRemoveLabel = (filter: LumenFilterBarFilter): string =>
  `Remove ${filter.label}: ${filter.value}`

/** The visible text of an active filter pill. */
export const formatLumenFilterBarFilter = (filter: LumenFilterBarFilter): string => `${filter.label}: ${filter.value}`

export const lumenFloatingBadgeDefaultMax = 99

/**
 * The text drawn in a floating badge, or `undefined` when the badge hides. Counts round down and anything
 * below 1 is 0, which hides unless `showZero`; counts above `max` read `max+`. An invalid `max` uses 99.
 */
export const resolveLumenFloatingBadgeText = (
  count: number,
  max: number = lumenFloatingBadgeDefaultMax,
  showZero = false
): string | undefined => {
  const value = Number.isFinite(count) && count >= 1 ? Math.floor(count) : 0
  const limit = Number.isInteger(max) && max > 0 ? max : lumenFloatingBadgeDefaultMax

  if (value === 0 && !showZero) return undefined

  return value > limit ? `${String(limit)}+` : String(value)
}

export const lumenStatGroupDefaultMinimumWidth = 160

interface LumenStatGroupCell {
  column: number
  row: number
  width: number
}

export interface LumenStatGroupLayout {
  cells: LumenStatGroupCell[]
  columns: number
}

/**
 * Lays stats out like the web `repeat(auto-fit, minmax(min(100%, minimum), 1fr))` grid: as many equal
 * columns of at least `minimumWidth` as fit, never fewer than one. `width` is the content width inside any
 * border; 0 means it isn't measured.
 */
export const resolveLumenStatGroupLayout = (
  width: number,
  count: number,
  minimumWidth: number = lumenStatGroupDefaultMinimumWidth,
  gap = 0
): LumenStatGroupLayout => {
  const minimum = Number.isFinite(minimumWidth) && minimumWidth > 0 ? minimumWidth : lumenStatGroupDefaultMinimumWidth
  const available = Number.isFinite(width) && width > 0 ? width : 0
  const items = Number.isInteger(count) && count > 0 ? count : 0
  const fitting = available > 0 ? Math.floor((available + gap) / (minimum + gap)) : 1
  // auto-fit collapses empty tracks, so a short group spreads its stats across the full width.
  const columns = Math.max(1, Math.min(fitting, items || 1))
  // Round down to a hundredth so rounding never pushes the last column onto a new row.
  const cellWidth = available > 0 ? Math.floor(((available - gap * (columns - 1)) / columns) * 100) / 100 : 0

  return {
    cells: Array.from({ length: items }, (_, index) => ({
      column: index % columns,
      row: Math.floor(index / columns),
      width: cellWidth
    })),
    columns
  }
}

export type LumenSpeedDialDirection = 'down' | 'left' | 'right' | 'up'

export interface LumenSpeedDialRect {
  height: number
  width: number
  x: number
  y: number
}

/**
 * Where the action stack goes, in physical left-to-right terms: the stack container must use
 * `direction: 'ltr'` so React Native applies `left` and the row order literally in a right-to-left app.
 */
export interface LumenSpeedDialMenuPosition {
  /** Cross-axis alignment: vertical stacks align to the end edge like the web, horizontal ones center. */
  alignItems: 'center' | 'flex-end' | 'flex-start'
  /** Main-axis order of the actions; the first action always sits nearest the trigger. */
  flexDirection: 'column' | 'column-reverse' | 'row' | 'row-reverse'
  left: number
  top: number
}

/** Web `--ui-speed-dial-gap`: the space between the trigger and the first action, and between actions. */
export const lumenSpeedDialGap = 10

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.max(minimum, Math.min(value, Math.max(minimum, maximum)))

/** Left and right mirror in a right-to-left layout, like a start or end edge. */
export const resolveLumenSpeedDialDirection = (
  direction: LumenSpeedDialDirection,
  rtl: boolean
): LumenSpeedDialDirection => {
  if (!rtl) return direction

  if (direction === 'left') return 'right'

  if (direction === 'right') return 'left'

  return direction
}

/**
 * Positions the action stack beside the trigger, inside `frame` coordinates. Up and down stacks center on
 * the trigger, or line up with its edge when centering would leave the frame; left and right stacks center
 * on its middle. The stack always stays `padding` inside the frame.
 */
export const resolveLumenSpeedDialMenuPosition = ({
  anchor,
  content,
  direction,
  frame,
  padding = 8,
  rtl = false
}: {
  anchor: LumenSpeedDialRect
  content: { height: number; width: number }
  direction: LumenSpeedDialDirection
  frame: { height: number; width: number }
  padding?: number
  rtl?: boolean
}): LumenSpeedDialMenuPosition => {
  const physical = resolveLumenSpeedDialDirection(direction, rtl)
  const centerX = anchor.x + anchor.width / 2
  const centerY = anchor.y + anchor.height / 2
  const maxLeft = frame.width - content.width - padding
  const maxTop = frame.height - content.height - padding

  if (physical === 'up' || physical === 'down') {
    const top =
      physical === 'up' ? anchor.y - lumenSpeedDialGap - content.height : anchor.y + anchor.height + lumenSpeedDialGap
    const centered = centerX - content.width / 2
    let left = centered

    // A trigger near an edge lines the stack up with its own edge instead of letting the stack leave the screen.
    if (centered > maxLeft) left = anchor.x + anchor.width - content.width
    else if (centered < padding) left = anchor.x

    return {
      // The web aligns vertical stacks to `flex-end`, the left edge in a right-to-left layout.
      alignItems: rtl ? 'flex-start' : 'flex-end',
      flexDirection: physical === 'up' ? 'column-reverse' : 'column',
      left: clamp(left, padding, maxLeft),
      top: clamp(top, padding, maxTop)
    }
  }

  const left =
    physical === 'left' ? anchor.x - lumenSpeedDialGap - content.width : anchor.x + anchor.width + lumenSpeedDialGap

  return {
    alignItems: 'center',
    flexDirection: physical === 'left' ? 'row-reverse' : 'row',
    left: clamp(left, padding, maxLeft),
    top: clamp(centerY - content.height / 2, padding, maxTop)
  }
}

export interface LumenSpeedDialActionInput {
  label: string
  value?: string
}

/**
 * Pairs each action with its value, which defaults to its label like the web SpeedDial. An action whose value
 * repeats an earlier one is dropped, so `onAction` never receives an ambiguous value.
 */
export const resolveLumenSpeedDialActions = <Action extends LumenSpeedDialActionInput>(
  actions: readonly Action[]
): { action: Action; value: string }[] =>
  resolveLumenUniqueItems(
    actions.map(action => ({ action, value: action.value ?? action.label })),
    entry => entry.value
  )

/** The next action to focus for an arrow, Home, or End key, wrapping like the web SpeedDial menu. */
export const resolveLumenSpeedDialNavigationIndex = (
  key: string,
  current: number,
  count: number
): number | undefined => {
  if (count <= 0) return undefined

  if (key === 'Home') return 0

  if (key === 'End') return count - 1

  if (key === 'ArrowDown' || key === 'ArrowRight') return (current + 1 + count) % count

  if (key === 'ArrowUp' || key === 'ArrowLeft') return (current - 1 + count) % count

  return undefined
}

/**
 * Text for a live region so that a repeated message is still announced: identical text would not change
 * the region, so it alternates a trailing no-break space, like the web counters.
 */
export const resolveLumenRepeatedAnnouncement = (current: string, message: string): string =>
  current === message ? `${message} ` : message

export interface LumenVerticalSlop {
  bottom: number
  top: number
}

/**
 * Vertical slop that grows a control of `height` to the platform's minimum touch target: 44pt on iOS and
 * the web, 48dp on Android. Controls at or above the target get none.
 */
export const resolveLumenTouchSlop = (platform: string, height: number): LumenVerticalSlop => {
  const target = platform === 'android' ? 48 : 44
  const slop = Math.max(0, Math.ceil((target - height) / 2))

  return { bottom: slop, top: slop }
}

/** Spoken description of an input group's text addons, read after the field name. */
export const resolveLumenInputGroupHint = (...parts: readonly (string | undefined)[]): string | undefined => {
  const text = parts
    .map(part => part?.trim() ?? '')
    .filter(Boolean)
    .join(', ')

  return text || undefined
}
