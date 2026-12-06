export interface LumenAccordionItem {
  id: string
  title: string
  description?: string
  disabled?: boolean
}
export enum LumenAccordionType {
  Single,
  Multiple
}
export enum LumenAccordionVariant {
  Default,
  Flush,
  Hairline
}
export enum LumenAccordionIcon {
  Chevron,
  Plus,
  None
}

export function lumenAccordionValid(items: LumenAccordionItem[]): boolean {
  const ids = new Set<string>()
  for (const item of items) {
    if (item.id.trim().length === 0 || item.title.trim().length === 0 || ids.has(item.id)) return false
    ids.add(item.id)
  }
  return true
}
export function lumenAccordionExpanded(
  items: LumenAccordionItem[],
  expanded: string[],
  type: LumenAccordionType
): string[] {
  if (!lumenAccordionValid(items)) return []
  const ids = new Set(items.map(item => item.id))
  const valid = [...new Set(expanded)].filter(id => ids.has(id))
  return type === LumenAccordionType.Single ? valid.slice(0, 1) : valid
}
export function lumenAccordionToggle(
  items: LumenAccordionItem[],
  expanded: string[],
  id: string,
  type: LumenAccordionType,
  disabled = false
): string[] | undefined {
  if (disabled || !lumenAccordionValid(items)) return undefined
  const item = items.find(candidate => candidate.id === id)
  if (item === undefined || item.disabled === true) return undefined
  const open = lumenAccordionExpanded(items, expanded, type).includes(id)
  if (type === LumenAccordionType.Single) return open ? [] : [id]
  return open ? expanded.filter(value => value !== id) : [...new Set([...expanded, id])]
}
