'use client'

import { bindLumenThread, type LumenThreadMotion, type LumenThreadVariant } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useEffect, useRef } from 'react'

export interface ThreadProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** ID of the source control, without a leading #. */
  from: string
  /** ID of the destination, without a leading #. */
  to: string
  /** Draw a solid, dotted, dashed or glowing line. */
  variant?: LumenThreadVariant
  /** Pulse on source activation, flow continuously or keep the line still. */
  motion?: LumenThreadMotion
}

/** Connects two live elements inside a positioned container without handling their actions. */
export const Thread = ({ className, from, to, variant = 'solid', motion = 'pulse', ...props }: ThreadProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ref.current) return bindLumenThread(ref.current)
  }, [])

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-thread', className)}
      data-slot="thread"
      data-from={from}
      data-to={to}
      data-variant={variant}
      data-motion={motion}
      aria-hidden="true"
    />
  )
}
