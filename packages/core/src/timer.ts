/** Display units a timer can show, largest first. */
export const lumenTimerUnits = ['days', 'hours', 'minutes', 'seconds'] as const

export type LumenTimerUnit = typeof lumenTimerUnits[number]
export type LumenTimerMode = 'countdown' | 'elapsed'
export type LumenTimerFormat = 'clock' | 'units'
export type LumenTimerAnnounce = 'complete' | 'minute' | 'off'
export type LumenTimerState = 'complete' | 'invalid' | 'running'
export type LumenTimerParts = Readonly<Record<LumenTimerUnit, number>>

/** Text shown, and announced, when the timer has no valid date to count from or to. */
export const lumenTimerPlaceholder = '--:--'

/** Event dispatched on the timer root once a countdown it is showing reaches zero. */
export const lumenTimerCompleteEvent = 'ui:timer-complete'

/** Default completion announcement for `announce="minute"` and `announce="complete"`. */
export const lumenTimerDefaultCompleteLabel = 'Timer complete'

const secondsPerUnit: Readonly<Record<LumenTimerUnit, number>> = {
  days: 86_400,
  hours: 3600,
  minutes: 60,
  seconds: 1
}

const intlUnit: Readonly<Record<LumenTimerUnit, string>> = {
  days: 'day',
  hours: 'hour',
  minutes: 'minute',
  seconds: 'second'
}

const isoDesignator: Readonly<Record<LumenTimerUnit, string>> = {
  days: 'D',
  hours: 'H',
  minutes: 'M',
  seconds: 'S'
}

/** ECMAScript `Date` range: ±100,000,000 days from the epoch. */
const maxEpochMs = 8.64e15
const maxInstantLength = 40
// Anchored, no nested or overlapping quantifiers: linear for any input length.
const isoInstantPattern = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2}))?$/u
const epochPattern = /^-?\d{1,16}$/u
const isFiniteEpoch = (value: number): boolean => Number.isFinite(value) && Math.abs(value) <= maxEpochMs

/**
 * Parses a timer instant into epoch milliseconds. Accepts a `Date`, finite epoch milliseconds (as a
 * number or an integer string), an ISO 8601 calendar date (`2026-12-01`, read as UTC), or an ISO
 * 8601 date-time with an explicit `Z` or `±hh:mm` offset. Offset-less date-times are rejected
 * because they resolve to different instants on a server and in each visitor's time zone.
 * Returns `undefined` for anything else; never throws.
 */
const parseInstantText = (value: string): number | undefined => {
  const text = value.trim()

  if (text === '' || text.length > maxInstantLength) return undefined

  if (epochPattern.test(text)) return Number(text)

  return isoInstantPattern.test(text) ? Date.parse(text) : undefined
}

export const parseLumenTimerInstant = (value: unknown): number | undefined => {
  let time: number | undefined

  if (value instanceof Date) time = value.getTime()
  else if (typeof value === 'number') time = value
  else if (typeof value === 'string') time = parseInstantText(value)

  return time !== undefined && isFiniteEpoch(time) ? time : undefined
}

export const resolveLumenTimerMode = (value: unknown): LumenTimerMode => (
  value === 'elapsed' ? 'elapsed' : 'countdown'
)

export const resolveLumenTimerFormat = (value: unknown): LumenTimerFormat => (
  value === 'units' ? 'units' : 'clock'
)

export const resolveLumenTimerAnnounce = (value: unknown): LumenTimerAnnounce => (
  value === 'minute' || value === 'complete' ? value : 'off'
)

const isTimerUnit = (value: unknown): value is LumenTimerUnit => (
  typeof value === 'string' && (lumenTimerUnits as readonly string[]).includes(value)
)

const splitList = (value: string): string[] => {
  const items: string[] = []
  let current = ''

  // Linear scan: commas and whitespace both separate attribute list items.
  for (const character of value.slice(0, 200)) {
    if (character === ',' || character.trim() === '') {
      if (current) items.push(current)

      current = ''
    } else {
      current += character
    }
  }

  if (current) items.push(current)

  return items
}

