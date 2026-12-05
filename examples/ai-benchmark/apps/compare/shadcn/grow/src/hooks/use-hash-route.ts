import { useSyncExternalStore } from 'react'

export const routes = ['dashboard', 'projects', 'team', 'settings'] as const

export type Route = (typeof routes)[number]

export const routeLabels: Record<Route, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

function isRoute(value: string): value is Route {
  return (routes as readonly string[]).includes(value)
}

function readRoute(): Route {
  const value = window.location.hash.replace(/^#\/?/, '')

  return isRoute(value) ? value : 'dashboard'
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)

  return () => window.removeEventListener('hashchange', onChange)
}

export function routeHref(route: Route): string {
  return `#/${route}`
}

/** Minimal hash router: `#/dashboard`, `#/projects`, `#/team`, `#/settings`. */
export function useHashRoute(): Route {
  return useSyncExternalStore(subscribe, readRoute, () => 'dashboard')
}
