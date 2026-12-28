'use client'

import { bindLumenLiquidButton } from '@santi020k/lumen-core/liquid-button'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type HTMLAttributes,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type Ref,
  type RefCallback,
  useMemo
} from 'react'

import { composeRefs, glassClass, type LumenGlassProp } from './primitive-surface.js'

export type { LumenGlassProp } from './primitive-surface.js'

type ButtonSize = 'default' | 'icon' | 'lg' | 'sm'

type ButtonVariant =
  | 'dashed'
  | 'default'
  | 'destructive'
  | 'ghost'
  | 'iris'
  | 'launch'
  | 'link'
  | 'orbit'
  | 'outline'
  | 'raised'
  | 'secondary'
  | 'shine'
  | 'soft'
  | 'wave'

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  asChild?: boolean
  /** Adds the liquid press highlight. It changes no events or semantics. */
  liquid?: boolean
  /** Adds the trailing Lumen icon motion. Combines with any variant and the other effects. */
  launch?: boolean
  loading?: boolean
  /** Adds the rotating gradient border. Combines with any variant and the other effects. */
  orbit?: boolean
  /** Fully rounded ends. Omit it to keep the theme's button radius. */
  shape?: 'pill'
  /** Adds the diagonal glint. Combines with any variant and the other effects. */
  shine?: boolean
  size?: ButtonSize
  tone?: 'danger' | 'success'
  variant?: ButtonVariant
}

export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  'aria-label': string
}

/** The icon-size Button with a required accessible name. */
export const IconButton = (props: IconButtonProps) => {
  if (typeof props['aria-label'] !== 'string' || !props['aria-label'].trim()) {
    throw new TypeError('IconButton requires a non-empty aria-label.')
  }
  return <Button {...props} size="icon" />
}

export interface ButtonChildProps extends HTMLAttributes<HTMLElement> {
  'data-slot'?: string
  ref?: Ref<HTMLElement> | undefined
}

// Blocks activation in the capture phase, before any consumer handler runs. Canceling the click
// also cancels a submit button's form submission, including implicit submission from a text field,
// which the browser performs as a click on the form's default button.
const blockActivation = (event: ReactMouseEvent<HTMLElement>): void => {
  event.preventDefault()

  event.stopPropagation()
}

