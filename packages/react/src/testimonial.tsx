import { composeClassName, resolveLumenCitationHref } from '@santi020k/lumen-core'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { Avatar } from './components.js'

export interface TestimonialProps extends Omit<ComponentPropsWithoutRef<'figure'>, 'cite' | 'lang'> {
  /** Person quoted. Always rendered in the caption. */
  author: string
  /** Decorative portrait source. The avatar is hidden from assistive technology. */
  avatarSrc?: string
  /** Absolute HTTP(S) or root-relative source URL for the quote. Unsafe values are dropped. */
  cite?: string
  /** Relationship, company, or project context shown beside the identity. */
  context?: string
  /** Larger editorial type for a lead testimonial. */
  featured?: boolean
  /** Decorative avatar fallback when no portrait is provided. */
  initials?: string
  /** Language of the quoted text when it differs from the page. */
  lang?: string
  /** Author job title. Named `authorRole` so an ARIA `role` still reaches the figure. */
  authorRole?: string
}

export const Testimonial = ({
  author,
  authorRole,
  avatarSrc,
  children,
  cite,
  className,
  context,
  featured = false,
  initials,
  lang,
  ...props
}: TestimonialProps) => {
  const safeCite = cite === undefined ? undefined : resolveLumenCitationHref(cite)
  const avatarFallback = initials ? { fallback: initials } : undefined
  const avatarProps = avatarSrc ? { src: avatarSrc } : avatarFallback

  return (
    <figure
      {...props}
      className={composeClassName('ui-testimonial', className)}
      data-featured={featured ? 'true' : undefined}
    >
      <span aria-hidden="true" className="ui-testimonial__mark">
        “
      </span>
      <blockquote cite={safeCite} className="ui-testimonial__quote" lang={lang}>
        {children}
      </blockquote>
      <figcaption className="ui-testimonial__caption">
        {avatarProps && <Avatar {...avatarProps} alt="" aria-hidden="true" className="ui-testimonial__avatar" />}
        <span className="ui-testimonial__identity">
          <span className="ui-testimonial__author">{author}</span>
          {authorRole && <span className="ui-testimonial__role">{authorRole}</span>}
        </span>
        {context && <span className="ui-testimonial__context">{context}</span>}
      </figcaption>
    </figure>
  )
}

export interface TestimonialItem {
  author: string
  authorRole?: string
  /** Stable React key when several items share an author. */
  id?: string
  avatarSrc?: string
  cite?: string
  context?: string
  initials?: string
  lang?: string
  quote: ReactNode
}

export type TestimonialGroupLayout = 'grid' | 'spotlight'

export interface TestimonialGroupProps extends Omit<ComponentPropsWithoutRef<'div'>, 'role'> {
  /** Renders Testimonial children from data. Without items, children are used. */
  items?: readonly TestimonialItem[]
  /** Accessible region name. The group is a landmark only when a label is provided. */
  label?: string
  /** Spotlight features the first testimonial; grid gives every testimonial equal weight. */
  layout?: TestimonialGroupLayout
}

type TestimonialGroupStyle = CSSProperties & Partial<Record<'--ui-testimonial-count' | '--ui-testimonial-rows', number>>

export const TestimonialGroup = ({
  children,
  className,
  items,
  label,
  layout = 'spotlight',
  style,
  ...props
}: TestimonialGroupProps) => {
  const resolvedLayout: TestimonialGroupLayout = layout === 'grid' ? 'grid' : 'spotlight'
  const resolvedLabel = label?.trim() ? label.trim() : undefined

  // Children rely on the stylesheet's :has() row fallback; data items set the exact count.
  const groupStyle: TestimonialGroupStyle | undefined = items
    ? { '--ui-testimonial-count': items.length, '--ui-testimonial-rows': Math.max(1, items.length - 1), ...style }
    : style

  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the element gets role="region" when labelled from a conditional role, which this rule can't resolve.
    <div
      {...props}
      aria-label={resolvedLabel}
      className={composeClassName('ui-testimonial-group', className)}
      data-layout={resolvedLayout}
      role={resolvedLabel ? 'region' : undefined}
      style={groupStyle}
    >
      {items
        ? items.map(({ id, quote, ...item }, index) => (
            <Testimonial key={id ?? item.author} {...item} featured={resolvedLayout === 'spotlight' && index === 0}>
              {typeof quote === 'string' ? <p>{quote}</p> : quote}
            </Testimonial>
          ))
        : children}
    </div>
  )
}
