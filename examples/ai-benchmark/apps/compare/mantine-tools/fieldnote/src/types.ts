import type { ProjectStatus } from './data'

export type Page = 'dashboard' | 'projects' | 'settings'

export type Density = 'comfortable' | 'compact'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'mentions' | 'statusChanges' | 'budgetAlerts' | 'weeklyDigest' | 'productNews'

export type NotificationSettings = Record<NotificationKey, boolean>

export const STATUS_OPTIONS: { value: ProjectStatus; label: string; color: string }[] = [
  { value: 'planning', label: 'Planning', color: 'gray' },
  { value: 'active', label: 'Active', color: 'blue' },
  { value: 'at-risk', label: 'At risk', color: 'yellow' },
  { value: 'done', label: 'Done', color: 'green' }
]

export function isProjectStatus(value: string): value is ProjectStatus {
  return STATUS_OPTIONS.some((option) => option.value === value)
}
