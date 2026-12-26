'use client'

import {
  createLumenSeatMapView,
  findClosestLumenSeat,
  formatLumenMessageTemplate,
  type LumenSeatDirection,
  type LumenSeatMapInput,
  type LumenSeatMapLabels,
  type LumenSeatMapLayout,
  type LumenSeatMapView,
  type LumenSeatMapViewKeyItem,
  type LumenSeatMapViewSeat,
  type LumenSeatTier,
  type LumenSeatToggle,
  type LumenSeatToggleResult,
  moveLumenSeat,
  resolveLumenSeatMapLabels,
  toggleLumenSeat
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

export interface SeatMapChangeDetails {
  /** What the press did. `full` means the maximum is reached, so the selection stayed the same. */
  result: LumenSeatToggleResult
}

export interface SeatMapProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'defaultValue'>,
    LumenSeatMapInput {
  /** Ids of the seats that start selected when `value` is not set. A form reset returns to them. */
  defaultValue?: readonly string[] | undefined
  disabled?: boolean | undefined
  /** Id of the form that owns the seats, when the map is outside it. */
  form?: string | undefined
  /** Names the map and its scrolling plan. */
  label: string
  labels?: Partial<LumenSeatMapLabels> | undefined
  layout?: LumenSeatMapLayout | undefined
  /** The most seats a visitor can choose. With `1`, a new seat replaces the old one. */
  max?: number | undefined
  /** Form field name. Each selected seat submits its id under it. */
  name?: string | undefined
  /** Receives the selected ids in map order after every press, refused ones included. */
  onValueChange?: ((selected: string[], details: SeatMapChangeDetails) => void) | undefined
  /** Shows the map without inputs. A map from `capacity` is always read-only. */
  readOnly?: boolean | undefined
  /** Asks for at least one seat before the form submits. */
  required?: boolean | undefined
  showKey?: boolean | undefined
  /** Without it the selection is still announced. */
  showSummary?: boolean | undefined
  size?: 'lg' | 'md' | 'sm' | undefined
  /** Defaults to the stage label in `arc` and to nothing in the other layouts. */
  stage?: string | false | undefined
  tiers?: readonly LumenSeatTier[] | undefined
  /** Ids of the selected seats. Setting it makes the component controlled. */
  value?: readonly string[] | undefined
}

type SeatMapStyle = CSSProperties & {
  '--ui-seat-map-height'?: string
  '--ui-seat-map-width'?: string
  '--ui-seat-radius'?: string
  '--ui-seat-x'?: string
  '--ui-seat-y'?: string
}

const arrows = new Map<string, LumenSeatDirection>([
  ['ArrowDown', 'down'],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'up']
])

const subscribeNothing = (): (() => void) => () => undefined

const at = ({ x, y }: { x: string; y: string }): SeatMapStyle => ({ '--ui-seat-x': x, '--ui-seat-y': y })

const placeProps = ({
  accessible,
  id,
  status,
  tone,
  x,
  y
}: Omit<LumenSeatMapViewSeat, 'checked' | 'disabled' | 'name'>) => ({
  className: 'ui-seat-map__seat',
  'data-accessible': accessible ? '' : undefined,
  'data-seat': id,
  'data-status': status,
  'data-tier-tone': tone,
  style: at({ x, y })
})

const listInputs = (root: HTMLElement | null): HTMLInputElement[] =>
  Array.from(root?.querySelectorAll<HTMLInputElement>('.ui-seat-map__input') ?? [])

const findInput = (root: HTMLElement | null, id: string | undefined): HTMLInputElement | undefined =>
  listInputs(root).find(input => input.value === id)

/**
 * Opens a plan that is wider than its viewport at its first chosen seat, or else at its center. Returns
 * whether that is settled; a hidden plan, or one that fits, may still need it later.
 */
const openPlan = (viewport: HTMLElement): boolean => {
  // Someone who scrolled before hydration keeps their place.
  if (viewport.scrollLeft !== 0) return true

  if (viewport.clientWidth === 0 || viewport.scrollWidth <= viewport.clientWidth) return false

  const chosen = viewport.querySelector('.ui-seat-map__input:checked')?.parentElement
  const target = (chosen ?? viewport.querySelector('.ui-seat-map__plan'))?.getBoundingClientRect()
  const frame = viewport.getBoundingClientRect()

  // A distance on the screen works in both writing directions, and the browser keeps it inside the range.
  if (target) viewport.scrollLeft += target.left + target.width / 2 - frame.left - frame.width / 2

  return true
}

