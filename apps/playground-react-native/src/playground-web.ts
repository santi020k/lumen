import { Linking, Platform } from 'react-native'

/** Reads a deterministic launch parameter from the web preview URL; native targets have none. */
export const getWebQueryParameter = (name: string): string => {
  if (Platform.OS !== 'web' || typeof globalThis.location === 'undefined') return ''

  return new URLSearchParams(globalThis.location.search).get(name) ?? ''
}

export const updateWebQueryParameter = (name: string, value: string): void => {
  if (Platform.OS !== 'web' || typeof globalThis.history === 'undefined' || typeof globalThis.location === 'undefined')
    return

  const url = new URL(globalThis.location.href)

  if (value) url.searchParams.set(name, value)
  else url.searchParams.delete(name)

  globalThis.history.replaceState(null, '', url)
}

export const getInitialComponentQuery = (): string => getWebQueryParameter('component')

export const isEmbeddedPreview = (): boolean => getWebQueryParameter('embed') === 'true'

export const openExternalURL = (url: string): void => {
  Linking.openURL(url).catch(() => undefined)
}