/**
 * Resolves the displayed units, largest first and without duplicates. Accepts an array or a comma or
 * space separated attribute string. Unknown names are ignored; an empty result falls back to
 * days, hours, minutes, and seconds for a countdown and hours, minutes, and seconds for elapsed time.
 */
export const resolveLumenTimerUnits = (mode: LumenTimerMode, value?: unknown): readonly LumenTimerUnit[] => {
  let candidates: readonly unknown[] = []

  if (Array.isArray(value)) candidates = value
  else if (typeof value === 'string') candidates = splitList(value)

  const requested = new Set(candidates.filter(isTimerUnit))
  const units = lumenTimerUnits.filter(unit => requested.has(unit))

  if (units.length > 0) return units

  return mode === 'countdown' ? lumenTimerUnits : ['hours', 'minutes', 'seconds']
}

/**
 * Whole seconds to display. A countdown rounds up so it shows `1` until the instant it completes;
 * elapsed time rounds down. Both clamp at zero. The math uses absolute epoch milliseconds, so time
 * zones and daylight-saving transitions cannot change the result.
 */
export const getLumenTimerSeconds = (mode: LumenTimerMode, instant: number, now: number): number => {
  if (!Number.isFinite(instant) || !Number.isFinite(now)) return 0

  const difference = mode === 'countdown' ? instant - now : now - instant

  if (difference <= 0) return 0

  return mode === 'countdown' ? Math.ceil(difference / 1000) : Math.floor(difference / 1000)
}

/**
 * Milliseconds until the displayed second next changes. Countdown and elapsed values both change when
 * `now - instant` crosses a whole second, so ticks stay aligned to that boundary without drift.
 */
export const getLumenTimerTickDelay = (instant: number, now: number): number => {
  if (!Number.isFinite(instant) || !Number.isFinite(now)) return 1000

  const remainder = ((now - instant) % 1000 + 1000) % 1000

  return 1000 - remainder
}

/**
 * Splits whole seconds into the requested units. The largest unit absorbs any larger amount (36 hours
 * stay 36 hours when days are not shown); the smallest unit truncates the rest.
 */
export const splitLumenTimerDuration = (
  totalSeconds: number,
  units: readonly LumenTimerUnit[] = lumenTimerUnits
): LumenTimerParts => {
  const parts: Record<LumenTimerUnit, number> = { days: 0, hours: 0, minutes: 0, seconds: 0 }
  let remaining = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0

  for (const unit of lumenTimerUnits) {
    if (!units.includes(unit)) continue

    const amount = Math.floor(remaining / secondsPerUnit[unit])

    parts[unit] = amount

    remaining -= amount * secondsPerUnit[unit]
  }

  return parts
}

/** Machine-readable ISO 8601 duration for `<time datetime>`, such as `PT1H2M3S` or `P2DT4H`. */
export const formatLumenTimerIsoDuration = (parts: LumenTimerParts): string => {
  const date = parts.days > 0 ? `${parts.days}D` : ''

  const time = (['hours', 'minutes', 'seconds'] as const)
    .filter(unit => parts[unit] > 0)
    .map(unit => `${parts[unit]}${isoDesignator[unit]}`)
    .join('')

  if (!date && !time) return 'PT0S'

  return `P${date}${time ? `T${time}` : ''}`
}

const safeLocale = (locale?: string): string | undefined => {
  if (!locale) return undefined

  try {
    return Intl.NumberFormat.supportedLocalesOf(locale).length > 0 ? locale : undefined
  } catch {
    return undefined
  }
}

const joinList = (locale: string | undefined, style: 'long' | 'narrow', items: readonly string[]): string => {
  if (typeof Intl.ListFormat === 'undefined') return items.join(style === 'narrow' ? ' ' : ', ')

  return new Intl.ListFormat(locale, { style, type: 'unit' }).format(items)
}

