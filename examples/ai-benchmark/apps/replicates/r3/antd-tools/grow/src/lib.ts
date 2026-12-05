import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { ProjectStatus } from './data'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'
export type Access = 'admin' | 'editor' | 'viewer'
export type ThemeMode = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export interface NotificationPrefs {
  updates: boolean
  budget: boolean
  reminders: boolean
  digest: boolean
}

export interface Profile {
  name: string
  email: string
}

export const pages: { key: Page; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

export const statusLabels: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const statusOptions = (Object.keys(statusLabels) as ProjectStatus[]).map(value => ({
  value,
  label: statusLabels[value]
}))

export const accessLabels: Record<Access, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer'
}

export const accessOptions = (Object.keys(accessLabels) as Access[]).map(value => ({
  value,
  label: accessLabels[value]
}))

const parsePage =(hash: string): Page => {
  const key = hash.replace(/^#\/?/, '')
  return pages.find(p => p.key === key)?.key ?? 'dashboard'
}

export function usePage(): [Page, (page: Page) => void] {
  const [page, setPage] = useState<Page>(() => parsePage(window.location.hash))

  useEffect(() => {
    const onHash = () => setPage(parsePage(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = useCallback((next: Page) => {
    window.location.hash = `#/${next}`
    setPage(next)
  }, [])

  return [page, navigate]
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query]
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (n: number): string => money.format(n)

const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFmt.format(new Date(`${iso}T00:00:00Z`))

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function relativeTime(iso: string, now: number = Date.now()): string {
  const diffMs = new Date(iso).getTime() - now
  const minutes = Math.round(diffMs / 60000)
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour')
  return rtf.format(Math.round(hours / 24), 'day')
}
