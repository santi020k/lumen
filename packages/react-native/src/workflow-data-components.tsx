import {
  type LumenStepsLayout,
  resolveLumenStepsLayout,
  resolveLumenStepsStart
} from '@santi020k/lumen-core/content-lists'
import {
  cloneElement,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  use,
  useEffect,
  useId,
  useState
} from 'react'
import {
  Animated,
  I18nManager,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type StyleProp,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native'
import { Defs, LinearGradient, Rect, Stop, Svg } from 'react-native-svg'

import { useLumenAiPressed } from './ai-hooks.js'
import { LumenControlContentContext } from './control-content-context.js'
import { LumenText } from './foundation-primitives.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import type { LumenIconGraphic } from './icon-primitives.js'
import type { LumenViewRef } from './native-ref-types.js'
import {
  mixLumenColors,
  resolveLumenBorderWidth,
  resolveLumenCardBorderColor,
  resolveLumenFontFamilyStyle,
  resolveLumenShadowStyle,
  withLumenAlpha
} from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenFileIconGraphic } from './static-icons/file.generated.js'
import { LumenStat, type LumenStatProps } from './structured-components.js'
import { useLumenTheme } from './theme-context.js'
import {
  createLumenUniqueKey,
  lumenFloatingBadgeDefaultMax,
  lumenStatGroupDefaultMinimumWidth,
  resolveLumenFloatingBadgeText,
  resolveLumenKeyedChildren,
  resolveLumenStatGroupLayout
} from './workflow-recipes.js'

/** Set by AttachmentList: nested attachments drop their own frame and share the list's dividers. */
const AttachmentListContext = createContext(false)

// Web `.ui-attachment`: a 40pt tile with an 18pt glyph, 14pt names on a 1.4 line, 12pt meta 2 below.
const attachmentMetrics = { gap: 12, iconSize: 18, metaSize: 12, nameSize: 14, tile: 40 } as const

// The sweep moves at a constant speed, like the web `linear` timing function.
const linearProgress = (value: number): number => value

// Web `ui-shimmer` on a busy attachment: a 40%-wide brand sweep across a 2pt bar every 1.6 seconds.
const busySweep = { duration: 1600, height: 2, share: 0.4, travel: 1.2 } as const

/** `reduced` comes from the attachment, which knows the preference before the bar first appears. */
const AttachmentBusyBar = ({ reduced }: { reduced: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const gradientId = `lumen-attachment-busy-${useId().replaceAll(':', '')}`
  const [width, setWidth] = useState(0)
  const [progress] = useState(() => new Animated.Value(0))
  const animated = !reduced && width > 0

  useEffect(() => {
    if (!animated) {
      progress.setValue(0)

      return
    }

    const sweep = Animated.loop(
      Animated.timing(progress, {
        duration: busySweep.duration,
        easing: linearProgress,
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web'
      })
    )

    sweep.start()

    return () => {
      sweep.stop()
    }
  }, [animated, progress])

  const segment = width * busySweep.share
  const distance = width * busySweep.travel
  // The sweep follows the reading direction: left to right, or right to left in a right-to-left layout.
  const outputRange = I18nManager.isRTL ? [distance, -distance] : [-distance, distance]

  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(event: LayoutChangeEvent) => {
        setWidth(event.nativeEvent.layout.width)
      }}
      pointerEvents="none"
      style={{
        backgroundColor: animated ? 'transparent' : withLumenAlpha(theme.colors.brand, 0.45),
        bottom: 0,
        direction: 'ltr',
        end: 0,
        height: busySweep.height,
        overflow: 'hidden',
        position: 'absolute',
        start: 0
      }}
    >
      {animated ? (
        <Animated.View
          style={{
            height: busySweep.height,
            transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange }) }],
            width: segment
          }}
        >
          <Svg height={busySweep.height} width={segment}>
            <Defs>
              <LinearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
                <Stop offset="0" stopColor={theme.colors.brand} stopOpacity={0} />
                <Stop offset="0.5" stopColor={theme.colors.brand} stopOpacity={1} />
                <Stop offset="1" stopColor={theme.colors.brand} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect fill={`url(#${gradientId})`} height={busySweep.height} width={segment} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  )
}

