import { useSyncExternalStore } from 'react'

export type Route = 'dashboard' | 'projects' | 'settings'

export const routes: Array<{ id: Route; label: string; icon: 'layout-dashboard' | 'folder' | 'settings' }> = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'settings', label: 'Settings', icon: 'settings' }
]

const parseRoute = (hash: string): Route => {
  const value = hash.replace(/^#\/?/, '')
  return value === 'projects' || value === 'settings' ? value : 'dashboard'
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export const useHashRoute = (): Route =>
  useSyncExternalStore(
    subscribe,
    () => parseRoute(window.location.hash),
    () => 'dashboard'
  )

export const routeHref = (route: Route): string => `#/${route}`
