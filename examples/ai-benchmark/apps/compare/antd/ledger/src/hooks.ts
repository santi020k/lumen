import { useSyncExternalStore } from 'react'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const subscribeScheme = (callback: () => void) => {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

export const useSystemPrefersDark = (): boolean =>
  useSyncExternalStore(subscribeScheme, () => window.matchMedia(DARK_QUERY).matches, () => false)
