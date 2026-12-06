'use client'

import {
  createLumenSwipeCardController,
  isLumenSwipeCardDirection,
  type LumenSwipeCardAction,
  type LumenSwipeCardDirection,
  lumenSwipeCardEventName,
  resolveLumenSwipeCardTone
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useEffect, useId, useRef } from 'react'

export interface SwipeCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'role'> {
  /** Action chosen by swiping toward the inline end (right in LTR). Defaults to `{ label: 'Save' }`. */
  endAction?: LumenSwipeCardAction
  /** Screen-reader hint describing the gesture and keyboard alternatives. */
  hint?: string
  /** Accessible name of the card group. */
  label?: string
  /**
   * Called once per committed swipe, button press, or arrow key. The card stays dismissed; render the
   * next item with a new `key` to show a fresh card.
   */
  onSwipe?: (direction: LumenSwipeCardDirection) => void
  /** Action chosen by swiping toward the inline start (left in LTR). Defaults to `{ label: 'Skip' }`. */
  startAction?: LumenSwipeCardAction
}

const defaultStartAction: LumenSwipeCardAction = { label: 'Skip' }
const defaultEndAction: LumenSwipeCardAction = { label: 'Save' }
const defaultHint = 'Swipe the card, press the left or right arrow key, or use the buttons below.'

/**
 * A card the user swipes toward the inline start or end to choose one of two actions. Every swipe
 * action is also a visible button, and the focused card accepts ArrowLeft and ArrowRight.
 */
export const SwipeCard = ({
  children,
  className,
  endAction = defaultEndAction,
  hint = defaultHint,
  label,
  onSwipe,
  startAction = defaultStartAction,
  ...props
}: SwipeCardProps) => {
  const hintId = `${useId()}-hint`
  const rootRef = useRef<HTMLDivElement>(null)
  const onSwipeRef = useRef(onSwipe)

  useEffect(() => {
    onSwipeRef.current = onSwipe
  }, [onSwipe])

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const controller = createLumenSwipeCardController(root)

    const handleSwipe = (event: Event): void => {
      if (event.target !== root || !(event instanceof CustomEvent)) return

      const detail: unknown = event.detail

      if (typeof detail !== 'object' || detail === null || !('direction' in detail)) return

      const { direction } = detail

      if (isLumenSwipeCardDirection(direction)) onSwipeRef.current?.(direction)
    }

    root.addEventListener(lumenSwipeCardEventName, handleSwipe)

    return () => {
      root.removeEventListener(lumenSwipeCardEventName, handleSwipe)

      controller.destroy()
    }
  }, [])

  const actions = [
    ['start', startAction],
    ['end', endAction]
  ] as const satisfies readonly (readonly [LumenSwipeCardDirection, LumenSwipeCardAction])[]

  return (
    // biome-ignore lint/a11y/useSemanticElements: the labelled group holds card content and its actions, not form controls, matching the Astro SwipeCard markup.
    <div
      aria-label={label}
      className={composeClassName('ui-swipe-card', className)}
      data-slot="swipe-card"
      data-ui-owner="react"
      data-ui-swipe-card
      ref={rootRef}
      role="group"
      {...props}
    >
      <div aria-describedby={hintId} className="ui-swipe-card__card" data-slot="swipe-card-card">
        <div className="ui-swipe-card__content" data-slot="swipe-card-content">
          {children}
        </div>
        {actions.map(([direction, action]) => (
          <span
            aria-hidden="true"
            className="ui-swipe-card__cue"
            data-direction={direction}
            data-slot="swipe-card-cue"
            data-tone={resolveLumenSwipeCardTone(direction, action.tone)}
            key={direction}
          >
            {action.label}
          </span>
        ))}
      </div>
      <div className="ui-swipe-card__actions" data-slot="swipe-card-actions">
        {actions.map(([direction, action]) => (
          <button
            className="ui-button ui-button--outline ui-swipe-card__action"
            data-announcement={action.announcement}
            data-slot="swipe-card-action"
            data-tone={resolveLumenSwipeCardTone(direction, action.tone)}
            data-ui-swipe-card-action={direction}
            key={direction}
            type="button"
          >
            {action.label}
          </button>
        ))}
      </div>
      <span className="ui-sr-only" data-slot="swipe-card-hint" id={hintId}>
        {hint}
      </span>
      <span aria-atomic="true" aria-live="polite" className="ui-sr-only" data-slot="swipe-card-status" role="status" />
    </div>
  )
}
