'use client'

import {
  commitLumenMotionPause,
  isLumenMotionPaused,
  lumenMotionStorageKey,
  observeLumenMotionPause,
  restoreLumenMotionPause
} from '@santi020k/lumen-core'
import { useCallback, useEffect, useSyncExternalStore } from 'react'

export interface MotionToggleOptions {
  /** localStorage key for the visitor's choice. Defaults to `lumen-motion`. */
  storageKey?: string | undefined
}

export interface MotionToggleController {
  /** Whether motion is paused for the whole page. */
  paused: boolean
  /** Pauses or resumes motion and saves the choice. */
  setPaused: (paused: boolean, source?: EventTarget) => void
}

const subscribeToMotion = (onChange: () => void): (() => void) =>
  observeLumenMotionPause(document.documentElement, onChange)

const readPaused = (): boolean => isLumenMotionPaused(document.documentElement)

const readServerPaused = (): boolean => false

/** Reads and changes the page-wide motion pause that every MotionToggle shares. */
export const useMotionToggle = ({
  storageKey = lumenMotionStorageKey
}: MotionToggleOptions = {}): MotionToggleController => {
  const paused = useSyncExternalStore(subscribeToMotion, readPaused, readServerPaused)

  useEffect(() => {
    restoreLumenMotionPause(document.documentElement, { storageKey })
  }, [storageKey])

  const setPaused = useCallback(
    (next: boolean, source?: EventTarget) => {
      commitLumenMotionPause(document.documentElement, next, { source, storageKey })
    },
    [storageKey]
  )

  return { paused, setPaused }
}
