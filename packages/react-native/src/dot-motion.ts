import { type ComponentRef, type Ref, type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { Animated, AppState, Dimensions, Platform, type View } from 'react-native'

import type { LumenViewRef } from './native-ref-types.js'
import { type LumenAnnouncement, useLumenAnnouncer } from './utility-announcer-hook.js'
import { isLumenAppStateInactive } from './utility-recipes.js'

export type LumenDotView = ComponentRef<typeof View>

/** The native driver runs every loop, so a pending screen costs no JavaScript per frame. */
export const usesLumenDotNativeDriver = Platform.OS !== 'web'

/** The curves are in the values the animations drive, so time itself runs evenly. */
export const lumenDotLinear = (progress: number): number => progress

/** How often a running loop checks whether it is still on screen, in milliseconds. */
const visibilityInterval = 600

/** Points outside the window where a loop already runs, so it is moving when it scrolls in. */
const visibilityMargin = 80

/**
 * Whether a loop may run: the app is in front and the view is inside the window. React Native has no
 * event for scrolling out of view, so while a loop is wanted the view reports its place twice a
 * second or so. With `isWanted` false nothing is watched.
 */
export const useLumenDotActivity = (viewRef: RefObject<LumenDotView | null>, isWanted: boolean): boolean => {
  const [isInFront, setIsInFront] = useState(() => !isLumenAppStateInactive(AppState.currentState))
  const [isOnScreen, setIsOnScreen] = useState(true)

  useEffect(() => {
    if (!isWanted) return

    const update = (): void => {
      setIsInFront(!isLumenAppStateInactive(AppState.currentState))
    }

    update()

    const subscription = AppState.addEventListener('change', update)

    return () => {
      subscription.remove()
    }
  }, [isWanted])

  useEffect(() => {
    if (!isWanted || !isInFront) return

    const timer = setInterval(() => {
      viewRef.current?.measureInWindow((x, y, width, height) => {
        const screen = Dimensions.get('window')

        setIsOnScreen(
          width > 0 &&
            height > 0 &&
            x < screen.width + visibilityMargin &&
            y < screen.height + visibilityMargin &&
            x + width > -visibilityMargin &&
            y + height > -visibilityMargin
        )
      })
    }, visibilityInterval)

    return () => {
      clearInterval(timer)
    }
  }, [isInFront, isWanted, viewRef])

  return isWanted && isInFront && isOnScreen
}

/** A value that runs from 0 to 1 again and again. It pauses where it is and continues from there. */
export const useLumenDotLoop = (isRunning: boolean, seconds: number): Animated.Value => {
  const [progress] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (!isRunning) return

    let isStopped = false
    let running: Animated.CompositeAnimation | undefined

    const createRun = (start: number): Animated.CompositeAnimation =>
      Animated.timing(progress, {
        duration: seconds * 1000 * (1 - start),
        isInteraction: false,
        easing: lumenDotLinear,
        toValue: 1,
        useNativeDriver: usesLumenDotNativeDriver
      })

    // Only a complete turn may loop. The native driver repeats from the starting value.
    const repeat = (): void => {
      progress.setValue(0)
      running = Animated.loop(createRun(0))
      running.start()
    }

    // Native reads can arrive after a pause, unmount or a subsequent resume.
    progress.stopAnimation(value => {
      if (isStopped) return

      if (value > 0 && value < 1) {
        running = createRun(value)
        running.start(({ finished }) => {
          if (finished && !isStopped) repeat()
        })
      } else repeat()
    })

    return () => {
      isStopped = true
      running?.stop()
    }
  }, [isRunning, progress, seconds])

  return progress
}

/** Announces a label politely when it changes after the first render. */
export const useLumenDotAnnouncement = (label: string | undefined): LumenAnnouncement | null => {
  const { announce, announcement } = useLumenAnnouncer()
  const previousRef = useRef(label)

  useEffect(() => {
    if (previousRef.current === label) return

    previousRef.current = label

    if (label) announce(label)
  }, [announce, label])

  return announcement
}

const assignLumenDotRef = <Instance>(ref: Ref<Instance> | undefined, instance: Instance | null): void => {
  if (typeof ref === 'function') ref(instance)
  else if (ref) ref.current = instance
}

/** Keeps a ref for measuring while the caller's own ref still receives the view. */
export const useLumenDotRootRef = (
  ref: LumenViewRef | undefined
): { attach: (view: LumenDotView | null) => void; viewRef: RefObject<LumenDotView | null> } => {
  const viewRef = useRef<LumenDotView | null>(null)

  const attach = useCallback(
    (view: LumenDotView | null): void => {
      viewRef.current = view

      assignLumenDotRef(ref, view)
    },
    [ref]
  )

  return { attach, viewRef }
}
