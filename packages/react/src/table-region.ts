/**
 * A sticky header caps the table frame's height and scrolls it, so the frame takes the scroll-cue
 * viewport's region semantics: keyboard users can focus and scroll it, and it has a name. Spread
 * the authored props after these so their `role`, `tabIndex` and names win.
 */
export const stickyTableRegionProps = (label: string | undefined, labelledBy: string | undefined) => ({
  'aria-label': label ?? (labelledBy ? undefined : 'Table'),
  role: 'region',
  tabIndex: 0
})