export interface LumenAttachmentProps extends Omit<ViewProps, 'children' | 'style'> {
  /** The file name, kept on one line and truncated at the end. */
  name: string
  /** Supporting text such as the size and type. */
  meta?: string
  /** The graphic in the leading tile, such as `LumenFileTextIconGraphic` from `/icons/file-text`. Defaults to `file`. */
  icon?: LumenIconGraphic
  /** Replaces the icon tile, for an image preview, avatar or spinner. Size it to 40pt. */
  leading?: ReactNode
  /** Actions after the name, such as download or remove icon buttons. They keep their own names. */
  trailing?: ReactNode
  /** Shows upload progress as a sweep along the bottom edge and marks the attachment busy. */
  busy?: boolean
  /** Makes the name and meta one pressable element, such as opening the file in a platform viewer. */
  onPress?: () => void
  ref?: LumenViewRef
  style?: StyleProp<ViewStyle>
}

/**
 * A file row: an icon tile, the name and meta read as one element, and optional actions. With `onPress` the
 * name and meta form a button; trailing actions stay separate controls. Inside `LumenAttachmentList` the row
 * drops its own frame.
 */
export const LumenAttachment = ({
  accessibilityLabel,
  busy = false,
  icon,
  leading,
  meta,
  name,
  onPress,
  style,
  trailing,
  ...props
}: LumenAttachmentProps): ReactElement => {
  const theme = useLumenTheme()
  const nested = use(AttachmentListContext)
  const reduced = useLumenReducedMotion()
  const press = useLumenAiPressed()
  const pressed = onPress !== undefined && press.pressed
  const label = accessibilityLabel ?? [name, meta].filter(Boolean).join(', ')
  const inset = nested ? 12 : 10

  let backgroundColor = nested ? 'transparent' : theme.colors.surface

  if (pressed) {
    backgroundColor = nested
      ? theme.colors.surfaceMuted
      : mixLumenColors(theme.colors.surfaceMuted, theme.colors.surface, 0.5)
  }

  const content = (
    <>
      {leading ?? (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: theme.colors.surfaceMuted,
            borderRadius: theme.radii.sm,
            height: attachmentMetrics.tile,
            justifyContent: 'center',
            width: attachmentMetrics.tile
          }}
        >
          <LumenGlyphIcon
            color={theme.colors.inkSoft}
            icon={icon ?? LumenFileIconGraphic}
            size={attachmentMetrics.iconSize}
          />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <LumenText
          ellipsizeMode="tail"
          numberOfLines={1}
          style={{
            color: theme.colors.ink,
            fontSize: attachmentMetrics.nameSize,
            fontWeight: '500',
            lineHeight: attachmentMetrics.nameSize * 1.4
          }}
        >
          {name}
        </LumenText>
        {meta ? (
          <LumenText
            style={{
              color: theme.colors.inkMuted,
              fontSize: attachmentMetrics.metaSize,
              lineHeight: attachmentMetrics.metaSize * 1.4,
              marginTop: 2
            }}
          >
            {meta}
          </LumenText>
        ) : null}
      </View>
    </>
  )

  const main = {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: attachmentMetrics.gap,
    minHeight: 44,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: inset
  } satisfies ViewStyle

  return (
    <View
      {...props}
      style={[
        {
          alignItems: 'center',
          backgroundColor,
          borderColor:
            pressed && !nested ? withLumenAlpha(theme.colors.brand, 0.42) : resolveLumenCardBorderColor(theme),
          borderRadius: nested ? 0 : theme.radii.md,
          borderWidth: nested ? 0 : resolveLumenBorderWidth(theme),
          flexDirection: 'row',
          minWidth: 0,
          overflow: 'hidden'
        },
        style
      ]}
    >
      {onPress ? (
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="button"
          accessibilityState={{ busy }}
          aria-busy={busy}
          onPress={onPress}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          style={main}
        >
          {content}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={label} accessibilityState={{ busy }} aria-busy={busy} style={main}>
          {content}
        </View>
      )}
      {trailing === undefined ? null : (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4, paddingEnd: 12 }}>
          <LumenControlContentContext value={theme.colors.inkMuted}>{trailing}</LumenControlContentContext>
        </View>
      )}
      {busy ? <AttachmentBusyBar reduced={reduced} /> : null}
    </View>
  )
}

