export interface LumenMenuItem {
  id: string
  label: string
  disabled?: boolean
  destructive?: boolean
}
export interface LumenCommandItem {
  id: string
  label: string
  detail?: string
  keywords?: string[]
  shortcut?: string
  disabled?: boolean
}
export interface LumenCommandGroup {
  id: string
  label: string
  items: LumenCommandItem[]
}
export enum LumenCommandDirection {
  Next = 'next',
  Previous = 'previous',
  First = 'first',
  Last = 'last'
}
export interface LumenTourStep {
  id: string
  targetId: string
  title: string
  content: string
  disabled?: boolean
}
export interface LumenTourRect {
  x: number
  y: number
  width: number
  height: number
}
export interface LumenTourTarget {
  id: string
  rect: LumenTourRect
}
export interface LumenTourLayout {
  highlight?: LumenTourRect
  panel: LumenTourRect
}
export enum LumenTourDirection {
  Next = 'next',
  Previous = 'previous'
}
export enum LumenShareKind {
  Text = 'text',
  Link = 'link'
}
export interface LumenShareContent {
  kind: LumenShareKind
  content: string
  title?: string
}
export enum LumenShareError {
  InvalidContent = 'invalid-content',
  Unavailable = 'unavailable',
  PresentationFailed = 'presentation-failed'
}

