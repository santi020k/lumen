import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * The platform reduce-motion preference: `undefined` until the platform answers, then the answer and every
 * later change. A change that arrives before the query answers wins over it, and a failed query reads as
 * reduced motion. Animations that play once on mount use it to hold their starting frame instead of jumping
 * to the end. Internal to the package.
 */
export const useLumenMotionPreference = (): boolean | undefined => {
  const [reduced, setReduced] = useState<boolean | undefined>(undefined)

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
        // Keep the conservative no-animation fallback.
        if (active && !changed) setReduced(true)
      })

    return () => {
      active = false

      subscription.remove()
    }
  }, [])

  return reduced
}

/**
 * Tracks the platform reduce-motion preference, defaulting to no animation until it is known.
 * Internal to the package.
 */
export const useLumenReducedMotion = (): boolean => useLumenMotionPreference() ?? true
