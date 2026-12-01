import type { Ref } from 'react'

import { composeClassName } from '@santi020k/lumen-core/tokens'

export type LumenGlassProp = boolean | 'subtle' | 'strong'

const glassIntensityClass = (glass?: LumenGlassProp) => glass === 'subtle' ?
  'ui-glass-subtle' :
  glass === 'strong' && 'ui-glass-strong'

export const glassClass = (base: string, glass?: LumenGlassProp) => Boolean(glass) &&
  composeClassName(`${base}--glass`, glassIntensityClass(glass))

export type SurfaceVariant = 'default' | 'glass'

export type EventHandler<Event> = (event: Event) => void

export interface SurfaceProps {
  'data-surface'?: SurfaceVariant
  glass?: LumenGlassProp
}

export const resolveSurface = (glass?: LumenGlassProp): SurfaceVariant => glass ? 'glass' : 'default'

export const glassSurfaceClass = (
  base: string,
  glass?: LumenGlassProp
) => resolveSurface(glass) === 'glass' &&
  composeClassName(`${base}--glass`, glassIntensityClass(glass))

export const composeHandlers =
  <Event>(
    userHandler: EventHandler<Event> | undefined,
    lumenHandler: EventHandler<Event> | undefined
  ) => (event: Event) => {
    userHandler?.(event)

    lumenHandler?.(event)
  }

export const composeRefs = <T>(
  ...refs: (Ref<T> | undefined)[]
): Ref<T> | undefined => {
  const activeRefs = refs.filter(
    (ref): ref is NonNullable<Ref<T>> => ref !== null && ref !== undefined
  )

  if (activeRefs.length === 0) return undefined

  if (activeRefs.length === 1) return activeRefs[0]

  return (node: T | null) => {
    let hasCallbackCleanup = false
    const cleanups: (() => void)[] = []

    for (const ref of activeRefs) {
      if (typeof ref === 'function') {
        const cleanup = ref(node)

        if (typeof cleanup === 'function') {
          hasCallbackCleanup = true

          cleanups.push(cleanup)
        } else {
          cleanups.push(() => {
            ref(null)
          })
        }
      } else {
        ref.current = node

        cleanups.push(() => {
          ref.current = null
        })
      }
    }

    if (node !== null && hasCallbackCleanup) {
      return () => {
        for (const cleanup of cleanups) cleanup()
      }
    }

    return undefined
  }
}