export interface LumenTimerFormatter {
  /** `01:02:03`, with localized digits. A zero leading `days` field is omitted. */
  clock: (parts: LumenTimerParts, units: readonly LumenTimerUnit[]) => string
  /** Spoken form for live-region announcements, such as `1 hour, 2 minutes`. */
  spoken: (parts: LumenTimerParts, units: readonly LumenTimerUnit[]) => string
  /** `1h 2m 3s`, localized with `Intl`. Zero leading units are omitted. */
  units: (parts: LumenTimerParts, units: readonly LumenTimerUnit[]) => string
}

/** Drops zero units from the front, keeping at least the smallest unit. */
const trimLeading = (parts: LumenTimerParts, units: readonly LumenTimerUnit[]): readonly LumenTimerUnit[] => {
  const first = units.findIndex(unit => parts[unit] > 0)

  return first === -1 ? units.slice(-1) : units.slice(first)
}

/**
 * Creates locale-aware formatters once per locale. Unsupported or malformed locales fall back to the
 * runtime default instead of throwing.
 */
export const createLumenTimerFormatter = (locale?: string): LumenTimerFormatter => {
  const resolved = safeLocale(locale)
  const digits = new Intl.NumberFormat(resolved, { minimumIntegerDigits: 2, useGrouping: false })

  const unitFormatter = (unit: LumenTimerUnit, display: 'long' | 'narrow'): Intl.NumberFormat => (
    new Intl.NumberFormat(resolved, { style: 'unit', unit: intlUnit[unit], unitDisplay: display })
  )

  const unitFormatters = (display: 'long' | 'narrow'): Readonly<Record<LumenTimerUnit, Intl.NumberFormat>> => ({
    days: unitFormatter('days', display),
    hours: unitFormatter('hours', display),
    minutes: unitFormatter('minutes', display),
    seconds: unitFormatter('seconds', display)
  })

  const narrow = unitFormatters('narrow')
  const long = unitFormatters('long')

  return {
    clock: (parts, units) => {
      const shown = units.length > 1 && units[0] === 'days' && parts.days === 0 ? units.slice(1) : units

      return shown.map(unit => digits.format(parts[unit])).join(':')
    },
    spoken: (parts, units) => joinList(
      resolved,
      'long',
      trimLeading(parts, units).map(unit => long[unit].format(parts[unit]))
    ),
    units: (parts, units) => joinList(
      resolved,
      'narrow',
      trimLeading(parts, units).map(unit => narrow[unit].format(parts[unit]))
    )
  }
}

export interface LumenTimerOptions {
  /** Live-region policy. Defaults to `off`. */
  announce?: LumenTimerAnnounce | undefined
  /** Completion announcement. Defaults to `Timer complete`. */
  completeLabel?: string | undefined
  /** Display format. Defaults to `clock`. */
  format?: LumenTimerFormat | undefined
  /** Elapsed-mode start instant. */
  from?: unknown
  locale?: string | undefined
  /** Defaults to `countdown`. */
  mode?: LumenTimerMode | undefined
  /** Countdown target instant. */
  to?: unknown
  units?: unknown
}

export interface LumenTimerConfig {
  announce: LumenTimerAnnounce
  completeLabel: string
  format: LumenTimerFormat
  /** Parsed epoch milliseconds, or `undefined` when the input was invalid. */
  instant: number | undefined
  locale: string | undefined
  mode: LumenTimerMode
  units: readonly LumenTimerUnit[]
}

/** Normalizes untrusted adapter input into a complete timer configuration. */
export const resolveLumenTimerConfig = (options: LumenTimerOptions): LumenTimerConfig => {
  const mode = resolveLumenTimerMode(options.mode)
  const completeLabel = typeof options.completeLabel === 'string' ? options.completeLabel.trim() : ''

  return {
    announce: resolveLumenTimerAnnounce(options.announce),
    completeLabel: completeLabel || lumenTimerDefaultCompleteLabel,
    format: resolveLumenTimerFormat(options.format),
    instant: parseLumenTimerInstant(mode === 'countdown' ? options.to : options.from),
    locale: safeLocale(options.locale),
    mode,
    units: resolveLumenTimerUnits(mode, options.units)
  }
}

