import type { LumenDotTone } from '@santi020k/lumen-core'
import {
  type ComponentRef,
  memo,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import {
  Animated,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type LayoutRectangle,
  PixelRatio,
  Platform,
  Pressable,
  View,
  type ViewProps
} from 'react-native'

import { LumenDotLayer } from './dot-layer.js'
import {
  lumenDotLinear,
  useLumenDotActivity,
  useLumenDotLoop,
  useLumenDotRootRef,
  usesLumenDotNativeDriver
} from './dot-motion.js'
import { type LumenDotColors, resolveLumenDotColors, resolveLumenDotLayerScale } from './dot-recipes.js'
import {
  createLumenDotVeilDrift,
  createLumenDotVeilGroups,
  createLumenDotVeilRings,
  createLumenDotVeilStill,
  type LumenDotVeilLabels,
  type LumenDotVeilLayout,
  type LumenDotVeilPoint,
  type LumenDotVeilSize,
  layoutLumenDotVeil,
  lumenDotVeilGatherEasing,
  lumenDotVeilGatherMilliseconds,
  lumenDotVeilLoopSeconds,
  lumenDotVeilMotion,
  needsLumenDotVeilMeasure,
  resolveLumenDotVeilLabels,
  resolveLumenDotVeilOrigin
} from './dot-veil-recipes.js'
import { LumenButton } from './foundation-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

const fill = { bottom: 0, left: 0, pointerEvents: 'none', position: 'absolute', right: 0, top: 0 } as const

const hiddenFromAssistiveTechnology = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants'
} as const satisfies ViewProps

type LumenDotVeilHost = ComponentRef<typeof View>

/** `closed` covers the content, `opening` clears the dots from one point, `open` shows no dots. */
type LumenDotVeilPhase = 'closed' | 'open' | 'opening'

interface LumenDotVeilScene {
  /** Whether the dots gather after a close, instead of starting gathered. */
  isGathering: boolean
  isOpen: boolean
  origin: LumenDotVeilPoint
  phase: LumenDotVeilPhase
}

/** Milliseconds a refused press on the dots may still steer an opening. */
const pressLifetime = 1000

/** Drifting groups of a closed veil, faded in by `cover` after it closes. */
const LumenDotVeilClosedDots = memo(
  ({
    colors,
    cover,
    isActive,
    layout
  }: {
    colors: LumenDotColors
    cover: Animated.Value
    isActive: boolean
    layout: LumenDotVeilLayout
  }): ReactElement => {
    const progress = useLumenDotLoop(isActive, lumenDotVeilLoopSeconds)

    const groups = useMemo(
      () =>
        createLumenDotVeilGroups(layout).map(group => {
          const drift = createLumenDotVeilDrift(group.phase, layout.gap)

          return {
            ...group,
            motion: {
              opacity: Animated.multiply(progress.interpolate(drift.opacity), cover),
              transform: [{ translateX: progress.interpolate(drift.x) }, { translateY: progress.interpolate(drift.y) }]
            }
          }
        }),
      [cover, layout, progress]
    )

    const scale = resolveLumenDotLayerScale(
      groups.map(({ box }) => box),
      PixelRatio.get()
    )

    return (
      <>
        {groups.map(({ box, key, motion, paths }) => (
          <Animated.View key={key} style={[fill, motion]}>
            <LumenDotLayer box={box} colors={colors} paths={paths} scale={scale} />
          </Animated.View>
        ))}
      </>
    )
  }
)

LumenDotVeilClosedDots.displayName = 'LumenDotVeilClosedDots'

