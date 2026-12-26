import {
  type ComponentRef,
  memo,
  type ReactElement,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useState
} from 'react'
import { Animated, Easing, type LayoutChangeEvent, Platform, View, type ViewStyle } from 'react-native'

import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'

interface LumenExpandableContentProps {
  children: () => ReactNode
  contentContainerStyle?: ViewStyle
  expanded: boolean
}

// Keep the last open body during exit. A closed accordion row may no longer have data to render.
const ExpandableBody = memo(
  function ExpandableBody({ children }: LumenExpandableContentProps): ReactNode {
    return children()
  },
  (previous, next) => !next.expanded || previous.children === next.children
)

/**
 * Disclosure and Accordion measure the padded body inside a clipping frame. At rest the frame
 * returns to natural height, so nested disclosures, text wrapping and other changes flow freely.
 */
export const LumenExpandableContent = ({
  children,
  contentContainerStyle,
  expanded
}: LumenExpandableContentProps): ReactElement | null => {
  const duration = useLumenTheme().durations.standard
  const immediate = useLumenReducedMotion() || duration <= 0
  const target = expanded ? 'open' : 'hidden'
  const [frame, setFrame] = useState<Animated.Value | 'hidden' | 'open'>(target)
  // The latest body height, kept at rest so a close starts from the panel's current size.
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null)
  const progress = typeof frame === 'object' ? frame : null
  const measured = measuredHeight !== null
  // If the panel closes before the first layout, nothing has been revealed yet.
  const snap = immediate || (!expanded && !measured)

  // Start in the requested state. Reuse the same progress when a tap reverses a running transition.
  if (frame !== target && (snap || !progress)) {
    // A fresh open from hidden mounts a new body, so a stale size must not become its target.
    if (frame === 'hidden' && measuredHeight !== null) setMeasuredHeight(null)

    setFrame(snap ? target : new Animated.Value(expanded ? 0 : 1))
  }

  // A single progress value lets nested panels and streaming text resize the body every frame
  // without restarting the transition.
  useLayoutEffect(() => {
    if (!progress || !measured) return

    let active = true
    const animation = Animated.timing(progress, {
      duration,
      easing: Easing.bezier(...lumenEasings.standard),
      toValue: expanded ? 1 : 0,
      // The native driver cannot animate height.
      useNativeDriver: false
    })

    animation.start(({ finished }) => {
      if (active && finished) setFrame(target)
    })

    return () => {
      active = false
      animation.stop()
    }
  }, [duration, expanded, measured, progress, target])

  const setBodyNode = useCallback(
    (instance: ComponentRef<typeof View> | null): void => {
      // Hiding the subtree from assistive technology alone does not block web keyboard focus.
      if (Platform.OS === 'web' && typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement)
        instance.inert = !expanded
    },
    [expanded]
  )

  if (frame === 'hidden') return null

  const onLayout = (event: LayoutChangeEvent): void => {
    // A new size re-renders only this frame; the memoized body keeps its last render.
    setMeasuredHeight(event.nativeEvent.layout.height)
  }

  return (
    <Animated.View
      style={
        progress
          ? {
              height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, measuredHeight ?? 0] }),
              opacity: progress,
              overflow: 'hidden',
              pointerEvents: expanded ? 'auto' : 'none'
            }
          : undefined
      }
    >
      <View
        ref={setBodyNode}
        accessibilityElementsHidden={!expanded}
        aria-hidden={!expanded}
        importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
        onLayout={onLayout}
        // Yoga constrains an in-flow child to the collapsing frame. Pin only the top and sides
        // during motion so the body measures its full height even when the frame is zero tall.
        style={
          progress
            ? [contentContainerStyle, { position: 'absolute', top: 0, left: 0, right: 0 }]
            : contentContainerStyle
        }
      >
        <ExpandableBody expanded={expanded}>{children}</ExpandableBody>
      </View>
    </Animated.View>
  )
}