export interface LumenTimerSnapshot {
  /** ISO 8601 duration for `<time datetime>`; `undefined` when invalid. */
  dateTime: string | undefined
  /** Countdown minutes rounded up, elapsed minutes rounded down; drives minute announcements. */
  minute: number
  /** Whole seconds shown. */
  seconds: number
  /** Minute-precision spoken text for the live region. */
  spokenMinute: string
  state: LumenTimerState
  /** Visible text. */
  text: string
}

/** Computes everything an adapter renders for one moment. Pure and deterministic for a given `now`. */
export const getLumenTimerSnapshot = (
  config: LumenTimerConfig,
  now: number,
  formatter: LumenTimerFormatter = createLumenTimerFormatter(config.locale)
): LumenTimerSnapshot => {
  if (config.instant === undefined || !Number.isFinite(now)) {
    return {
      dateTime: undefined,
      minute: 0,
      seconds: 0,
      spokenMinute: lumenTimerPlaceholder,
      state: 'invalid',
      text: lumenTimerPlaceholder
    }
  }

  const seconds = getLumenTimerSeconds(config.mode, config.instant, now)
  const parts = splitLumenTimerDuration(seconds, config.units)
  const minute = config.mode === 'countdown' ? Math.ceil(seconds / 60) : Math.floor(seconds / 60)
  const minuteUnits = config.units.filter(unit => unit !== 'seconds')
  const spokenUnits = minuteUnits.length > 0 ? minuteUnits : config.units
  const spokenSeconds = minuteUnits.length > 0 ? minute * 60 : seconds

  return {
    dateTime: formatLumenTimerIsoDuration(parts),
    minute,
    seconds,
    spokenMinute: formatter.spoken(splitLumenTimerDuration(spokenSeconds, spokenUnits), spokenUnits),
    state: config.mode === 'countdown' && seconds === 0 ? 'complete' : 'running',
    text: config.format === 'units' ? formatter.units(parts, config.units) : formatter.clock(parts, config.units)
  }
}

/** Whether a countdown moved from running to complete between two snapshots. */
export const isLumenTimerCompletion = (
  previous: LumenTimerSnapshot | undefined,
  next: LumenTimerSnapshot
): boolean => previous?.state === 'running' && next.state === 'complete'

/**
 * Live-region text for a tick, or `undefined` to stay silent. Nothing is announced on the first
 * render. `minute` speaks when the displayed minute changes, so at most once per minute, plus the
 * completion label; `complete` speaks only the completion label.
 */
export const getLumenTimerAnnouncement = (
  config: Pick<LumenTimerConfig, 'announce' | 'completeLabel'>,
  previous: LumenTimerSnapshot | undefined,
  next: LumenTimerSnapshot
): string | undefined => {
  if (config.announce === 'off' || previous === undefined) return undefined

  if (isLumenTimerCompletion(previous, next)) return config.completeLabel

  if (
    config.announce === 'minute' &&
    next.state === 'running' &&
    previous.state === 'running' &&
    next.minute !== previous.minute
  ) return next.spokenMinute

  return undefined
}

export interface LumenTimerTicker {
  /** Runs one tick now and keeps ticking while the document is visible. */
  start: () => void
  /** Clears the pending tick and the visibility listener. Safe to call repeatedly. */
  stop: () => void
}

/**
 * Schedules ticks without accumulating drift. `tick` renders from the current clock and returns the
 * delay until the next change, or `undefined` to stop. While the document is hidden no timer is
 * pending; when it becomes visible again the ticker resyncs immediately.
 */
