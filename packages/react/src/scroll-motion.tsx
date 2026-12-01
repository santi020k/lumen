import {
  composeClassName,
  type LumenViewProgressRange,
  lumenParallaxStyleProperties,
  normalizeLumenViewProgressRange,
  resolveLumenParallax
} from '@santi020k/lumen-core'
import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

type ParallaxStyle = CSSProperties & Record<`--ui-parallax-${string}`, string>

export interface ParallaxProps extends ComponentPropsWithoutRef<'div'> {
  /** Clips the moving children to the root's box, for framed images. */
  clip?: boolean
  /** Starting offset as a percentage of each child's height, clamped to -50–50. */
  from?: number
  /** Ending offset as a percentage of each child's height, clamped to -50–50. */
  to?: number
  /** Constant scale, clamped to 1–1.5, so a clipped image covers its frame while it moves. */
  zoom?: number
}

/**
 * Moves its direct children while the root crosses the viewport with a CSS scroll-driven
 * animation. Decorative only: children rest in place where scroll-driven animations are
 * unsupported or motion is reduced.
 */
export const Parallax = ({ className, clip = false, from, style, to, zoom, ...props }: ParallaxProps) => {
  const properties = lumenParallaxStyleProperties(resolveLumenParallax({ from, to, zoom }))
  const rootStyle: ParallaxStyle = { ...style, ...properties }

  return (
    <div
      {...props}
      className={composeClassName('ui-parallax', clip && 'ui-parallax--clip', className)}
      style={rootStyle}
    />
  )
}

export interface ViewProgressProps extends ComponentPropsWithoutRef<'div'> {
  /** The part of the pass mapped to 0–1. */
  range?: LumenViewProgressRange
}

/**
 * Scrubs the registered `--ui-view-progress` number from 0 to 1 on its own root while it
 * crosses the viewport. It rests at 1 where scroll-driven animations are unsupported or
 * motion is reduced.
 */
export const ViewProgress = ({ className, range, ...props }: ViewProgressProps) => (
  <div
    {...props}
    className={composeClassName(
      'ui-view-progress',
      `ui-view-progress--${normalizeLumenViewProgressRange(range)}`,
      className
    )}
  />
)
