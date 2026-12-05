import { useSyncExternalStore } from 'react'

export type Route = 'dashboard' | 'projects' | 'team' | 'settings'

export const routes: ReadonlyArray<{ id: Route; label: string; href: string }> = [
  { id: 'dashboard', label: 'Dashboard', href: '#/dashboard' },
  { id: 'projects', label: 'Projects', href: '#/projects' },
  { id: 'team', label: 'Team', href: '#/team' },
  { id: 'settings', label: 'Settings', href: '#/settings' }
]

function parseRoute(hash: string): Route {
  const id = hash.replace(/^#\/?/, '')
  const match = routes.find((route) => route.id === id)
  return match ? match.id : 'dashboard'
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

export function useHashRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => parseRoute(window.location.hash),
    () => 'dashboard'
  )
}
