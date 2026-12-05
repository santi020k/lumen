import { useEffect, useState } from 'react'

export type Route = 'dashboard' | 'projects' | 'settings'

export interface RouteLink {
  href: `#/${Route}`
  icon: 'dashboard' | 'projects' | 'settings'
  label: string
  route: Route
}

export const routeLinks: readonly RouteLink[] = [
  { href: '#/dashboard', icon: 'dashboard', label: 'Dashboard', route: 'dashboard' },
  { href: '#/projects', icon: 'projects', label: 'Projects', route: 'projects' },
  { href: '#/settings', icon: 'settings', label: 'Settings', route: 'settings' }
]

/** Returns the route for a `#/route` hash, or undefined for any other fragment (such as `#main`). */
const parseRoute = (hash: string): Route | undefined => {
  if (hash === '' || hash === '#' || hash === '#/') return 'dashboard'

  const match = /^#\/(dashboard|projects|settings)\/?$/.exec(hash)
  const value = match?.[1]

  return value === 'dashboard' || value === 'projects' || value === 'settings' ? value : undefined
}

/** Minimal hash router: `#/dashboard`, `#/projects` and `#/settings`. Other fragments are ignored. */
export const useHashRoute = (): Route => {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash) ?? 'dashboard')

  useEffect(() => {
    const update = () => {
      const next = parseRoute(window.location.hash)

      if (next) setRoute(next)
    }

    window.addEventListener('hashchange', update)

    return () => window.removeEventListener('hashchange', update)
  }, [])

  return route
}
