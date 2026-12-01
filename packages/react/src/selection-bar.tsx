'use client'

import {
  createLumenThrottledAnnouncer,
  formatLumenSelectionCount,
  type LumenSelectionBarPlacement,
  type LumenSelectionCountLabel,
  type LumenThrottledAnnouncer,
  lumenSelectionBarAnnounceDelay,
  lumenSelectionBarDefaults,
  normalizeLumenSelectionCount,
  resolveLumenSelectionAnnouncement
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef
} from 'react'

import { Button } from './editorial-controls.js'

export interface SelectionBarProps extends Omit<ComponentPropsWithRef<'div'>, 'aria-label' | 'role'> {
  /** Milliseconds between count announcements; the latest count is announced last. */
  announceDelay?: number
  /** Accessible name and text of the clear button. */
  clearLabel?: string
  /** Announced when the count returns to 0. */
  clearedLabel?: string
  /** Escape inside the bar calls `onClear`. */
  clearOnEscape?: boolean
  /** Selected item count. The bar is hidden, and removed from the accessibility tree, at 0. */
  count?: number
  /** Count text. Pass an object keyed by plural category, such as `{ one, other }`, to pluralize. */
  label?: LumenSelectionCountLabel
  /** Locale used for plural rules and number formatting. Defaults to the document language. */
  locale?: string
  /** Clears the selection. Renders the clear button when set. */
  onClear?: () => void
  /** `container` sticks to the bottom of the scroll container; `viewport` pins to the screen. */
  placement?: LumenSelectionBarPlacement
  /** Accessible name of the action group. */
  regionLabel?: string
}

/** Announces count changes through a throttled polite live region; the first render stays silent. */
const useSelectionAnnouncements = (
  statusRef: RefObject<HTMLSpanElement | null>,
  delay: number,
  value: number,
  text: string,
  clearedLabel: string
): void => {
  const announcerRef = useRef<LumenThrottledAnnouncer | null>(null)
  const previousRef = useRef<number | null>(null)

  useEffect(() => {
    const status = statusRef.current

    if (!status) return

    const announcer = createLumenThrottledAnnouncer(status, delay)

    announcerRef.current = announcer

    return () => {
      announcer.destroy()

      announcerRef.current = null
    }
  }, [delay, statusRef])

  useEffect(() => {
    const previous = previousRef.current

    previousRef.current = value

    if (previous === null) return

    const message = resolveLumenSelectionAnnouncement(previous, value, text, clearedLabel)

    if (message) announcerRef.current?.announce(message)
  }, [clearedLabel, text, value])
}

/** Hiding the panel would drop focus to the page; send it back to where it came from instead. */
const useReturnFocus = (open: boolean, panelRef: RefObject<HTMLDivElement | null>) => {
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const focusInsideRef = useRef(false)

  useLayoutEffect(() => {
    if (open || !focusInsideRef.current) return

    focusInsideRef.current = false

    const target = returnFocusRef.current

    if (target?.isConnected) target.focus({ preventScroll: true })
  }, [open])

  return {
    onBlur: (event: FocusEvent<HTMLDivElement>): void => {
      const next = event.relatedTarget

      if (!(next instanceof Node) || !event.currentTarget.contains(next)) focusInsideRef.current = false
    },
    onFocus: (event: FocusEvent<HTMLDivElement>): void => {
      const previous = event.relatedTarget

      focusInsideRef.current = panelRef.current?.contains(event.target) === true

      if (previous instanceof HTMLElement && !event.currentTarget.contains(previous)) returnFocusRef.current = previous
    }
  }
}

const isEscape = (event: KeyboardEvent<HTMLDivElement>): boolean =>
  event.key === 'Escape' && !event.defaultPrevented && !event.nativeEvent.isComposing

interface SelectionBarPanelProps {
  children?: ReactNode
  clearLabel?: string | undefined
  onClear?: (() => void) | undefined
  open: boolean
  panelRef: RefObject<HTMLDivElement | null>
  regionLabel?: string | undefined
  text: string
}

/** The visible bar. `hidden` at a count of 0 removes it from the accessibility tree. */
const SelectionBarPanel = ({
  children,
  clearLabel = lumenSelectionBarDefaults.clearLabel,
  onClear,
  open,
  panelRef,
  regionLabel = lumenSelectionBarDefaults.regionLabel,
  text
}: SelectionBarPanelProps) => (
  // biome-ignore lint/a11y/useSemanticElements: the labelled group holds the count and bulk actions, not form controls, matching the Astro SelectionBar markup.
  <div
    aria-label={regionLabel}
    className="ui-selection-bar__panel"
    data-slot="selection-bar-panel"
    hidden={!open}
    ref={panelRef}
    role="group"
  >
    <p className="ui-selection-bar__count" data-slot="selection-bar-count">
      {text}
    </p>
    {children === undefined || children === null || children === false ? null : (
      <div className="ui-selection-bar__actions" data-slot="selection-bar-actions">
        {children}
      </div>
    )}
    {onClear ? (
      <Button
        className="ui-selection-bar__clear"
        data-slot="selection-bar-clear"
        onClick={onClear}
        size="sm"
        variant="ghost"
      >
        {clearLabel}
      </Button>
    ) : null}
  </div>
)

/**
 * Floating bulk-action bar for a multi-select list. Children are the actions. The bar hides at a
 * count of 0, announces count changes politely, and returns focus to where it came from when it
 * hides around the focused control.
 */
export const SelectionBar = ({
  announceDelay = lumenSelectionBarAnnounceDelay,
  children,
  className,
  clearLabel,
  clearedLabel = lumenSelectionBarDefaults.clearedLabel,
  clearOnEscape = false,
  count,
  label = lumenSelectionBarDefaults.countLabel,
  locale,
  onBlur,
  onClear,
  onFocus,
  onKeyDown,
  placement = 'container',
  regionLabel,
  ...props
}: SelectionBarProps) => {
  const value = normalizeLumenSelectionCount(count)
  const text = formatLumenSelectionCount(value, label, locale)
  const open = value > 0
  const statusRef = useRef<HTMLSpanElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const focus = useReturnFocus(open, panelRef)

  useSelectionAnnouncements(statusRef, announceDelay, value, text, clearedLabel)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event)

    if (!clearOnEscape || !onClear || !isEscape(event)) return

    if (!(event.target instanceof Node) || !panelRef.current?.contains(event.target)) return

    event.preventDefault()

    onClear()
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: the wrapper handles Escape and focus events bubbling from the actions inside; it is not itself interactive.
    <div
      className={composeClassName('ui-selection-bar', className)}
      data-count={String(value)}
      data-placement={placement === 'viewport' ? 'viewport' : 'container'}
      data-slot="selection-bar"
      data-state={open ? 'open' : 'closed'}
      data-ui-owner="react"
      data-ui-selection-bar=""
      onBlur={event => {
        onBlur?.(event)

        focus.onBlur(event)
      }}
      onFocus={event => {
        onFocus?.(event)

        focus.onFocus(event)
      }}
      onKeyDown={handleKeyDown}
      {...props}
    >
      <SelectionBarPanel
        clearLabel={clearLabel}
        onClear={onClear}
        open={open}
        panelRef={panelRef}
        regionLabel={regionLabel}
        text={text}
      >
        {children}
      </SelectionBarPanel>
      <span
        aria-atomic="true"
        aria-live="polite"
        className="ui-selection-bar__status"
        data-slot="selection-bar-status"
        ref={statusRef}
        role="status"
      />
    </div>
  )
}
