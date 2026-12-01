import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithRef } from 'react'

export type LabelProps = ComponentPropsWithRef<'label'>

export const Label = ({ className, ...props }: LabelProps) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: Label is a primitive; consumers associate it with htmlFor or by nesting a control.
  <label className={composeClassName('ui-label', className)} {...props} />
)
