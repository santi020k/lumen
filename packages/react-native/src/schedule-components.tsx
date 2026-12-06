import { type ReactElement, useState } from 'react'
import { I18nManager, Pressable, ScrollView, View, type ViewProps } from 'react-native'

import {
  formatLumenAgendaMinute,
  type LumenAgendaEvent,
  type LumenAgendaSegment,
  resolveLumenAgendaHeadingStyle,
  resolveLumenAgendaPanelStyle
} from './agenda-recipes.js'
import {
  addLumenCalendarDays,
  formatLumenCalendarDayLabel,
  isLumenCalendarDay,
  type LumenCalendarDay,
  lumenCalendarDayKey
} from './calendar-recipes.js'
import { LumenGhostIconButton } from './ghost-icon-button.js'
import { LumenText } from './primitives.js'
import {
  type LumenScheduleDay,
  lumenScheduleLayout,
  resolveLumenScheduleEventChrome,
  resolveLumenScheduleGridStyle
} from './schedule-recipes.js'
import { LumenArrowLeftIconGraphic } from './static-icons/arrow-left.generated.js'
import { LumenArrowRightIconGraphic } from './static-icons/arrow-right.generated.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenScheduleProps extends Pick<ViewProps, 'style' | 'testID'> {
  label: string
  /** Controlled clock marker. Omit to hide; the host updates the minute as time passes. */
  now?: { day: LumenCalendarDay; minute: number; label: string }
  selectedDay: LumenCalendarDay
  onSelectedDayChange: (day: LumenCalendarDay) => void
  events: readonly LumenAgendaEvent[]
  dayCount?: number
  startHour?: number
  endHour?: number
  onEventPress?: (event: LumenAgendaEvent, day: LumenCalendarDay) => void
  onEventMove?: (event: LumenAgendaEvent, targetDay: LumenCalendarDay) => void
  disabled?: boolean
  readOnly?: boolean
  loading?: boolean
  error?: string | null
  loadingLabel?: string
  emptyLabel?: string
  invalidLabel?: string
  previousLabel?: string
  nextLabel?: string
  previousDayLabel?: string
  nextDayLabel?: string
  allDayLabel?: string
  /** Locale for the default day headings, such as "Tue, Jul 14". Defaults to the runtime locale. */
  locale?: string
  /** Formats each day heading; overrides the localized default. */
  formatDay?: (day: LumenCalendarDay) => string
  formatTime?: (minute: number) => string
}

const scheduleStatus = (input: LumenScheduleProps, invalid: boolean): string | null => {
  if (input.error != null) return input.error

  if (input.loading) return input.loadingLabel ?? 'Loading'

  if (invalid) return input.invalidLabel ?? 'Invalid schedule'

  return null
}

interface EventButtonProps {
  segment: LumenAgendaSegment
  day: LumenCalendarDay
  name: string
  time: string
  disabled: boolean
  onPress: (event: LumenAgendaEvent, day: LumenCalendarDay) => void
}

const ScheduleEvent = ({ segment, day, name, time, disabled, onPress }: EventButtonProps): ReactElement => {
  const theme = useLumenTheme()
  const chrome = resolveLumenScheduleEventChrome(theme)

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={() => {
        if (!disabled) onPress(segment.event, day)
      }}
      style={{ ...chrome.container, flex: 1, minHeight: 44, minWidth: 44, overflow: 'hidden' }}
    >
      <LumenText numberOfLines={2} style={chrome.title}>
        {segment.event.event.label}
      </LumenText>
      <LumenText numberOfLines={1} style={chrome.time}>
        {time}
      </LumenText>
    </Pressable>
  )
}

// A narrow leading time column, like the web schedule's hour gutter.
const timeColumnWidth = 56

const columnWidth = (day: LumenScheduleDay): number => {
  const widths = day.placements.map(item => item.laneCount * 100)

  return widths.reduce((width, value) => Math.max(width, value), 200)
}

const rangeDestination = (day: LumenCalendarDay, amount: number, count: number): LumenCalendarDay | null => {
  const next = addLumenCalendarDays(day, amount)

  return next && addLumenCalendarDays(next, count - 1) ? next : null
}

interface FocusedEvent {
  id: string
  day: LumenCalendarDay
}

const focusedEvent = (
  days: readonly LumenScheduleDay[],
  focused: FocusedEvent | null
): LumenAgendaEvent | undefined => {
  if (!focused) return undefined

  const day = days.find(group => lumenCalendarDayKey(group.day) === lumenCalendarDayKey(focused.day))

  if (!day) return undefined

  return [...day.allDay, ...day.placements.map(item => item.segment)].find(
    segment => segment.event.event.id === focused.id
  )?.event
}

