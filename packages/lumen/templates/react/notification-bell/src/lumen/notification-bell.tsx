'use client'

import {
  Alert,
  Badge,
  Button,
  Empty,
  FloatingBadge,
  FormattedDate,
  Icon,
  Link,
  Popover,
  PopoverPanel,
  PopoverTrigger,
  SectionHeader,
  Spinner,
  Stack,
  VisuallyHidden
} from '@santi020k/lumen-react'
import { useLayoutEffect, useRef } from 'react'

import { restoreNotificationRequestFocus } from './notification-bell-events.js'

import {
  type NotificationBellOptions,
  notificationButtonLabel,
  notificationCount,
  notificationDate,
  notificationHref,
  notificationItems
} from './notification-bell-model.js'
import './notification-bell.css'

export interface NotificationBellProps extends NotificationBellOptions {
  onRead: (id: string) => void
  onRetry: () => void
}

/** Controlled recipe: opening the panel never marks items read or saves anything. */
export const NotificationBell = ({
  id,
  snapshot,
  pendingIds = [],
  readError,
  announcement = '',
  allHref,
  onRead,
  onRetry
}: NotificationBellProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const focusedRequest = useRef<HTMLButtonElement | null>(null)
  const rememberFocus = (button: HTMLButtonElement): void => {
    focusedRequest.current = button.ownerDocument.activeElement === button ? button : null
  }

  useLayoutEffect(() => {
    const previous = focusedRequest.current

    if (!previous || (previous.isConnected && !previous.disabled)) return

    restoreNotificationRequestFocus(
      previous,
      rootRef.current?.querySelector<HTMLElement>('[data-notification-focus-target]') ?? null
    )
    focusedRequest.current = null
  })

  const count = notificationCount(snapshot)
  const items = notificationItems(snapshot)
  const all = allHref ? notificationHref(allHref) : undefined

  return (
    <div ref={rootRef} id={id} data-lumen-notification-recipe data-state={snapshot.state}>
      <Popover>
        <PopoverTrigger
          className="lumen-notification-bell__trigger"
          aria-haspopup="dialog"
          aria-label={notificationButtonLabel(count)}
        >
          <Icon name="bell" aria-hidden="true" />
          {count !== undefined && count > 0 && (
            <FloatingBadge className="lumen-notification-bell__count" aria-hidden="true">
              {count > 9 ? '9+' : count}
            </FloatingBadge>
          )}
        </PopoverTrigger>
        <PopoverPanel
          data-notification-focus-target
          tabIndex={-1}
          className="lumen-notification-bell__panel"
          role="dialog"
          aria-labelledby={`${id}-title`}
        >
          <Stack gap="sm" aria-busy={snapshot.state === 'loading'}>
            <SectionHeader id={`${id}-title`} title="Notifications" headingLevel={3} size="sm" />
            {snapshot.state === 'loading' && (
              <Stack direction="horizontal" gap="sm" role="status">
                <Spinner aria-hidden="true" />
                <span>Loading notifications…</span>
              </Stack>
            )}
            {snapshot.state === 'error' && (
              <Alert role="alert">
                <p>{snapshot.message}</p>
                <Button
                  variant="outline"
                  onClick={event => {
                    rememberFocus(event.currentTarget)
                    onRetry()
                  }}
                >
                  Try again
                </Button>
              </Alert>
            )}
            {snapshot.state === 'ready' && items.length === 0 && (
              <Empty variant="compact">
                <p>No notifications yet.</p>
              </Empty>
            )}
            {items.length > 0 && (
              <ul className="lumen-notification-bell__list">
                {items.map(item => {
                  const href = notificationHref(item.href)
                  const date = notificationDate(item.sentAt)
                  const pending = pendingIds.includes(item.id)

                  return (
                    <li key={item.id}>
                      <Stack gap="xs">
                        {href ? <Link href={href}>{item.title}</Link> : <span>{item.title}</span>}
                        <FormattedDate dateTime={date.dateTime}>{date.label}</FormattedDate>
                        <Stack direction="horizontal" align="center" gap="sm" wrap>
                          <Badge variant={item.unread ? 'default' : 'outline'}>{item.unread ? 'Unread' : 'Read'}</Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!item.unread || pending}
                            aria-busy={pending}
                            aria-label={`Mark as read: ${item.title}`}
                            data-notification-read-id={item.id}
                            onClick={event => {
                              rememberFocus(event.currentTarget)
                              onRead(item.id)
                            }}
                          >
                            {pending ? 'Saving…' : 'Mark as read'}
                          </Button>
                        </Stack>
                      </Stack>
                    </li>
                  )
                })}
              </ul>
            )}
            {readError && <Alert role="alert">{readError}</Alert>}
            {all && <Link href={all}>See all notifications</Link>}
          </Stack>
        </PopoverPanel>
      </Popover>
      <VisuallyHidden aria-live="polite" aria-atomic="true">
        {announcement}
      </VisuallyHidden>
    </div>
  )
}
