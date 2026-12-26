'use client'

import { type LumenDotDrawingChangeDetail, type LumenDotTone, lumenDotDrawingChangeEvent } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, useEffect, useRef } from 'react'

import { useDots } from './use-dots.js'

export interface DotBorderProps extends ComponentPropsWithoutRef<'div'> {
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Lights a dotted perimeter around content on hover and keyboard focus. */
export const DotBorder = ({ className, tone = 'brand', ...props }: DotBorderProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-border', className)}
      data-slot="dot-border"
      data-tone={tone}
    />
  )
}

export interface DotBurstProps extends ComponentPropsWithoutRef<'div'> {
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Sends a brief spray of dots from an action when activated. */
export const DotBurst = ({ className, tone = 'brand', ...props }: DotBurstProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-burst', className)}
      data-slot="dot-burst"
      data-tone={tone}
    />
  )
}

export interface DotConstellationProps extends ComponentPropsWithoutRef<'div'> {
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Groups links or buttons into an interactive map of connected dots. */
export const DotConstellation = ({ className, tone = 'brand', ...props }: DotConstellationProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-constellation', className)}
      data-slot="dot-constellation"
      data-tone={tone}
    />
  )
}

export interface DotDrawingProps extends ComponentPropsWithoutRef<'div'> {
  /** Name the drawing area and provide keyboard instructions. */
  label: string
  /** Pairs of base-36 column and row digits. Listen for ui:dot-drawing-change for the new value and SVG path. */
  value?: string
  /** Called when a stroke or keyboard edit changes the drawing. */
  onDrawingChange?: (detail: LumenDotDrawingChangeDetail) => void
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Turns a pointer or keyboard sketch into dots and exportable SVG path data. */
export const DotDrawing = ({
  className,
  label,
  onDrawingChange,
  tabIndex = 0,
  value,
  tone = 'brand',
  ...props
}: DotDrawingProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  useEffect(() => {
    const pad = ref.current

    if (!pad || !onDrawingChange) return
    const change = (event: Event) => {
      if (!(event instanceof CustomEvent) || event.target !== pad) return
      const detail: unknown = event.detail

      if (
        detail &&
        typeof detail === 'object' &&
        'value' in detail &&
        'path' in detail &&
        typeof detail.value === 'string' &&
        typeof detail.path === 'string'
      ) {
        onDrawingChange({ value: detail.value, path: detail.path })
      }
    }

    pad.addEventListener(lumenDotDrawingChangeEvent, change)
    return () => {
      pad.removeEventListener(lumenDotDrawingChangeEvent, change)
    }
  }, [onDrawingChange])

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-drawing', className)}
      data-slot="dot-drawing"
      data-value={value}
      data-tone={tone}
      aria-label={label}
      role="application"
      tabIndex={tabIndex}
    />
  )
}

export interface DotScrollProps extends ComponentPropsWithoutRef<'div'> {
  /** SVG outlines in a 100 by 100 view box, separated by a vertical bar. */
  paths: string
  /** Set a position from 0 to 1, or omit it to follow the viewport. */
  progress?: number
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Moves dots between SVG outlines as the page scrolls. */
export const DotScroll = ({ className, paths, progress, tone = 'brand', ...props }: DotScrollProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-scroll', className)}
      data-slot="dot-scroll"
      data-paths={paths}
      data-progress={progress}
      data-tone={tone}
      aria-hidden="true"
    />
  )
}

export interface DotSpectrumProps extends ComponentPropsWithoutRef<'div'> {
  /** Motion multiplier, from 0.25 to 2. */
  speed?: number
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Draws a flowing ribbon of dots in a gradient of theme colors. */
export const DotSpectrum = ({ className, speed, tone = 'brand', ...props }: DotSpectrumProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-spectrum', className)}
      data-slot="dot-spectrum"
      data-speed={speed}
      data-tone={tone}
      aria-hidden="true"
    />
  )
}

export interface DotTrailProps extends ComponentPropsWithoutRef<'div'> {
  /** SVG path in a 100 by 100 view box. */
  path: string
  /** Theme color of the dots. */
  tone?: LumenDotTone
}

/** Traces an SVG path with a stream of fading dots. */
export const DotTrail = ({ className, path, tone = 'brand', ...props }: DotTrailProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-trail', className)}
      data-slot="dot-trail"
      data-path={path}
      data-tone={tone}
      aria-hidden="true"
    />
  )
}

export interface DotTransitionProps extends ComponentPropsWithoutRef<'div'> {
  /** Change this key to reveal the current content. Text and child changes also trigger a reveal. */
  phase?: string
  /** Reveals through the liquid effect instead of the dot pattern. */
  liquid?: boolean
}

/** Reveals updated content through an expanding pattern of dots. */
export const DotTransition = ({ className, liquid = false, phase, ...props }: DotTransitionProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const isLiquid = liquid

  // The binder reads `data-ui-liquid` live to pick the liquid effect, so a change needs no restart.
  useDots(ref, 'bindLumenDotEffect')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-transition', className)}
      data-slot="dot-transition"
      data-phase={phase}
      {...(isLiquid ? { 'data-ui-liquid': 'true' } : undefined)}
    />
  )
}