export const LumenSchedule = (input: LumenScheduleProps): ReactElement => {
  const props = {
    dayCount: 7,
    startHour: 8,
    endHour: 18,
    formatDay: (day: LumenCalendarDay): string => formatLumenCalendarDayLabel(day, 'short', input.locale),
    formatTime: formatLumenAgendaMinute,
    emptyLabel: 'No events in this time range',
    allDayLabel: 'All day',
    previousLabel: 'Previous range',
    nextLabel: 'Next range',
    previousDayLabel: 'Move to previous day',
    nextDayLabel: 'Move to next day',
    ...input
  }

  const theme = useLumenTheme()
  const [focused, setFocused] = useState<FocusedEvent | null>(null)
  const days = lumenScheduleLayout(props.events, props.selectedDay, props.dayCount, props.startHour, props.endHour)
  const status = scheduleStatus(props, days.length === 0)
  const locked = props.disabled === true || props.readOnly === true || status !== null
  const move = props.onEventMove
  const noActions = !props.onEventPress && !move
  const active = focusedEvent(days, focused)

  const focus = (event: LumenAgendaEvent, day: LumenCalendarDay): void => {
    if (locked || event.event.disabled) return

    setFocused({ id: event.event.id, day })

    props.onEventPress?.(event, day)
  }

  const time = (segment: LumenAgendaSegment): string =>
    segment.startMinute === null
      ? props.allDayLabel
      : `${props.formatTime(segment.startMinute)} – ${props.formatTime(segment.endMinute ?? 1440)}`

  const name = (segment: LumenAgendaSegment, day: LumenCalendarDay): string =>
    [props.formatDay(day), time(segment), segment.event.event.label, segment.event.event.detail]
      .filter(Boolean)
      .join(', ')

  const grid = resolveLumenScheduleGridStyle(theme)
  // react-native-web leaves `isRTL` undefined, so branch on its truthiness instead of comparing.
  const rtl = I18nManager.isRTL

  const allDayHeight = days.reduce((count, day) => Math.max(count, day.allDay.length), 1) * 48

  const hours =
    status === null
      ? Array.from({ length: props.endHour - props.startHour + 1 }, (_, index) => props.startHour + index)
      : []

  const navigation = [
    {
      id: 'previous',
      icon: rtl ? LumenChevronRightIconGraphic : LumenChevronLeftIconGraphic,
      label: props.previousLabel,
      day: rangeDestination(props.selectedDay, -props.dayCount, props.dayCount)
    },
    {
      id: 'next',
      icon: rtl ? LumenChevronLeftIconGraphic : LumenChevronRightIconGraphic,
      label: props.nextLabel,
      day: rangeDestination(props.selectedDay, props.dayCount, props.dayCount)
    }
  ]

  const timedHeight = (props.endHour - props.startHour) * 60
  const now =
    props.now &&
    isLumenCalendarDay(props.now.day) &&
    Number.isFinite(props.now.minute) &&
    props.now.minute >= props.startHour * 60 &&
    props.now.minute < props.endHour * 60 &&
    typeof props.now.label === 'string' &&
    props.now.label.trim()
      ? props.now
      : undefined

  return (
    <View
      style={[resolveLumenAgendaPanelStyle(theme), props.style]}
      testID={props.testID}
      accessibilityLabel={props.label}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <LumenText accessibilityRole="header" style={resolveLumenAgendaHeadingStyle(theme)}>
            {props.label}
          </LumenText>
        </View>
        {status === null
          ? navigation.map(action => (
              <LumenGhostIconButton
                key={action.id}
                accessibilityLabel={action.label}
                disabled={locked || !action.day}
                icon={action.icon}
                onPress={() => {
                  if (!locked && action.day) props.onSelectedDayChange(action.day)
                }}
              />
            ))
          : null}
      </View>
      {status === null ? (
        <>
          {days.every(day => day.placements.length === 0 && day.allDay.length === 0) && (
            <LumenText style={grid.hourLabel}>{props.emptyLabel}</LumenText>
          )}
          <ScrollView horizontal>
            <ScrollView style={{ maxHeight: 480 }} nestedScrollEnabled>
              <View style={[{ flexDirection: 'row' }, grid.hourRule]}>
                <View style={{ width: timeColumnWidth }}>
                  {/* The label lines up with the first all-day event, below the 44pt day headings. */}
                  <View style={{ height: 44 + allDayHeight, paddingTop: 44 + 6 }}>
                    <LumenText style={grid.hourLabel}>{props.allDayLabel}</LumenText>
                  </View>
                  <View style={{ height: timedHeight }}>
                    {hours.map(hour => (
                      <View
                        key={hour}
                        style={{
                          position: 'absolute',
                          top: Math.min((hour - props.startHour) * 60, timedHeight - 20)
                        }}
                      >
                        <LumenText style={grid.hourLabel}>{props.formatTime(hour * 60)}</LumenText>
                      </View>
                    ))}
                  </View>
                </View>
                {days.map(day => {
                  const width = columnWidth(day)

                  return (
                    <View key={lumenCalendarDayKey(day.day)} style={[{ width }, grid.column]}>
                      <View style={{ height: 44, justifyContent: 'center', paddingHorizontal: theme.spacing.sm }}>
                        <LumenText accessibilityRole="header" style={grid.dayHeading}>
                          {props.formatDay(day.day)}
                        </LumenText>
                      </View>
                      <View style={{ height: allDayHeight }}>
                        {day.allDay.map(segment => (
                          <View key={segment.event.event.id} style={{ height: 48, padding: 2 }}>
                            <ScheduleEvent
                              segment={segment}
                              day={day.day}
                              name={name(segment, day.day)}
                              time={time(segment)}
                              disabled={locked || segment.event.event.disabled === true || noActions}
                              onPress={focus}
                            />
                          </View>
                        ))}
                      </View>
                      <View style={{ height: timedHeight }}>
                        {hours.slice(0, -1).map(hour => (
                          <View
                            key={hour}
                            style={[
                              { position: 'absolute', top: (hour - props.startHour) * 60, left: 0, right: 0 },
                              grid.hourRule
                            ]}
                          />
                        ))}
                        {day.placements.map(item => (
                          <View
                            key={item.segment.event.event.id}
                            style={{
                              position: 'absolute',
                              top: item.top,
                              height: item.height,
                              left: (item.lane * width) / item.laneCount,
                              width: width / item.laneCount,
                              padding: 2
                            }}
                          >
                            <ScheduleEvent
                              segment={item.segment}
                              day={day.day}
                              name={name(item.segment, day.day)}
                              time={time(item.segment)}
                              disabled={locked || item.segment.event.event.disabled === true || noActions}
                              onPress={focus}
                            />
                          </View>
                        ))}
                        {now && lumenCalendarDayKey(now.day) === lumenCalendarDayKey(day.day) ? (
                          <View
                            accessible
                            accessibilityLabel={now.label}
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              top: now.minute - props.startHour * 60,
                              left: 0,
                              right: 0,
                              borderTopWidth: 1,
                              borderColor: theme.colors.danger
                            }}
                          >
                            <View
                              accessible={false}
                              aria-hidden
                              style={{
                                position: 'absolute',
                                start: 0,
                                top: -3.5,
                                width: 6,
                                height: 6,
                                borderRadius: theme.radii.full,
                                backgroundColor: theme.colors.danger
                              }}
                            />
                            <LumenText
                              style={{
                                alignSelf: 'flex-start',
                                backgroundColor: theme.colors.surface,
                                color: theme.colors.danger,
                                fontSize: 12,
                                paddingHorizontal: 4
                              }}
                            >
                              {now.label}
                            </LumenText>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  )
                })}
              </View>
            </ScrollView>
          </ScrollView>
          {move && active && focused && (
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <LumenText style={resolveLumenScheduleEventChrome(theme).title}>{active.event.label}</LumenText>
              </View>
              {[-1, 1].map(direction => {
                const target = addLumenCalendarDays(focused.day, direction)
                const unavailable = locked || active.event.disabled === true || !target
                const pointsLeft = rtl ? direction > 0 : direction < 0

                return (
                  <LumenGhostIconButton
                    key={direction}
                    accessibilityLabel={direction < 0 ? props.previousDayLabel : props.nextDayLabel}
                    disabled={unavailable}
                    icon={pointsLeft ? LumenArrowLeftIconGraphic : LumenArrowRightIconGraphic}
                    onPress={() => {
                      if (!unavailable) move(active, target)
                    }}
                  />
                )
              })}
            </View>
          )}
        </>
      ) : (
        <LumenText accessibilityLiveRegion="polite" style={grid.hourLabel}>
          {status}
        </LumenText>
      )}
    </View>
  )
}