export interface LumenAttachmentListProps extends ViewProps {
  /** Names the list for assistive technology. */
  label: string
  /** `LumenAttachment` rows. */
  children: ReactNode
  ref?: LumenViewRef
}

/** One framed list of attachments with dividers between rows; rows keep their own actions. */
export const LumenAttachmentList = ({ children, label, style, ...props }: LumenAttachmentListProps): ReactElement => {
  const theme = useLumenTheme()
  const borderColor = resolveLumenCardBorderColor(theme)
  const borderWidth = resolveLumenBorderWidth(theme)

  return (
    <View
      {...props}
      accessibilityLabel={label}
      accessibilityRole="list"
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor,
          borderRadius: theme.radii.md,
          borderWidth,
          minWidth: 0,
          overflow: 'hidden'
        },
        style
      ]}
    >
      <AttachmentListContext value>
        {resolveLumenKeyedChildren(children).map(item => (
          <View
            key={item.key}
            role="listitem"
            style={item.position === 0 ? undefined : { borderTopColor: borderColor, borderTopWidth: borderWidth }}
          >
            {item.node}
          </View>
        ))}
      </AttachmentListContext>
    </View>
  )
}

export interface LumenFloatingBadgeProps extends ViewProps {
  count: number
  /** Counts above it read `max+`. Defaults to 99. */
  max?: number
  /** Shows the badge at 0; it hides by default. */
  showZero?: boolean
  /**
   * Makes the badge an accessible element with this name, such as "3 unread messages". Without it the badge is
   * decorative: include the count in the anchor's own accessible name.
   */
  label?: string
  /** The anchor, such as an icon button or avatar. */
  children: ReactNode
  ref?: LumenViewRef
}

/** A count pill over the top-end corner of an anchor, cut out from the canvas by a 2pt ring. */
export const LumenFloatingBadge = ({
  children,
  count,
  label,
  max = lumenFloatingBadgeDefaultMax,
  showZero = false,
  style,
  ...props
}: LumenFloatingBadgeProps): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenFloatingBadgeText(count, max, showZero)
  const decorative = !label

  return (
    <View {...props} style={[{ alignSelf: 'flex-start' }, style]}>
      {children}
      {text === undefined ? null : (
        <View
          accessibilityElementsHidden={decorative}
          accessibilityLabel={label}
          accessibilityRole={decorative ? undefined : 'text'}
          accessible={!decorative}
          aria-hidden={decorative || undefined}
          importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
          pointerEvents="none"
          style={{
            alignItems: 'center',
            backgroundColor: theme.colors.danger,
            borderColor: theme.colors.canvas,
            borderRadius: theme.radii.full,
            borderWidth: 2,
            end: -8,
            justifyContent: 'center',
            minHeight: 24,
            minWidth: 24,
            paddingHorizontal: 9,
            paddingVertical: 3,
            position: 'absolute',
            top: -8,
            ...resolveLumenShadowStyle(theme, 'sm')
          }}
        >
          <LumenText
            style={{
              color: theme.colors.onDanger,
              fontSize: 11,
              fontVariant: ['tabular-nums'],
              fontWeight: '800',
              lineHeight: 13,
              ...resolveLumenFontFamilyStyle(theme, Platform.OS)
            }}
          >
            {text}
          </LumenText>
        </View>
      )}
    </View>
  )
}

