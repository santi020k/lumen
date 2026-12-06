import { accessibility } from '@kit.AccessibilityKit'

/** Platform announcements never include field values in diagnostics. */
export function announceLumenFormMessage(message: string, bundleName: string): void {
  if (message.trim().length === 0 || bundleName.length === 0) return
  const event = new accessibility.EventInfo('announceForAccessibility', bundleName, 'common')
  event.textAnnouncedForAccessibility = message
  accessibility.sendAccessibilityEvent(event).catch(() => {
    // The same status remains visible and accessible when platform delivery is unavailable.
    console.warn('Lumen: form accessibility announcement could not be delivered.')
  })
}
