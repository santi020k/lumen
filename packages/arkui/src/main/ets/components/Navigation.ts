import type { LumenIconName } from '../icons/Icons.generated'
import type { LumenColorPalette } from '../tokens/Tokens.generated'

export interface LumenTabItem {
  id: string
  label: string
  disabled?: boolean
}
export interface LumenBreadcrumbItem {
  id: string
  label: string
  disabled?: boolean
}
export interface LumenStepItem {
  id: string
  title: string
  description?: string
}
export enum LumenStepState {
  Complete = 'complete',
  Current = 'current',
  Upcoming = 'upcoming'
}
export enum LumenNavigationBadgeKind {
  Dot = 'dot',
  Text = 'text',
  Count = 'count'
}
export interface LumenNavigationBadge {
  kind: LumenNavigationBadgeKind
  label: string
  text?: string
  count?: number
}
export interface LumenNavigationItem {
  id: string
  label: string
  icon?: LumenIconName
  selectedIcon?: LumenIconName
  disabled?: boolean
  badge?: LumenNavigationBadge
}
export interface LumenNavigationBadgeValue {
  visible: boolean
  dot: boolean
  text: string
  label: string
}

/** Reject ambiguous identity instead of silently selecting the first duplicate. */
export function lumenNavigationItemsValid(items: LumenTabItem[]): boolean {
  const ids = new Set<string>()
  for (const item of items) {
    if (item.id.trim().length === 0 || item.label.trim().length === 0 || ids.has(item.id)) return false
    ids.add(item.id)
  }
  return true
}

export function lumenTabIndex(items: LumenTabItem[], value: string): number {
  return lumenNavigationItemsValid(items) ? items.findIndex(item => item.id === value) : -1
}

export function lumenNavigationCanActivate(items: LumenTabItem[], id: string, disabled = false): boolean {
  if (disabled || !lumenNavigationItemsValid(items)) return false
  const item = items.find(candidate => candidate.id === id)
  return item !== undefined && item.disabled !== true
}

export function lumenBreadcrumbCanActivate(items: LumenBreadcrumbItem[], id: string, disabled = false): boolean {
  return lumenNavigationCanActivate(items, id, disabled) && items[items.length - 1]?.id !== id
}

/** Badge names are host-localized; count truncation never changes the spoken name. */
export function lumenNavigationBadge(badge: LumenNavigationBadge | undefined): LumenNavigationBadgeValue {
  const hidden: LumenNavigationBadgeValue = { visible: false, dot: false, text: '', label: '' }
  if (badge === undefined || badge.label.trim().length === 0) return hidden
  if (badge.kind === LumenNavigationBadgeKind.Dot) return { visible: true, dot: true, text: '', label: badge.label }
  if (badge.kind === LumenNavigationBadgeKind.Text && (badge.text ?? '').trim().length > 0) {
    return { visible: true, dot: false, text: badge.text ?? '', label: badge.label }
  }
  if (
    badge.kind === LumenNavigationBadgeKind.Count &&
    badge.count !== undefined &&
    Number.isSafeInteger(badge.count) &&
    badge.count >= 0
  ) {
    return { visible: true, dot: false, text: badge.count > 99 ? '99+' : String(badge.count), label: badge.label }
  }
  return hidden
}

export function lumenStepsValid(items: LumenStepItem[]): boolean {
  return lumenNavigationItemsValid(items.map(item => ({ id: item.id, label: item.title })))
}

export function lumenStepState(index: number, current: number, count: number): LumenStepState {
  const resolved = Number.isFinite(current) ? Math.max(0, Math.min(count, Math.trunc(current))) : 0
  if (index < resolved) return LumenStepState.Complete
  if (index === resolved) return LumenStepState.Current
  return LumenStepState.Upcoming
}

export interface LumenStepMarker {
  fill: string
  border: string
  foreground: string
}

export function lumenStepMarker(colors: LumenColorPalette, state: LumenStepState): LumenStepMarker {
  if (state === LumenStepState.Complete) {
    return { fill: colors.brandSolid, border: colors.brandSolid, foreground: colors.onBrand }
  }
  if (state === LumenStepState.Current) {
    return { fill: colors.brandSoft, border: colors.brand, foreground: colors.brand }
  }
  return { fill: colors.surface, border: colors.line, foreground: colors.inkMuted }
}

export class LumenStepLabels {
  complete = 'Complete'
  current = 'Current'
  upcoming = 'Upcoming'
  formatPosition: (index: number, count: number) => string = (index: number, count: number): string =>
    `${index} of ${count}`
}

export function lumenStepDescription(index: number, current: number, count: number, labels: LumenStepLabels): string {
  const state = lumenStepState(index, current, count)
  const position = labels.formatPosition(index + 1, count)
  if (state === LumenStepState.Complete) return `${position}. ${labels.complete}`
  if (state === LumenStepState.Current) return `${position}. ${labels.current}`
  return `${position}. ${labels.upcoming}`
}
