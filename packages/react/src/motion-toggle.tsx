'use client'

import { Pause, Play } from '@santi020k/lumen-core/component-icons'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithoutRef } from 'react'

import { IconView } from './icon-view.js'
import { useMotionToggle } from './use-motion-toggle.js'

export interface MotionToggleProps extends ComponentPropsWithoutRef<'button'> {
  /** Accessible name. It stays the same in both states, because the pressed state carries the change. */
  label?: string
  /** localStorage key for the visitor's choice. Defaults to `lumen-motion`. */
  storageKey?: string | undefined
}

/** Pauses every Lumen animation on the page and remembers the choice. */
export const MotionToggle = ({
  className,
  label = 'Pause motion',
  onClick,
  storageKey,
  type = 'button',
  ...props
}: MotionToggleProps) => {
  const { paused, setPaused } = useMotionToggle({ storageKey })

  return (
    <button
      {...props}
      aria-pressed={paused}
      className={composeClassName('ui-motion-toggle', className)}
      data-slot="motion-toggle"
      onClick={event => {
        onClick?.(event)

        if (!event.defaultPrevented) setPaused(!paused, event.currentTarget)
      }}
      type={type}
    >
      <span className="ui-sr-only">{label}</span>
      <IconView data-slot="motion-toggle-pause" className="ui-motion-toggle__pause" icon={Pause} />
      <IconView data-slot="motion-toggle-play" className="ui-motion-toggle__play" icon={Play} />
    </button>
  )
}
