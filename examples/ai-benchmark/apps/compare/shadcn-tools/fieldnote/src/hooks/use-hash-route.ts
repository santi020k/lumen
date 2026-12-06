import { useEffect, useState } from 'react'

export type Route = 'dashboard' | 'projects' | 'settings'

export const routes: Array<{ id: Route; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'settings', label: 'Settings' }
]

function parseHash(hash: string): Route {
  const id = hash.replace(/^#\/?/, '')
  const match = routes.find((route) => route.id === id)
  return match ? match.id : 'dashboard'
}

export function routeHref(route: Route): string {
  return `#/${route}`
}

/** Minimal hash router: `#/dashboard`, `#/projects`, `#/settings`. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return route
}
