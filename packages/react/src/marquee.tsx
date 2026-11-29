import type { ComponentPropsWithoutRef } from 'react'

import { composeClassName } from '@santi020k/lumen-core'

export type MarqueeSpeed = 'slow' | 'normal' | 'fast'
export type MarqueeDirection = 'start' | 'end'
export type MarqueeOutline = 'none' | 'alternate'

export interface MarqueeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'aria-label' | 'children' | 'role'> {
  /** Exposes one plain list of items to assistive technology when false. */
  decorative?: boolean
  direction?: MarqueeDirection
  items: readonly string[]
  /** Accessible group name, used only when the marquee is not decorative. */
  label?: string
  outline?: MarqueeOutline
  /** Renders a native checkbox that pauses the animation without JavaScript. */
  pauseControl?: boolean
  pauseLabel?: string
  pauseOnHover?: boolean
  separator?: string
  speed?: MarqueeSpeed
}

const copies = ['primary', 'copy'] as const

const normalizeItems = (items: unknown): string[] => (Array.isArray(items) ? items : [])
  .filter((item): item is string => typeof item === 'string')
  .map(item => item.trim())
  .filter(item => item.length > 0)

const resolveSpeed = (speed?: MarqueeSpeed): MarqueeSpeed => speed === 'slow' || speed === 'fast' ? speed : 'normal'
const optionalFlag = (enabled: boolean): '' | undefined => enabled ? '' : undefined
const resolveOutline = (outline?: MarqueeOutline): MarqueeOutline => outline === 'alternate' ? 'alternate' : 'none'

interface MarqueeSetProps {
  copy: typeof copies[number]
  items: readonly string[]
  outline: MarqueeOutline
  separator: string
}

const MarqueeSet = ({ copy, items, outline, separator }: MarqueeSetProps) => {
  const duplicate = copy === 'copy'

  return (
    <div aria-hidden={duplicate || undefined} className="ui-marquee__set" data-copy={optionalFlag(duplicate)}>
      {items.map((item, index) => (
        <span
          className="ui-marquee__item"
          data-outline={optionalFlag(outline === 'alternate' && index % 2 === 1)}
          key={`${String(index)}-${item}`}
        >
          {item}
          {separator && (
            <span aria-hidden="true" className="ui-marquee__separator">
              {separator}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

const resolveAccessibility = (decorative: boolean, label: string | undefined) => decorative ?
  {} :
  { 'aria-label': label?.trim() || undefined, role: 'group' } as const

const PauseControl = ({ label }: { label: string | undefined }) => (
  <label className="ui-marquee__control">
    <input className="ui-marquee__toggle" type="checkbox" />
    <span>{label?.trim() || 'Pause animation'}</span>
  </label>
)

export const Marquee = ({
  className,
  decorative = true,
  direction = 'start',
  items,
  label,
  outline,
  pauseControl = true,
  pauseLabel,
  pauseOnHover = true,
  separator = '•',
  speed,
  ...props
}: MarqueeProps) => {
  const visibleItems = normalizeItems(items)

  if (visibleItems.length === 0) return null

  const resolvedOutline = resolveOutline(outline)

  return (
    <div
      {...props}
      {...resolveAccessibility(decorative, label)}
      className={composeClassName('ui-marquee', className)}
      data-direction={direction === 'end' ? 'end' : 'start'}
      data-outline={resolvedOutline}
      data-pause-on-hover={optionalFlag(pauseOnHover)}
      data-speed={resolveSpeed(speed)}
    >
      {!decorative && (
        <ul className="ui-sr-only">
          {visibleItems.map((item, index) => <li key={`${String(index)}-${item}`}>{item}</li>)}
        </ul>
      )}
      <div aria-hidden="true" className="ui-marquee__track">
        {copies.map(copy => (
          <MarqueeSet copy={copy} items={visibleItems} key={copy} outline={resolvedOutline} separator={separator} />
        ))}
      </div>
      {pauseControl && <PauseControl label={pauseLabel} />}
    </div>
  )
}
