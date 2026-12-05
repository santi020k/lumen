import { createContext, use } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export const DensityContext = createContext<Density>('comfortable')

/** Card density that follows the Appearance setting. */
export const useDensity = (): Density => use(DensityContext)

export interface Profile {
  name: string
  email: string
}

export interface NotificationSettings {
  projectUpdates: boolean
  budgetAlerts: boolean
  mentions: boolean
  weeklyDigest: boolean
  dueDateReminders: boolean
}

export const defaultProfile: Profile = { email: 'ana.rios@fieldnote.app', name: 'Ana Ríos' }

export const defaultNotifications: NotificationSettings = {
  budgetAlerts: true,
  dueDateReminders: true,
  mentions: true,
  projectUpdates: true,
  weeklyDigest: false
}