/** Rings around the origin that the opening pushes out and fades in turn. */
const LumenDotVeilOpeningDots = memo(
  ({
    age,
    colors,
    layout,
    origin
  }: {
    age: Animated.Value
    colors: LumenDotColors
    layout: LumenDotVeilLayout
    origin: LumenDotVeilPoint
  }): ReactElement => {
    const rings = useMemo(
      () =>
        createLumenDotVeilRings(layout, origin).map(ring => ({
          ...ring,
          motion: {
            opacity: age.interpolate({ ...ring.opacity, extrapolate: 'clamp' }),
            transform: [{ scale: age.interpolate({ ...ring.scale, extrapolate: 'clamp' }) }],
            // Native views take numbers; react-native-web takes CSS.
            transformOrigin: Platform.OS === 'web' ? `${origin.x}px ${origin.y}px` : [origin.x, origin.y, 0]
          }
        })),
      [age, layout, origin]
    )

    const scale = resolveLumenDotLayerScale(
      rings.map(({ box }) => box),
      PixelRatio.get()
    )

    return (
      <>
        {rings.map(({ box, key, motion, paths }) => (
          <Animated.View key={key} style={[fill, motion]}>
            <LumenDotLayer box={box} colors={colors} paths={paths} scale={scale} />
          </Animated.View>
        ))}
      </>
    )
  }
)

LumenDotVeilOpeningDots.displayName = 'LumenDotVeilOpeningDots'

/** All dots at rest, for reduced motion. */
const LumenDotVeilStillDots = ({
  colors,
  layout
}: {
  colors: LumenDotColors
  layout: LumenDotVeilLayout
}): ReactElement | null => {
  const layer = useMemo(() => createLumenDotVeilStill(layout), [layout])

  return layer ? (
    <LumenDotLayer
      box={layer.box}
      colors={colors}
      paths={layer.paths}
      scale={resolveLumenDotLayerScale([layer.box], PixelRatio.get())}
    />
  ) : null
}

export interface LumenDotVeilProps extends Omit<ViewProps, 'children'> {
  /** The covered content. It keeps its size while the veil is closed. */
  children?: ReactNode
  /** Shows the content from the start when `open` is not set. */
  defaultOpen?: boolean
  /** Names what the veil covers, such as "the ending". The toggle text adds "Show" or "Hide". */
  label: string
  /** Replaces the toggle text, for example to translate it. `{label}` stands for the label. */
  labels?: Partial<LumenDotVeilLabels>
  /** Called with the requested state when the toggle or the dots are pressed. */
  onOpenChange?: (open: boolean) => void
  /** Controls the veil. Update it from `onOpenChange`. */
  open?: boolean
  ref?: LumenViewRef
  /** Color of the dots. */
  tone?: LumenDotTone
}

/**
 * Loose dots over a spoiler, a code or an answer until someone asks for it (web `.ui-dot-veil`).
 * The app still holds the content, so this hides it from view and does not protect it; use
 * `LumenSecretValue` for a value that must not be loaded until it is revealed.
 *
 * Closed content can't be seen, pressed, focused or read by a screen reader. On iOS and Android it
 * is unmounted while closed, after one hidden measurement for its size; on the web it stays mounted
 * and `inert`. Pressing the dots does the same as pressing the toggle, which always stays mounted.
 */
