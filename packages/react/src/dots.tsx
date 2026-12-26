'use client'

import {
  createLumenDotStatusModel,
  type LumenDotDensity,
  type LumenDotFieldPattern,
  type LumenDotStatus,
  type LumenDotStatusPattern,
  type LumenDotStatusSize,
  type LumenDotStatusTone,
  type LumenDotSurfaceStatus,
  type LumenDotTone,
  type LumenDotVeilLabels,
  normalizeLumenDotCount,
  resolveLumenDotVeilLabels
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, type CSSProperties, useId, useMemo, useRef, useState } from 'react'

import { Button } from './editorial-controls.js'
import { useDots } from './use-dots.js'

export interface DotFieldProps extends ComponentPropsWithoutRef<'div'> {
  /** Fills the parent and stays behind its content instead of wrapping content of its own. */
  backdrop?: boolean
  /** Keeps dots away from text and pictures. */
  calm?: boolean
  density?: LumenDotDensity
  /** Lets the pointer push dots and clicks send ripples. */
  interactive?: boolean
  /** The default lattice, a three-dimensional knot or orbit, or a wide wave. */
  pattern?: LumenDotFieldPattern
  /** Ambient motion multiplier, from 0.25 to 2. */
  speed?: number
  tone?: LumenDotTone
}

/** A lattice of dots with a slow wave through it, for heroes and empty areas. */
export const DotField = ({
  backdrop = false,
  calm = true,
  children,
  className,
  density = 'medium',
  interactive = true,
  pattern,
  speed,
  tone = 'brand',
  ...props
}: DotFieldProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotField')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-field', className)}
      data-backdrop={backdrop ? '' : undefined}
      data-calm={calm}
      data-density={density}
      data-interactive={interactive}
      data-pattern={pattern}
      data-slot="dot-field"
      data-speed={speed}
      data-tone={tone}
    >
      <span aria-hidden="true" className="ui-dot-field__dots" data-slot="dot-field-dots" />
      {children}
    </div>
  )
}

export interface DotSurfaceProps extends ComponentPropsWithoutRef<'div'> {
  /** Text for assistive technology that says what the surface is doing, such as "Adding card". */
  label?: string
  /** `pending` scatters the surface, `ready` settles it into its children, `error` settles it in the danger color. */
  status?: LumenDotSurfaceStatus
  tone?: LumenDotTone
}

/** A surface that comes apart into dots while it is pending and settles into its content. */
export const DotSurface = ({
  children,
  className,
  label,
  status = 'pending',
  tone = 'brand',
  ...props
}: DotSurfaceProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotSurface')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-surface', className)}
      data-slot="dot-surface"
      data-status={status}
      data-tone={tone}
    >
      <div className="ui-dot-surface__content" data-slot="dot-surface-content">
        {children}
      </div>
      <span className="ui-sr-only" data-slot="dot-surface-status" role="status">
        {label}
      </span>
    </div>
  )
}

export interface DotVeilProps extends ComponentPropsWithoutRef<'div'> {
  /** Shows the content from the start when `open` is not set. */
  defaultOpen?: boolean
  /** Names what the veil covers, such as "the ending". The button text adds "Show" or "Hide". */
  label: string
  /** Replaces the button text. `{label}` stands for the label. */
  labels?: Partial<LumenDotVeilLabels>
  onOpenChange?: (open: boolean) => void
  /** Controls the veil. Update it from `onOpenChange`. */
  open?: boolean
  tone?: LumenDotTone
}

/**
 * Loose dots over a spoiler, a code or an answer until someone asks for it. The page still contains
 * the content, so this hides it from view and does not protect it; use `SecretValue` for a value
 * that must not be in the page.
 */