const useOpenPlan = (viewportRef: RefObject<HTMLElement | null>): void => {
  useLayoutEffect(() => {
    const viewport = viewportRef.current

    if (!viewport || openPlan(viewport) || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      if (openPlan(viewport)) observer.disconnect()
    })

    observer.observe(viewport)

    for (const plan of viewport.children) observer.observe(plan)

    return () => {
      observer.disconnect()
    }
  }, [viewportRef])
}

interface SeatProps extends LumenSeatMapViewSeat {
  field: string | undefined
  form: string | undefined
  onBlur: (event: FocusEvent<HTMLInputElement>) => void
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  onFocus: (event: FocusEvent<HTMLInputElement>) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  tabIndex: number | undefined
}

/** Compared by its own props, so choosing one seat renders only the seats that changed. */
const Seat = memo(
  ({ checked, disabled, field, form, name, onBlur, onChange, onFocus, onKeyDown, tabIndex, ...place }: SeatProps) => (
    <label {...placeProps(place)}>
      <input
        aria-label={name}
        checked={checked}
        className="ui-seat-map__input"
        disabled={disabled}
        form={form}
        name={field}
        onBlur={onBlur}
        onChange={onChange}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        tabIndex={tabIndex}
        type="checkbox"
        value={place.id}
      />
      <span aria-hidden="true" className="ui-seat-map__dot" />
    </label>
  )
)

const renderPlace = (seat: LumenSeatMapViewSeat): ReactNode => (
  <span key={seat.id} {...placeProps(seat)}>
    <span aria-hidden="true" className="ui-seat-map__dot" />
  </span>
)

interface SeatMapPlanProps {
  label: string
  renderSeat: (seat: LumenSeatMapViewSeat) => ReactNode
  view: LumenSeatMapView
}

const SeatMapPlan = ({ label, renderSeat, view }: SeatMapPlanProps) => {
  const viewportRef = useRef<HTMLDivElement>(null)

  const planStyle: SeatMapStyle = { '--ui-seat-map-width': view.width, '--ui-seat-map-height': view.height }

  const planProps = { className: 'ui-seat-map__plan', 'data-slot': 'seat-map-plan', style: planStyle }

  useOpenPlan(viewportRef)

  const content = (
    <>
      {view.stage && (
        <span aria-hidden="true" className="ui-seat-map__stage">
          {view.stage}
        </span>
      )}
      {view.columnLabels.map(mark => (
        <span
          aria-hidden="true"
          className="ui-seat-map__column-label"
          key={`column-${mark.x}-${mark.y}`}
          style={at(mark)}
        >
          {mark.text}
        </span>
      ))}
      {view.tables.map(table => {
        const tableStyle: SeatMapStyle = { ...at(table), '--ui-seat-radius': table.radius }

        return (
          <span
            aria-hidden="true"
            className="ui-seat-map__table"
            key={`table-${table.x}-${table.y}`}
            style={tableStyle}
          >
            {table.text}
          </span>
        )
      })}
      {view.groups.map(group => (
        // biome-ignore lint/a11y/useSemanticElements: a row of seats inside the map's fieldset, not a fieldset of its own.
        <div aria-label={group.name} className="ui-seat-map__row" key={group.key} role="group">
          {group.label && (
            <span aria-hidden="true" className="ui-seat-map__row-label" style={at(group.label)}>
              {group.label.text}
            </span>
          )}
          {group.notes.map(note => (
            <span aria-hidden="true" className="ui-seat-map__note" key={`note-${note.x}-${note.y}`} style={at(note)}>
              {note.text}
            </span>
          ))}
          {group.seats.map(renderSeat)}
        </div>
      ))}
    </>
  )

  return (
    // biome-ignore lint/a11y/useSemanticElements: the viewport keeps the div element shared with the Astro and Elements markup.
    <div
      ref={viewportRef}
      aria-label={label}
      className="ui-seat-map__viewport"
      data-slot="seat-map-viewport"
      role="region"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide plan scrolls, so a keyboard has to reach it (WCAG 2.1.1).
      tabIndex={0}
    >
      {view.readOnly ? (
        <div {...planProps} aria-label={view.planName} role="img">
          {content}
        </div>
      ) : (
        <div {...planProps}>{content}</div>
      )}
    </div>
  )
}

