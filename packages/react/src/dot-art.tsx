'use client'

import { type LumenDotTone, normalizeLumenDotCount } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useRef } from 'react'

import { useDots } from './use-dots.js'

export interface DotCursorProps extends ComponentPropsWithoutRef<'div'> {
  tone?: LumenDotTone
}

/** A fading trail inside this region for a mouse or pen. The pointer remains visible. */
export const DotCursor = ({ children, className, tone = 'brand', ...props }: DotCursorProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotCursor')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-cursor', className)}
      data-slot="dot-cursor"
      data-tone={tone}
    >
      {children}
    </div>
  )
}

export interface DotTextProps extends ComponentPropsWithoutRef<'span'> {
  count?: number
  interactive?: boolean
  /** Gather the letters from left to right or from the baseline up. */
  reveal?: 'sweep' | 'rise'
  text: string
  tone?: LumenDotTone
}

/** Selectable display text with an ordered dot reveal. */
export const DotText = ({
  className,
  count,
  interactive = true,
  reveal = 'sweep',
  text,
  tone = 'brand',
  ...props
}: DotTextProps) => {
  const ref = useRef<HTMLSpanElement>(null)

  useDots(ref, 'bindLumenDotShape')

  return (
    <span
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-text ui-dot-shape', className)}
      data-count={normalizeLumenDotCount(count)}
      data-dot-reveal={reveal}
      data-interactive={interactive ? '' : undefined}
      data-slot="dot-text"
      data-tone={tone}
    >
      <span className="ui-dot-shape__text" data-slot="dot-text-value">
        {text}
      </span>
    </span>
  )
}

export interface DotMorphProps extends ComponentPropsWithoutRef<'span'> {
  count?: number
  interactive?: boolean
  label: string
  /** Filled SVG path data. Change this value to morph the current dots into the new mark. */
  path: string
  tone?: LumenDotTone
  viewBox?: string
}

/** A named mark that moves one set of dots between filled SVG paths. */
export const DotMorph = ({
  className,
  count = 640,
  interactive = true,
  label,
  path,
  tone = 'brand',
  viewBox = '0 0 24 24',
  ...props
}: DotMorphProps) => {
  const ref = useRef<HTMLSpanElement>(null)

  useDots(ref, 'bindLumenDotShape')

  return (
    <span
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-dot-morph ui-dot-shape', className)}
      data-count={normalizeLumenDotCount(count)}
      data-interactive={interactive ? '' : undefined}
      data-slot="dot-morph"
      data-tone={tone}
      role="img"
    >
      <svg aria-hidden="true" data-slot="dot-morph-mark" fill="currentColor" viewBox={viewBox}>
        <path d={path} fillRule="evenodd" />
      </svg>
    </span>
  )
}
