import { type ReactElement, useState } from 'react'
import { I18nManager, Platform, Pressable, ScrollView, Text, type TextStyle, View, type ViewProps } from 'react-native'
import { LumenBrandGradientFill } from './brand-fill.js'
import {
  addLumenCalendarMonths,
  formatLumenCalendarMonth,
  isLumenCalendarSelectable,
  type LumenCalendarDay,
  type LumenCalendarDayState,
  type LumenCalendarEvent,
  lumenCalendarDayKey,
  lumenCalendarEventsForDay,
  lumenCalendarGrid,
  lumenCalendarWeekdayLabels,
  resolveLumenCalendarDayAppearance
} from './calendar-recipes.js'
import { LumenGlyphIcon } from './glyph-icon.js'
import { LumenText } from './primitives.js'
import { resolveLumenBorderWidth, resolveLumenFontFamilyStyle, resolveLumenShadowStyle } from './recipes.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import type { LumenTheme } from './theme.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenCalendarProps extends Pick<ViewProps, 'style' | 'testID' | 'onLayout'> {
  label: string
  visibleMonth: LumenCalendarDay
  onVisibleMonthChange: (month: LumenCalendarDay) => void
  selectedDay?: LumenCalendarDay | null
  onSelectedDayChange: (day: LumenCalendarDay) => void
  events?: readonly LumenCalendarEvent[]
  min?: LumenCalendarDay
  max?: LumenCalendarDay
  today?: LumenCalendarDay
  firstWeekday?: number
  disabled?: boolean
  readOnly?: boolean
  loading?: boolean
  error?: string | null
  empty?: boolean
  loadingLabel?: string
  emptyLabel?: string
  invalidLabel?: string
  previousMonthLabel?: string
  nextMonthLabel?: string
  todayLabel?: string
  formatDay?: (day: LumenCalendarDay) => string
  /** Defaults to the localized month and year, such as "July 2026", in `locale`. */
  formatMonth?: (month: LumenCalendarDay) => string
  /**
   * BCP 47 locale for the default month heading and, when set, the default weekday labels. Without it the
   * heading uses the runtime locale and the weekdays stay in English.
   */
  locale?: string
  weekdayLabels?: readonly string[]
}

const defaultEvents: readonly LumenCalendarEvent[] = []

// Web calendar geometry (styles.css `.ui-calendar`): 16pt padding, 36pt ghost navigation, 32pt
// weekday labels and 36pt day cells; native rows stay 44pt tall so every day keeps its touch target.
const calendarPadding = 16
const navSize = 36
const navIconSize = 18
const navHitSlop = 4
const navDisabledOpacity = 0.5
const weekdayHeight = 32
const dayCellSize = 36
const dayRowHeight = 44
const dayMarkerSize = 4
const dayMarkerInset = 3
const minimumGridWidth = dayRowHeight * 7
const dayColumn = '14.285714%'

const calendarWeight = (weight: number): TextStyle['fontWeight'] => String(weight) as TextStyle['fontWeight']

interface CalendarDayCellProps {
  accessibilityLabel: string
  onPress: () => void
  state: Omit<LumenCalendarDayState, 'pressed'>
  text: string
  theme: LumenTheme
}

/** A 36pt day inside a 44pt touch row; the dot under the numeral marks today or an event day. */
const CalendarDayCell = ({ accessibilityLabel, onPress, state, text, theme }: CalendarDayCellProps): ReactElement => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ selected: state.selected, disabled: state.disabled }}
    disabled={state.disabled}
    onPress={onPress}
    style={{ alignItems: 'center', justifyContent: 'center', minHeight: dayRowHeight, width: dayColumn }}
  >
    {({ pressed }) => {
      const appearance = resolveLumenCalendarDayAppearance(theme, { ...state, pressed })

      return (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: appearance.backgroundColor,
            borderRadius: theme.radii.sm,
            height: dayCellSize,
            justifyContent: 'center',
            opacity: appearance.opacity,
            width: dayCellSize
          }}
        >
          {appearance.brandGradient ? (
            <LumenBrandGradientFill gradient={appearance.brandGradient} radius={theme.radii.sm} />
          ) : null}
          <Text
            style={{
              color: appearance.color,
              fontSize: theme.fontSizes.sm,
              fontVariant: ['tabular-nums'],
              fontWeight: calendarWeight(appearance.fontWeight),
              ...resolveLumenFontFamilyStyle(theme, Platform.OS)
            }}
          >
            {text}
          </Text>
          {appearance.markerColor === null ? null : (
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                backgroundColor: appearance.markerColor,
                borderRadius: dayMarkerSize / 2,
                bottom: dayMarkerInset,
                height: dayMarkerSize,
                position: 'absolute',
                width: dayMarkerSize
              }}
            />
          )}
        </View>
      )
    }}
  </Pressable>
)

