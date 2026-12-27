import { type ReactElement, useEffect, useState } from 'react'
import {
  Animated,
  Platform,
  ScrollView,
  Text,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'

import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenText } from './primitives.js'
import { resolveLumenFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenCheckIconGraphic } from './static-icons/check.generated.js'
import {
  isLumenStepItemsValid,
  type LumenStepAppearance,
  type LumenStepState,
  lumenStepperMetrics,
  resolveLumenStepAppearance,
  resolveLumenStepState
} from './stepper-recipes.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenStepItem {
  id: string
  title: string
  description?: string
}

export interface LumenStepperProps extends Omit<ViewProps, 'children'> {
  label: string
  steps: readonly LumenStepItem[]
  currentStep: number
  orientation?: 'horizontal' | 'vertical'
  invalidText?: string
  formatState?: (state: LumenStepState) => string
}

const formatStepState = (state: LumenStepState): string =>
  ({
    complete: 'Complete',
    current: 'Current',
    upcoming: 'Upcoming'
  })[state]

const { connectorInset, connectorWidth, markerBorderWidth, markerSize } = lumenStepperMetrics

// Web `.ui-stepper__title` is 15px on a 24px line and `.ui-stepper__description` 13px on 20px.
const titleFontSize = 15
const titleLineHeight = 24
const descriptionFontSize = 13
const descriptionLineHeight = 20
const markerFontSize = 13
const checkSize = 14
const horizontalStepWidth = 220
// The vertical rail starts and ends 6pt clear of the markers it joins.
const verticalRailGap = 6

const hiddenFromAccessibility = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants'
} as const

/**
 * The outgoing look of a step whose state just changed, drawn over the new one and faded out. Only the
 * drawing fades: layout and the announced state switch at once.
 */
interface StepFade {
  from: LumenStepState
  progress: Animated.Value
}

/**
 * Crossfades a step from its previous state after a controlled `currentStep` change, over the theme's
 * standard duration, which already carries the motion intensity. Nothing plays on mount or with Reduce
 * Motion, and an idle step holds no animated value, so long lists stay cheap.
 */
const useStepFade = (state: LumenStepState, animate: boolean, duration: number): StepFade | undefined => {
  const [shown, setShown] = useState(state)
  const [fade, setFade] = useState<StepFade | undefined>(undefined)

  // Adjusted during render, so the first frame of the new state already carries the outgoing face.
  if (shown !== state || (!animate && fade !== undefined)) {
    setShown(state)
    setFade(animate ? { from: shown, progress: new Animated.Value(1) } : undefined)
  }

  useEffect(() => {
    if (!fade || !animate) return

    const run = Animated.timing(fade.progress, {
      duration,
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web'
    })

    run.start(({ finished }) => {
      if (finished) setFade(current => (current === fade ? undefined : current))
    })

    return () => {
      run.stop()
    }
  }, [animate, duration, fade])

  return animate ? fade : undefined
}

const markerFaceStyle = (appearance: LumenStepAppearance, radius: number): ViewStyle => ({
  alignItems: 'center',
  backgroundColor: appearance.marker.backgroundColor,
  borderColor: appearance.marker.borderColor,
  borderRadius: radius,
  borderWidth: markerBorderWidth,
  boxShadow: appearance.marker.boxShadow,
  justifyContent: 'center'
})

const MarkerContent = ({ appearance, number }: { appearance: LumenStepAppearance; number: number }): ReactElement => {
  const theme = useLumenTheme()

  return appearance.showCheck ? (
    <LumenGlyphIcon color={appearance.checkColor} icon={LumenCheckIconGraphic} size={checkSize} strokeWidth={3} />
  ) : (
    <Text
      style={[
        {
          color: appearance.numberColor,
          fontSize: markerFontSize,
          fontVariant: ['tabular-nums'],
          fontWeight: String(theme.fontWeights.bold) as TextStyle['fontWeight'],
          lineHeight: markerFontSize + 2
        },
        resolveLumenFontFamilyStyle(theme, Platform.OS)
      ]}
    >
      {number}
    </Text>
  )
}

const StepMarker = ({
  appearance,
  fade,
  number
}: {
  appearance: LumenStepAppearance
  fade: StepFade | undefined
  number: number
}): ReactElement => {
  const theme = useLumenTheme()
  const previous = fade ? resolveLumenStepAppearance(theme, fade.from) : undefined

  return (
    <View
      {...hiddenFromAccessibility}
      style={{
        ...markerFaceStyle(appearance, theme.radii.full),
        flexShrink: 0,
        height: markerSize,
        width: markerSize
      }}
    >
      <MarkerContent appearance={appearance} number={number} />
      {fade && previous ? (
        // Covers the whole marker, border included, without taking layout space.
        <Animated.View
          style={{
            ...markerFaceStyle(previous, theme.radii.full),
            bottom: -markerBorderWidth,
            left: -markerBorderWidth,
            opacity: fade.progress,
            pointerEvents: 'none',
            position: 'absolute',
            right: -markerBorderWidth,
            top: -markerBorderWidth
          }}
        >
          <MarkerContent appearance={previous} number={number} />
        </Animated.View>
      ) : null}
    </View>
  )
}

