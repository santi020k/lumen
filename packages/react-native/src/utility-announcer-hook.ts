import { useCallback, useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

export type LumenAnnouncementPoliteness = 'assertive' | 'polite'

export interface LumenAnnouncement {
  /** Increments on every announcement, so the same message can be announced again. */
  id: number
  message: string
  politeness: LumenAnnouncementPoliteness
}

export interface LumenAnnouncer {
  announce: (message: string, politeness?: LumenAnnouncementPoliteness) => void
  announcement: LumenAnnouncement | null
}

/**
 * Announces status messages. iOS queues polite messages and interrupts for assertive ones; Android announces
 * through `announceForAccessibility`. The web has no announcement API, so the caller renders
 * `LumenAnnouncerRegion` with the returned announcement. Internal to the package.
 */
export const useLumenAnnouncer = (): LumenAnnouncer => {
  const [announcement, setAnnouncement] = useState<LumenAnnouncement | null>(null)

  useEffect(() => {
    if (!announcement || Platform.OS === 'web') return

    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibilityWithOptions(announcement.message, {
        queue: announcement.politeness === 'polite'
      })
    } else {
      AccessibilityInfo.announceForAccessibility(announcement.message)
    }
  }, [announcement])

  const announce = useCallback((message: string, politeness: LumenAnnouncementPoliteness = 'polite') => {
    if (!message.trim()) return

    setAnnouncement(current => ({ id: (current?.id ?? 0) + 1, message, politeness }))
  }, [])

  return { announce, announcement }
}
