'use client'

import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type Ref
} from 'react'

import { composeRefs, glassClass, type LumenGlassProp } from './primitive-surface.js'

export type { LumenGlassProp } from './primitive-surface.js'

type ButtonSize = 'default' | 'icon' | 'lg' | 'sm'

type ButtonVariant = 'default' | 'destructive' | 'ghost' | 'link' | 'outline' | 'secondary'

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  asChild?: boolean
  loading?: boolean
  size?: ButtonSize
  tone?: 'danger' | 'success'
  variant?: ButtonVariant
}

export interface ButtonChildProps extends HTMLAttributes<HTMLElement> {
  'data-slot'?: string
  ref?: Ref<HTMLElement> | undefined
}

const blockSlottedClick = (event: ReactMouseEvent<HTMLElement>): void => {
  event.preventDefault()

  event.stopPropagation()
}

const blockSlottedKey = (event: KeyboardEvent<HTMLElement>): void => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()

    event.stopPropagation()
  }
}

const composeOptionalHandlers = <Event,>(
  first: ((event: Event) => void) | undefined,
  second: ((event: Event) => void) | undefined
): ((event: Event) => void) | undefined => {
  if (!first) return second

  if (!second) return first

  return event => {
    first(event)

    second(event)
  }
}

const slottedBehavior = (disabled: boolean, props: ButtonProps, child: ButtonChildProps) => {
  if (disabled) return { onClickCapture: blockSlottedClick, onKeyDownCapture: blockSlottedKey, tabIndex: -1 }

  return {
    onClickCapture: composeOptionalHandlers(child.onClickCapture, props.onClickCapture),
    onKeyDownCapture: composeOptionalHandlers(child.onKeyDownCapture, props.onKeyDownCapture),
    tabIndex: props.tabIndex ?? child.tabIndex
  }
}

interface SlottedButtonProps {
  children: ButtonProps['children']
  className: string
  disabled: boolean
  loading: boolean
  forwardedRef: ButtonProps['ref']
  props: ButtonProps
}

const SlottedButton = ({ children, className, disabled, loading, forwardedRef, props }: SlottedButtonProps) => {
  if (!isValidElement<ButtonChildProps>(children)) {
    throw new TypeError('Button with asChild requires exactly one React element child.')
  }

  const ChildComponent = children.type

  return (
    <ChildComponent
      {...children.props}
      {...props}
      {...slottedBehavior(disabled, props, children.props)}
      aria-busy={loading ? true : (props['aria-busy'] ?? children.props['aria-busy'])}
      aria-disabled={disabled ? true : (props['aria-disabled'] ?? children.props['aria-disabled'])}
      className={composeClassName(className, children.props.className)}
      data-slot="button"
      onBlur={composeOptionalHandlers(children.props.onBlur, props.onBlur)}
      onClick={composeOptionalHandlers(children.props.onClick, props.onClick)}
      onFocus={composeOptionalHandlers(children.props.onFocus, props.onFocus)}
      onKeyDown={composeOptionalHandlers(children.props.onKeyDown, props.onKeyDown)}
      onKeyUp={composeOptionalHandlers(children.props.onKeyUp, props.onKeyUp)}
      ref={composeRefs(forwardedRef as Ref<HTMLElement>, children.props.ref)}
    >
      {loading && <span aria-hidden="true" className="ui-spinner" />}
      <span className="ui-button__content">{children.props.children}</span>
    </ChildComponent>
  )
}

const buttonClassName = (
  className: string | undefined,
  disabledClass: boolean,
  loading: boolean,
  size: ButtonSize,
  variant: ButtonVariant,
  tone: ButtonProps['tone']
): string =>
  composeClassName(
    'ui-button',
    tone && `ui-button--tone-${tone}`,
    `ui-button--${variant}`,
    size === 'default' ? 'ui-button--default-size' : `ui-button--${size}`,
    disabledClass && 'ui-button--disabled',
    loading && 'ui-button--loading',
    className
  )

export const Button = ({
  asChild = false,
  children,
  className,
  disabled,
  loading = false,
  ref,
  size = 'default',
  type = 'button',
  tone,
  variant = 'default',
  ...props
}: ButtonProps) => {
  const isDisabled = disabled === true || loading
  // A native button styles through `:disabled`, which follows the attribute when a script toggles
  // it. Only a slotted child, which may not support `disabled`, needs the class.
  const classes = buttonClassName(className, asChild && isDisabled, loading, size, variant, tone)

  if (asChild)
    return (
      <SlottedButton className={classes} disabled={isDisabled} loading={loading} forwardedRef={ref} props={props}>
        {children}
      </SlottedButton>
    )

  return (
    <button
      aria-busy={loading || undefined}
      className={classes}
      data-slot="button"
      disabled={isDisabled}
      ref={ref}
      type={type}
      {...props}
    >
      {loading && <span aria-hidden="true" className="ui-spinner" />}
      <span className="ui-button__content">{children}</span>
    </button>
  )
}

export interface CollapsibleProps extends ComponentPropsWithoutRef<'details'> {
  /** Disclosure indicator. Omit it to inherit the parent Accordion icon, or the chevron. */
  icon?: 'chevron' | 'none' | 'plus'
}

export const Collapsible = ({ className, icon, ...props }: CollapsibleProps) => (
  <details
    className={composeClassName('ui-collapsible', icon !== undefined && `ui-collapsible--icon-${icon}`, className)}
    data-ui-collapsible
    {...props}
  />
)

export interface EmptyProps extends ComponentPropsWithoutRef<'section'> {
  glass?: LumenGlassProp
  variant?: 'compact' | 'default'
}

export const Empty = ({ className, glass = false, variant = 'default', ...props }: EmptyProps) => (
  <section
    className={composeClassName(
      'ui-empty',
      variant === 'compact' && 'ui-empty--compact',
      glassClass('ui-empty', glass),
      className
    )}
    data-variant={variant}
    {...props}
  />
)

export type KbdProps = ComponentPropsWithoutRef<'kbd'>

export const Kbd = ({ className, ...props }: KbdProps) => (
  <kbd className={composeClassName('ui-kbd', className)} {...props} />
)

export type SearchFieldProps = ComponentPropsWithRef<'input'>

export const SearchField = ({ className, ref, type = 'search', ...props }: SearchFieldProps) => (
  <input className={composeClassName('ui-input ui-search-field', className)} ref={ref} type={type} {...props} />
)

export type LinkProps = ComponentPropsWithRef<'a'> & {
  newTab?: boolean
  variant?: 'default' | 'inherit'
}

export const Link = ({ className, newTab = false, ref, rel, target, variant = 'default', ...props }: LinkProps) => (
  <a
    className={composeClassName('ui-link', variant === 'inherit' && 'ui-link--inherit', className)}
    data-slot="link"
    data-variant={variant}
    ref={ref}
    rel={newTab ? [...new Set(`${rel ?? ''} noopener noreferrer`.trim().split(/\s+/))].join(' ') : rel}
    target={newTab ? '_blank' : target}
    {...props}
  />
)

export type SkipLinkProps = ComponentPropsWithoutRef<'a'>

export const SkipLink = ({ className, ...props }: SkipLinkProps) => (
  <a className={composeClassName('ui-skip-link', className)} {...props} />
)
