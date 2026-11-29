'use client'

import { type ComponentPropsWithRef, createElement, type CSSProperties, Fragment, isValidElement, type ReactNode } from 'react'

import {
  formatLumenMarqueeDuration,
  lumenMarqueeClassNames,
  type LumenMarqueeDirection,
  type LumenMarqueeGap,
  type LumenMarqueeSpeed
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'

/** A named list unless the whole marquee is decorative and its content is available elsewhere. */
type MarqueeLabelRequirement =
  { decorative: true } |
  { decorative?: false, label: string }

/** Name the list with `label`; `decorative` hides the whole marquee and requires the content elsewhere. */
export type MarqueeProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & MarqueeLabelRequirement & {
  /** `<li>` items, rendered once in the labelled list and again in the hidden loop clone without their `id`. */
  children?: ReactNode
  /** Shows a native pause toggle while motion is allowed (WCAG 2.2.2). */
  controls?: boolean
  /** Hides the whole marquee with aria-hidden and inert; duplicate its content elsewhere. */
  decorative?: boolean
  /** Starts with the uncontrolled pause toggle checked. */
  defaultPaused?: boolean
  direction?: LumenMarqueeDirection
  /** Seconds per complete loop; overrides speed when finite and positive. */
  duration?: number
  fade?: boolean
  gap?: LumenMarqueeGap
  /** Accessible name of the visible item list; required unless decorative. */
  label?: string
  /** Receives the pause toggle state after the user changes it. */
  onPausedChange?: (paused: boolean) => void
  pauseLabel?: string
  pauseOnHover?: boolean
  speed?: LumenMarqueeSpeed
}

type MarqueeStyle = CSSProperties & Record<'--ui-marquee-duration', string>

interface MarqueePauseControlProps {
  defaultPaused: boolean | undefined
  label: string | undefined
  onPausedChange: ((paused: boolean) => void) | undefined
}

const MarqueePauseControl = ({ defaultPaused = false, label = 'Pause motion', onPausedChange }: MarqueePauseControlProps) => (
  <label className="ui-marquee__control" data-slot="marquee-control">
    <input
      className="ui-marquee__toggle"
      data-slot="marquee-toggle"
      defaultChecked={defaultPaused}
      onChange={event => onPausedChange?.(event.currentTarget.checked)}
      type="checkbox"
    />
    <span>{label}</span>
  </label>
)

/**
 * Copies the loop clone's items without their `id`, so the clone never repeats document IDs.
 * Item arrays are spread as fragment children, which keeps their authored keys. Nested IDs inside
 * an item stay the caller's responsibility.
 */
const withoutItemIds = (node: ReactNode): ReactNode => {
  if (isValidElement<{ id?: unknown }>(node)) {
    if (node.props.id === undefined) return node

    return createElement(node.type, { ...node.props, id: undefined, key: node.key })
  }

  if (typeof node !== 'object' || node === null || !(Symbol.iterator in node)) return node

  return createElement(Fragment, null, ...Array.from(node, withoutItemIds))
}

/** A seamless, reduced-motion-aware loop that exposes each item to assistive technology once. */
export const Marquee = ({
  children,
  className,
  controls = true,
  decorative = false,
  defaultPaused,
  direction,
  duration,
  fade,
  gap,
  label,
  onPausedChange,
  pauseLabel,
  pauseOnHover,
  speed,
  style,
  ...props
}: MarqueeProps) => {
  const marqueeStyle: MarqueeStyle = { ...style, '--ui-marquee-duration': formatLumenMarqueeDuration(speed, duration) }

  return (
    <div
      {...props}
      aria-hidden={decorative || undefined}
      className={composeClassName(...lumenMarqueeClassNames({ direction, fade, gap, pauseOnHover }), className)}
      data-slot="marquee"
      inert={decorative}
      style={marqueeStyle}
    >
      <div className="ui-marquee__viewport" data-slot="marquee-viewport">
        <ul
          aria-label={decorative ? undefined : label}
          className="ui-marquee__track"
          data-slot="marquee-track"
          role="list"
        >
          {children}
        </ul>
        <ul aria-hidden="true" className="ui-marquee__track" data-marquee-clone="" data-slot="marquee-track" inert role="list">
          {withoutItemIds(children)}
        </ul>
      </div>
      {controls && !decorative && (
        <MarqueePauseControl defaultPaused={defaultPaused} label={pauseLabel} onPausedChange={onPausedChange} />
      )}
    </div>
  )
}
