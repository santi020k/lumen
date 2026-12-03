import {
  createLumenTimerFormatter,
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
} from '@santi020k/lumen-core/timer'
import { type ReactElement, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, type TextProps, View } from 'react-native'

import { useLumenAiAnnouncement } from './ai-hooks.js'
import { LumenAiLiveRegion } from './ai-shared.js'
import { LumenText } from './foundation-primitives.js'

export interface LumenTimerProps
  extends Omit<TextProps, 'children' | 'accessibilityLabel' | 'accessibilityLiveRegion'> {
  label: string
  mode?: LumenTimerMode
  to?: Date | number | string
  from?: Date | number | string
  format?: LumenTimerFormat
  units?: readonly LumenTimerUnit[]
  locale?: string
  announce?: LumenTimerAnnounce
  completeLabel?: string
  /** Called once after a mounted running countdown reaches zero, including across backgrounding. */
  onComplete?: () => void
}

interface TimerSession {
  instant: number | undefined
  mode: LumenTimerMode
  previous: LumenTimerSnapshot | undefined
  completed: boolean
}

/** Absolute-clock timer. Backgrounding stops work, not elapsed time. There is no motion to disable. */
export const LumenTimer = ({
  label,
  mode: modeProp,
  to,
  from,
  format,
  units: unitsProp,
  locale,
  announce,
  completeLabel,
  onComplete,
  style,
  ...props
}: LumenTimerProps): ReactElement => {
  const mode = resolveLumenTimerMode(modeProp)
  const instant = parseLumenTimerInstant(mode === 'countdown' ? to : from)
  const units = resolveLumenTimerUnits(mode, unitsProp).join(' ')
  const config = useMemo(
    () => resolveLumenTimerConfig({ announce, completeLabel, format, from: instant, locale, mode, to: instant, units }),
    [announce, completeLabel, format, instant, locale, mode, units]
  )
  const formatter = useMemo(() => createLumenTimerFormatter(config.locale), [config.locale])
  const [clock, setClock] = useState(Date.now)
  const [announcement, setAnnouncement] = useState('')
  const snapshot = getLumenTimerSnapshot(config, clock, formatter)
  const session = useRef<TimerSession>({ instant, mode, previous: snapshot, completed: false })
  const complete = useRef(onComplete)

  useLumenAiAnnouncement(announcement)

  useEffect(() => {
    complete.current = onComplete
  }, [onComplete])

  useEffect(() => {
    if (session.current.instant !== instant || session.current.mode !== mode) {
      // A stopped or background timer may have an old display clock. A new target starts now,
      // while the initial mount retains its rendered snapshot to catch expiry before effects run.
      const current = Date.now()
      session.current = { instant, mode, previous: getLumenTimerSnapshot(config, current, formatter), completed: false }
      setClock(current)
      setAnnouncement('')
    }

    let stopped = false
    let timeout: ReturnType<typeof setTimeout> | undefined
    let active = AppState.currentState === null || AppState.currentState === 'active'
    const clear = (): void => {
      if (timeout !== undefined) clearTimeout(timeout)
      timeout = undefined
    }
    const tick = (): void => {
      clear()
      if (stopped || !active) return

      const now = Date.now()
      const next = getLumenTimerSnapshot(config, now, formatter)
      const current = session.current
      const message = getLumenTimerAnnouncement(config, current.previous, next)
      const completed = !current.completed && isLumenTimerCompletion(current.previous, next)
      current.previous = next
      current.completed ||= completed
      setClock(now)
      if (message !== undefined && (!current.completed || completed)) setAnnouncement(message)
      if (completed) complete.current?.()
      if (!stopped && next.state === 'running' && instant !== undefined) {
        timeout = setTimeout(tick, getLumenTimerTickDelay(instant, Date.now()))
      }
    }
    const listener = AppState.addEventListener('change', state => {
      active = state === 'active'
      if (active) tick()
      else clear()
    })
    tick()
    return () => {
      stopped = true
      clear()
      listener.remove()
    }
  }, [config, formatter, instant, mode])

  return (
    <View>
      <LumenText
        {...props}
        numberOfLines={1}
        tone={snapshot.state === 'running' ? 'default' : 'muted'}
        accessibilityRole="timer"
        accessibilityLabel={label}
        accessibilityValue={{ text: snapshot.text }}
        accessibilityLiveRegion="none"
        style={[{ flexShrink: 0, fontVariant: ['tabular-nums'] }, style]}
      >
        {snapshot.text}
      </LumenText>
      <LumenAiLiveRegion message={announcement} />
    </View>
  )
}