const SeatMapKey = ({ items }: { items: readonly LumenSeatMapViewKeyItem[] }) =>
  items.length > 0 && (
    <div aria-hidden="true" className="ui-seat-map__key" data-slot="seat-map-key">
      {items.map(({ accessible, status, text, tone }) => (
        <span className="ui-seat-map__key-item" key={`${status}-${tone ?? 'brand'}-${accessible}-${text}`}>
          <span
            className="ui-seat-map__seat"
            data-accessible={accessible ? '' : undefined}
            data-status={status}
            data-tier-tone={tone}
          >
            <span className="ui-seat-map__dot" />
          </span>
          {text}
        </span>
      ))}
    </div>
  )

const SeatMapSummary = ({ hidden, text }: { hidden: boolean; text: string }) => (
  <output className={composeClassName('ui-seat-map__summary', hidden && 'ui-sr-only')} data-slot="seat-map-summary">
    {text}
  </output>
)

/** Follows an accepted reset of the form that owns the fieldset, after the browser restored its controls. */
const useFormReset = (rootRef: RefObject<HTMLFieldSetElement | null>, onReset: () => void): void => {
  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const eventRoot = root.getRootNode()
    const pendingResets = new Set<Event>()
    let resetTimer: ReturnType<typeof globalThis.setTimeout> | undefined

    const handleReset = (event: Event): void => {
      if (!root.form || event.target !== root.form) return

      pendingResets.add(event)

      if (resetTimer !== undefined) return

      resetTimer = globalThis.setTimeout(() => {
        resetTimer = undefined

        const accepted = [...pendingResets].some(reset => !reset.defaultPrevented && reset.target === root.form)

        pendingResets.clear()

        if (accepted && root.isConnected) onReset()
      })
    }

    eventRoot.addEventListener('reset', handleReset, true)

    return () => {
      globalThis.clearTimeout(resetTimer)

      pendingResets.clear()

      eventRoot.removeEventListener('reset', handleReset, true)
    }
  }, [onReset, rootRef])
}

interface SeatMapFieldProps extends HTMLAttributes<HTMLElement> {
  disabled: boolean
  form: string | undefined
  label: string
  labels: Partial<LumenSeatMapLabels> | undefined
  name: string | undefined
  onChoose: (selected: string[], result: LumenSeatToggleResult) => void
  /** Returns to the selection a form reset asks for, and gives its ids. */
  onRestore: () => readonly string[]
  required: boolean
  showSummary: boolean
  view: LumenSeatMapView
}

/** What the handlers of the seats need from the latest render. */
interface SeatActions {
  adopt: (early: ReadonlyMap<string, boolean>) => void
  choose: (input: HTMLInputElement) => void
  move: (event: KeyboardEvent<HTMLInputElement>) => void
  restore: () => void
}

