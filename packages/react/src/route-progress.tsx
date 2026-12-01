'use client'

import { type ComponentPropsWithoutRef, useEffect, useRef } from 'react'

import {
  createLumenRouteProgressController,
  type LumenRouteProgressController,
  lumenRouteProgressDefaults,
  resolveLumenOptionalText,
  resolveLumenRouteProgressDelay
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'

export interface RouteProgressProps extends Omit<ComponentPropsWithoutRef<'div'>, 'aria-hidden' | 'children' | 'role'> {
  /** Shows the bar while true and completes it when it turns false. */
  active: boolean
  /** Milliseconds before the bar shows, so fast transitions never flash it. Defaults to 150. */
  delay?: number
  /** Accessible name while the bar is visible. Defaults to "Loading page". */
  label?: string
}

/**
 * Thin top loading bar for page transitions. Set `active` while a route loads: the bar shows after
 * `delay`, trickles toward the end, and completes when `active` turns false. It is a named
 * progressbar only while visible, and it stays static when the user prefers reduced motion.
 */
export const RouteProgress = ({
  active,
  className,
  delay,
  label,
  ...props
}: RouteProgressProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<LumenRouteProgressController | null>(null)
  const activeRef = useRef(active)
  const resolvedDelay = resolveLumenRouteProgressDelay(delay)
  const resolvedLabel = resolveLumenOptionalText(label) ?? lumenRouteProgressDefaults.label

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const controller = createLumenRouteProgressController(root, { delay: resolvedDelay, label: resolvedLabel })

    controllerRef.current = controller

    // A changed delay or label rebuilds the controller; resume a transition that is still running.
    if (activeRef.current) controller.start()

    return () => {
      controller.destroy()

      controllerRef.current = null
    }
  }, [resolvedDelay, resolvedLabel])

  useEffect(() => {
    activeRef.current = active

    if (active) controllerRef.current?.start()
    else controllerRef.current?.done()
  }, [active])

  return (
    <div
      aria-hidden="true"
      className={composeClassName('ui-route-progress', className)}
      data-delay={String(resolvedDelay)}
      data-label={resolvedLabel}
      data-slot="route-progress"
      data-state="idle"
      data-ui-owner="react"
      data-ui-route-progress=""
      ref={rootRef}
      {...props}
    >
      <div className="ui-route-progress__bar" data-slot="route-progress-bar" />
    </div>
  )
}
