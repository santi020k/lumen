import { useSyncExternalStore } from 'react'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'

export const routes: Array<{ id: Route; label: string; href: string }> = [
  { id: 'dashboard', label: 'Dashboard', href: '#/dashboard' },
  { id: 'projects', label: 'Projects', href: '#/projects' },
  { id: 'team', label: 'Team', href: '#/team' },
  { id: 'settings', label: 'Settings', href: '#/settings' }
]

function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  if (path === 'projects' || path === 'team' || path === 'settings') return path
  return 'dashboard'
}

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export function useHashRoute(): Route {
  return useSyncExternalStore(subscribe, () => parseHash(window.location.hash))
}