const blockActivationKey = (event: KeyboardEvent<HTMLElement>): void => {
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

const slottedBehavior = (disabled: boolean, loading: boolean, props: ButtonProps, child: ButtonChildProps) => {
  if (disabled) return { onClickCapture: blockActivation, onKeyDownCapture: blockActivationKey, tabIndex: -1 }

  // A loading child keeps its place in the tab order so keyboard focus survives the request.
  if (loading)
    return {
      onClickCapture: blockActivation,
      onKeyDownCapture: blockActivationKey,
      tabIndex: props.tabIndex ?? child.tabIndex
    }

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
  liquid: boolean
  loading: boolean
  forwardedRef: ButtonProps['ref']
  props: ButtonProps
}

const liquidAttributes = (liquid: boolean) => (liquid ? { 'data-ui-liquid': 'true' } : undefined)

/**
 * A stable React 19 callback ref that binds the liquid press highlight to the rendered element. React
 * runs the returned cleanup when the element detaches, so a replaced `asChild` child is rebound.
 */
const bindLiquidRef: RefCallback<HTMLElement> = element => (element ? bindLumenLiquidButton(element) : undefined)

// Use one native button across changes so enabling the wave never moves keyboard focus.
const NativeButton = ({ liquid, ref, ...props }: ComponentPropsWithRef<'button'> & { liquid: boolean }) => {
  const mergedRef = useMemo(
    () => composeRefs<HTMLButtonElement>(ref, liquid ? bindLiquidRef : undefined),
    [ref, liquid]
  )
  return <button {...props} ref={mergedRef} {...liquidAttributes(liquid)} />
}

const SlottedButton = ({ children, className, disabled, liquid, loading, forwardedRef, props }: SlottedButtonProps) => {
  const childRef = isValidElement<ButtonChildProps>(children) ? children.props.ref : undefined
  // Memoized so an unchanged ref set keeps the same merged ref and the liquid binding survives rerenders.
  const mergedRef = useMemo(
    () => composeRefs(forwardedRef as Ref<HTMLElement>, childRef, liquid ? bindLiquidRef : undefined),
    [childRef, forwardedRef, liquid]
  )

  if (!isValidElement<ButtonChildProps>(children)) {
    throw new TypeError('Button with asChild requires exactly one React element child.')
  }

  const ChildComponent = children.type

  return (
    <ChildComponent
      {...children.props}
      {...props}
      {...slottedBehavior(disabled, loading, props, children.props)}
      aria-busy={loading ? true : (props['aria-busy'] ?? children.props['aria-busy'])}
      aria-disabled={disabled || loading ? true : (props['aria-disabled'] ?? children.props['aria-disabled'])}
      className={composeClassName(className, children.props.className)}
      data-slot="button"
      onBlur={composeOptionalHandlers(children.props.onBlur, props.onBlur)}
      onClick={composeOptionalHandlers(children.props.onClick, props.onClick)}
      onFocus={composeOptionalHandlers(children.props.onFocus, props.onFocus)}
      onKeyDown={composeOptionalHandlers(children.props.onKeyDown, props.onKeyDown)}
      onKeyUp={composeOptionalHandlers(children.props.onKeyUp, props.onKeyUp)}
      ref={mergedRef}
      {...liquidAttributes(liquid)}
    >
      {loading && <span aria-hidden="true" className="ui-spinner" />}
      <span className="ui-button__content">{children.props.children}</span>
    </ChildComponent>
  )
}

interface ButtonEffects {
  launch: boolean
  orbit: boolean
  shine: boolean
}

const buttonClassName = (
  className: string | undefined,
  disabledClass: boolean,
  loading: boolean,
  size: ButtonSize,
  variant: ButtonVariant,
  tone: ButtonProps['tone'],
  shape: ButtonProps['shape'],
  effects: ButtonEffects
): string =>
  composeClassName(
    'ui-button',
    tone && `ui-button--tone-${tone}`,
    `ui-button--${variant}`,
    size === 'default' ? 'ui-button--default-size' : `ui-button--${size}`,
    shape === 'pill' && 'ui-button--pill',
    effects.orbit && 'ui-button--effect-orbit',
    effects.shine && 'ui-button--effect-shine',
    effects.launch && 'ui-button--effect-launch',
    disabledClass && 'ui-button--disabled',
    loading && 'ui-button--loading',
    className
  )

export const Button = ({
  asChild = false,
  children,
  className,
  disabled,
  launch = false,
  liquid = false,
  loading = false,
  orbit = false,
  ref,
  shape,
  shine = false,
  size = 'default',
  type = 'button',
  tone,
  variant = 'default',
  ...props
}: ButtonProps) => {
  const isDisabled = disabled === true
  const isLiquid = liquid
  // A native button styles through `:disabled`, which follows the attribute when a script toggles
  // it. Only a slotted child, which may not support `disabled`, needs the class.
  const classes = buttonClassName(className, asChild && isDisabled, loading, size, variant, tone, shape, {
    launch,
    orbit,
    shine
  })

  if (asChild)
    return (
      <SlottedButton
        className={classes}
        disabled={isDisabled}
        liquid={isLiquid}
        loading={loading}
        forwardedRef={ref}
        props={props}
      >
        {children}
      </SlottedButton>
    )

  // Loading uses aria-disabled rather than the native attribute: the browser drops focus from a
  // disabled button, so a keyboard user would land on the page body mid-request. Activation is
  // blocked here instead, and an explicit `disabled` stays native.
  return (
    <NativeButton
      className={classes}
      data-slot="button"
      disabled={isDisabled}
      liquid={isLiquid}
      ref={ref}
      type={type}
      {...props}
      aria-busy={loading ? true : props['aria-busy']}
      aria-disabled={loading ? true : props['aria-disabled']}
      onClickCapture={loading ? blockActivation : props.onClickCapture}
    >
      {loading && <span aria-hidden="true" className="ui-spinner" />}
      <span className="ui-button__content">{children}</span>
    </NativeButton>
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
