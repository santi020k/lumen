import {
  composeClassName,
  type LumenMarqueeDirection,
  type LumenMarqueeGap,
  type LumenMarqueeVelocity,
  normalizeLumenMarqueeDirection,
  normalizeLumenMarqueeGap,
  normalizeLumenMarqueeVelocity,
  resolveLumenMarqueeDuration
} from '@santi020k/lumen-core'
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createElement,
  Fragment,
  isValidElement,
  type ReactNode
} from 'react'

import { MarqueeVelocity } from './marquee-velocity.js'

export type MarqueeSpeed = 'slow' | 'normal' | 'fast'
export type MarqueeDirection = LumenMarqueeDirection
export type MarqueeGap = LumenMarqueeGap
export type MarqueeOutline = 'none' | 'alternate'

export interface MarqueeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'aria-label' | 'children' | 'role'> {
  /**
   * `<li>` items used when `items` is empty. They render once in the visible list and again in an
   * `aria-hidden`, `inert` loop clone without their top-level `id`.
   */
  children?: ReactNode
  /**
   * Hides the animated content from assistive technology. Defaults to true for `items` (which
   * then also exposes one plain list when false) and false for `<li>` children.
   */
  decorative?: boolean
  direction?: MarqueeDirection
  /** Seconds per complete loop, clamped to 2-600; overrides `speed`. */
  duration?: number
  /** Masks both travel edges while motion runs. */
  fade?: boolean
  gap?: MarqueeGap
  /** Short text items. Omit them to pass `<li>` children instead. */
  items?: readonly string[]
  /** Accessible group name, used only when the marquee is not decorative. */
  label?: string
  outline?: MarqueeOutline
  /** Renders a native checkbox that pauses the animation without JavaScript. */
  pauseControl?: boolean
  pauseLabel?: string
  pauseOnHover?: boolean
  separator?: string
  speed?: MarqueeSpeed
  /**
   * Speeds the loop up with page scroll speed (`boost`), and also reverses it while scrolling up
   * (`follow`). The pause control and reduced motion still apply.
   */
  velocity?: LumenMarqueeVelocity
}

const copies = ['primary', 'copy'] as const

const normalizeItems = (items: unknown): string[] =>
  (Array.isArray(items) ? items : [])
    .filter((item): item is string => typeof item === 'string')
    .map(item => item.trim())
    .filter(item => item.length > 0)

type MarqueeStyle = CSSProperties & Partial<Record<'--ui-marquee-duration', string>>

/** Deeper subtrees are copied unchanged, so a pathological tree cannot exhaust the stack. */
const maxIdStripDepth = 64

/**
 * Copies the loop clone without any `id` passed as a prop anywhere in the element tree, so the
 * clone never repeats document IDs. Keys are kept and arrays are spread as fragment children.
 * IDs that a component renders internally from other props stay the component's responsibility.
 */
const withoutIds = (node: ReactNode, depth = 0): ReactNode => {
  if (depth > maxIdStripDepth) return node

  if (isValidElement<{ children?: ReactNode; id?: unknown }>(node)) {
    const { children, id } = node.props

    if (id === undefined && children === undefined) return node

    const props = { ...node.props, id: undefined, key: node.key }

    if (children === undefined) return createElement(node.type, props)

    return createElement(node.type, props, withoutIds(children, depth + 1))
  }

  if (typeof node !== 'object' || node === null || !(Symbol.iterator in node)) return node

  return createElement(Fragment, null, ...Array.from(node, child => withoutIds(child, depth + 1)))
}

