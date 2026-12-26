import type { LumenDotSurfaceStatus, LumenDotTone } from '@santi020k/lumen-core'
import { dotSurfaceScatter } from '@santi020k/lumen-core/dot-model'
import {
  type ComponentRef,
  memo,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { Animated, Easing, type LayoutChangeEvent, PixelRatio, Platform, View, type ViewProps } from 'react-native'

import { LumenDotLayer } from './dot-layer.js'
import {
  lumenDotLinear,
  useLumenDotActivity,
  useLumenDotAnnouncement,
  useLumenDotLoop,
  useLumenDotRootRef,
  usesLumenDotNativeDriver
} from './dot-motion.js'
import { type LumenDotColors, resolveLumenDotColors, resolveLumenDotLayerScale } from './dot-recipes.js'
import {
  createLumenDotSurfaceBands,
  createLumenDotSurfaceCells,
  createLumenDotSurfaceDrift,
  createLumenDotSurfaceLooseness,
  createLumenDotSurfaceStill,
  type LumenDotSurfaceChange,
  type LumenDotSurfaceLayout,
  layoutLumenDotSurface,
  lumenDotSurfaceLoopSeconds,
  lumenDotSurfaceShake,
  readLumenDotSurfaceScatter,
  resolveLumenDotSurfaceScale,
  resolveLumenDotSurfaceTiming
} from './dot-surface-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { LumenAnnouncerRegion } from './utility-announcer.js'

const fill = { bottom: 0, left: 0, pointerEvents: 'none', position: 'absolute', right: 0, top: 0 } as const

interface LumenDotSurfaceMotion {
  /** Whether the finished content may show. */
  isShown: boolean
  /** Whether the dots have reached the place where this status rests. */
  isSettled: boolean
  scatter: Animated.Value
  shake: Animated.Value
}

/** Runs the scatter toward each new status and says when the content may show. */
const useLumenDotSurfaceMotion = (status: LumenDotSurfaceStatus, isReduced: boolean): LumenDotSurfaceMotion => {
  const [scatter] = useState(() => new Animated.Value(dotSurfaceScatter[status]))
  const [shake] = useState(() => new Animated.Value(1))
  const [phase, setPhase] = useState({ isSettled: true, isShown: status === 'ready', status })
  const changeRef = useRef<LumenDotSurfaceChange>({ from: dotSurfaceScatter[status], startedAt: 0, status })

  if (phase.status !== status) setPhase({ isSettled: false, isShown: false, status })

  useEffect(() => {
    const startedAt = Date.now()
    const isChange = changeRef.current.status !== status
    const target = dotSurfaceScatter[status]

    if (isReduced) {
      changeRef.current = { from: target, startedAt, status }

      scatter.setValue(target)

      return
    }

    const from = readLumenDotSurfaceScatter(changeRef.current, startedAt)
    // Takes no time when the dots already rest there, as after mounting.
    const { easing, milliseconds, shownAfter } = resolveLumenDotSurfaceTiming(from, status)

    changeRef.current = { from, startedAt, status }

    const settling = Animated.timing(scatter, {
      duration: milliseconds,
      easing,
      toValue: target,
      useNativeDriver: usesLumenDotNativeDriver
    })

    settling.start(({ finished }) => {
      if (finished) setPhase({ isSettled: true, isShown: status === 'ready', status })
    })

    const timer =
      status === 'ready'
        ? setTimeout(() => {
            setPhase(current => ({ ...current, isShown: current.status === 'ready' }))
          }, shownAfter)
        : undefined

    if (isChange && status === 'error') {
      shake.setValue(0)

      Animated.timing(shake, {
        duration: 1000,
        easing: lumenDotLinear,
        toValue: 1,
        useNativeDriver: usesLumenDotNativeDriver
      }).start()
    }

    return () => {
      settling.stop()

      clearTimeout(timer)
    }
  }, [isReduced, scatter, shake, status])

  return {
    isSettled: isReduced || phase.isSettled,
    isShown: isReduced ? status === 'ready' : phase.isShown,
    scatter,
    shake
  }
}

interface LumenDotSurfaceDotsProps extends Pick<LumenDotSurfaceMotion, 'isSettled' | 'scatter'> {
  colors: LumenDotColors
  isActive: boolean
  status: LumenDotSurfaceStatus
  surface: LumenDotSurfaceLayout
}

/**
 * The loose dots and the lattice they settle into. The loose ones are a couple of dozen static
 * drawings that the native driver moves and fades; as a column loses its looseness they come to rest
 * at home, where the matching band of the lattice takes over.
 */
const LumenDotSurfaceDots = memo(
  ({ colors, isActive, isSettled, scatter, status, surface }: LumenDotSurfaceDotsProps): ReactElement => {
    const progress = useLumenDotLoop(isActive, lumenDotSurfaceLoopSeconds)
    const hasLoose = status === 'pending' || !isSettled
    const hasLattice = status === 'error' || !isSettled

    const cells = useMemo(() => {
      if (!hasLoose) return []

      return createLumenDotSurfaceCells(surface).map(cell => {
        const drift = createLumenDotSurfaceDrift(cell, surface.gap)
        const { from, to } = createLumenDotSurfaceLooseness(cell.center)
        const loose = scatter.interpolate({ extrapolate: 'clamp', inputRange: [from, to], outputRange: [0, 1] })

        const visible = scatter.interpolate({
          extrapolate: 'clamp',
          inputRange: [from, from + (to - from) * 0.6],
          outputRange: [0, 1]
        })

        return {
          ...cell,
          motion: {
            opacity: Animated.multiply(progress.interpolate(drift.opacity), visible),
            transform: [
              { translateX: Animated.multiply(progress.interpolate(drift.x), loose) },
              { translateY: Animated.multiply(progress.interpolate(drift.y), loose) },
              // Dust also comes back toward the surface while it fades.
              ...(cell.isStray ? [{ scale: loose.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] : [])
            ]
          }
        }
      })
    }, [hasLoose, progress, scatter, surface])

    const bands = useMemo(() => {
      if (!hasLattice) return []

      return createLumenDotSurfaceBands(surface, status === 'error' ? 'error' : 'ready').map(band => {
        const { from, to } = createLumenDotSurfaceLooseness(band.center)

        return {
          ...band,
          opacity: scatter.interpolate({
            extrapolate: 'clamp',
            inputRange: [from + (to - from) * 0.25, to],
            outputRange: [1, 0]
          })
        }
      })
    }, [hasLattice, scatter, status, surface])

    const scale = resolveLumenDotSurfaceScale(surface, PixelRatio.get())

    return (
      <>
        {bands.map(({ box, center, opacity, paths }) => (
          <Animated.View key={`band-${center}`} style={[fill, { opacity }]}>
            <LumenDotLayer box={box} colors={colors} paths={paths} scale={scale} />
          </Animated.View>
        ))}
        {cells.map(({ box, key, motion, paths }) => (
          <Animated.View key={key} style={[fill, motion]}>
            <LumenDotLayer box={box} colors={colors} paths={paths} scale={scale} />
          </Animated.View>
        ))}
      </>
    )
  }
)

LumenDotSurfaceDots.displayName = 'LumenDotSurfaceDots'

/** The surface under reduced motion. */
const LumenDotSurfaceStill = ({
  colors,
  status,
  surface
}: {
  colors: LumenDotColors
  status: 'error' | 'pending'
  surface: LumenDotSurfaceLayout
}): ReactElement | null => {
  const layer = useMemo(() => createLumenDotSurfaceStill(surface, status), [status, surface])

  return layer ? (
    <LumenDotLayer
      box={layer.box}
      colors={colors}
      paths={layer.paths}
      scale={resolveLumenDotLayerScale([layer.box], PixelRatio.get())}
    />
  ) : null
}

/** Keeps the content mounted for its size, but out of reach until it is ready. */
const LumenDotSurfaceContent = ({
  children,
  isReduced,
  isShown
}: {
  children: ReactNode
  isReduced: boolean
  isShown: boolean
}): ReactElement => {
  const [opacity] = useState(() => new Animated.Value(isShown ? 1 : 0))

  useEffect(() => {
    if (isReduced) {
      opacity.setValue(isShown ? 1 : 0)

      return
    }

    const fade = Animated.timing(opacity, {
      duration: isShown ? 350 : 120,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      toValue: isShown ? 1 : 0,
      useNativeDriver: usesLumenDotNativeDriver
    })

    fade.start()

    return () => {
      fade.stop()
    }
  }, [isReduced, isShown, opacity])

  const setContent = useCallback(
    (instance: ComponentRef<typeof View> | null): void => {
      if (Platform.OS === 'web' && typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement)
        instance.inert = !isShown
    },
    [isShown]
  )

  return (
    <View
      ref={setContent}
      accessibilityElementsHidden={!isShown}
      aria-hidden={!isShown}
      importantForAccessibility={isShown ? 'auto' : 'no-hide-descendants'}
      style={{ pointerEvents: isShown ? 'auto' : 'none' }}
    >
      <Animated.View style={{ opacity }}>{children}</Animated.View>
    </View>
  )
}

export interface LumenDotSurfaceProps extends ViewProps {
  /** The finished content. It gives the surface its size while it is still hidden. */
  children?: ReactNode
  /** Corner radius of the content in points, so no dot sits outside its corners. Defaults to the large theme radius. */
  cornerRadius?: number
  /** Says what the surface is doing, such as "Adding card". A change is announced politely. */
  label?: string
  ref?: LumenViewRef
  /** `pending` scatters the surface, `ready` settles it into its content, `error` settles it in the danger color. */
  status?: LumenDotSurfaceStatus
  /** Color of most dots. */
  tone?: LumenDotTone
}

/**
 * A surface that comes apart into dots while it is pending and settles into its content. Pending and
 * failed content keeps its size but can't be seen, pressed or reached by assistive technology.
 */
export const LumenDotSurface = ({
  children,
  cornerRadius,
  label,
  onLayout,
  ref,
  status = 'pending',
  style,
  tone = 'brand',
  ...props
}: LumenDotSurfaceProps): ReactElement => {
  const theme = useLumenTheme()
  const isReduced = useLumenReducedMotion()
  const { attach, viewRef } = useLumenDotRootRef(ref)
  const { isSettled, isShown, scatter, shake } = useLumenDotSurfaceMotion(status, isReduced)
  const isLoose = status === 'pending' || !isSettled
  const isActive = useLumenDotActivity(viewRef, !isReduced && isLoose)
  const [size, setSize] = useState({ height: 0, width: 0 })
  const name = label?.trim()
  const announcement = useLumenDotAnnouncement(name)
  const radius = cornerRadius ?? theme.radii.lg
  const colors = useMemo(() => resolveLumenDotColors(theme.colors, tone), [theme, tone])
  const hasDots = status !== 'ready' || !isSettled

  const surface = useMemo(
    () =>
      hasDots && size.width > 0 && size.height > 0 ? layoutLumenDotSurface(size.width, size.height, radius) : undefined,
    [hasDots, radius, size]
  )

  // Finished dots fade as they arrive; the other statuses never scatter this little.
  const stage = useMemo(
    () => ({
      opacity: scatter.interpolate({ extrapolate: 'clamp', inputRange: [0, 0.125], outputRange: [0, 1] }),
      transform: [{ translateX: shake.interpolate(lumenDotSurfaceShake) }]
    }),
    [scatter, shake]
  )

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { height, width } = event.nativeEvent.layout

    setSize(current => (current.height === height && current.width === width ? current : { height, width }))

    onLayout?.(event)
  }

  const isNamed = Boolean(name) && !isShown

  return (
    <View {...props} ref={attach} onLayout={handleLayout} style={[{ position: 'relative' }, style]}>
      <LumenDotSurfaceContent isReduced={isReduced} isShown={isShown}>
        {children}
      </LumenDotSurfaceContent>
      <View
        accessibilityElementsHidden={!isNamed}
        accessibilityLabel={isNamed ? name : undefined}
        accessibilityRole={isNamed ? 'image' : undefined}
        accessibilityState={isNamed ? { busy: status === 'pending' } : undefined}
        accessible={isNamed}
        aria-hidden={!isNamed}
        importantForAccessibility={isNamed ? 'yes' : 'no-hide-descendants'}
        style={fill}
      >
        {surface && isReduced && status !== 'ready' ? (
          <LumenDotSurfaceStill colors={colors} status={status} surface={surface} />
        ) : null}
        {surface && !isReduced ? (
          <Animated.View style={[fill, stage]}>
            <LumenDotSurfaceDots
              colors={colors}
              isActive={isActive}
              isSettled={isSettled}
              scatter={scatter}
              status={status}
              surface={surface}
            />
          </Animated.View>
        ) : null}
      </View>
      {name ? <LumenAnnouncerRegion announcement={announcement} /> : null}
    </View>
  )
}
