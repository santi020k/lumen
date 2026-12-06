import type { ProjectStatus } from '../data'

export const STATUS_OPTIONS: readonly ProjectStatus[] = ['planning', 'active', 'at-risk', 'done']

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export function isProjectStatus(value: string): value is ProjectStatus {
  return (STATUS_OPTIONS as readonly string[]).includes(value)
}
