import { useSyncExternalStore } from 'react'
import type { Route } from '../types'

export function parseRoute(hash: string): Route {
  const value = hash.replace(/^#\/?/, '')
  if (value === 'projects' || value === 'team' || value === 'settings') return value
  return 'dashboard'
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashRoute(): Route {
  return useSyncExternalStore(
    subscribe,
    () => parseRoute(window.location.hash),
    () => 'dashboard'
  )
}

export function routeHref(route: Route): string {
  return `#/${route}`
}
