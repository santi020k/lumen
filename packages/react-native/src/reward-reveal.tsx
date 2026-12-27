import { type ReactElement, type ReactNode, useEffect, useState } from 'react'
import { Animated, Easing, Platform, View, type ViewProps } from 'react-native'

import { useLumenAccessibilityAnnouncement } from './accessibility-announcement.js'
import { LumenConfetti } from './confetti.js'
import { LumenText } from './foundation-primitives.js'
import { useLumenMotionPreference } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenRewardRevealProps extends Pick<ViewProps, 'style' | 'testID'> {
  /** Optional localized description of the revealed reward. */
  announcement?: string
  children: ReactNode
  /** Launch paper once the reward lands. */
  confetti?: boolean
  cover: ReactNode
  /** The app owns the unlock action. Initially open rewards render in their final state. */
  revealed: boolean
}

type Phase = 'closed' | 'opening' | 'landed' | 'open'

/** One timeline keeps the cover shake, handoff, lift and landing in sync. */
export const LumenRewardReveal = ({
  announcement = '',
  children,
  confetti = false,
  cover,
  revealed,
  style,
  testID
}: LumenRewardRevealProps): ReactElement => {
  const theme = useLumenTheme()
  const reduced = useLumenMotionPreference()
  const [phase, setPhase] = useState<Phase>(revealed ? 'open' : 'closed')
  const [progress] = useState(() => new Animated.Value(0))
  const duration = theme.durations.scene

  if (!revealed && phase !== 'closed') setPhase('closed')
  else if (revealed && phase === 'closed') setPhase(reduced === false ? 'opening' : 'open')
  else if (phase === 'opening' && reduced) setPhase('open')

  useEffect(() => {
    if (phase !== 'opening') return

    let active = true
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      duration,
      easing: value => Easing.linear(value),
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start(({ finished }) => {
      if (active && finished) setPhase('landed')
    })

    return () => {
      active = false
      animation.stop()
      progress.setValue(0)
    }
  }, [duration, phase, progress])

  const opening = phase === 'opening'
  const visible = revealed && !opening
  useLumenAccessibilityAnnouncement(visible ? announcement : '', 'polite')

  return (
    <View
      style={[
        { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', minHeight: confetti ? 144 : 72 },
        style
      ]}
      testID={testID}
    >
      {phase === 'closed' || opening ? (
        <Animated.View
          aria-hidden={opening}
          accessibilityElementsHidden={opening}
          importantForAccessibility={opening ? 'no-hide-descendants' : 'auto'}
          pointerEvents={opening ? 'none' : 'auto'}
          style={
            opening && {
              position: 'absolute',
              opacity: progress.interpolate({ inputRange: [0, 0.32, 0.44, 1], outputRange: [1, 1, 0, 0] }),
              transform: [
                {
                  rotate: progress.interpolate({
                    inputRange: [0, 0.08, 0.16, 0.24, 0.32, 0.44, 1],
                    outputRange: ['0deg', '-3deg', '5deg', '-8deg', '9deg', '0deg', '0deg']
                  })
                },
                { scale: progress.interpolate({ inputRange: [0, 0.3, 0.44, 1], outputRange: [1, 1.12, 0.82, 0.82] }) }
              ]
            }
          }
        >
          {cover}
        </Animated.View>
      ) : null}
      {opening ? (
        <Animated.View
          accessibilityElementsHidden
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 80,
            height: 80,
            borderRadius: theme.radii.full,
            borderColor: theme.colors.accent,
            borderWidth: 3,
            opacity: progress.interpolate({ inputRange: [0, 0.32, 0.43, 0.8, 1], outputRange: [0, 0, 0.72, 0, 0] }),
            transform: [
              { scale: progress.interpolate({ inputRange: [0, 0.32, 0.8, 1], outputRange: [0.1, 0.1, 1.6, 1.6] }) }
            ]
          }}
        />
      ) : null}
      {revealed ? (
        <Animated.View
          aria-hidden={opening}
          accessibilityElementsHidden={opening}
          importantForAccessibility={opening ? 'no-hide-descendants' : 'auto'}
          pointerEvents={opening ? 'none' : 'auto'}
          style={
            opening && {
              opacity: progress.interpolate({ inputRange: [0, 0.34, 0.46, 1], outputRange: [0, 0, 1, 1] }),
              transform: [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 0.34, 0.62, 0.85, 1],
                    outputRange: [28, 28, -6, 0, 0]
                  })
                },
                {
                  rotate: progress.interpolate({
                    inputRange: [0, 0.34, 0.62, 0.85, 1],
                    outputRange: ['-18deg', '-18deg', '5deg', '0deg', '0deg']
                  })
                },
                {
                  scale: progress.interpolate({
                    inputRange: [0, 0.34, 0.6, 0.76, 0.9, 1],
                    outputRange: [0.2, 0.2, 1.15, 0.96, 1, 1]
                  })
                }
              ]
            }
          }
        >
          {children}
        </Animated.View>
      ) : null}
      {confetti && phase === 'landed' && !reduced ? <LumenConfetti radius={104} /> : null}
      {Platform.OS !== 'ios' && announcement ? (
        <LumenText
          accessibilityLiveRegion="polite"
          aria-live="polite"
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
        >
          {visible ? announcement : ''}
        </LumenText>
      ) : null}
    </View>
  )
}