interface CalendarNavProps {
  direction: -1 | 1
  disabled: boolean
  label: string
  onPress: () => void
  theme: LumenTheme
}

/** A 36pt ghost icon button; the slop keeps the 44pt touch target. Chevrons mirror in right-to-left layouts. */
const CalendarNav = ({ direction, disabled, label, onPress, theme }: CalendarNavProps): ReactElement => {
  const previous = direction < 0
  // react-native-web leaves `isRTL` undefined, so branch on its truthiness instead of comparing.
  const pointsLeft = I18nManager.isRTL ? !previous : previous

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      hitSlop={navHitSlop}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: pressed && !disabled ? theme.colors.surfaceMuted : 'transparent',
        borderRadius: theme.radii.sm,
        height: navSize,
        justifyContent: 'center',
        opacity: disabled ? navDisabledOpacity : 1,
        width: navSize
      })}
    >
      <LumenGlyphIcon
        color={theme.colors.inkSoft}
        icon={pointsLeft ? LumenChevronLeftIconGraphic : LumenChevronRightIconGraphic}
        size={navIconSize}
      />
    </Pressable>
  )
}
const defaultWeekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const validWeekdays = (value: unknown): value is readonly string[] => {
  if (!Array.isArray(value) || value.length !== 7) return false

  for (const label of value as readonly unknown[]) if (typeof label !== 'string') return false

  return true
}

const calendarLocked = (status: string | null, disabled = false, readOnly = false): boolean =>
  disabled || readOnly || status !== null

const todayName = (day: LumenCalendarDay, today?: LumenCalendarDay, label = 'Today'): string =>
  today && lumenCalendarDayKey(day) === lumenCalendarDayKey(today) ? label : ''

const statusMessage = (props: LumenCalendarProps, invalid: boolean): string | null => {
  if (props.error != null) return props.error

  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (props.empty) return props.emptyLabel ?? 'No dates'

  if (invalid) return props.invalidLabel ?? 'Invalid calendar'

  return null
}