export interface LumenStatGroupProps extends ViewProps {
  /** Names the group for assistive technology. */
  label: string
  /** Draws the stats in one frame separated by interior lines, instead of separate cards. */
  dividers?: boolean
  /** The narrowest column, in points; as many equal columns as fit are used. Defaults to 160. */
  minimumWidth?: number
  /** `LumenStat` items. */
  children: ReactNode
  ref?: LumenViewRef
}

const statGroupGap = 16

const isLumenStatElement = (node: ReactNode): node is ReactElement<LumenStatProps> =>
  isValidElement(node) && node.type === LumenStat

/**
 * Stats in an adaptive grid of equal columns. Each stat keeps its own summary. With `dividers`, `LumenStat`
 * items drop their card frame and the group draws one frame with interior lines; other content keeps its look.
 */
export const LumenStatGroup = ({
  children,
  dividers = false,
  label,
  minimumWidth = lumenStatGroupDefaultMinimumWidth,
  onLayout,
  style,
  ...props
}: LumenStatGroupProps): ReactElement => {
  const theme = useLumenTheme()
  const [width, setWidth] = useState(0)
  const items = resolveLumenKeyedChildren(children)
  const gap = dividers ? 0 : statGroupGap
  const divider = resolveLumenBorderWidth(theme)
  // Layout reports the outer width; the divided frame's own border narrows the columns inside it.
  const content = dividers && width > 0 ? width - divider * 2 : width
  const layout = resolveLumenStatGroupLayout(content, items.length, minimumWidth, gap)
  const statStyle = dividers
    ? { backgroundColor: 'transparent', borderRadius: 0, borderWidth: 0, flexGrow: 1 }
    : { flexGrow: 1 }

  return (
    <View
      {...props}
      accessibilityLabel={label}
      onLayout={event => {
        setWidth(event.nativeEvent.layout.width)

        onLayout?.(event)
      }}
      role="group"
      style={[
        { flexDirection: 'row', flexWrap: 'wrap', gap, minWidth: 0 },
        dividers && {
          backgroundColor: theme.colors.surface,
          borderColor: resolveLumenCardBorderColor(theme),
          borderRadius: theme.radii.lg,
          borderWidth: resolveLumenBorderWidth(theme),
          overflow: 'hidden'
        },
        style
      ]}
    >
      {items.map(item => {
        const cell = layout.cells[item.position]
        const cellWidth = cell?.width ?? 0
        // Until the group is measured, stats share the row by their minimum width.
        const sized = cellWidth > 0 ? { width: cellWidth } : { flexBasis: minimumWidth, flexGrow: 1 }

        return (
          <View
            key={item.key}
            style={[
              sized,
              dividers && {
                borderColor: theme.colors.line,
                borderStartWidth: (cell?.column ?? 0) > 0 ? divider : 0,
                borderTopWidth: (cell?.row ?? 0) > 0 ? divider : 0
              }
            ]}
          >
            {isLumenStatElement(item.node)
              ? cloneElement(item.node, { style: [item.node.props.style, statStyle] })
              : item.node}
          </View>
        )
      })}
    </View>
  )
}

export interface LumenStepsItem {
  /** Stable identity; defaults to the position and title. A repeated id still renders its step. */
  id?: string
  title: string
  body?: string
}

export interface LumenStepsProps extends Omit<ViewProps, 'children'> {
  steps: readonly LumenStepsItem[]
  /** The first number. Fractions round down; values beyond one million either way fall back to 1. */
  start?: number
  /** `rail` joins the markers with a line. */
  layout?: LumenStepsLayout
  /** Custom body content for a step, such as a code block or links. Defaults to the step's `body` text. */
  renderBody?: (step: LumenStepsItem, index: number) => ReactNode
  /** Names the list for assistive technology. */
  label?: string
  ref?: LumenViewRef
}

