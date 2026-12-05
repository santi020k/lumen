import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

// Web parity: `prefers-contrast: more` turns the brand fill off, and forced colors drop it.
const webContrastQuery = '(prefers-contrast: more), (forced-colors: active)'

type ContrastListener = (enabled: boolean) => void

const subscribeWebContrast = (listener: ContrastListener): (() => void) | undefined => {
  if (typeof matchMedia !== 'function') return undefined

  const query = matchMedia(webContrastQuery)

  const handleChange = (event: MediaQueryListEvent): void => {
    listener(event.matches)
  }

  listener(query.matches)
  query.addEventListener('change', handleChange)

  return () => {
    query.removeEventListener('change', handleChange)
  }
}

// Android reports High contrast text; iOS reports Increase Contrast as darker system colors.
const subscribeNativeContrast = (listener: ContrastListener): (() => void) | undefined => {
  const android = Platform.OS === 'android'

  if (!android && Platform.OS !== 'ios') return undefined

  let changed = false

  const handleChange = (enabled: boolean): void => {
    changed = true

    listener(enabled)
  }

  const subscription = android
    ? AccessibilityInfo.addEventListener('highTextContrastChanged', handleChange)
    : AccessibilityInfo.addEventListener('darkerSystemColorsChanged', handleChange)

  const query = android
    ? AccessibilityInfo.isHighTextContrastEnabled()
    : AccessibilityInfo.isDarkerSystemColorsEnabled()

  query
    .then(enabled => {
      if (!changed) listener(enabled)

      return enabled
    })
    .catch(() => {
      /* Hosts without the native module keep the gradient, which already meets text contrast. */
    })

  return () => {
    subscription.remove()
  }
}

/**
 * Tracks the platform's increased-contrast setting: Android high contrast text, iOS Increase
 * Contrast, and `prefers-contrast: more` or forced colors on the web renderer. It reports `false`
 * until the setting is known. Internal to the package.
 */
export const useLumenIncreasedContrast = (): boolean => {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    let active = true

    const update = (value: boolean): void => {
      if (active) setEnabled(value)
    }

    const unsubscribe = Platform.OS === 'web' ? subscribeWebContrast(update) : subscribeNativeContrast(update)

    return () => {
      active = false

      unsubscribe?.()
    }
  }, [])

  return enabled
}
