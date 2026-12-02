import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * Tracks the platform reduce-motion preference, defaulting to no animation until it is known.
 * Internal to the package.
 */
export const useLumenReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(true)

  useEffect(() => {
    let active = true
    let changed = false

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true

      setReduced(value)
    })

    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active && !changed) setReduced(value)

        return value
      })
      .catch(() => {
        /* Keep the conservative no-animation fallback. */
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [])

  return reduced
}
