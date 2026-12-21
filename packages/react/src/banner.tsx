'use client'

import { composeClassName, connectLumenBanner } from '@santi020k/lumen-core'
import { type ComponentPropsWithoutRef, useLayoutEffect, useRef } from 'react'

export interface BannerProps extends ComponentPropsWithoutRef<'aside'> {
  /** Pin above sticky site navigation. */
  sticky?: boolean
}

export function Banner({ sticky = false, className, ...props }: BannerProps) {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => (sticky && root.current ? connectLumenBanner(root.current) : undefined), [sticky])
  return (
    <aside
      {...props}
      ref={root}
      data-slot="banner"
      className={composeClassName('ui-banner', sticky && 'ui-banner--sticky', className)}
    />
  )
}