const StepBody = ({ body }: { body: ReactNode }): ReactElement | null => {
  const theme = useLumenTheme()

  if (body === undefined || body === null || typeof body === 'boolean') return null

  if (typeof body === 'string') {
    return <LumenText style={{ color: theme.colors.inkSoft, fontSize: 15, lineHeight: 15 * 1.6 }}>{body}</LumenText>
  }

  return (
    <LumenControlContentContext value={theme.colors.inkSoft}>
      <View style={{ gap: theme.spacing.md, minWidth: 0 }}>{body}</View>
    </LumenControlContentContext>
  )
}

// Web `.ui-steps`: 28pt between steps, a 32pt marker 16 from the content, and a 2pt rail 6 from each marker.
const stepsMetrics = { gap: 28, marker: 32, rail: 2, railInset: 6, titleLineHeight: 24 } as const

/**
 * Numbered instructions as an ordered list. The markers are hidden from assistive technology; each title is a
 * heading that announces the displayed number, such as "4. Install", so a custom `start` is heard too. The
 * `rail` layout links consecutive markers with a line.
 */
export const LumenSteps = ({
  label,
  layout,
  renderBody,
  start,
  steps,
  style,
  ...props
}: LumenStepsProps): ReactElement => {
  const theme = useLumenTheme()
  const first = resolveLumenStepsStart(start)
  const rail = resolveLumenStepsLayout(layout) === 'rail'
  const keyOf = createLumenUniqueKey()
  const items = steps.map((step, position) => ({
    body: renderBody ? renderBody(step, position) : step.body,
    key: keyOf(step.id ?? `${String(position)}:${step.title}`),
    last: position === steps.length - 1,
    number: first + position,
    step
  }))

  return (
    <View {...props} accessibilityLabel={label} role="list" style={[{ gap: stepsMetrics.gap, minWidth: 0 }, style]}>
      {items.map(({ body, key, last, number, step }) => (
        <View
          key={key}
          role="listitem"
          style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 16, minWidth: 0 }}
        >
          <View
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ alignItems: 'center', alignSelf: 'stretch' }}
          >
            <View
              style={{
                alignItems: 'center',
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.line,
                borderRadius: theme.radii.full,
                borderWidth: 1,
                height: stepsMetrics.marker,
                justifyContent: 'center',
                minWidth: stepsMetrics.marker,
                paddingHorizontal: 6
              }}
            >
              <LumenText
                numberOfLines={1}
                style={{
                  color: theme.colors.brand,
                  fontSize: theme.fontSizes.sm,
                  fontVariant: ['tabular-nums'],
                  fontWeight: '700',
                  lineHeight: theme.fontSizes.sm * 1.2
                }}
              >
                {String(number)}
              </LumenText>
            </View>
            {rail && !last ? (
              <View
                style={{
                  backgroundColor: theme.colors.line,
                  borderRadius: theme.radii.full,
                  bottom: stepsMetrics.railInset - stepsMetrics.gap,
                  position: 'absolute',
                  top: stepsMetrics.marker + stepsMetrics.railInset,
                  width: stepsMetrics.rail
                }}
              />
            ) : null}
          </View>
          <View
            style={{
              flex: 1,
              gap: theme.spacing.sm,
              minWidth: 0,
              paddingTop: (stepsMetrics.marker - stepsMetrics.titleLineHeight) / 2
            }}
          >
            <LumenText
              accessibilityLabel={`${String(number)}. ${step.title}`}
              accessibilityRole="header"
              style={{
                color: theme.colors.ink,
                fontSize: theme.fontSizes.md,
                // Web titles use weight 650; native weights step by 100, so titles use semibold.
                fontWeight: '600',
                lineHeight: stepsMetrics.titleLineHeight
              }}
            >
              {step.title}
            </LumenText>
            <StepBody body={body} />
          </View>
        </View>
      ))}
    </View>
  )
}
