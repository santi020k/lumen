import { Fragment, type ReactElement } from 'react'
import { I18nManager, Pressable, View, type ViewProps } from 'react-native'

import {
  formatLumenAgendaMinute,
  type LumenAgendaEvent,
  lumenAgendaGroups,
  resolveLumenAgendaHeadingStyle,
  resolveLumenAgendaPanelStyle,
  resolveLumenAgendaRowStyle
} from './agenda-recipes.js'
import {
  addLumenCalendarDays,
  formatLumenCalendarDayLabel,
  type LumenCalendarDay,
  lumenCalendarDayKey
} from './calendar-recipes.js'
import { LumenGhostIconButton } from './ghost-icon-button.js'
import { LumenText } from './primitives.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenAgendaProps extends Pick<ViewProps, 'style' | 'testID' | 'onLayout'> {
  label: string
  selectedDay: LumenCalendarDay
  onSelectedDayChange: (day: LumenCalendarDay) => void
  events: readonly LumenAgendaEvent[]
  dayCount?: number
  onEventPress?: (event: LumenAgendaEvent, day: LumenCalendarDay) => void
  disabled?: boolean
  readOnly?: boolean
  loading?: boolean
  error?: string | null
  loadingLabel?: string
  emptyLabel?: string
  invalidLabel?: string
  previousLabel?: string
  nextLabel?: string
  allDayLabel?: string
  /** Locale for the default day headings, such as "Tuesday, July 14". Defaults to the runtime locale. */
  locale?: string
  /** Formats each day heading; overrides the localized default. */
  formatDay?: (day: LumenCalendarDay) => string
  formatTime?: (minute: number) => string
}

const agendaStatus = (props: LumenAgendaProps, invalid: boolean): string | null => {
  if (props.error != null) return props.error

  if (props.loading) return props.loadingLabel ?? 'Loading'

  if (invalid) return props.invalidLabel ?? 'Invalid agenda'

  return null
}

const navigationDestination = (day: LumenCalendarDay, amount: number, count: number): LumenCalendarDay | null => {
  const next = addLumenCalendarDays(day, amount)

  return next && addLumenCalendarDays(next, count - 1) ? next : null
}

interface AgendaRowProps {
  input: LumenAgendaEvent
  day: LumenCalendarDay
  time: string
  dayLabel: string
  locked: boolean
  onEventPress: LumenAgendaProps['onEventPress']
}

const AgendaRow = ({ input, day, time, dayLabel, locked, onEventPress }: AgendaRowProps): ReactElement => {
  const theme = useLumenTheme()
  const unavailable = locked || input.event.disabled === true
  const name = [dayLabel, time, input.event.label, input.event.detail].filter(Boolean).join(', ')
  const style = resolveLumenAgendaRowStyle(theme, false)

  const content = (
    <>
      <View style={{ flex: 1, minWidth: 0 }}>
        <LumenText style={style.title}>{input.event.label}</LumenText>
        {input.event.detail && <LumenText style={style.muted}>{input.event.detail}</LumenText>}
      </View>
      <LumenText style={style.time}>{time}</LumenText>
    </>
  )

  if (!onEventPress)
    return (
      <View accessible accessibilityLabel={name} style={style.row}>
        {content}
      </View>
    )

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled: unavailable }}
      disabled={unavailable}
      style={({ pressed }) => resolveLumenAgendaRowStyle(theme, pressed && !unavailable).row}
      onPress={() => {
        if (!unavailable) onEventPress(input, day)
      }}
    >
      {content}
    </Pressable>
  )
}

export const LumenAgenda = (input: LumenAgendaProps): ReactElement => {
  const props = {
    dayCount: 7,
    formatDay: (day: LumenCalendarDay): string => formatLumenCalendarDayLabel(day, 'long', input.locale),
    formatTime: formatLumenAgendaMinute,
    allDayLabel: 'All day',
    emptyLabel: 'No events',
    previousLabel: 'Previous days',
    nextLabel: 'Next days',
    ...input
  }

  const { label, selectedDay, onSelectedDayChange, events, dayCount, formatDay, formatTime } = props
  const theme = useLumenTheme()
  const groups = lumenAgendaGroups(events, selectedDay, dayCount)
  const status = agendaStatus(props, groups.length === 0)
  const locked = props.disabled === true || props.readOnly === true || status !== null
  const rowStyle = resolveLumenAgendaRowStyle(theme, false)
  // react-native-web leaves `isRTL` undefined, so branch on its truthiness instead of comparing.
  const rtl = I18nManager.isRTL

  const actions = [
    {
      day: navigationDestination(selectedDay, -dayCount, dayCount),
      icon: rtl ? LumenChevronRightIconGraphic : LumenChevronLeftIconGraphic,
      label: props.previousLabel,
      id: 'previous'
    },
    {
      day: navigationDestination(selectedDay, dayCount, dayCount),
      icon: rtl ? LumenChevronLeftIconGraphic : LumenChevronRightIconGraphic,
      label: props.nextLabel,
      id: 'next'
    }
  ]

  return (
    <View
      style={[resolveLumenAgendaPanelStyle(theme), props.style]}
      testID={props.testID}
      onLayout={props.onLayout}
      accessibilityLabel={label}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <LumenText accessibilityRole="header" style={resolveLumenAgendaHeadingStyle(theme)}>
            {label}
          </LumenText>
        </View>
        {status === null
          ? actions.map(action => (
              <LumenGhostIconButton
                key={action.id}
                accessibilityLabel={action.label}
                disabled={locked || !action.day}
                icon={action.icon}
                onPress={() => {
                  if (!locked && action.day) onSelectedDayChange(action.day)
                }}
              />
            ))
          : null}
      </View>
      {status === null ? (
        groups.map(group => (
          <View key={lumenCalendarDayKey(group.day)} style={{ paddingTop: theme.spacing.xs }}>
            <LumenText accessibilityRole="header" style={rowStyle.heading}>
              {formatDay(group.day)}
            </LumenText>
            {group.segments.length === 0 && (
              <LumenText style={[rowStyle.muted, { paddingVertical: 10 }]}>{props.emptyLabel}</LumenText>
            )}
            {group.segments.map((segment, index) => (
              <Fragment key={segment.event.event.id}>
                {index > 0 ? <View style={rowStyle.divider} /> : null}
                <AgendaRow
                  input={segment.event}
                  day={group.day}
                  dayLabel={formatDay(group.day)}
                  locked={locked}
                  onEventPress={props.onEventPress}
                  time={
                    segment.startMinute === null
                      ? props.allDayLabel
                      : `${formatTime(segment.startMinute)} – ${formatTime(segment.endMinute ?? 1440)}`
                  }
                />
              </Fragment>
            ))}
          </View>
        ))
      ) : (
        <LumenText accessibilityLiveRegion="polite" style={rowStyle.muted}>
          {status}
        </LumenText>
      )}
    </View>
  )
}
