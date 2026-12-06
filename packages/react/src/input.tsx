import type { LumenControlVisualSize } from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import type { ComponentPropsWithRef } from 'react'

// Input lives apart from server-components so `@santi020k/lumen-react/components/input` loads only
// tokens and React, not the helpers the other server components need.

export interface InputProps extends ComponentPropsWithRef<'input'> {
  visualSize?: LumenControlVisualSize
}

export const Input = ({ className, ref, type = 'text', visualSize = 'default', ...props }: InputProps) => (
  <input
    className={composeClassName(
      'ui-input',
      visualSize === 'sm' && 'ui-input--sm',
      visualSize === 'lg' && 'ui-input--lg',
      className
    )}
    ref={ref}
    type={type}
    {...props}
  />
)
