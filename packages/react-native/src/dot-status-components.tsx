import type {
  LumenDotStatusPattern,
  LumenDotStatusSize,
  LumenDotStatus as LumenDotStatusState,
  LumenDotStatusTone
} from '@santi020k/lumen-core'
import { dotStatusMotion } from '@santi020k/lumen-core/dot-model'
import { type ReactElement, useEffect, useMemo, useState } from 'react'
import { Animated, type ColorValue, View, type ViewProps } from 'react-native'

import { useLumenControlContentColor } from './control-content-context.js'
import {
  lumenDotLinear,
  useLumenDotActivity,
  useLumenDotAnnouncement,
  useLumenDotLoop,
  useLumenDotRootRef,
  usesLumenDotNativeDriver
} from './dot-motion.js'
import {
  createLumenDotStatusPulse,
  createLumenDotStatusSettle,
  type LumenDotStatusCell,
  type LumenDotStatusLayout,
  layoutLumenDotStatus,
  resolveLumenDotStatusRest,
  resolveLumenDotStatusSettleSeconds
} from './dot-status-recipes.js'
import type { LumenViewRef } from './native-ref-types.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { LumenAnnouncerRegion } from './utility-announcer.js'

type LumenDotNode = Animated.AnimatedInterpolation<number>

interface LumenDotStatusCellMotion {
  opacity: LumenDotNode | number
  scale: LumenDotNode
}

interface LumenDotStatusDotsProps {
  color: ColorValue
  isActive: boolean
  layout: LumenDotStatusLayout
  status: LumenDotStatusState
}

const dotStyle = (
  layout: LumenDotStatusLayout,
  dot: { left: number; top: number },
  color: ColorValue
): {
  backgroundColor: ColorValue
  borderRadius: number
  height: number
  left: number
  position: 'absolute'
  top: number
  width: number
} => ({
  backgroundColor: color,
  borderRadius: layout.diameter / 2,
  height: layout.diameter,
  left: dot.left,
  position: 'absolute',
  top: dot.top,
  width: layout.diameter
})

/** The lattice under reduced motion: one still frame of the loader, or the finished result. */
const LumenDotStatusStill = ({ color, layout, status }: Omit<LumenDotStatusDotsProps, 'isActive'>): ReactElement[] =>
  layout.cells.flatMap(cell => {
    const { opacity, scale } = resolveLumenDotStatusRest(status, cell, layout.steps)

    return cell.dots.map(dot => (
      <View
        key={`${dot.left}:${dot.top}`}
        style={[dotStyle(layout, dot, color), { opacity, transform: [{ scale }] }]}
      />
    ))
  })

/** The looping and settling lattice. The native driver scales every dot, so no frame reaches React. */
const LumenDotStatusMotion = ({ color, isActive, layout, status }: LumenDotStatusDotsProps): ReactElement[] => {
  const [success] = useState(() => new Animated.Value(status === 'success' ? 1 : 0))
  const [error] = useState(() => new Animated.Value(status === 'error' ? 1 : 0))
  const [settled, setSettled] = useState(status)
  const { steps } = layout
  const progress = useLumenDotLoop(
    isActive && (status === 'pending' || settled !== status),
    dotStatusMotion.pulseSeconds
  )

  useEffect(() => {
    if (settled === status) return

    const settle = (value: Animated.Value, isTarget: boolean): Animated.CompositeAnimation =>
      Animated.timing(value, {
        duration: resolveLumenDotStatusSettleSeconds(steps) * 1000,
        easing: lumenDotLinear,
        toValue: isTarget ? 1 : 0,
        useNativeDriver: usesLumenDotNativeDriver
      })

    const animation = Animated.parallel([settle(success, status === 'success'), settle(error, status === 'error')])

    animation.start(({ finished }) => {
      if (finished) setSettled(status)
    })

    return () => {
      animation.stop()
    }
  }, [error, settled, status, steps, success])

  const motions = useMemo(() => {
    const rest = resolveLumenDotStatusRest('success', { error: false, step: -1, success: false }, steps)
    // Dots of one step share these nodes, whatever they draw.
    const nodes = new Map<
      number,
      Record<'errorFade' | 'errorGrow' | 'pulse' | 'successFade' | 'successGrow', LumenDotNode>
    >()

    const readNodes = (step: number) => {
      let found = nodes.get(step)

      if (!found) {
        const { fade, grow } = createLumenDotStatusSettle(step, steps)

        found = {
          errorFade: error.interpolate(fade),
          errorGrow: error.interpolate(grow),
          pulse: progress.interpolate(createLumenDotStatusPulse(step, steps)),
          successFade: success.interpolate(fade),
          successGrow: success.interpolate(grow)
        }

        nodes.set(step, found)
      }

      return found
    }

    /** How far a dot has faded: into every result that doesn't use it. */
    const resolveFade = (cell: LumenDotStatusCell): LumenDotNode => {
      const { errorFade, successFade } = readNodes(cell.step)

      if (cell.success) return errorFade

      return cell.error ? successFade : Animated.add(errorFade, successFade)
    }

    const resolveOpacity = (cell: LumenDotStatusCell): LumenDotNode | number =>
      cell.success && cell.error ? 1 : Animated.subtract(1, Animated.multiply(resolveFade(cell), 1 - rest.opacity))

    return layout.cells.map((cell): LumenDotStatusCellMotion => {
      const { errorGrow, pulse, successGrow } = readNodes(cell.step)
      const loading = Animated.multiply(pulse, Animated.subtract(1, Animated.add(errorGrow, successGrow)))

      const result = Animated.add(
        Animated.multiply(errorGrow, cell.error ? 1 : rest.scale),
        Animated.multiply(successGrow, cell.success ? 1 : rest.scale)
      )

      return { opacity: resolveOpacity(cell), scale: Animated.add(loading, result) }
    })
  }, [error, layout, progress, steps, success])

  return layout.cells.flatMap((cell, index) => {
    const motion = motions[index]

    return cell.dots.map(dot => (
      <Animated.View
        key={`${dot.left}:${dot.top}`}
        style={[
          dotStyle(layout, dot, color),
          motion && { opacity: motion.opacity, transform: [{ scale: motion.scale }] }
        ]}
      />
    ))
  })
}

