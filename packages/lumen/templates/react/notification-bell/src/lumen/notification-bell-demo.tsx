'use client'

import { useState } from 'react'

import { NotificationBell } from './notification-bell.js'
import type { NotificationSnapshot } from './notification-bell-model.js'

const initial: NotificationSnapshot = {
  state: 'ready',
  items: [
    { id: 'invite', title: 'Workspace invitation', href: '/invitations', sentAt: '2026-12-01T09:30:00Z', unread: true }
  ]
}

/** Local demonstration only. Replace callbacks with application services and handle their failures. */
export const NotificationBellDemo = () => {
  const [snapshot, setSnapshot] = useState(initial)
  const [announcement, setAnnouncement] = useState('')

  return (
    <NotificationBell
      id="workspace-notifications"
      snapshot={snapshot}
      announcement={announcement}
      onRetry={() => {
        setSnapshot(initial)
      }}
      onRead={id => {
        setSnapshot(current =>
          current.state === 'ready'
            ? { state: 'ready', items: current.items.map(item => (item.id === id ? { ...item, unread: false } : item)) }
            : current
        )
        setAnnouncement('Notification marked as read.')
      }}
    />
  )
}
