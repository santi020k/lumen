import { useEffect, useState } from 'react'

export type Page = 'dashboard' | 'projects' | 'team' | 'settings'

const pages: Page[] = ['dashboard', 'projects', 'team', 'settings']

export const pageTitles: Record<Page, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

export function pageHref(page: Page): string {
  return `#/${page}`
}

function pageFromHash(hash: string): Page {
  const name = hash.replace(/^#\/?/, '')
  return pages.find((page) => page === name) ?? 'dashboard'
}

/** Minimal hash router: `#/dashboard`, `#/projects`, `#/team`, `#/settings`. */
export function useHashPage(): Page {
  const [page, setPage] = useState<Page>(() => pageFromHash(window.location.hash))

  useEffect(() => {
    const onHashChange = () => {
      setPage(pageFromHash(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    document.title = `${pageTitles[page]} · Fieldnote`
  }, [page])

  return page
}