export interface LumenDotStatusProps extends Omit<ViewProps, 'children'> {
  /** Names the current status, such as "Saving". A change is announced politely. Without it the dots are decorative. */
  label?: string
  /** Order in which the loading dots light up. */
  pattern?: LumenDotStatusPattern
  ref?: LumenViewRef
  /** 20, 48 or 96 points. The small size keeps five dots a side, so it reads inside a button. */
  size?: LumenDotStatusSize
  /** `pending` loops, `success` settles into a check and `error` into a cross. */
  status?: LumenDotStatusState
  /** `inherit` uses the content color of the control around it, such as a button. */
  tone?: LumenDotStatusTone
}

/**
 * A loader whose dots become the check or the cross. The native driver scales the dots, so a busy
 * JavaScript thread doesn't stop it. It rests in the background, off screen and under reduced motion,
 * where the pattern shows as a gradient of dot sizes.
 */
export const LumenDotStatus = ({
  label,
  pattern = 'ripple',
  ref,
  size = 'md',
  status = 'pending',
  style,
  tone = 'semantic',
  ...props
}: LumenDotStatusProps): ReactElement => {
  const theme = useLumenTheme()
  const contentColor = useLumenControlContentColor()
  const isReduced = useLumenReducedMotion()
  const { attach, viewRef } = useLumenDotRootRef(ref)
  const isActive = useLumenDotActivity(viewRef, !isReduced && status === 'pending')
  const layout = useMemo(() => layoutLumenDotStatus(pattern, size), [pattern, size])
  const name = label?.trim()
  const announcement = useLumenDotAnnouncement(name)
  const semanticColor = { error: theme.colors.danger, pending: theme.colors.brand, success: theme.colors.success }[
    status
  ]
  const color = tone === 'inherit' ? (contentColor ?? theme.colors.ink) : semanticColor

  return (
    <View
      {...props}
      ref={attach}
      accessibilityElementsHidden={!name}
      accessibilityLabel={name}
      accessibilityRole={name ? 'image' : undefined}
      accessible={Boolean(name)}
      aria-hidden={!name}
      importantForAccessibility={name ? 'yes' : 'no-hide-descendants'}
      style={[{ flexShrink: 0, height: layout.dimension, width: layout.dimension }, style]}
    >
      {isReduced ? (
        <LumenDotStatusStill color={color} layout={layout} status={status} />
      ) : (
        <LumenDotStatusMotion
          color={color}
          isActive={isActive || status !== 'pending'}
          key={`${pattern}:${size}`}
          layout={layout}
          status={status}
        />
      )}
      {name ? <LumenAnnouncerRegion announcement={announcement} /> : null}
    </View>
  )
}
