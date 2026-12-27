/**
 * Opt-in, first-party usage counts. Nothing is sent unless `PUBLIC_DOTS_ANALYTICS_ENDPOINT` names a path on
 * the site's own origin, and nothing is sent when the browser asks not to be tracked. Events carry only a
 * fixed name plus a component slug or export format from known lists: no URLs, query strings, artwork,
 * settings, identifiers, cookies or timestamps.
 */
export type DotsAnalyticsEvent =
  | { event: 'studio-view' }
  | { event: 'studio-export'; format: DotsExportFormat }
  | { event: 'component-view'; component: string }

export const dotsExportFormats = ['PNG', 'SVG', 'Animated SVG', 'GIF', 'Video', 'HTML', 'Social'] as const

export type DotsExportFormat = (typeof dotsExportFormats)[number]

/**
 * The endpoint path when the configured value is on the page's own origin, otherwise an empty string.
 * Query strings and fragments are dropped so the endpoint can't smuggle page data.
 */
export const resolveAnalyticsEndpoint = (configured: string | undefined, origin: string): string => {
  const value = configured?.trim() ?? ''

  if (!value) return ''

  try {
    const url = new URL(value, origin)

    if (url.origin !== new URL(origin).origin) return ''

    return url.pathname
  } catch {
    return ''
  }
}

/** False when the browser sends Global Privacy Control or Do Not Track. Takes `navigator` in the browser. */
export const analyticsAllowed = (browser: object): boolean => {
  const globalPrivacyControl: unknown = Reflect.get(browser, 'globalPrivacyControl')
  const doNotTrack: unknown = Reflect.get(browser, 'doNotTrack')

  return globalPrivacyControl !== true && doNotTrack !== '1' && doNotTrack !== 'yes'
}

/** Request options that keep the page address, cookies and other credentials out of every event. */
export const analyticsRequest = (event: DotsAnalyticsEvent): RequestInit => ({
  body: JSON.stringify(event),
  credentials: 'omit',
  headers: { 'Content-Type': 'application/json' },
  keepalive: true,
  method: 'POST',
  mode: 'same-origin',
  redirect: 'error',
  referrerPolicy: 'no-referrer'
})

/** The export event for a Studio export button's label, or `undefined` for anything not on the list. */
export const exportEvent = (label: string | undefined): DotsAnalyticsEvent | undefined => {
  const format = dotsExportFormats.find(item => item === label?.trim())

  return format ? { event: 'studio-export', format } : undefined
}
