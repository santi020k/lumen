import type { AriaRole } from 'react'

interface TableRegionAuthoredProps {
  'aria-label'?: string | undefined
  'aria-labelledby'?: string | undefined
  role?: AriaRole | undefined
  tabIndex?: number | undefined
}

/**
 * A sticky header caps the table frame's height and scrolls it, so the frame takes the scroll-cue
 * viewport's region semantics: keyboard users can focus and scroll it, and it has a name. Spread
 * these after the authored props: authored values win, and an explicit `undefined` keeps the default.
 */
export const stickyTableRegionProps = (props: TableRegionAuthoredProps) => ({
  'aria-label': props['aria-label'] ?? (props['aria-labelledby'] ? undefined : 'Table'),
  role: props.role ?? 'region',
  tabIndex: props.tabIndex ?? 0
})
