export type PageId = 'dashboard' | 'projects' | 'settings'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'projectUpdates' | 'budgetAlerts' | 'mentions' | 'weeklyDigest' | 'productNews'

export type NotificationPreferences = Record<NotificationKey, boolean>
