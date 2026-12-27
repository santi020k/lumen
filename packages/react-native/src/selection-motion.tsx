import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Platform, type ViewStyle } from 'react-native'

import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

/** Peak scale of a newly checked tile. Internal to the package. */
const lumenSelectionPopScale = 1.05

interface LumenSelectionPopProps {
  /** Plays the pop; false while disabled. Turning it off mid-pop settles the tile. */
  active: boolean
  checked: boolean
  children: ReactNode
  /** Outer layout for the tile, such as a share of a horizontal row. */
  style?: ViewStyle | null | undefined
}

/**
 * Scales a tile up to `lumenSelectionPopScale` when it becomes checked, then springs it back. It never
 * plays on mount, on uncheck, while inactive, or with Reduce Motion, and it settles at once when any of
 * those apply mid-pop. Internal to the package.
 */
export const LumenSelectionPop = ({ active, checked, children, style }: LumenSelectionPopProps): ReactElement => {
  const theme = useLumenTheme()
  const reduced = useLumenReducedMotion()
  const [scale] = useState(() => new Animated.Value(1))
  // Starts at the mounted state, so a tile that mounts checked does not pop.
  const previous = useRef(checked)
  const motion = useRef<Animated.CompositeAnimation | undefined>(undefined)
  const duration = theme.durations.fast

  useEffect(() => {
    const wasChecked = previous.current

    previous.current = checked

    if (checked && active && !reduced) {
      if (wasChecked) return

      const pop = Animated.sequence([
        Animated.timing(scale, { duration, toValue: lumenSelectionPopScale, useNativeDriver: Platform.OS !== 'web' }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: Platform.OS !== 'web' })
      ])
      const running = motion.current

      motion.current = pop

      running?.stop()
      scale.setValue(1)

      pop.start(() => {
        if (motion.current === pop) motion.current = undefined
      })

      return
    }

    const running = motion.current

    if (!running) return

    motion.current = undefined

    running.stop()
    scale.setValue(1)
  }, [active, checked, duration, reduced, scale])

  useEffect(
    () => () => {
      const running = motion.current

      motion.current = undefined

      running?.stop()
    },
    []
  )

  return <Animated.View style={{ ...style, transform: [{ scale }] }}>{children}</Animated.View>
}
