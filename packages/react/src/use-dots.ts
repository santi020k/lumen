'use client'

import type { RefObject } from 'react'

import { useDotModule } from './use-dot-module.js'

type DotBinder =
  | 'bindLumenDotChart'
  | 'bindLumenDotCursor'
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

const loadDots = () => import('@santi020k/lumen-core/dots')

/** Loads the canvas code once a dot component mounts, so pages without one never download it. */
export const useDots = <Root extends HTMLElement>(
  ref: RefObject<Root | null>,
  binder: DotBinder,
  enabled = true
): void => {
  useDotModule(ref, loadDots, binder, enabled)
}
