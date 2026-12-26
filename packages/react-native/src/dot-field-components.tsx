import type { LumenDotDensity, LumenDotTone } from '@santi020k/lumen-core'
import { memo, type ReactElement, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type LayoutRectangle,
  PixelRatio,
  Platform,
  View,
  type ViewProps
} from 'react-native'

import {
  createLumenDotFieldFade,
  createLumenDotFieldFrame,
  createLumenDotFieldRipple,
  isLumenDotTap,
  type LumenDotFieldLayout,
  type LumenDotFieldRing,
  type LumenDotTouch,
  layoutLumenDotField,
  lumenDotFieldFrames,
  lumenDotFieldLoopSeconds,
  resolveLumenDotQuietRects
} from './dot-field-recipes.js'
import { LumenDotLayer } from './dot-layer.js'
import {
  lumenDotLinear,
  useLumenDotActivity,
  useLumenDotLoop,
  useLumenDotRootRef,
  usesLumenDotNativeDriver
} from './dot-motion.js'
import { type LumenDotColors, resolveLumenDotColors, resolveLumenDotLayerScale } from './dot-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

const fill = { bottom: 0, left: 0, pointerEvents: 'none', position: 'absolute', right: 0, top: 0 } as const

/** Ripples that run at once. Each holds up to a dozen drawings, so a new one replaces the oldest. */
const rippleLimit = 2

/** A ring shows for a fifth of a second, so half the sharpness of the lattice is enough. */
const rippleSharpness = 0.6

interface LumenDotFieldWaveProps {
  colors: LumenDotColors
  field: LumenDotFieldLayout
  isActive: boolean
}

/**
 * The slow wave as a flipbook: a few drawings of the whole lattice, one moment apart, that fade into
 * each other. Each drawing is what the web shows at that moment, and only the native driver runs.
 */
const LumenDotFieldWave = memo(({ colors, field, isActive }: LumenDotFieldWaveProps): ReactElement => {
  const progress = useLumenDotLoop(isActive, lumenDotFieldLoopSeconds)

  const frames = useMemo(
    () =>
      Array.from({ length: lumenDotFieldFrames }, (_, frame) => ({
        moment: frame / lumenDotFieldFrames,
        opacity: progress.interpolate(createLumenDotFieldFade(frame)),
        paths: createLumenDotFieldFrame(field, frame / lumenDotFieldFrames)
      })),
    [field, progress]
  )

  const box = { height: field.height, width: field.width, x: 0, y: 0 }
  const scale = resolveLumenDotLayerScale(
    Array.from({ length: lumenDotFieldFrames }, () => box),
    PixelRatio.get()
  )

  return (
    <>
      {frames.map(({ moment, opacity, paths }) => (
        <Animated.View key={moment} style={[fill, { opacity }]}>
          <LumenDotLayer box={box} colors={colors} paths={paths} scale={scale} />
        </Animated.View>
      ))}
    </>
  )
})

LumenDotFieldWave.displayName = 'LumenDotFieldWave'

interface LumenDotFieldPress {
  id: number
  rings: LumenDotFieldRing[]
  seconds: number
}

/** The rings around one press. They leave the tree when the front has passed. */
const LumenDotFieldRippleRings = memo(
  ({
    colors,
    onEnd,
    press
  }: {
    colors: LumenDotColors
    onEnd: (id: number) => void
    press: LumenDotFieldPress
  }): ReactElement => {
    const [age] = useState(() => new Animated.Value(0))
    const scale =
      resolveLumenDotLayerScale(
        press.rings.map(ring => ring.box),
        PixelRatio.get()
      ) * rippleSharpness

    useEffect(() => {
      const animation = Animated.timing(age, {
        duration: press.seconds * 1000,
        easing: lumenDotLinear,
        toValue: 1,
        useNativeDriver: usesLumenDotNativeDriver
      })

      animation.start(({ finished }) => {
        if (finished) onEnd(press.id)
      })

      return () => {
        animation.stop()
      }
    }, [age, onEnd, press])

    return (
      <>
        {press.rings.map(ring => (
          <Animated.View key={ring.distance} style={[fill, { opacity: age.interpolate(ring.fade) }]}>
            <LumenDotLayer box={ring.box} colors={colors} paths={ring.paths} scale={scale} />
          </Animated.View>
        ))}
      </>
    )
  }
)

LumenDotFieldRippleRings.displayName = 'LumenDotFieldRippleRings'

/** Where a press happened in the window. The web reports it as `clientX`; native views as `pageX`. */
const readTouch = (event: GestureResponderEvent): LumenDotTouch => {
  const point: { clientX?: number; clientY?: number; pageX: number; pageY: number } = event.nativeEvent

  return { at: Date.now(), x: point.clientX ?? point.pageX, y: point.clientY ?? point.pageY }
}

