import type { ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'settings'
export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'mentions' | 'statusChanges' | 'budgetAlerts' | 'dueReminders' | 'weeklyDigest'
export type NotificationSettings = Record<NotificationKey, boolean>

export interface ProjectDraft {
  name: string
  ownerId: string
  status: ProjectStatus
  dueDate: string
  budget: number
  description: string
}
