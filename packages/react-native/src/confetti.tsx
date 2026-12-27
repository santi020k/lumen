import { type ReactElement, useEffect, useState } from 'react'
import { Animated, Easing, Platform, View } from 'react-native'

import { useLumenMotionPreference } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenConfettiProps {
  /** Paper colors. An empty list uses the theme palette. */
  colors?: readonly string[]
  /** Horizontal reach in points on either side of the center. Defaults to 140. */
  radius?: number
}

// Sample each arc once. Every strip shares one clock, including its stagger and fade.
const createStrips = () =>
  Array.from({ length: 22 }, (_, index) => {
    const side = index % 2 === 0 ? 1 : -1
    const delay = (index % 6) * 0.026
    const distance = 0.32 + ((index * 29) % 67) / 100
    const height = 0.3 + ((index * 13) % 41) / 100
    const steps = Array.from({ length: 13 }, (_, step) => step / 12)

    return {
      index,
      inputRange: steps.map(t => delay + t * 0.87),
      opacity: steps.map(t => Math.min(1, t * 12, (1 - t) * 4)),
      rotate: steps.map(t => `${side * (index * 17 + 540 * t)}deg`),
      scaleX: steps.map(t => 0.2 + 0.8 * Math.abs(Math.cos(t * 9 + index))),
      x: steps.map(t => side * distance * t * (2 - t)),
      y: steps.map(t => 0.32 * t - 4 * height * t * (1 - t))
    }
  })

/** A decorative burst from the center of its parent. Change the React key to replay it. */
export const LumenConfetti = ({ colors, radius = 140 }: LumenConfettiProps): ReactElement | null => {
  const theme = useLumenTheme()
  const reduced = useLumenMotionPreference()
  const [strips] = useState(createStrips)
  const [progress] = useState(() => new Animated.Value(0))
  const [done, setDone] = useState(false)

  if (reduced && !done) setDone(true)

  useEffect(() => {
    if (done || reduced !== false) return

    const animation = Animated.timing(progress, {
      duration: 900,
      easing: value => Easing.linear(value),
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start(({ finished }) => {
      if (finished) setDone(true)
    })

    return () => {
      animation.stop()
    }
  }, [done, progress, reduced])

  if (done || reduced !== false) return null

  const reach = Number.isFinite(radius) ? Math.max(0, radius) : 140
  const { accent, brand, success, warning } = theme.colors
  const palette = colors?.length ? colors : [accent, warning, success, brand]

  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ position: 'absolute', top: '50%', left: '50%', width: 0, height: 0 }}
    >
      {strips.map(({ index, inputRange, opacity, rotate, scaleX, x, y }) => {
        const range = { inputRange, extrapolate: 'clamp' } as const

        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              width: 5,
              height: 11,
              borderRadius: 1,
              backgroundColor: palette[(index + Math.floor(index / 4)) % palette.length],
              opacity: progress.interpolate({ ...range, outputRange: opacity }),
              transform: [
                { translateX: progress.interpolate({ ...range, outputRange: x.map(n => n * reach) }) },
                { translateY: progress.interpolate({ ...range, outputRange: y.map(n => n * reach) }) },
                { rotate: progress.interpolate({ ...range, outputRange: rotate }) },
                { scaleX: progress.interpolate({ ...range, outputRange: scaleX }) }
              ]
            }}
          />
        )
      })}
    </View>
  )
}
