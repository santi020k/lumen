import { useEffect, useState } from 'react'

export type ResolvedTheme = 'light' | 'dark'

const QUERY = '(prefers-color-scheme: dark)'

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(QUERY).matches ? 'dark' : 'light'
}

/** Theme held in memory (starts from the OS setting); applies the `dark` class to <html>. */
export function useTheme() {
  const [theme, setTheme] = useState<ResolvedTheme>(getSystemTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))

  return { theme, toggleTheme }
}
