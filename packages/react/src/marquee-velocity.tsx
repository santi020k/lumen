'use client'

import { useEffect, useRef } from 'react'

import { bindLumenMarqueeVelocity, type LumenMarqueeVelocity } from '@santi020k/lumen-core'

/**
 * Binds scroll velocity to the enclosing Marquee. Kept as its own client component so a Marquee
 * without `velocity` still renders on the server; the anchor is hidden and takes no space.
 */
export const MarqueeVelocity = ({ mode }: { mode: LumenMarqueeVelocity }) => {
  const anchorRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = anchorRef.current?.closest<HTMLElement>('.ui-marquee')

    if (!root) return

    return bindLumenMarqueeVelocity(root, mode)
  }, [mode])

  return <span hidden ref={anchorRef} />
}