export interface LumenDotFieldProps extends ViewProps {
  /** Fades the dots out around the content, so it stays readable. */
  calm?: boolean
  /** Centered on the lattice at its own size. Without it the field is a plain background. */
  children?: ReactNode
  /** Space between dots: 22, 16 or 12 points. A large field spaces them out further. */
  density?: LumenDotDensity
  /** Sends a ripple through the dots from a tap. Taps and scrolling still reach the content. */
  interactive?: boolean
  ref?: LumenViewRef
  /** Color of the dots the wave lifts. */
  tone?: LumenDotTone
}

/**
 * A lattice of dots with a slow wave, behind its content. The native driver runs the wave; it stops
 * off screen and in the background, and reduced motion shows one still frame without ripples.
 */
export const LumenDotField = ({
  calm = true,
  children,
  density = 'medium',
  interactive = true,
  onClick,
  onLayout,
  onTouchCancel,
  onTouchEnd,
  onTouchStart,
  ref,
  style,
  tone = 'brand',
  ...props
}: LumenDotFieldProps): ReactElement => {
  const theme = useLumenTheme()
  const isReduced = useLumenReducedMotion()
  const { attach, viewRef } = useLumenDotRootRef(ref)
  const isActive = useLumenDotActivity(viewRef, !isReduced)
  const [size, setSize] = useState({ height: 0, width: 0 })
  const [content, setContent] = useState<LayoutRectangle>()
  const [presses, setPresses] = useState<LumenDotFieldPress[]>([])
  const nextPressRef = useRef(0)
  const touchRef = useRef<LumenDotTouch | undefined>(undefined)
  const hasContent = children !== undefined && children !== null && children !== false

  const field = useMemo(
    () =>
      size.width > 0 && size.height > 0
        ? layoutLumenDotField(
            size.width,
            size.height,
            density,
            resolveLumenDotQuietRects(calm && hasContent ? content : undefined)
          )
        : undefined,
    [calm, content, density, hasContent, size]
  )

  const stillPaths = useMemo(() => (field && isReduced ? createLumenDotFieldFrame(field, 0) : []), [field, isReduced])

  const colors = useMemo(() => resolveLumenDotColors(theme.colors, tone), [theme, tone])

  const endPress = useCallback((id: number): void => {
    setPresses(current => current.filter(press => press.id !== id))
  }, [])

  const press = (touch: LumenDotTouch): void => {
    if (!interactive || isReduced || !field) return

    viewRef.current?.measureInWindow((x, y) => {
      const id = nextPressRef.current
      const ripple = createLumenDotFieldRipple(field, touch.x - x, touch.y - y)

      nextPressRef.current += 1

      setPresses(current => [...current.slice(1 - rippleLimit), { ...ripple, id }])
    })
  }

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { height, width } = event.nativeEvent.layout

    setSize(current => (current.height === height && current.width === width ? current : { height, width }))

    onLayout?.(event)
  }

  const handleContentLayout = (event: LayoutChangeEvent): void => {
    const { height, width, x, y } = event.nativeEvent.layout

    setContent(current =>
      current?.height === height && current.width === width && current.x === x && current.y === y
        ? current
        : { height, width, x, y }
    )
  }

  // Touch events reach the field without making it a responder, so nothing is taken from the content.
  const nativePressProps: ViewProps = {
    onTouchCancel: event => {
      touchRef.current = undefined

      onTouchCancel?.(event)
    },
    onTouchEnd: event => {
      const touch = readTouch(event)

      if (isLumenDotTap(touchRef.current, touch)) press(touch)

      touchRef.current = undefined

      onTouchEnd?.(event)
    },
    onTouchStart: event => {
      touchRef.current = event.nativeEvent.touches.length > 1 ? undefined : readTouch(event)

      onTouchStart?.(event)
    }
  }

  const webPressProps: ViewProps = {
    onClick: event => {
      press(readTouch(event))

      onClick?.(event)
    }
  }

  const box = { height: size.height, width: size.width, x: 0, y: 0 }

  return (
    <View
      {...props}
      {...(onClick && { onClick })}
      {...(Platform.OS === 'web' ? { onTouchCancel, onTouchEnd, onTouchStart, ...webPressProps } : nativePressProps)}
      ref={attach}
      onLayout={handleLayout}
      style={[
        {
          alignItems: 'center',
          borderRadius: theme.radii.lg,
          justifyContent: 'center',
          minHeight: 192,
          overflow: 'hidden',
          position: 'relative'
        },
        style
      ]}
    >
      <View accessibilityElementsHidden aria-hidden importantForAccessibility="no-hide-descendants" style={fill}>
        {field && isReduced ? (
          <LumenDotLayer
            box={box}
            colors={colors}
            paths={stillPaths}
            scale={resolveLumenDotLayerScale([box], PixelRatio.get())}
          />
        ) : null}
        {field && !isReduced ? <LumenDotFieldWave colors={colors} field={field} isActive={isActive} /> : null}
        {isReduced
          ? null
          : presses.map(item => (
              <LumenDotFieldRippleRings colors={colors} key={item.id} onEnd={endPress} press={item} />
            ))}
      </View>
      {hasContent ? (
        <View onLayout={handleContentLayout} style={{ maxWidth: '100%' }}>
          {children}
        </View>
      ) : null}
    </View>
  )
}