export const createLumenTimerTicker = (
  tick: () => number | undefined,
  ownerDocument: Document | undefined = typeof document === 'undefined' ? undefined : document
): LumenTimerTicker => {
  let timeout: ReturnType<typeof setTimeout> | undefined
  let running = false
  // `tick` may call `stop` itself, so read the flag through a function after it runs.
  const isRunning = (): boolean => running

  const clear = (): void => {
    if (timeout !== undefined) clearTimeout(timeout)

    timeout = undefined
  }

  const run = (): void => {
    clear()

    if (!running) return

    const delay = tick()

    if (delay === undefined || !isRunning() || ownerDocument?.hidden === true) return

    timeout = setTimeout(run, Math.max(1, Math.min(1000, delay)))
  }

  const onVisibilityChange = (): void => {
    if (ownerDocument?.hidden) clear()
    else run()
  }

  return {
    start: () => {
      if (!running) {
        running = true

        ownerDocument?.addEventListener('visibilitychange', onVisibilityChange)
      }

      run()
    },
    stop: () => {
      running = false

      clear()

      ownerDocument?.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }
}

export interface LumenTimerController {
  readonly snapshot: LumenTimerSnapshot
  /** Stops ticking and removes listeners. */
  destroy: () => void
  /** Applies new options and re-renders immediately. */
  update: (options: LumenTimerOptions) => void
}

/**
 * Drives rendered Timer markup: the `[data-slot="timer-value"]` `<time>` element and the optional
 * `[data-slot="timer-announcer"]` polite live region. Dispatches `ui:timer-complete` on the root
 * once when a running countdown reaches zero; a countdown that is already complete when the
 * controller starts does not dispatch it.
 */
export const createLumenTimerController = (
  root: HTMLElement,
  options: LumenTimerOptions
): LumenTimerController => {
  const owned = (selector: string): HTMLElement | undefined => (
    Array.from(root.querySelectorAll<HTMLElement>(selector))
      .find(element => element.closest('[data-ui-timer]') === root)
  )

  const value = owned('[data-slot="timer-value"]')
  const announcer = owned('[data-slot="timer-announcer"]')
  let config = resolveLumenTimerConfig(options)
  let formatter = createLumenTimerFormatter(config.locale)
  let previous: LumenTimerSnapshot | undefined
  let destroyed = false

  const render = (): LumenTimerSnapshot => {
    const next = getLumenTimerSnapshot(config, Date.now(), formatter)

    if (value) {
      if (value.textContent !== next.text) value.textContent = next.text

      if (next.dateTime === undefined) value.removeAttribute('datetime')
      else value.setAttribute('datetime', next.dateTime)
    }

    root.dataset.state = next.state

    const announcement = getLumenTimerAnnouncement(config, previous, next)

    if (announcement !== undefined && announcer) announcer.textContent = announcement

    const completed = isLumenTimerCompletion(previous, next)

    previous = next

    if (completed) {
      root.dispatchEvent(new CustomEvent(lumenTimerCompleteEvent, { bubbles: true, detail: { mode: config.mode } }))
    }

    return next
  }

  const ticker = createLumenTimerTicker(() => {
    if (destroyed) return undefined

    const next = render()

    if (next.state !== 'running' || config.instant === undefined) return undefined

    return getLumenTimerTickDelay(config.instant, Date.now())
  }, root.ownerDocument)

  ticker.start()

  return {
    destroy: () => {
      destroyed = true

      ticker.stop()
    },
    get snapshot() {
      return previous ?? getLumenTimerSnapshot(config, Date.now(), formatter)
    },
    update: nextOptions => {
      if (destroyed) return

      const nextConfig = resolveLumenTimerConfig(nextOptions)

      if (nextConfig.locale !== config.locale) formatter = createLumenTimerFormatter(nextConfig.locale)

      // A new target is a new timer: completion and announcements restart from its first render.
      if (nextConfig.instant !== config.instant || nextConfig.mode !== config.mode) previous = undefined

      config = nextConfig

      ticker.stop()

      ticker.start()
    }
  }
}
