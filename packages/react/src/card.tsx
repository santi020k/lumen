import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, type ComponentPropsWithRef, createElement, type ElementType } from 'react'

import { withLumenTransitionName } from './shared-transition.js'

// Card lives apart from server-components so `@santi020k/lumen-react/components/card` loads only
// tokens and React, not the helpers the other server components need.

export type LumenGlassProp = boolean | 'strong' | 'subtle'

export type LumenPrimitiveProps<T extends ElementType = 'div'> = {
  as?: T
} & Omit<ComponentPropsWithRef<T>, 'as'>

type PrimitiveProps = ComponentPropsWithoutRef<'div'> & {
  [key: string]: unknown
  as?: ElementType
}

const Primitive = ({
  as,
  className,
  style,
  transitionName,
  uiClassName,
  ...props
}: PrimitiveProps & { transitionName?: string; uiClassName: string }) => {
  const tag = as ?? 'div'
  const safeClassName = typeof className === 'string' ? className : undefined
  const resolvedStyle = withLumenTransitionName(style, transitionName)

  return createElement(tag, {
    className: composeClassName(uiClassName, safeClassName),
    ...props,
    ...(resolvedStyle ? { style: resolvedStyle } : {})
  })
}

const glassIntensityClass = (glass?: LumenGlassProp) =>
  glass === 'subtle' ? 'ui-glass-subtle' : glass === 'strong' && 'ui-glass-strong'

type CardVariant = 'default' | 'interactive' | 'muted' | 'unstyled'

export type CardProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T> & {
  'data-variant'?: CardVariant
  density?: 'comfortable' | 'compact' | 'spacious'
  glass?: LumenGlassProp
  /**
   * Names the element for shared-element view transitions. The element with the same name on the
   * next page or view morphs from this one; names must be unique on a page.
   */
  transitionName?: string
  variant?: CardVariant
}

export const Card = <T extends ElementType = 'div'>({
  as,
  className,
  density = 'comfortable',
  glass = false,
  variant = 'default',
  ...props
}: CardProps<T>) => (
  <Primitive
    {...(as ? { as } : {})}
    className={composeClassName(
      `ui-card--${density}`,
      variant === 'muted' && 'ui-card--muted',
      variant === 'interactive' && 'ui-card--interactive',
      variant === 'unstyled' && 'ui-card--unstyled',
      glass && composeClassName('ui-card--glass', glassIntensityClass(glass)),
      className
    )}
    data-density={density}
    data-slot="card"
    data-variant={variant}
    {...props}
    uiClassName="ui-card"
  />
)

export type CardHeaderProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>

export const CardHeader = <T extends ElementType = 'div'>({ as, ...props }: CardHeaderProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="card-header" {...props} uiClassName="ui-card__header" />
)

export type CardTitleProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T> & {
  /**
   * Names the element for shared-element view transitions. The element with the same name on the
   * next page or view morphs from this one; names must be unique on a page.
   */
  transitionName?: string
}

export const CardTitle = <T extends ElementType = 'div'>({ as, ...props }: CardTitleProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="card-title" {...props} uiClassName="ui-card__title" />
)

export type CardDescriptionProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>

export const CardDescription = <T extends ElementType = 'div'>({ as, ...props }: CardDescriptionProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="card-description" {...props} uiClassName="ui-card__description" />
)

export type CardContentProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>

export const CardContent = <T extends ElementType = 'div'>({ as, ...props }: CardContentProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="card-content" {...props} uiClassName="ui-card__content" />
)

export type CardFooterProps<T extends ElementType = 'div'> = LumenPrimitiveProps<T>

export const CardFooter = <T extends ElementType = 'div'>({ as, ...props }: CardFooterProps<T>) => (
  <Primitive {...(as ? { as } : {})} data-slot="card-footer" {...props} uiClassName="ui-card__footer" />
)