export const LumenDotVeil = ({
  children,
  defaultOpen = false,
  label,
  labels,
  onLayout,
  onOpenChange,
  open,
  ref,
  style,
  tone = 'neutral',
  ...props
}: LumenDotVeilProps): ReactElement => {
  const theme = useLumenTheme()
  const isReduced = useLumenReducedMotion()
  const isWeb = Platform.OS === 'web'
  const { attach, viewRef } = useLumenDotRootRef(ref)
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const isOpen = open ?? localOpen
  const { hide, show } = resolveLumenDotVeilLabels(label, labels)
  const contentId = `${useId()}-content`
  const colors = useMemo(() => resolveLumenDotColors(theme.colors, tone), [theme, tone])
  const toggleRef = useRef<LumenDotVeilHost | null>(null)
  const contentRef = useRef<LumenDotVeilHost | null>(null)
  // Where the last press on the dots landed. A controlled veil can refuse it, so it lapses.
  const [press, setPress] = useState<LumenDotVeilPoint | undefined>(undefined)
  const [frame, setFrame] = useState<LayoutRectangle>({ height: 0, width: 0, x: 0, y: 0 })
  const [toggleLayout, setToggleLayout] = useState<LayoutRectangle | undefined>(undefined)
  // The last height of the content and the width it had, so closed native content can unmount.
  const [held, setHeld] = useState<LumenDotVeilSize | undefined>(undefined)
  const [age] = useState(() => new Animated.Value(isOpen ? 1 : 0))
  const [cover] = useState(() => new Animated.Value(1))

  const [scene, setScene] = useState<LumenDotVeilScene>(() => ({
    isGathering: false,
    isOpen,
    origin: { x: 0, y: 0 },
    phase: isOpen ? 'open' : 'closed'
  }))

  if (scene.isOpen !== isOpen) {
    if (isOpen) {
      const toggleCenter = toggleLayout
        ? {
            x: toggleLayout.x + toggleLayout.width / 2 - frame.x,
            y: toggleLayout.y + toggleLayout.height / 2 - frame.y
          }
        : undefined

      setScene({
        isGathering: false,
        isOpen,
        origin: resolveLumenDotVeilOrigin(frame.width, frame.height, press, toggleCenter),
        phase: isReduced ? 'open' : 'opening'
      })
    } else setScene({ isGathering: !isReduced, isOpen, origin: scene.origin, phase: 'closed' })
  }

  const phase = isReduced && scene.phase === 'opening' ? 'open' : scene.phase

  const request = (next: boolean): void => {
    setLocalOpen(next)

    onOpenChange?.(next)
  }

  const pressToggle = (): void => {
    setPress(undefined)

    request(!isOpen)
  }

  const pressDots = (event: GestureResponderEvent): void => {
    if (isOpen) return

    const { locationX, locationY } = event.nativeEvent

    setPress({ x: locationX, y: locationY })

    request(true)
  }

  // A press steers only the opening it asked for, not a later one the app starts.
  useEffect(() => {
    if (!press) return

    const timer = setTimeout(() => {
      setPress(undefined)
    }, pressLifetime)

    return () => {
      clearTimeout(timer)
    }
  }, [press])

  // The opening clears the dots over 0.7 seconds; the content is within reach from its start. It
  // starts before paint, so content shown by an earlier opening never flashes.
  useLayoutEffect(() => {
    if (phase !== 'opening') return

    age.setValue(0)

    const opening = Animated.timing(age, {
      duration: lumenDotVeilMotion.openSeconds * 1000,
      easing: lumenDotLinear,
      toValue: 1,
      useNativeDriver: usesLumenDotNativeDriver
    })

    opening.start(({ finished }) => {
      if (finished) setScene(current => (current.phase === 'opening' ? { ...current, phase: 'open' } : current))
    })

    return () => {
      opening.stop()
    }
  }, [age, phase])

  useEffect(() => {
    if (phase !== 'closed') return

    if (!scene.isGathering || isReduced) {
      cover.setValue(1)

      return
    }

    cover.setValue(0)

    const gathering = Animated.timing(cover, {
      duration: lumenDotVeilGatherMilliseconds,
      easing: lumenDotVeilGatherEasing,
      toValue: 1,
      useNativeDriver: usesLumenDotNativeDriver
    })

    gathering.start()

    return () => {
      gathering.stop()
    }
  }, [cover, isReduced, phase, scene.isGathering])

  // On the web the content stays mounted. Focus inside it moves to the toggle before it turns inert.
  useLayoutEffect(() => {
    const content = contentRef.current

    if (!isWeb || typeof HTMLElement === 'undefined' || !(content instanceof HTMLElement)) return

    if (!isOpen && content.contains(content.ownerDocument.activeElement)) toggleRef.current?.focus()

    content.inert = !isOpen
  }, [isOpen, isWeb])

  const handleFrameLayout = (event: LayoutChangeEvent): void => {
    const { height, width, x, y } = event.nativeEvent.layout

    setFrame(current =>
      current.height === height && current.width === width && current.x === x && current.y === y
        ? current
        : { height, width, x, y }
    )

    // A closed native veil measures its content again when its width changes.
    if (!isWeb && !isOpen && held && needsLumenDotVeilMeasure(held, width)) setHeld(undefined)
  }

  const handleContentLayout = (event: LayoutChangeEvent): void => {
    if (isWeb) return

    const { height, width } = event.nativeEvent.layout

    setHeld(current => (current?.height === height && current.width === width ? current : { height, width }))
  }

  const hasDots = phase !== 'open'
  const isActive = useLumenDotActivity(viewRef, !isReduced && phase === 'closed')

  const layout = useMemo(
    () => (hasDots ? layoutLumenDotVeil(frame.width, frame.height) : undefined),
    [frame.height, frame.width, hasDots]
  )

  const fadeIn = useMemo(
    () => age.interpolate({ extrapolate: 'clamp', inputRange: [0, 0.6], outputRange: [0, 1] }),
    [age]
  )

  const contentOpacity = phase === 'opening' ? fadeIn : 1

  // Open, or closed on the web, or closed on native for one hidden measurement. The tree is the same
  // in each case, so opening and closing never remount the content where it stays mounted.
  const isMounted = isOpen || isWeb || needsLumenDotVeilMeasure(held, frame.width)

  const content = isMounted ? (
    <View
      ref={contentRef}
      accessibilityElementsHidden={!isOpen}
      aria-hidden={!isOpen}
      id={isWeb ? contentId : undefined}
      importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      onLayout={handleContentLayout}
      style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
    >
      {/* Closed content is invisible from its first layout, before any animation runs. */}
      <Animated.View style={{ opacity: isOpen ? contentOpacity : 0 }}>{children}</Animated.View>
    </View>
  ) : (
    <View {...hiddenFromAssistiveTechnology} style={{ height: held?.height ?? 0 }} />
  )

  let dots: ReactNode = null

  if (layout && layout.dots.length > 0) {
    if (isReduced) dots = phase === 'closed' ? <LumenDotVeilStillDots colors={colors} layout={layout} /> : null
    else if (phase === 'opening')
      dots = <LumenDotVeilOpeningDots age={age} colors={colors} layout={layout} origin={scene.origin} />
    else dots = <LumenDotVeilClosedDots colors={colors} cover={cover} isActive={isActive} layout={layout} />
  }

  return (
    <View
      {...props}
      ref={attach}
      onLayout={onLayout}
      style={[{ alignItems: 'flex-start', gap: theme.spacing.sm, minWidth: 0 }, style]}
    >
      <Pressable
        // Only a touch or click shortcut: the toggle is the control for keyboards and screen readers.
        // It is never `disabled`: react-native-web would mark the open content `aria-disabled`.
        accessible={false}
        focusable={false}
        onLayout={handleFrameLayout}
        onPress={pressDots}
        style={{ alignSelf: 'stretch', minWidth: 0, position: 'relative' }}
      >
        {content}
        <View {...hiddenFromAssistiveTechnology} style={fill}>
          {dots}
        </View>
      </Pressable>
      <LumenButton
        ref={toggleRef}
        accessibilityState={{ expanded: isOpen }}
        aria-controls={isWeb ? contentId : undefined}
        aria-expanded={isOpen}
        intent="outline"
        onLayout={(event: LayoutChangeEvent) => {
          const { height, width, x, y } = event.nativeEvent.layout

          setToggleLayout(current =>
            current?.height === height && current.width === width && current.x === x && current.y === y
              ? current
              : { height, width, x, y }
          )
        }}
        onPress={pressToggle}
        size="sm"
      >
        {isOpen ? hide : show}
      </LumenButton>
    </View>
  )
}