export function lumenMenuItemsValid(items: LumenMenuItem[]): boolean {
  const ids = new Set<string>()
  for (const item of items) {
    if (item.id.trim().length === 0 || item.label.trim().length === 0 || ids.has(item.id)) return false
    ids.add(item.id)
  }
  return true
}
export function lumenMenuCanActivate(items: LumenMenuItem[], id: string, disabled: boolean): boolean {
  return !disabled && lumenMenuItemsValid(items) && items.some(item => item.id === id && item.disabled !== true)
}
export function lumenCommandGroupsValid(groups: LumenCommandGroup[]): boolean {
  const groupIds = new Set<string>()
  const itemIds = new Set<string>()
  for (const group of groups) {
    if (group.id.trim().length === 0 || groupIds.has(group.id)) return false
    groupIds.add(group.id)
    for (const item of group.items) {
      if (item.id.trim().length === 0 || item.label.trim().length === 0 || itemIds.has(item.id)) return false
      itemIds.add(item.id)
    }
  }
  return true
}
export function lumenCommandFilter(groups: LumenCommandGroup[], query: string): LumenCommandGroup[] {
  if (!lumenCommandGroupsValid(groups)) return []
  const needle = query.trim().toLowerCase()
  const result: LumenCommandGroup[] = []
  for (const group of groups) {
    const items = group.items.filter(item =>
      [item.label, item.detail ?? '', item.shortcut ?? '', ...(item.keywords ?? [])].some(field =>
        field.toLowerCase().includes(needle)
      )
    )
    if (items.length > 0) result.push({ id: group.id, label: group.label, items })
  }
  return result
}
export function lumenCommandActive(
  groups: LumenCommandGroup[],
  query: string,
  id: string
): LumenCommandItem | undefined {
  for (const group of lumenCommandFilter(groups, query)) {
    const item = group.items.find(candidate => candidate.id === id && candidate.disabled !== true)
    if (item !== undefined) return item
  }
  return undefined
}
export function lumenCommandMove(
  groups: LumenCommandGroup[],
  query: string,
  id: string,
  direction: LumenCommandDirection
): string | undefined {
  const items = lumenCommandFilter(groups, query)
    .flatMap(group => group.items)
    .filter(item => item.disabled !== true)
  if (items.length === 0) return undefined
  if (direction === LumenCommandDirection.First) return items[0]?.id
  if (direction === LumenCommandDirection.Last) return items[items.length - 1]?.id
  const current = items.findIndex(item => item.id === id)
  if (current < 0) return items[direction === LumenCommandDirection.Previous ? items.length - 1 : 0]?.id
  return items[(current + (direction === LumenCommandDirection.Next ? 1 : -1) + items.length) % items.length]?.id
}
export function lumenTourStepsValid(steps: LumenTourStep[]): boolean {
  const ids = new Set<string>()
  for (const step of steps) {
    if (
      step.id.trim().length === 0 ||
      step.targetId.trim().length === 0 ||
      step.title.trim().length === 0 ||
      ids.has(step.id)
    )
      return false
    ids.add(step.id)
  }
  return true
}
export function lumenTourStep(steps: LumenTourStep[], index: number): LumenTourStep | undefined {
  return lumenTourStepsValid(steps) && Number.isInteger(index) && index >= 0 ? steps[index] : undefined
}
export function lumenTourMove(
  steps: LumenTourStep[],
  index: number,
  direction: LumenTourDirection
): number | undefined {
  const current = lumenTourStep(steps, index)
  if (current === undefined || current.disabled === true) return undefined
  const delta = direction === LumenTourDirection.Next ? 1 : -1
  for (let next = index + delta; next >= 0 && next < steps.length; next += delta) {
    if (steps[next]?.disabled !== true) return next
  }
  return undefined
}
function validRect(rect: LumenTourRect): boolean {
  return (
    [rect.x, rect.y, rect.width, rect.height, rect.x + rect.width, rect.y + rect.height].every(Number.isFinite) &&
    rect.width > 0 &&
    rect.height > 0
  )
}
/** Target rectangles are relative to the dialog's content viewport, in vp. */
export function lumenTourLayout(
  anchor: LumenTourRect | undefined,
  width: number,
  height: number
): LumenTourLayout | undefined {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 48 || height < 48) return undefined
  const panelWidth = Math.min(320, width - 24)
  const panelHeight = Math.min(240, height - 24)
  if (anchor !== undefined && validRect(anchor)) {
    const x = Math.max(0, anchor.x)
    const y = Math.max(0, anchor.y)
    const right = Math.min(width, anchor.x + anchor.width)
    const bottom = Math.min(height, anchor.y + anchor.height)
    if (right > x && bottom > y) {
      const below = height - 12 - bottom - 8
      const above = y - 20
      if (Math.max(below, above) >= 88) {
        const h = Math.min(panelHeight, Math.max(below, above))
        return {
          highlight: { x, y, width: right - x, height: bottom - y },
          panel: {
            x: Math.min(Math.max(12, x), width - 12 - panelWidth),
            y: below >= h ? bottom + 8 : y - 8 - h,
            width: panelWidth,
            height: h
          }
        }
      }
    }
  }
  return {
    panel: { x: (width - panelWidth) / 2, y: (height - panelHeight) / 2, width: panelWidth, height: panelHeight }
  }
}
export function lumenTourTarget(targets: LumenTourTarget[], id: string): LumenTourRect | undefined {
  const matches = targets.filter(target => target.id === id)
  return matches.length === 1 ? matches[0]?.rect : undefined
}
function utf8Length(value: string): number {
  let bytes = 0
  for (const char of value) {
    const point = char.codePointAt(0) ?? 0
    if (point <= 0x7f) bytes += 1
    else if (point <= 0x7ff) bytes += 2
    else if (point <= 0xffff) bytes += 3
    else bytes += 4
  }
  return bytes
}
/** Keep the plain-text/link payload below ShareKit's 200 KB IPC limit, with metadata headroom. */
export function lumenShareContentValid(value: LumenShareContent): boolean {
  if (value.content.trim().length === 0 || utf8Length(value.content) + utf8Length(value.title ?? '') > 180000)
    return false
  if (value.kind === LumenShareKind.Text) return true
  if (value.kind !== LumenShareKind.Link || value.content.trim() !== value.content) return false
  for (const char of value.content) {
    const code = char.charCodeAt(0)
    if (code <= 0x20 || code === 0x7f) return false
  }
  const lower = value.content.toLowerCase()
  let start = -1
  if (lower.startsWith('https://')) start = 8
  else if (lower.startsWith('http://')) start = 7
  if (start < 0) return false
  const authority = value.content.slice(start).split(/[/?#]/u)[0] ?? ''
  return authority.length > 0 && !authority.includes('@')
}
