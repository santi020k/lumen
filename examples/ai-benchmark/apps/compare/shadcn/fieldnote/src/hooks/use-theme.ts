import { useEffect, useState, useSyncExternalStore } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const query = '(prefers-color-scheme: dark)'

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(query)
  media.addEventListener('change', onChange)

  return () => media.removeEventListener('change', onChange)
}

function getSystemDark(): boolean {
  return window.matchMedia(query).matches
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>('system')
  const systemDark = useSyncExternalStore(subscribe, getSystemDark, () => false)
  const resolved: ResolvedTheme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolved === 'dark')
    root.style.colorScheme = resolved
  }, [resolved])

  return { preference, resolved, setPreference }
}
