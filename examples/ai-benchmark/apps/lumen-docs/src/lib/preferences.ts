import { useEffect, useState, useSyncExternalStore } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'

const darkQuery = '(prefers-color-scheme: dark)'

const subscribeToScheme = (onChange: () => void): (() => void) => {
  const media = window.matchMedia(darkQuery)

  media.addEventListener('change', onChange)

  return () => media.removeEventListener('change', onChange)
}

const getSystemScheme = (): ResolvedTheme => (window.matchMedia(darkQuery).matches ? 'dark' : 'light')

const getServerScheme = (): ResolvedTheme => 'light'

/** Resolves the theme preference, following the operating system when set to "system". */
export const useResolvedTheme = (preference: ThemePreference): ResolvedTheme => {
  const system = useSyncExternalStore(subscribeToScheme, getSystemScheme, getServerScheme)

  return preference === 'system' ? system : preference
}

/** Applies theme and density to the document root, where Lumen reads them. */
export const useDocumentAppearance = (theme: ResolvedTheme, density: Density): void => {
  useEffect(() => {
    const root = document.documentElement

    root.dataset.theme = theme
    root.dataset.uiDensity = density
    root.style.colorScheme = theme
  }, [theme, density])
}

/** Tracks whether a media query matches. */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)

    update()
    media.addEventListener('change', update)

    return () => media.removeEventListener('change', update)
  }, [query])

  return matches
}
