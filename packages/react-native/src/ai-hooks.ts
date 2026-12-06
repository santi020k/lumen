import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'

/**
 * Announces `message` politely on every platform whenever it is non-empty and differs from the last announcement.
 * iOS uses the shared announcement helper and Android an explicit announcement. The web has no announcement API, so
 * the caller also renders `LumenAiLiveRegion` (`ai-shared.tsx`) with the same message.
 */
export const useLumenAiAnnouncement = (message: string): void => {
  useLumenAccessibilityAnnouncement(message, message ? 'polite' : 'off')

  useEffect(() => {
    if (Platform.OS === 'android' && message) AccessibilityInfo.announceForAccessibility(message)
  }, [message])
}

/**
 * Announces a status label politely each time it changes after mount, never on the first render, on every platform.
 * Returns the message to render in `LumenAiLiveRegion`: empty until the label first changes. Visible status text
 * carries no live region of its own, so Android never announces it on mount or when it scrolls into view.
 */
export const useLumenAiChangeAnnouncement = (message: string): string => {
  const [initial] = useState(message)
  const [changed, setChanged] = useState(false)
  const differs = message !== initial

  // Once the message has changed, every later change is announced, including a return to the first value.
  if (differs && !changed) setChanged(true)

  const announced = changed || differs ? message : ''

  useLumenAiAnnouncement(announced)

  return announced
}

/** Press feedback for content whose text or icon color changes while pressed. */
export const useLumenAiPressed = (): { onPressIn: () => void; onPressOut: () => void; pressed: boolean } => {
  const [pressed, setPressed] = useState(false)

  return {
    onPressIn: () => {
      setPressed(true)
    },
    onPressOut: () => {
      setPressed(false)
    },
    pressed
  }
}