const MarqueeList = ({ children, decorative }: { children: ReactNode; decorative: boolean }) => (
  <div aria-hidden={decorative || undefined} className="ui-marquee__track" inert={decorative || undefined}>
    {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
    <ul className="ui-marquee__set ui-marquee__list" role="list">
      {children}
    </ul>
    <ul aria-hidden="true" className="ui-marquee__set ui-marquee__list" data-copy="" inert>
      {withoutIds(children)}
    </ul>
  </div>
)

const resolveSpeed = (speed?: MarqueeSpeed): MarqueeSpeed => (speed === 'slow' || speed === 'fast' ? speed : 'normal')
const optionalFlag = (enabled: boolean): '' | undefined => (enabled ? '' : undefined)
const resolveOutline = (outline?: MarqueeOutline): MarqueeOutline => (outline === 'alternate' ? 'alternate' : 'none')

/** True when the children contain anything React renders, such as `<li>` elements or text. */
const hasListChildren = (node: ReactNode): boolean => {
  if (node === null || node === undefined || typeof node === 'boolean' || node === '') return false

  if (typeof node === 'object' && Symbol.iterator in node) return Array.from(node).some(hasListChildren)

  return true
}

interface MarqueeStateProps {
  direction: MarqueeDirection | undefined
  fade: boolean | undefined
  gap: MarqueeGap | undefined
  outline: MarqueeOutline
  pauseOnHover: boolean | undefined
  speed: MarqueeSpeed | undefined
  velocity: LumenMarqueeVelocity
}

const resolveStateAttributes = ({
  direction,
  fade,
  gap,
  outline,
  pauseOnHover = true,
  speed,
  velocity
}: MarqueeStateProps) => ({
  'data-direction': normalizeLumenMarqueeDirection(direction),
  'data-fade': optionalFlag(fade === true),
  'data-gap': normalizeLumenMarqueeGap(gap),
  'data-outline': outline,
  'data-pause-on-hover': optionalFlag(pauseOnHover),
  'data-speed': resolveSpeed(speed),
  'data-velocity': velocity === 'none' ? undefined : velocity
})

const resolveStyle = (style: CSSProperties | undefined, duration: unknown): MarqueeStyle | undefined => {
  const loopDuration = resolveLumenMarqueeDuration(duration)

  return loopDuration ? { ...style, '--ui-marquee-duration': loopDuration } : style
}

interface MarqueeSetProps {
  copy: (typeof copies)[number]
  items: readonly string[]
  outline: MarqueeOutline
  separator: string
}

const MarqueeSet = ({ copy, items, outline, separator }: MarqueeSetProps) => {
  const duplicate = copy === 'copy'

  return (
    <div
      aria-hidden={duplicate || undefined}
      className="ui-marquee__set"
      data-copy={optionalFlag(duplicate)}
      inert={duplicate || undefined}
    >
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

interface MarqueeItemTrackProps {
  decorative: boolean
  items: readonly string[]
  outline: MarqueeOutline
  separator: string
}

const MarqueeItemTrack = ({ decorative, items, outline, separator }: MarqueeItemTrackProps) => (
  <>
    {!decorative && (
      <ul className="ui-sr-only">
        {items.map((item, index) => (
          <li key={`${String(index)}-${item}`}>{item}</li>
        ))}
      </ul>
    )}
    <div aria-hidden="true" className="ui-marquee__track">
      {copies.map(copy => (
        <MarqueeSet copy={copy} items={items} key={copy} outline={outline} separator={separator} />
      ))}
    </div>
  </>
)

const resolveAccessibility = (decorative: boolean, label: string | undefined) =>
  decorative ? {} : ({ 'aria-label': label?.trim() || undefined, role: 'group' } as const)

const PauseControl = ({ label }: { label: string | undefined }) => (
  <label className="ui-marquee__control">
    <input className="ui-marquee__toggle" type="checkbox" />
    <span>{label?.trim() || 'Pause animation'}</span>
  </label>
)

export const Marquee = ({
  children,
  className,
  decorative: decorativeProp,
  direction,
  duration,
  fade,
  gap,
  items,
  label,
  outline,
  pauseControl = true,
  pauseLabel,
  pauseOnHover,
  separator = '•',
  speed,
  style,
  velocity,
  ...props
}: MarqueeProps) => {
  const visibleItems = normalizeItems(items)
  // Authored <li> children are used only when no text items are given.
  const usesList = visibleItems.length === 0 && hasListChildren(children)

  if (visibleItems.length === 0 && !usesList) return null

  const decorative = decorativeProp ?? !usesList
  const resolvedOutline = resolveOutline(outline)
  const resolvedVelocity = normalizeLumenMarqueeVelocity(velocity)

  return (
    <div
      {...props}
      {...resolveAccessibility(decorative, label)}
      className={composeClassName('ui-marquee', className)}
      {...resolveStateAttributes({
        direction,
        fade,
        gap,
        outline: resolvedOutline,
        pauseOnHover,
        speed,
        velocity: resolvedVelocity
      })}
      style={resolveStyle(style, duration)}
    >
      {usesList ? (
        <MarqueeList decorative={decorative}>{children}</MarqueeList>
      ) : (
        <MarqueeItemTrack
          decorative={decorative}
          items={visibleItems}
          outline={resolvedOutline}
          separator={separator}
        />
      )}
      {pauseControl && <PauseControl label={pauseLabel} />}
      {resolvedVelocity !== 'none' && <MarqueeVelocity mode={resolvedVelocity} />}
    </div>
  )
}
