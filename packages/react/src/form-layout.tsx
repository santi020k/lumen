import { type LumenHeadingLevel, resolveLumenHeadingLevel } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, createElement, type ReactNode, useId } from 'react'

const hasContent = (content: ReactNode): boolean =>
  content !== undefined && content !== null && content !== false && content !== ''

export interface FieldGroupProps extends ComponentPropsWithRef<'fieldset'> {
  /** Visible name of the group. Without one, pass `aria-label` or `aria-labelledby`. */
  legend?: ReactNode
}

/** Related fields in one frame. Give a Field `span="half"` or `span="third"` to share a row. */
export const FieldGroup = ({ children, className, legend, ...props }: FieldGroupProps) => (
  <fieldset className={composeClassName('ui-field-group', className)} data-slot="field-group" {...props}>
    {hasContent(legend) && <legend data-slot="field-group-legend">{legend}</legend>}
    <div data-slot="field-group-fields">{children}</div>
  </fieldset>
)

export interface ChoiceListProps extends ComponentPropsWithRef<'fieldset'> {
  /** Visible question or name of the choices. Without one, pass `aria-label` or `aria-labelledby`. */
  legend?: ReactNode
}

/** CheckboxCard or RadioCard choices as rows in one frame, with the control at the end of each row. */
export const ChoiceList = ({ children, className, legend, ...props }: ChoiceListProps) => (
  <fieldset className={composeClassName('ui-choice-list', className)} data-slot="choice-list" {...props}>
    {hasContent(legend) && <legend data-slot="choice-list-legend">{legend}</legend>}
    <div data-slot="choice-list-items">{children}</div>
  </fieldset>
)

export interface FormSectionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** Supporting sentence under the title. */
  description?: ReactNode
  /** Heading element for the title. Defaults to 2; invalid values clamp to 1-6. */
  headingLevel?: LumenHeadingLevel
  /** Names the section and its fields. */
  title: ReactNode
}

/** A titled part of a form. Its text sits beside the fields in wide containers and above them in narrow ones. */
export const FormSection = ({
  children,
  className,
  description,
  headingLevel,
  id,
  title,
  ...props
}: FormSectionProps) => {
  const generatedId = useId()
  const titleId = `${id ?? generatedId}-title`

  return (
    <section
      aria-labelledby={titleId}
      className={composeClassName('ui-form-section', className)}
      data-slot="form-section"
      id={id}
      {...props}
    >
      <div data-slot="form-section-header">
        {createElement(
          `h${resolveLumenHeadingLevel(headingLevel, 2)}`,
          { 'data-slot': 'form-section-title', id: titleId },
          title
        )}
        {hasContent(description) && <p data-slot="form-section-description">{description}</p>}
      </div>
      <div data-slot="form-section-fields">{children}</div>
    </section>
  )
}

export interface FormActionsProps extends ComponentPropsWithRef<'div'> {
  /**
   * Short state before the actions, such as "Unsaved changes". Changes are announced politely; pass an
   * empty string while there is nothing to say.
   */
  status?: ReactNode
  /** Keeps the actions at the bottom of the viewport while the form scrolls. */
  sticky?: boolean
}

/** The form's closing row: an optional status, then its buttons. */
export const FormActions = ({ children, className, status, sticky = false, ...props }: FormActionsProps) => (
  <div
    className={composeClassName('ui-form-actions', sticky && 'ui-form-actions--sticky', className)}
    data-slot="form-actions"
    {...props}
  >
    {status !== undefined && status !== null && (
      <p data-slot="form-actions-status" role="status">
        {status}
      </p>
    )}
    {children}
  </div>
)
