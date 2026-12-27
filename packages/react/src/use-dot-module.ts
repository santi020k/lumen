'use client'

import { type RefObject, useEffect } from 'react'

type DotBind = (root: HTMLElement) => () => void

/**
 * Loads a canvas module once a dot component mounts and binds the named function to its root. Pass a
 * module-scope `load` so its identity stays stable and each entry point only pulls in its own module.
 */
export const useDotModule = <Root extends HTMLElement, Name extends string>(
  ref: RefObject<Root | null>,
  load: () => Promise<Readonly<Record<NoInfer<Name>, DotBind>>>,
  binder: Name,
  enabled = true
): void => {
  useEffect(() => {
    const root = ref.current

    if (!root || !enabled) return

    let active = true
    let cleanup: (() => void) | undefined

    const start = async (): Promise<void> => {
      try {
        const bind = (await load())[binder]

        if (active) cleanup = bind(root)
      } catch {
        // Without the canvas code the lattice, the text or the finished content is still there.
      }
    }

    void start()

    return () => {
      active = false

      cleanup?.()
    }
  }, [binder, enabled, load, ref])
}
