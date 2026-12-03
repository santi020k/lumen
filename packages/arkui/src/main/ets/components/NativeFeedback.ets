import { accessibility } from '@kit.AccessibilityKit'

/** API 12+ native announcement. Message contents never appear in error logs. */
export async function lumenAnnounceFeedback(message: string, bundleName: string): Promise<boolean> {
  if (message.trim().length === 0 || bundleName.trim().length === 0) return false
  const event = new accessibility.EventInfo('announceForAccessibility', bundleName, 'common')
  event.textAnnouncedForAccessibility = message
  try {
    await accessibility.sendAccessibilityEvent(event)
    return true
  } catch {
    return false
  }
}
