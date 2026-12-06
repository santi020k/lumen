import { useCallback, useSyncExternalStore } from 'react'
// `dayjs` is not a direct dependency of this project, so it can't be imported by name.
// antd's DatePicker needs dayjs values; use the exact copy antd installs.
import dayjs from '../node_modules/.pnpm/dayjs@1.11.23/node_modules/dayjs/esm/index.js'
import type { Member, ProjectStatus } from './data'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'
export type ThemeMode = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  'at-risk': 'At risk',
  done: 'Done'
}

export const STATUS_BADGE: Record<ProjectStatus, 'default' | 'processing' | 'warning' | 'success'> = {
  planning: 'default',
  active: 'processing',
  'at-risk': 'warning',
  done: 'success'
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (value: number): string => currency.format(value)

export const toDayjs = (iso: string) => dayjs(iso)

const dateFormat = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
export const formatDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`))

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export function relativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return relative.format(seconds, 'second')
}

export const memberName = (list: Member[], id: string): string => list.find((m) => m.id === id)?.name ?? 'Unknown'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    [query]
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

const parseRoute = (): Route => {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return hash === 'projects' || hash === 'team' || hash === 'settings' ? hash : 'dashboard'
}

const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute(): [Route, (route: Route) => void] {
  const route = useSyncExternalStore(subscribeHash, parseRoute)
  return [route, (next) => { window.location.hash = `#/${next}` }]
}
