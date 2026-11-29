export interface LumenBreadcrumbItem<Label = string> {
  label: Label
  /** Link destination. Ignored for the current page item. */
  href?: string | undefined
  /** Marks this item as the current page. Defaults to the last item. */
  current?: boolean | undefined
}

export interface LumenResolvedBreadcrumbItem<Label = string> {
  label: Label
  /** Present only for linked ancestors; the current item never links. */
  href: string | undefined
  current: boolean
}

/**
 * Resolves breadcrumb items to a single current page: the first item marked `current`, otherwise the last
 * item. The current item and items without `href` render as text, never as links.
 */
export const resolveLumenBreadcrumbItems = <Label>(
  items: readonly LumenBreadcrumbItem<Label>[]
): LumenResolvedBreadcrumbItem<Label>[] => {
  const explicit = items.findIndex(item => item.current === true)
  const currentIndex = explicit === -1 ? items.length - 1 : explicit

  return items.map((item, index) => {
    const current = index === currentIndex

    return { label: item.label, href: current || !item.href ? undefined : item.href, current }
  })
}