const StepContent = ({ appearance, step }: { appearance: LumenStepAppearance; step: LumenStepItem }): ReactElement => {
  const theme = useLumenTheme()
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View {...hiddenFromAccessibility} style={{ flexShrink: 1, gap: 3, paddingStart: theme.spacing.sm, paddingTop: 1 }}>
      <Text
        style={[
          {
            color: appearance.titleColor,
            fontSize: titleFontSize,
            fontWeight: String(theme.fontWeights.semibold) as TextStyle['fontWeight'],
            lineHeight: titleLineHeight
          },
          font
        ]}
      >
        {step.title}
      </Text>
      {step.description ? (
        <Text
          style={[
            { color: theme.colors.inkMuted, fontSize: descriptionFontSize, lineHeight: descriptionLineHeight },
            font
          ]}
        >
          {step.description}
        </Text>
      ) : null}
    </View>
  )
}

/** The rail toward the next step, centered on the marker; brand once this step is complete. */
const StepConnector = ({
  color,
  fadeColor,
  fadeProgress,
  horizontal
}: {
  color: string
  /** The outgoing rail color while it fades to `color`. */
  fadeColor: string | undefined
  fadeProgress: Animated.Value | undefined
  horizontal: boolean
}): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      {...hiddenFromAccessibility}
      style={
        horizontal
          ? {
              backgroundColor: color,
              borderRadius: theme.radii.full,
              flexGrow: 1,
              height: connectorWidth,
              marginHorizontal: connectorInset,
              marginTop: markerSize / 2 - connectorWidth / 2,
              minWidth: theme.spacing.lg
            }
          : {
              backgroundColor: color,
              borderRadius: theme.radii.full,
              bottom: verticalRailGap,
              position: 'absolute',
              start: markerSize / 2 - connectorWidth / 2,
              top: markerSize + verticalRailGap,
              width: connectorWidth
            }
      }
    >
      {fadeColor !== undefined && fadeColor !== color && fadeProgress ? (
        <Animated.View
          style={{
            backgroundColor: fadeColor,
            borderRadius: theme.radii.full,
            bottom: 0,
            left: 0,
            opacity: fadeProgress,
            pointerEvents: 'none',
            position: 'absolute',
            right: 0,
            top: 0
          }}
        />
      ) : null}
    </View>
  )
}

interface StepProps {
  animate: boolean
  formatState: (state: LumenStepState) => string
  horizontal: boolean
  index: number
  last: boolean
  state: LumenStepState
  step: LumenStepItem
  total: number
}

const Step = ({ animate, formatState, horizontal, index, last, state, step, total }: StepProps): ReactElement => {
  const theme = useLumenTheme()
  const appearance = resolveLumenStepAppearance(theme, state)
  const fade = useStepFade(state, animate, theme.durations.standard)

  // The state word is announced through the value (and the label on web) rather than drawn. It always
  // reads the new state, even while the drawing fades.
  return (
    <View
      accessible
      role="listitem"
      accessibilityLabel={`${index + 1} / ${total}, ${step.title}${step.description ? `, ${step.description}` : ''}${Platform.OS === 'web' ? `, ${formatState(state)}` : ''}`}
      accessibilityValue={{ text: formatState(state) }}
      aria-current={state === 'current' ? 'step' : undefined}
      accessibilityState={{ selected: state === 'current' }}
      style={
        horizontal
          ? {
              alignItems: 'flex-start',
              flexDirection: 'row',
              ...(last ? { maxWidth: horizontalStepWidth } : { width: horizontalStepWidth })
            }
          : {
              alignItems: 'flex-start',
              flexDirection: 'row',
              minHeight: 56,
              paddingBottom: last ? 0 : theme.spacing.lg
            }
      }
    >
      <StepMarker appearance={appearance} fade={fade} number={index + 1} />
      <StepContent appearance={appearance} step={step} />
      {last ? null : (
        <StepConnector
          color={appearance.connectorColor}
          fadeColor={fade ? resolveLumenStepAppearance(theme, fade.from).connectorColor : undefined}
          fadeProgress={fade?.progress}
          horizontal={horizontal}
        />
      )}
    </View>
  )
}

export const LumenStepper = ({
  label,
  steps,
  currentStep,
  orientation = 'vertical',
  formatState = formatStepState,
  invalidText = 'Steps unavailable',
  style,
  ...props
}: LumenStepperProps): ReactElement => {
  const horizontal = orientation === 'horizontal'
  // One preference subscription for the whole list rather than one per step.
  const animate = !useLumenReducedMotion()

  if (!isLumenStepItemsValid(steps)) {
    return (
      <View {...props} accessibilityLabel={label} style={style}>
        <LumenText accessibilityRole="alert">{invalidText}</LumenText>
      </View>
    )
  }

  const content = (
    <View style={{ flexDirection: horizontal ? 'row' : 'column' }}>
      {steps.map((step, index) => (
        <Step
          key={step.id}
          animate={animate}
          formatState={formatState}
          horizontal={horizontal}
          index={index}
          last={index === steps.length - 1}
          state={resolveLumenStepState(index, currentStep, steps.length)}
          step={step}
          total={steps.length}
        />
      ))}
    </View>
  )

  return (
    <View {...props} role="list" accessibilityLabel={label} style={style}>
      {horizontal ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  )
}
