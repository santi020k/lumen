import { createContext, use, useMemo } from 'react'
import type { LumenSafeAreaInsets } from './overlay-components.js'

export const SafeAreaContext = createContext<LumenSafeAreaInsets>({})

const inset = (value: number | undefined) => (value && Number.isFinite(value) ? Math.max(0, value) : 0)

/** Inherit omitted edges. Pass zero for an edge a parent has already consumed. */
export function useLumenSafeAreaInsets(overrides?: LumenSafeAreaInsets): Required<LumenSafeAreaInsets> {
  const parent = use(SafeAreaContext)
  const top = overrides?.top ?? parent.top
  const bottom = overrides?.bottom ?? parent.bottom
  const left = overrides?.left ?? parent.left
  const right = overrides?.right ?? parent.right
  return useMemo(
    () => ({ top: inset(top), bottom: inset(bottom), left: inset(left), right: inset(right) }),
    [top, bottom, left, right]
  )
}
