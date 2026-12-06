import type { ProjectStatus } from '@/data'

export const statusOptions: ReadonlyArray<{ value: ProjectStatus; label: string }> = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'at-risk', label: 'At risk' },
  { value: 'done', label: 'Done' }
]

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

/** Badge colour classes; every pair meets WCAG AA contrast in both themes. */
export const statusBadgeClasses: Record<ProjectStatus, string> = {
  planning: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  active: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  'at-risk': 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  done: 'bg-secondary text-secondary-foreground'
}

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return statusOptions.some((option) => option.value === value)
}
