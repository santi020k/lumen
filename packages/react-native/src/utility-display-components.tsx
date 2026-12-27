import { type LumenAnimatedNumberVariant, normalizeLumenAnimatedNumberVariant } from '@santi020k/lumen-core/odometer'
import { memo, type ReactElement, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  Text,
  type TextStyle,
  View,
  type ViewProps
} from 'react-native'

import { LumenText, type LumenTextTone, type LumenTextVariant } from './foundation-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import {
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenFontFamilyStyle,
  withLumenAlpha
} from './recipes.js'
import { useLumenMotionPreference } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'
import { lumenEasings } from './tokens.generated.js'
import {
  createLumenAnimatedNumberFormatter,
  formatLumenChangeSummaryRow,
  type LumenAnimatedNumberDuration,
  type LumenChangeSummaryItem,
  type LumenOdometerReelPlan,
  lumenOdometerReelDigits,
  lumenOdometerStagger,
  planLumenOdometerReels,
  readLumenOdometerDigits,
  resolveLumenAnimatedNumberDuration,
  resolveLumenAnimatedNumberFrame,
  resolveLumenAnimatedNumberStart
} from './utility-recipes.js'

const visuallyHidden = {
  height: 1,
  opacity: 0,
  overflow: 'hidden',
  position: 'absolute',
  width: 1
} satisfies TextStyle

const hiddenFromAssistiveTechnology = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants'
} as const satisfies ViewProps

/* -------------------------------------------------------------------------------------------------
 * AnimatedNumber
 * ---------------------------------------------------------------------------------------------- */

/**
 * Counts the shown number toward `value` with the ease-out cubic curve, one frame per display refresh. It holds
 * `start` until the motion preference is known, jumps to the value under reduced motion (and starts there when
 * reduced motion is already known), and later changes count on from the number on screen.
 */