const SeatMapField = ({
  children,
  disabled,
  form,
  label,
  labels: labelOverrides,
  name,
  onChoose,
  onRestore,
  required,
  showSummary,
  view,
  ...props
}: SeatMapFieldProps) => {
  const labels = resolveLumenSeatMapLabels(labelOverrides)
  const [activeSeat, setActiveSeat] = useState<string>()
  // The summary may only say how many seats were chosen. Keep the actual seats and limit instead.
  const [refusal, setRefusal] = useState<{ max: number; repeated: boolean; selection: readonly string[] }>()
  // False for the server render and hydration: without script every seat stays a tab stop.
  const enhanced = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const rootRef = useRef<HTMLFieldSetElement>(null)
  const focusedSeatRef = useRef<string | undefined>(undefined)
  // Where a vertical move began, so it comes back to that column after a row without a seat there.
  const columnRef = useRef<number | undefined>(undefined)

  const free = useMemo(
    () => view.groups.flatMap(({ seats }) => seats.filter(seat => !seat.disabled).map(seat => seat.id)),
    [view]
  )

  const freeSeats = useMemo(() => new Set(free), [free])
  const tabStop = activeSeat !== undefined && freeSeats.has(activeSeat) ? activeSeat : (view.selected[0] ?? free[0])

  const toggle = (selection: readonly string[], id: string): LumenSeatToggle =>
    toggleLumenSeat(selection, id, { max: view.max, sections: view.sections })

  const report = ({ result, selection }: LumenSeatToggle): void => {
    const { max } = view

    setRefusal(previous =>
      result === 'full' && max !== undefined ? { max, repeated: previous?.repeated === false, selection } : undefined
    )

    onChoose([...selection], result)
  }

  const choose = (input: HTMLInputElement): void => {
    if (input.checked !== view.selected.includes(input.value)) report(toggle(view.selected, input.value))
  }

  /** Takes over what a visitor changed in the server's markup, by the same rules as a press. */
  const adopt = (early: ReadonlyMap<string, boolean>): void => {
    const selected = new Set(view.selected)
    const changes = [...early].filter(([id, checked]) => checked !== selected.has(id))
    let isRefused = false
    let next: LumenSeatToggle = { result: 'unavailable', selection: view.selected }

    if (changes.length === 0) return

    // Seats that were unchecked make room for the new ones.
    for (const [id] of changes.sort(([, first], [, second]) => Number(first) - Number(second))) {
      next = toggle(next.selection, id)

      isRefused ||= next.result === 'full'
    }

    report(isRefused ? { ...next, result: 'full' } : next)
  }

  const move = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

    const id = event.currentTarget.value
    const direction = arrows.get(event.key)
    let column: number | undefined
    let next: string | undefined

    if (direction) {
      if (direction === 'up' || direction === 'down') {
        column = columnRef.current ?? view.geometry.seats.find(seat => seat.id === id)?.x
      }

      next = moveLumenSeat(view.geometry, id, direction, candidate => freeSeats.has(candidate), column)
    } else if (event.key === 'Home' || event.key === 'End') {
      const row = view.groups.find(({ seats }) => seats.some(seat => seat.id === id))
      const seats = row?.seats.filter(seat => !seat.disabled) ?? []

      next = (event.key === 'Home' ? seats[0] : seats.at(-1))?.id
    } else {
      return
    }

    // Also at an edge, where the page would start to scroll under the focused seat.
    event.preventDefault()

    const input = next === undefined ? undefined : findInput(rootRef.current, next)

    if (!input) return

    input.focus()

    // Focus alone leaves a seat cut off when part of it is already in view.
    if (typeof input.scrollIntoView === 'function') input.scrollIntoView({ block: 'nearest', inline: 'nearest' })

    // Receiving focus forgets the column, so this comes after it.
    columnRef.current = column
  }

  const restore = (): void => {
    const next = new Set(onRestore())

    // The browser went back to the checks of the first render, which React doesn't know about.
    for (const input of listInputs(rootRef.current)) input.checked = !input.disabled && next.has(input.value)

    setRefusal(undefined)
  }

  // The handlers of a seat never change, so choosing one seat doesn't render the others.
  const latestRef = useRef<SeatActions>(null)

  useLayoutEffect(() => {
    latestRef.current = { adopt, choose, move, restore }
  })

  const handleBlur = useCallback((event: FocusEvent<HTMLInputElement>) => {
    const { ownerDocument } = event.currentTarget

    // Leaving the window also blurs the seat, and then the seat still has the document's focus.
    if (ownerDocument.activeElement !== event.currentTarget) focusedSeatRef.current = undefined
  }, [])

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    // Safari doesn't focus a pressed checkbox.
    setActiveSeat(event.currentTarget.value)

    latestRef.current?.choose(event.currentTarget)
  }, [])

  const handleFocus = useCallback((event: FocusEvent<HTMLInputElement>) => {
    focusedSeatRef.current = event.currentTarget.value

    columnRef.current = undefined

    setActiveSeat(event.currentTarget.value)
  }, [])

  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLInputElement>) => {
    latestRef.current?.move(event)
  }, [])

  const handleReset = useCallback(() => {
    latestRef.current?.restore()
  }, [])

  useFormReset(rootRef, handleReset)

  // The visitor can check seats before hydration, which keeps their checks. Read them now, because the
  // next render writes the state back to every checkbox.
  useLayoutEffect(() => {
    const early = new Map<string, boolean>(
      listInputs(rootRef.current)
        .filter(input => input.checked !== input.defaultChecked)
        .map(input => [input.value, input.checked])
    )

    let isMounted = true

    queueMicrotask(() => {
      if (isMounted) latestRef.current?.adopt(early)
    })

    return () => {
      isMounted = false
    }
  }, [])

  // A seat that becomes taken can't keep focus. Its closest free seat gets it, or else the plan.
  useLayoutEffect(() => {
    const root = rootRef.current
    const lost = focusedSeatRef.current

    if (!root || lost === undefined || (!disabled && freeSeats.has(lost))) return

    focusedSeatRef.current = undefined

    const next = disabled ? undefined : (findClosestLumenSeat(view.geometry, lost, id => freeSeats.has(id)) ?? tabStop)
    const target = findInput(root, next) ?? root.querySelector<HTMLElement>('.ui-seat-map__viewport')

    target?.focus({ preventScroll: true })
  }, [disabled, freeSeats, tabStop, view])

  // Native checkboxes can't require one of a group, so the first free seat carries the message.
  useEffect(() => {
    const input = required && view.selected.length === 0 ? findInput(rootRef.current, free[0]) : undefined

    input?.setCustomValidity(labels.required)

    return () => {
      input?.setCustomValidity('')
    }
  }, [free, labels.required, required, view])

  const seatTabIndex = (id: string): number | undefined => {
    if (!enhanced) return undefined

    return id === tabStop ? 0 : -1
  }

  let summary = view.summary

  if (
    refusal &&
    (refusal.max !== view.max ||
      refusal.selection.length !== view.selected.length ||
      refusal.selection.some((id, index) => id !== view.selected[index]))
  ) {
    setRefusal(undefined)
  } else if (refusal) {
    // A live region stays silent when its text doesn't change, so a second refusal differs by a space.
    summary = formatLumenMessageTemplate(labels.full, { max: refusal.max }) + (refusal.repeated ? '\u00A0' : '')
  }

  return (
    <fieldset
      {...props}
      ref={rootRef}
      data-full-label={labels.full}
      data-max={view.max}
      data-none-label={labels.none}
      data-required={required ? '' : undefined}
      data-required-label={labels.required}
      data-selected-label={labels.selected}
      data-ui-owner="react"
      data-ui-seat-map=""
      disabled={disabled}
      form={form}
    >
      <legend className="ui-seat-map__legend">{label}</legend>
      <SeatMapPlan
        label={label}
        renderSeat={seat => (
          <Seat
            key={seat.id}
            {...seat}
            field={name}
            form={form}
            onBlur={handleBlur}
            onChange={handleChange}
            onFocus={handleFocus}
            onKeyDown={handleKeyDown}
            tabIndex={seatTabIndex(seat.id)}
          />
        )}
        view={view}
      />
      {children}
      <SeatMapSummary hidden={!showSummary} text={summary} />
    </fieldset>
  )
}

