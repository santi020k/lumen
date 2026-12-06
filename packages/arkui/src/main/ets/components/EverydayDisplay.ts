import type { LumenIconName } from '../icons/Icons.generated'
import type { LumenColorPalette } from '../tokens/Tokens.generated'

export interface LumenToggleGroupItem {
  value: string
  label: string
  iconName?: LumenIconName
  disabled?: boolean
}
export interface LumenTagItem {
  value: string
  label: string
  removable?: boolean
  disabled?: boolean
}
export interface LumenDescriptionItem {
  label: string
  value: string
}
export interface LumenDescriptionCell {
  key: string
  label: string
  value: string
}
export interface LumenDescriptionRow {
  key: string
  cells: LumenDescriptionCell[]
}
export enum LumenStatusDotTone {
  Current,
  Neutral,
  Brand,
  Success,
  Warning,
  Danger
}

/** Stable identity is required for controlled values; invalid/duplicate identities never produce ambiguous actions. */
export const lumenToggleGroupItems = (items: LumenToggleGroupItem[]): LumenToggleGroupItem[] => {
  const values = new Set<string>()
  return items.filter(item => {
    if (item.value.trim().length === 0 || item.label.trim().length === 0 || values.has(item.value)) return false
    values.add(item.value)
    return true
  })
}
export const lumenToggleGroupSelection = (items: LumenToggleGroupItem[], selected: string[]): string[] => {
  const values = new Set(selected)
  return lumenToggleGroupItems(items)
    .filter(item => values.has(item.value))
    .map(item => item.value)
}
export const lumenToggleGroupChange = (
  items: LumenToggleGroupItem[],
  selected: string[],
  value: string,
  pressed: boolean,
  disabled: boolean
): string[] => {
  const current = lumenToggleGroupSelection(items, selected)
  const item = lumenToggleGroupItems(items).find(candidate => candidate.value === value)
  if (disabled || item === undefined || item.disabled === true || current.includes(value) === pressed) return current
  const next = new Set(current)
  if (pressed) next.add(value)
  else next.delete(value)
  return lumenToggleGroupItems(items)
    .filter(candidate => next.has(candidate.value))
    .map(candidate => candidate.value)
}
export const lumenTagItems = (items: LumenTagItem[]): LumenTagItem[] => {
  const values = new Set<string>()
  return items.filter(item => {
    if (item.value.trim().length === 0 || item.label.trim().length === 0 || values.has(item.value)) return false
    values.add(item.value)
    return true
  })
}
export const lumenTagRemovable = (item: LumenTagItem, hasHandler: boolean): boolean =>
  hasHandler && item.removable !== false
/** Restore a surviving prior neighbor after removal; empty means the group, undefined means wait. */
export const lumenTagRemovalFocus = (
  items: LumenTagItem[],
  previous: string[],
  removedValue: string
): string | undefined => {
  const tags = lumenTagItems(items)
  const removedIndex = previous.indexOf(removedValue)
  if (removedIndex < 0 || items.some(tag => tag.value === removedValue)) return undefined
  const available = new Set(tags.filter(tag => tag.removable !== false && tag.disabled !== true).map(tag => tag.value))
  for (let index = removedIndex + 1; index < previous.length; index++) {
    const value = previous[index]
    if (value !== undefined && available.has(value)) return value
  }
  for (let index = removedIndex - 1; index >= 0; index--) {
    const value = previous[index]
    if (value !== undefined && available.has(value)) return value
  }
  return ''
}
export const lumenDescriptionColumns = (columns: number, count: number): number =>
  Math.max(1, Math.min(Math.max(1, count), Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1))
export const lumenDescriptionRows = (items: LumenDescriptionItem[], columns: number): LumenDescriptionRow[] => {
  const count = lumenDescriptionColumns(columns, items.length)
  const rows: LumenDescriptionRow[] = []
  for (let start = 0; start < items.length; start += count) {
    const cells: LumenDescriptionCell[] = []
    for (let offset = 0; offset < count; offset++) {
      const item = items[start + offset]
      if (item !== undefined) cells.push({ key: String(start + offset), label: item.label, value: item.value })
    }
    rows.push({ key: String(start), cells })
  }
  return rows
}
export const lumenStatusDotColor = (
  colors: LumenColorPalette,
  tone: LumenStatusDotTone,
  currentColor: string
): string => {
  switch (tone) {
    case LumenStatusDotTone.Neutral:
      return colors.inkMuted
    case LumenStatusDotTone.Brand:
      return colors.brand
    case LumenStatusDotTone.Success:
      return colors.success
    case LumenStatusDotTone.Warning:
      return colors.warning
    case LumenStatusDotTone.Danger:
      return colors.danger
    default:
      return currentColor.trim().length > 0 ? currentColor : colors.ink
  }
}
export const lumenStatusDotShouldPulse = (pulse: boolean, reducedMotion: boolean, visible: boolean): boolean =>
  pulse && !reducedMotion && visible
