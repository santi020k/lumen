'use client'

import {
  createLumenTimerFormatter,
  createLumenTimerTicker,
  getLumenTimerAnnouncement,
  getLumenTimerSnapshot,
  getLumenTimerTickDelay,
  isLumenTimerCompletion,
  type LumenTimerAnnounce,
  type LumenTimerFormat,
  type LumenTimerMode,
  type LumenTimerSnapshot,
  type LumenTimerUnit,
  parseLumenTimerInstant,
  resolveLumenTimerConfig,
  resolveLumenTimerMode,
  resolveLumenTimerUnits
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

export interface TimerProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** Polite live-region updates: at most once per minute, only at completion, or never (default). */
  announce?: LumenTimerAnnounce
  /** Announced when a countdown reaches zero. Defaults to `Timer complete`. */
  completeLabel?: string
  /** `clock` renders `01:02:03`; `units` renders localized `1h 2m 3s`. */
  format?: LumenTimerFormat
  /** Elapsed-mode start: ISO 8601 date-time with an offset, a `Date`, or epoch milliseconds. */
  from?: Date | number | string
  locale?: string
  mode?: LumenTimerMode
  /**
   * Clock for the first render, in epoch milliseconds. Pass the same value to the server render and
   * hydration for identical markup; later ticks always read `Date.now()`.
   */
  now?: number
  /** Called once when a running countdown reaches zero. */
  onComplete?: () => void
  /** Countdown target: ISO 8601 date-time with an offset, a `Date`, or epoch milliseconds. */
  to?: Date | number | string
  units?: readonly LumenTimerUnit[]
}

const subscribeNothing = (): (() => void) => () => undefined

const readClock = (now: number | undefined): number =>
  typeof now === 'number' && Number.isFinite(now) ? now : Date.now()

/**
 * Live countdown or elapsed time. The server renders the value at render time; the client ticks on
 * whole-second boundaries, pauses while the tab is hidden, and resyncs when it is visible again.
 */
export const Timer = ({
  announce,
  className,
  completeLabel,
  format,
  from,
  locale,
  mode: modeProp,
  now,
  onComplete,
  to,
  units: unitsProp,
  ...props
}: TimerProps) => {
  const mode = resolveLumenTimerMode(modeProp)
  const instant = parseLumenTimerInstant(mode === 'countdown' ? to : from)
  const units = resolveLumenTimerUnits(mode, unitsProp).join(' ')

  const config = useMemo(
    () =>
      resolveLumenTimerConfig({
        announce,
        completeLabel,
        format,
        from: instant,
        locale,
        mode,
        to: instant,
        units
      }),
    [announce, completeLabel, format, instant, locale, mode, units]
  )

  const formatter = useMemo(() => createLumenTimerFormatter(config.locale), [config.locale])
  const [clock, setClock] = useState(() => readClock(now))
  const [announcement, setAnnouncement] = useState('')
  const clockRef = useRef(clock)
  const previousRef = useRef<LumenTimerSnapshot | undefined>(undefined)
  const onCompleteRef = useRef(onComplete)
  // False for the server render and hydration; true afterwards and for client-only mounts.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const snapshot = getLumenTimerSnapshot(config, clock, formatter)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    // Completion and announcements compare against what is on screen when the timer starts.
    previousRef.current = getLumenTimerSnapshot(config, clockRef.current, formatter)

    const ticker = createLumenTimerTicker(() => {
      const current = Date.now()
      const next = getLumenTimerSnapshot(config, current, formatter)
      const previous = previousRef.current

      previousRef.current = next

      clockRef.current = current

      setClock(current)

      const message = getLumenTimerAnnouncement(config, previous, next)

      if (message !== undefined) setAnnouncement(message)

      if (isLumenTimerCompletion(previous, next)) onCompleteRef.current?.()

      if (next.state !== 'running' || config.instant === undefined) return

      return getLumenTimerTickDelay(config.instant, Date.now())
    }, document)

    ticker.start()

    return () => {
      ticker.stop()
    }
  }, [config, formatter])

  return (
    <span
      aria-live="off"
      className={composeClassName('ui-timer', className)}
      data-slot="timer"
      data-state={snapshot.state}
      data-ui-owner="react"
      data-ui-timer
      // The server and hydration renders read different clocks; re-keying once after hydration
      // replaces the server text with the live client value instead of leaving it stale.
      key={hydrated ? 'client' : 'server'}
      role="timer"
      suppressHydrationWarning
      {...props}
    >
      <time className="ui-timer__value" data-slot="timer-value" dateTime={snapshot.dateTime} suppressHydrationWarning>
        {snapshot.text}
      </time>
      <span aria-atomic="true" aria-live="polite" className="ui-sr-only" data-slot="timer-announcer">
        {announcement}
      </span>
    </span>
  )
}
