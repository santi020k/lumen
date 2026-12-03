export interface NotificationItem {
  id: string
  title: string
  href: string
  sentAt: string
  unread: boolean
}

export type NotificationSnapshot =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; items: readonly NotificationItem[] }

export interface NotificationBellOptions {
  /** Unique within the document; keep stable across updates. */
  id: string
  snapshot: NotificationSnapshot
  pendingIds?: readonly string[]
  readError?: string
  /** Set once for a meaningful update; leave empty on initial load. */
  announcement?: string
  allHref?: string
}

export const notificationItems = (snapshot: NotificationSnapshot): readonly NotificationItem[] =>
  snapshot.state === 'ready' ? snapshot.items : []

export const notificationCount = (snapshot: NotificationSnapshot): number | undefined =>
  snapshot.state === 'ready' ? snapshot.items.filter(item => item.unread).length : undefined

export const notificationButtonLabel = (count: number | undefined): string =>
  count === undefined || count === 0 ? 'Notifications' : `Notifications, ${count} unread`

/** Link destinations remain host-owned, but executable schemes are never rendered. */
export const notificationHref = (href: string): string | undefined => {
  const value = href.trim()

  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\'))) return value

  try {
    const url = new URL(value)

    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined
  } catch {
    return undefined
  }
}

export const notificationDate = (value: string): { dateTime?: string; label: string } => {
  const instant = new Date(value)

  return Number.isFinite(instant.valueOf())
    ? {
        dateTime: instant.toISOString(),
        label: new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(
          instant
        )
      }
    : { label: 'Date unavailable' }
}