export const LumenCalendar = (input: LumenCalendarProps): ReactElement => {
  const resolved = {
    events: defaultEvents,
    firstWeekday: 1,
    formatDay: lumenCalendarDayKey,
    formatMonth: (month: LumenCalendarDay): string => formatLumenCalendarMonth(month, input.locale),
    weekdayLabels: input.locale === undefined ? defaultWeekdays : lumenCalendarWeekdayLabels(input.locale),
    ...input
  }

  const {
    label,
    visibleMonth,
    onVisibleMonthChange,
    selectedDay,
    onSelectedDayChange,
    events,
    min,
    max,
    today,
    firstWeekday,
    disabled,
    readOnly,
    formatDay,
    formatMonth,
    weekdayLabels,
    style
  } = resolved

  const [frameWidth, setFrameWidth] = useState<number | null>(null)
  const theme = useLumenTheme()
  const cells = lumenCalendarGrid(visibleMonth, firstWeekday)
  const boundsValid = isLumenCalendarSelectable(min ?? max ?? visibleMonth, min, max)
  const status = statusMessage(input, cells.length === 0 || !boundsValid || !validWeekdays(weekdayLabels))
  const locked = calendarLocked(status, disabled, readOnly)

  const navigate = (amount: number): LumenCalendarDay | null => {
    const next = addLumenCalendarMonths({ ...visibleMonth, day: 1 }, amount)

    if (!next) return null

    const last = addLumenCalendarMonths(next, 1)

    if (max && lumenCalendarDayKey(next) > lumenCalendarDayKey(max)) return null

    if (min && last && lumenCalendarDayKey(last) <= lumenCalendarDayKey(min)) return null

    return next
  }

  const frameInner = frameWidth === null ? null : frameWidth - 2 * resolveLumenBorderWidth(theme)
  // Every weekday keeps a 44pt column. On narrow phones the frame's side padding gives way first, so the
  // seven columns fit without scrolling; only frames narrower than the columns themselves scroll.
  const sidePadding =
    frameInner === null ? calendarPadding : Math.min(calendarPadding, Math.max(0, (frameInner - minimumGridWidth) / 2))
  const gridWidth = frameInner === null ? minimumGridWidth : Math.max(minimumGridWidth, frameInner - 2 * sidePadding)
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return (
    <View
      style={[{ gap: theme.spacing.sm }, style]}
      accessibilityLabel={label}
      testID={input.testID}
      onLayout={event => {
        const width = event.nativeEvent.layout.width

        if (Number.isFinite(width) && width > 0) setFrameWidth(width)

        input.onLayout?.(event)
      }}
    >
      <LumenText>{label}</LumenText>
      {status === null ? (
        <View
          style={[
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.line,
              borderRadius: theme.radii.lg,
              borderWidth: resolveLumenBorderWidth(theme),
              gap: theme.spacing.sm,
              padding: calendarPadding,
              paddingHorizontal: sidePadding
            },
            resolveLumenShadowStyle(theme, 'sm')
          ]}
        >
          {/* The header keeps the full web inset even when the grid takes the frame's side padding. */}
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingHorizontal: calendarPadding - sidePadding
            }}
          >
            {([-1, 1] as const).map(amount => (
              <CalendarNav
                key={amount}
                direction={amount}
                disabled={locked || !navigate(amount)}
                label={
                  amount < 0 ? (input.previousMonthLabel ?? 'Previous month') : (input.nextMonthLabel ?? 'Next month')
                }
                onPress={() => {
                  const next = navigate(amount)

                  if (!locked && next) onVisibleMonthChange(next)
                }}
                theme={theme}
              />
            ))}
            <Text
              style={{
                color: theme.colors.ink,
                fontSize: 15,
                fontWeight: calendarWeight(theme.fontWeights.semibold),
                left: navSize + theme.spacing.sm,
                letterSpacing: -0.075,
                position: 'absolute',
                right: navSize + theme.spacing.sm,
                textAlign: 'center',
                ...font
              }}
            >
              {formatMonth(visibleMonth)}
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ width: gridWidth }}>
              <View style={{ flexDirection: 'row' }}>
                {Array.from({ length: 7 }, (_, index) => (firstWeekday + index) % 7).map(weekday => (
                  <View key={weekday} style={{ height: weekdayHeight, justifyContent: 'center', width: dayColumn }}>
                    <Text
                      style={{
                        color: theme.colors.inkMuted,
                        fontSize: theme.fontSizes.xs,
                        fontWeight: calendarWeight(theme.fontWeights.medium),
                        textAlign: 'center',
                        ...font
                      }}
                    >
                      {weekdayLabels[weekday]}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {cells.map((day, index) => {
                  if (!day)
                    return <View key={`blank-${String(index)}`} style={{ width: dayColumn, minHeight: dayRowHeight }} />

                  const key = lumenCalendarDayKey(day)
                  const selected = selectedDay ? lumenCalendarDayKey(selectedDay) === key : false
                  const isToday = today ? lumenCalendarDayKey(today) === key : false
                  const indicators = lumenCalendarEventsForDay(events, day)
                  const unavailable = locked || !isLumenCalendarSelectable(day, min, max)

                  return (
                    <CalendarDayCell
                      key={key}
                      accessibilityLabel={[
                        formatDay(day),
                        todayName(day, today, input.todayLabel),
                        ...indicators.map(event => event.label)
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      onPress={() => {
                        if (!unavailable) onSelectedDayChange(day)
                      }}
                      state={{
                        disabled: unavailable,
                        hasEvents: indicators.length > 0,
                        outside: day.month !== visibleMonth.month,
                        selected,
                        today: isToday
                      }}
                      text={String(day.day)}
                      theme={theme}
                    />
                  )
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      ) : (
        <LumenText accessibilityRole="text" accessibilityLiveRegion="polite">
          {status}
        </LumenText>
      )}
    </View>
  )
}