/**
 * A plan of seats to choose from: rows, an arc around a stage, a cabin or round tables. Each seat is a
 * native checkbox, so the map submits with its form. With `readOnly` or `capacity` it is a picture of
 * how full a place is.
 */
export const SeatMap = ({
  capacity,
  className,
  defaultValue,
  disabled = false,
  form,
  label,
  labels,
  layout,
  max,
  name,
  onValueChange,
  plan,
  readOnly,
  required = false,
  rows,
  sections,
  showKey = true,
  showSummary = true,
  size = 'md',
  stage,
  tiers,
  value,
  ...props
}: SeatMapProps) => {
  const [uncontrolledValue, setUncontrolledValue] = useState<readonly string[]>(() => defaultValue ?? [])
  const selected = value ?? uncontrolledValue

  const view = useMemo(
    () =>
      createLumenSeatMapView({
        capacity,
        label,
        labels,
        layout,
        max,
        plan,
        readOnly,
        rows,
        sections,
        selected,
        stage,
        tiers
      }),
    [capacity, label, labels, layout, max, plan, readOnly, rows, sections, selected, stage, tiers]
  )

  // Don't bring a lost seat back when it becomes free again. Wait for an interactive plan so
  // defaults can still arrive before the rows, and leave controlled values to the application.
  const lostSeats = view.selected.length < uncontrolledValue.length

  if (value === undefined && !view.readOnly && view.groups.length > 0 && lostSeats) {
    setUncontrolledValue(view.selected)
  }

  const rootProps = {
    ...props,
    className: composeClassName('ui-seat-map', className),
    'data-layout': view.layout,
    'data-size': size,
    'data-slot': 'seat-map'
  }

  const key = showKey && <SeatMapKey items={view.key} />

  if (view.readOnly) {
    return (
      <figure {...rootProps} data-readonly="">
        <figcaption className="ui-seat-map__legend">{label}</figcaption>
        <SeatMapPlan label={label} renderSeat={renderPlace} view={view} />
        {key}
        <SeatMapSummary hidden={!showSummary} text={view.summary} />
      </figure>
    )
  }

  const choose = (next: string[], result: LumenSeatToggleResult): void => {
    if (value === undefined) setUncontrolledValue(next)

    onValueChange?.(next, { result })
  }

  const restore = (): readonly string[] => {
    if (value !== undefined) return value

    const next = defaultValue ?? []

    setUncontrolledValue(next)

    return next
  }

  return (
    <SeatMapField
      {...rootProps}
      disabled={disabled}
      form={form}
      label={label}
      labels={labels}
      name={name}
      onChoose={choose}
      onRestore={restore}
      required={required}
      showSummary={showSummary}
      view={view}
    >
      {key}
    </SeatMapField>
  )
}
