import { useCallback, useSyncExternalStore } from 'react'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'

export const ROUTES: { key: Route; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

const isRoute = (value: string): value is Route => ROUTES.some((route) => route.key === value)

const readRoute = (): Route => {
  const value = window.location.hash.replace(/^#\/?/, '')
  return isRoute(value) ? value : 'dashboard'
}

const subscribeHash = (callback: () => void) => {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

/** Minimal hash router: `#/dashboard`, `#/projects`, `#/team`, `#/settings`. */
export const useHashRoute = (): [Route, (route: Route) => void] => {
  const route = useSyncExternalStore(subscribeHash, readRoute, () => 'dashboard' as const)
  const navigate = useCallback((next: Route) => {
    window.location.hash = `/${next}`
  }, [])
  return [route, navigate]
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

const subscribeScheme = (callback: () => void) => {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

export const useSystemPrefersDark = (): boolean =>
  useSyncExternalStore(subscribeScheme, () => window.matchMedia(DARK_QUERY).matches, () => false)
