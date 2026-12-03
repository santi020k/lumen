import {
  bindNotificationBellRequests,
  createNotificationLink,
  restoreNotificationRequestFocus
} from './notification-bell-events.js'
import {
  type NotificationBellOptions,
  notificationButtonLabel,
  notificationCount,
  notificationDate,
  notificationHref,
  notificationItems
} from './notification-bell-model.js'
import './notification-bell.css'

const node = (document: Document, tag: string, text?: string, attributes: Record<string, string> = {}): HTMLElement => {
  const element = document.createElement(tag)

  if (text !== undefined) element.textContent = text

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  return element
}

interface NotificationParts {
  trigger: HTMLElement
  count: HTMLElement
  panel: HTMLElement
  body: HTMLElement
  announcement: HTMLElement
}

const instances = new WeakMap<HTMLElement, NotificationParts>()
const createParts = (root: HTMLElement, id: string): NotificationParts => {
  const document = root.ownerDocument
  const popover = node(document, 'lumen-popover')
  const trigger = node(document, 'lumen-button', undefined, {
    'data-ui-trigger': '',
    'aria-controls': `${id}-panel`,
    'aria-haspopup': 'dialog',
    class: 'lumen-notification-bell__trigger',
    variant: 'outline'
  })
  const count = node(document, 'lumen-floating-badge', undefined, {
    class: 'lumen-notification-bell__count',
    'aria-hidden': 'true'
  })
  const icon = node(document, 'lumen-icon', undefined, { name: 'bell', decorative: '' })
  // Native panel markup is the Elements Popover's documented child contract.
  const panel = node(document, 'div', undefined, {
    id: `${id}-panel`,
    class: 'ui-popover__panel lumen-notification-bell__panel',
    role: 'dialog',
    'aria-labelledby': `${id}-title`,
    tabindex: '-1'
  })
  const body = node(document, 'lumen-stack', undefined, { gap: 'sm' })
  const title = node(document, 'lumen-section-header', undefined, {
    id: `${id}-title`,
    heading: 'Notifications',
    'heading-level': '3',
    size: 'sm'
  })
  const announcement = node(document, 'lumen-visually-hidden', undefined, {
    'aria-live': 'polite',
    'aria-atomic': 'true'
  })

  panel.hidden = true
  trigger.append(icon, count)
  panel.append(title, body)
  popover.append(trigger, panel)
  root.replaceChildren(popover, announcement)

  return { trigger, count, panel, body, announcement }
}

const renderItem = (
  root: HTMLElement,
  item: ReturnType<typeof notificationItems>[number],
  pending: boolean
): HTMLElement => {
  const document = root.ownerDocument
  const row = node(document, 'li')
  const stack = node(document, 'lumen-stack', undefined, { gap: 'xs' })
  const href = notificationHref(item.href)
  const title = href ? createNotificationLink(document, item.title, href) : node(document, 'span', item.title)
  const date = notificationDate(item.sentAt)
  const dateWrapper = node(document, 'lumen-formatted-date')
  const time = node(document, 'time', date.label, date.dateTime ? { datetime: date.dateTime } : {})
  const actions = node(document, 'lumen-stack', undefined, {
    direction: 'horizontal',
    align: 'center',
    gap: 'sm',
    wrap: ''
  })
  const badge = node(document, 'lumen-badge', item.unread ? 'Unread' : 'Read', {
    variant: item.unread ? 'default' : 'outline'
  })
  const read = node(document, 'lumen-button', pending ? 'Saving…' : 'Mark as read', {
    variant: 'ghost',
    size: 'sm',
    'aria-label': `Mark as read: ${item.title}`,
    'aria-busy': String(pending),
    'data-notification-read-id': item.id
  })

  if (!item.unread || pending) read.setAttribute('disabled', '')

  dateWrapper.append(time)
  actions.append(badge, read)
  stack.append(title, dateWrapper, actions)
  row.append(stack)

  return row
}

/** Register Elements once in the host. Render fresh application state; the popover shell stays mounted. */
export const renderNotificationBell = (root: HTMLElement, options: NotificationBellOptions): void => {
  const { id, snapshot, pendingIds = [], readError, announcement = '', allHref } = options
  const document = root.ownerDocument
  const parts = instances.get(root) ?? createParts(root, id)
  const active = document.activeElement
  const previousFocus = active instanceof HTMLElement && parts.body.contains(active) ? active : null
  const focusedId = previousFocus?.dataset.notificationReadId
  const count = notificationCount(snapshot)
  const items = notificationItems(snapshot)

  instances.set(root, parts)
  root.id = id
  root.dataset.lumenNotificationRecipe = ''
  root.dataset.state = snapshot.state
  bindNotificationBellRequests(root)
  parts.trigger.setAttribute('aria-label', notificationButtonLabel(count))
  parts.count.hidden = count === undefined || count === 0
  parts.count.textContent = count === undefined ? '' : String(count)

  if (count !== undefined && count > 9) parts.count.textContent = '9+'
  parts.body.setAttribute('aria-busy', String(snapshot.state === 'loading'))
  parts.body.replaceChildren()

  if (snapshot.state === 'loading') parts.body.append(node(document, 'p', 'Loading notifications…', { role: 'status' }))

  if (snapshot.state === 'error') {
    const error = node(document, 'lumen-alert', undefined, { role: 'alert' })
    const retry = node(document, 'lumen-button', 'Try again', { variant: 'outline', 'data-notification-retry': '' })
    error.append(node(document, 'p', snapshot.message), retry)
    parts.body.append(error)
  }

  if (snapshot.state === 'ready' && items.length === 0) {
    parts.body.append(node(document, 'lumen-empty', 'No notifications yet.', { variant: 'compact' }))
  }

  if (items.length > 0) {
    const list = node(document, 'ul', undefined, { class: 'lumen-notification-bell__list' })

    for (const item of items) list.append(renderItem(root, item, pendingIds.includes(item.id)))

    parts.body.append(list)
  }

  if (readError) parts.body.append(node(document, 'lumen-alert', readError, { role: 'alert' }))

  const all = allHref ? notificationHref(allHref) : undefined

  if (all) parts.body.append(createNotificationLink(document, 'See all notifications', all))

  parts.announcement.textContent = announcement

  if (previousFocus) {
    let replacement: HTMLElement | null | undefined

    if (focusedId !== undefined) {
      replacement = Array.from(parts.body.querySelectorAll<HTMLElement>('[data-notification-read-id]')).find(
        button => button.dataset.notificationReadId === focusedId && !button.hasAttribute('disabled')
      )
    } else if (previousFocus.hasAttribute('data-notification-retry')) {
      replacement = parts.body.querySelector<HTMLElement>('[data-notification-retry]')
    }

    restoreNotificationRequestFocus(previousFocus, replacement ?? parts.panel)
  }
}