export const DotVeil = ({
  children,
  className,
  defaultOpen = false,
  id,
  label,
  labels,
  onOpenChange,
  open,
  tone = 'neutral',
  ...props
}: DotVeilProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const generatedId = useId()
  const contentId = `${id ?? generatedId}-content`
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const isOpen = open ?? localOpen
  const { hide, show } = resolveLumenDotVeilLabels(label, labels)

  useDots(ref, 'bindLumenDotVeil')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-veil', className)}
      data-slot="dot-veil"
      data-state={isOpen ? 'open' : 'closed'}
      data-tone={tone}
      id={id}
    >
      <div className="ui-dot-veil__frame" data-slot="dot-veil-frame">
        <div className="ui-dot-veil__content" data-slot="dot-veil-content" id={contentId}>
          {children}
        </div>
      </div>
      <Button
        aria-controls={contentId}
        aria-expanded={isOpen}
        className="ui-dot-veil__toggle"
        onClick={() => {
          setLocalOpen(!isOpen)

          onOpenChange?.(!isOpen)
        }}
        size="sm"
        variant="outline"
      >
        <span data-slot="dot-veil-toggle-label">{isOpen ? hide : show}</span>
      </Button>
    </div>
  )
}

type DotStepStyle = CSSProperties & { '--ui-dot-step'?: number; '--ui-dot-steps'?: number }

export interface DotStatusProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** Announced text for the current status. Without it the indicator is decorative. */
  label?: string
  pattern?: LumenDotStatusPattern
  size?: LumenDotStatusSize
  status?: LumenDotStatus
  /** `inherit` uses the text color, for buttons and other colored surfaces. */
  tone?: LumenDotStatusTone
}

/** A loader whose dots become the check or the cross. CSS animates it, so it needs no script. */
export const DotStatus = ({
  className,
  label,
  pattern = 'ripple',
  size = 'md',
  status = 'pending',
  tone = 'semantic',
  ...props
}: DotStatusProps) => {
  const { grid, groups, steps } = useMemo(() => createLumenDotStatusModel({ pattern, size }), [pattern, size])
  const stepsStyle: DotStepStyle = { '--ui-dot-steps': steps }

  return (
    <span
      {...props}
      className={composeClassName('ui-dot-status', className)}
      data-pattern={pattern}
      data-size={size}
      data-slot="dot-status"
      data-status={status}
      data-tone={tone}
    >
      <svg aria-hidden="true" focusable="false" style={stepsStyle} viewBox={`0 0 ${grid} ${grid}`}>
        {groups.map(group => {
          const stepStyle: DotStepStyle = { '--ui-dot-step': group.step }

          return (
            <path
              d={group.d}
              data-error={group.error ? '' : undefined}
              data-rest={group.step < 0 ? '' : undefined}
              data-success={group.success ? '' : undefined}
              key={`${group.step}-${group.error}-${group.success}`}
              style={stepStyle}
            />
          )
        })}
      </svg>
      {label !== undefined && (
        <span className="ui-sr-only" role="status">
          {label}
        </span>
      )}
    </span>
  )
}

export interface DotShapeProps extends ComponentPropsWithoutRef<'span'> {
  /** Exact number of dots, for example to show a count of people. Defaults to what the size needs. */
  count?: number
  /** Lets the pointer push the dots apart. */
  interactive?: boolean
  /** Names the shape. Needed for an SVG; text already names itself. */
  label?: string
  /** Text to draw in dots. Omit it and pass one inline `<svg>` to draw a mark. */
  text?: string
  tone?: LumenDotTone
}

/** Text or an inline SVG drawn in dots. A new value sends the same dots to the new shape. */
export const DotShape = ({
  children,
  className,
  count,
  interactive = true,
  label,
  text,
  tone = 'brand',
  ...props
}: DotShapeProps) => {
  const ref = useRef<HTMLSpanElement>(null)

  const naming = label === undefined ? {} : { 'aria-label': label, role: 'img' }

  useDots(ref, 'bindLumenDotShape')

  return (
    <span
      {...naming}
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-shape', className)}
      data-count={normalizeLumenDotCount(count)}
      data-interactive={interactive ? '' : undefined}
      data-slot="dot-shape"
      data-tone={tone}
    >
      {text === undefined ? (
        children
      ) : (
        <span className="ui-dot-shape__text" data-slot="dot-shape-text">
          {text}
        </span>
      )}
    </span>
  )
}
