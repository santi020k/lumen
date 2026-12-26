'use client'

import { type RefObject, useEffect } from 'react'

type DotBinder =
  | 'bindLumenDotChart'
  | 'bindLumenDotCursor'
  | 'bindLumenDotEffect'
  | 'bindLumenDotField'
  | 'bindLumenDotFlow'
  | 'bindLumenDotGlobe'
  | 'bindLumenDotImage'
  | 'bindLumenDotProgress'
  | 'bindLumenDotShape'
  | 'bindLumenDotSurface'
  | 'bindLumenDotVeil'
  | 'bindLumenDotWave'
  | 'bindLumenSecretValueDots'
  | 'bindLumenWorldMapDots'

/** Loads the canvas code once a dot component mounts, so pages without one never download it. */
export const useDots = <Root extends HTMLElement>(
  ref: RefObject<Root | null>,
  binder: DotBinder,
  enabled = true
): void => {
  useEffect(() => {
    const root = ref.current

    if (!root || !enabled) return

    let active = true
    let cleanup: (() => void) | undefined

    const start = async (): Promise<void> => {
      try {
        const dots = await import('@santi020k/lumen-core/dots')

        if (active) cleanup = dots[binder](root)
      } catch {
        // Without the canvas code the lattice, the text or the finished content is still there.
      }
    }

    void start()

    return () => {
      active = false

      cleanup?.()
    }
  }, [binder, enabled, ref])
}