const useLumenCountedNumber = (
  start: number,
  value: number,
  duration: number,
  reduced: boolean | undefined,
  enabled: boolean
): number => {
  const [initial] = useState(() => (reduced === true ? value : start))
  const [shown, setShown] = useState(initial)
  const shownRef = useRef(initial)

  useEffect(() => {
    if (!enabled || reduced === undefined) return

    const show = (next: number): void => {
      shownRef.current = next

      setShown(next)
    }

    const origin = shownRef.current

    if (reduced || duration <= 0 || !Number.isFinite(origin) || !Number.isFinite(value)) {
      show(value)

      return
    }

    if (origin === value) return

    let frame = 0
    let startTime: number | undefined

    const step = (time: number): void => {
      startTime ??= time

      const progress = (time - startTime) / duration

      show(resolveLumenAnimatedNumberFrame(origin, value, progress))

      if (progress < 1) frame = requestAnimationFrame(step)
    }

    frame = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [duration, enabled, reduced, value])

  return enabled ? shown : value
}

interface OdometerReelProps {
  duration: number
  plan: Extract<LumenOdometerReelPlan, { kind: 'digit' }>
  reduced: boolean | undefined
  textStyle: StyleProp<TextStyle>
  textVariant: LumenTextVariant
  tone: LumenTextTone
}

/**
 * One odometer reel: a window one tabular digit tall over a strip of two turns of digits. It starts on the row
 * from its plan and rolls to its resting row with the emphasized curve, staggered by its position.
 */
const OdometerReel = ({ duration, plan, reduced, textStyle, textVariant, tone }: OdometerReelProps): ReactElement => {
  const [row] = useState(() => new Animated.Value(reduced === true ? plan.toRow : plan.fromRow))
  const [height, setHeight] = useState(0)

  useEffect(() => {
    if (reduced === undefined) return

    if (reduced || duration <= 0) {
      row.setValue(plan.toRow)

      return
    }

    const animation = Animated.timing(row, {
      delay: plan.index * lumenOdometerStagger,
      duration,
      easing: Easing.bezier(...lumenEasings.emphasized),
      toValue: plan.toRow,
      useNativeDriver: Platform.OS !== 'web'
    })

    animation.start()

    return () => {
      animation.stop()
    }
  }, [duration, plan.index, plan.toRow, reduced, row])

  const lastRow = lumenOdometerReelDigits.length - 1

  return (
    <View style={{ overflow: 'hidden' }}>
      {/* The placeholder sizes the window; it shows until the strip knows the row height. */}
      <LumenText
        onLayout={(event: LayoutChangeEvent) => {
          setHeight(event.nativeEvent.layout.height)
        }}
        style={[textStyle, height > 0 && { opacity: 0 }]}
        tone={tone}
        variant={textVariant}
      >
        {String(plan.digit)}
      </LumenText>
      {height > 0 ? (
        <Animated.View
          style={{
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
            transform: [
              { translateY: row.interpolate({ inputRange: [0, lastRow], outputRange: [0, -lastRow * height] }) }
            ]
          }}
        >
          {lumenOdometerReelDigits.map((digit, position) => (
            <LumenText
              // Each row's place on the strip never changes.
              key={`row:${String(position)}`}
              style={[textStyle, { height }]}
              tone={tone}
              variant={textVariant}
            >
              {String(digit)}
            </LumenText>
          ))}
        </Animated.View>
      ) : null}
    </View>
  )
}

interface NumberDeltaProps {
  format: (value: number) => string
  reduced: boolean | undefined
  value: number
}

// Use the last target, never an intermediate counting frame. A new target replaces the
// previous badge even when two successive changes have the same magnitude.
const NumberDelta = memo(function NumberDelta({ format, reduced, value }: NumberDeltaProps): ReactElement {
  const theme = useLumenTheme()
  const [change, setChange] = useState({ target: value, delta: 0 })
  const [progress] = useState(() => new Animated.Value(0))

  if (!Object.is(value, change.target)) setChange({ target: value, delta: value - change.target })

  const amount = Math.abs(change.delta)
  const visible = amount > 0 && Number.isFinite(amount) && format(amount) !== format(0)
  const positive = change.delta > 0
  const tone = positive ? theme.colors.success : theme.colors.danger
  const color = mixLumenColors(tone, theme.colors.ink, 0.8)

  useEffect(() => {
    if (!visible) return

    const timer = setTimeout(() => {
      setChange(current => (current === change ? { target: current.target, delta: 0 } : current))
    }, 1250)

    let animation: Animated.CompositeAnimation | undefined

    if (reduced === false) {
      progress.setValue(0)
      animation = Animated.timing(progress, {
        duration: 1250,
        easing: t => Easing.linear(t),
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web'
      })

      animation.start()
    }

    return () => {
      clearTimeout(timer)
      animation?.stop()
    }
  }, [change, progress, reduced, visible])

  return (
    <Animated.View
      {...hiddenFromAssistiveTechnology}
      pointerEvents="none"
      style={[
        {
          alignSelf: 'flex-start',
          marginTop: 2,
          borderRadius: theme.radii.full,
          paddingHorizontal: theme.spacing.sm,
          backgroundColor: mixLumenColors(tone, theme.colors.canvas, 0.14),
          opacity: visible ? 1 : 0
        },
        visible &&
          reduced === false && {
            opacity: progress.interpolate({ inputRange: [0, 0.08, 0.78, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 0.15, 0.78, 1], outputRange: [6, 0, 0, -4] }) },
              { scale: progress.interpolate({ inputRange: [0, 0.14, 0.24, 1], outputRange: [0.7, 1.1, 1, 1] }) }
            ]
          }
      ]}
    >
      <LumenText variant="caption" style={{ color, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
        {visible ? `${positive ? '+' : '−'}${format(amount)}` : ' '}
      </LumenText>
    </Animated.View>
  )
})

export interface LumenAnimatedNumberProps extends Omit<ViewProps, 'children' | 'style'> {
  /** Fraction digits, floored and clamped to 0–20. */
  decimals?: number
  /** A theme motion duration. Defaults to `slow` for count and `scene` for odometer. */
  duration?: LumenAnimatedNumberDuration
  /** The number shown before the first count. */
  from?: number
  grouping?: boolean
  /** A BCP 47 locale for the number format. Defaults to the platform locale. */
  locale?: string
  prefix?: string
  ref?: LumenViewRef
  /** Reserve a second line for a temporary signed change after each update. */
  showDelta?: boolean
  /** Applied to the number's text. */
  style?: StyleProp<TextStyle>
  suffix?: string
  /** The LumenText variant for the number. */
  textVariant?: LumenTextVariant
  tone?: LumenTextTone
  value: number
  /** `count` eases the number; `odometer` rolls each digit on its own reel. */
  variant?: LumenAnimatedNumberVariant
}

/**
 * A formatted metric that animates when it first appears (web `.ui-animated-number`). Assistive technology
 * reads only the final formatted value, never the frames. Under reduced motion it shows the final value at
 * once. The number always uses tabular numerals and reads left to right.
 */
export const LumenAnimatedNumber = ({
  decimals = 0,
  duration,
  from = 0,
  grouping = true,
  locale,
  prefix = '',
  ref,
  showDelta = false,
  style,
  suffix = '',
  textVariant = 'body',
  tone = 'default',
  value,
  variant: variantProp,
  ...props
}: LumenAnimatedNumberProps): ReactElement => {
  const theme = useLumenTheme()
  const reduced = useLumenMotionPreference()
  const variant = normalizeLumenAnimatedNumberVariant(variantProp)
  const motion = theme.durations[resolveLumenAnimatedNumberDuration(duration, variant)]

  const format = useMemo(
    () => createLumenAnimatedNumberFormatter({ decimals, grouping, locale, prefix, suffix }),
    [decimals, grouping, locale, prefix, suffix]
  )

  const final = format(value)
  const [start] = useState(() => resolveLumenAnimatedNumberStart(from, value))
  const counted = useLumenCountedNumber(start, value, motion, reduced, variant === 'count')
  const textStyle: StyleProp<TextStyle> = [{ fontVariant: ['tabular-nums'] }, style]

  // Each reel rolls on from the digit it showed for the previous value.
  const [reels, setReels] = useState(() => ({ final, plan: planLumenOdometerReels(final, undefined) }))

  if (reels.final !== final)
    setReels({ final, plan: planLumenOdometerReels(final, readLumenOdometerDigits(reels.final)) })

  const plan = reels.plan
  const web = Platform.OS === 'web'

  return (
    <View
      {...props}
      ref={ref}
      accessible={!web}
      accessibilityLabel={web ? undefined : final}
      accessibilityRole={web ? undefined : 'text'}
    >
      <View {...hiddenFromAssistiveTechnology} style={{ direction: 'ltr', flexDirection: 'row' }}>
        {variant === 'count' ? (
          <LumenText numberOfLines={1} style={textStyle} tone={tone} variant={textVariant}>
            {format(counted)}
          </LumenText>
        ) : (
          plan.map(part =>
            part.kind === 'text' ? (
              <LumenText key={part.key} style={textStyle} tone={tone} variant={textVariant}>
                {part.value}
              </LumenText>
            ) : (
              <OdometerReel
                key={part.key}
                duration={motion}
                plan={part}
                reduced={reduced}
                textStyle={textStyle}
                textVariant={textVariant}
                tone={tone}
              />
            )
          )
        )}
      </View>
      {showDelta ? <NumberDelta format={format} reduced={reduced} value={value} /> : null}
      {web ? <Text style={visuallyHidden}>{final}</Text> : null}
    </View>
  )
}

/* -------------------------------------------------------------------------------------------------
 * ChangeSummary
 * ---------------------------------------------------------------------------------------------- */

interface ChangeSummaryRowProps {
  first: boolean
  item: LumenChangeSummaryItem
  labels: {
    afterLabel: string
    beforeLabel: string
    changedLabel: string
    unchangedLabel: string
  }
}

const ChangeSummaryRow = ({ first, item, labels }: ChangeSummaryRowProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const sentence = formatLumenChangeSummaryRow(item, labels)
  const web = Platform.OS === 'web'

  const valueLabel: TextStyle = {
    color: theme.colors.inkMuted,
    fontSize: theme.fontSizes.xs,
    fontWeight: '400',
    lineHeight: 16,
    marginBottom: 2,
    ...fontFamily
  }

  const value: TextStyle = { fontSize: theme.fontSizes.sm, lineHeight: 20, ...fontFamily }

  const column = (label: string, text: string, textStyle: TextStyle): ReactElement => (
    <View style={{ flexBasis: 0, flexGrow: 1, minWidth: 0 }}>
      <Text style={valueLabel}>{label}</Text>
      <Text style={[value, textStyle]}>{text}</Text>
    </View>
  )

  return (
    <View
      accessible={!web}
      accessibilityLabel={web ? undefined : sentence}
      role="listitem"
      style={{
        borderColor: resolveLumenCardBorderColor(theme),
        borderTopWidth: first ? 0 : resolveLumenBorderWidth(theme),
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.md
      }}
    >
      <View {...(web ? hiddenFromAssistiveTechnology : {})} style={{ gap: theme.spacing.xs }}>
        <View style={{ alignItems: 'flex-start', gap: theme.spacing.xs }}>
          <Text style={[value, { color: theme.colors.ink, fontWeight: '600' }]}>{item.label}</Text>
          <Text
            style={{
              backgroundColor: item.changed ? theme.colors.brandSoft : theme.colors.surfaceMuted,
              borderRadius: theme.radii.full,
              color: item.changed ? theme.colors.brand : theme.colors.inkMuted,
              fontSize: theme.fontSizes.xs,
              fontWeight: '500',
              lineHeight: 18,
              overflow: 'hidden',
              paddingHorizontal: 6,
              ...fontFamily
            }}
          >
            {item.changed ? labels.changedLabel : labels.unchangedLabel}
          </Text>
        </View>
        <View style={{ columnGap: theme.spacing.lg, flexDirection: 'row' }}>
          {column(
            labels.beforeLabel,
            item.before,
            item.changed
              ? {
                  color: theme.colors.inkMuted,
                  textDecorationColor: withLumenAlpha(theme.colors.danger, 0.7),
                  textDecorationLine: 'line-through'
                }
              : { color: theme.colors.inkMuted }
          )}
          {column(
            labels.afterLabel,
            item.after,
            item.changed ? { color: theme.colors.ink, fontWeight: '500' } : { color: theme.colors.inkMuted }
          )}
        </View>
      </View>
      {web ? <Text style={visuallyHidden}>{sentence}</Text> : null}
    </View>
  )
}

export interface LumenChangeSummaryProps extends Omit<ViewProps, 'children'> {
  afterLabel?: string
  beforeLabel?: string
  changedLabel?: string
  /** Trailing content after the list, such as confirm and cancel actions. */
  children?: ReactNode
  /** Rows in order. The host decides whether each changed; repeated ids are kept. */
  items: readonly LumenChangeSummaryItem[]
  /** The heading and the section's accessible name. */
  label?: string
  ref?: LumenViewRef
  /** Localized count text shown under the heading, such as "2 of 3 fields changed". */
  summary?: string
  unchangedLabel?: string
}

/**
 * A static before-and-after review list (web `.ui-change-summary`). Changed rows strike the old value through
 * and set the new one at full ink; unchanged rows recede. Each row reads as one element: the field, its
 * state, then both values. It doesn't compare values; the host marks what changed.
 */
export const LumenChangeSummary = ({
  afterLabel = 'After',
  beforeLabel = 'Before',
  changedLabel = 'Changed',
  children,
  items,
  label = 'Changes',
  ref,
  style,
  summary,
  unchangedLabel = 'Unchanged',
  ...props
}: LumenChangeSummaryProps): ReactElement => {
  const theme = useLumenTheme()
  const fontFamily = resolveLumenFontFamilyStyle(theme, Platform.OS)
  const labels = { afterLabel, beforeLabel, changedLabel, unchangedLabel }

  return (
    <View {...props} ref={ref} aria-label={label} role="region" style={[{ gap: theme.spacing.sm }, style]}>
      <View>
        <Text
          accessibilityRole="header"
          style={{ color: theme.colors.ink, fontSize: 15, fontWeight: '600', lineHeight: 21, ...fontFamily }}
        >
          {label}
        </Text>
        {summary ? (
          <Text
            style={{
              color: theme.colors.inkMuted,
              fontSize: theme.fontSizes.sm,
              lineHeight: 20,
              marginTop: 2,
              ...fontFamily
            }}
          >
            {summary}
          </Text>
        ) : null}
      </View>
      {items.length > 0 ? (
        <View
          role="list"
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: resolveLumenCardBorderColor(theme),
            borderRadius: theme.radii.md,
            borderWidth: resolveLumenBorderWidth(theme),
            overflow: 'hidden'
          }}
        >
          {items.map((item, index) => (
            // Rows are content, so repeated ids stay and the position is the key.
            <ChangeSummaryRow first={index === 0} item={item} key={`row:${String(index)}`} labels={labels} />
          ))}
        </View>
      ) : null}
      {children}
    </View>
  )
}
