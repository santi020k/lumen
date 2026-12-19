import { lumenSharedTransitionClass, normalizeLumenTransitionName } from '@santi020k/lumen-core/shared-transition'
import type { CSSProperties } from 'react'

/**
 * Adds a shared-element view-transition name to a style, or returns the style unchanged when the
 * name is unset or unusable. The element's own declarations come last, so they still win.
 */
export const withLumenTransitionName = (
  style: CSSProperties | undefined,
  name: string | undefined
): CSSProperties | undefined => {
  const ident = normalizeLumenTransitionName(name)

  return ident ? { viewTransitionClass: lumenSharedTransitionClass, viewTransitionName: ident, ...style } : style
}
