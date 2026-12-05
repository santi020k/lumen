import { useSyncExternalStore } from 'react'
import type { Route } from '../types'

export const ROUTES: readonly Route[] = ['dashboard', 'projects', 'settings']

function isRoute(value: string): value is Route {
  return (ROUTES as readonly string[]).includes(value)
}

function readRoute(): Route {
  const value = window.location.hash.replace(/^#\/?/, '')
  return isRoute(value) ? value : 'dashboard'
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashRoute(): Route {
  return useSyncExternalStore(subscribe, readRoute, () => 'dashboard')
}

export function hrefFor(route: Route): string {
  return `#/${route}`
}
