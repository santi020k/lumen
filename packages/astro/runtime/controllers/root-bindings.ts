import { queryScope } from '../scope.js'

export interface RootBindingController {
  /** Releases every binding, as before an Astro view swap. */
  clear: () => void
  /** Binds each matching root in the scope once. */
  init: (scope: ParentNode) => void
}

/**
 * Binds each root that matches `selector` once. Roots that left the document are released before
 * the next pass, and every binding is released before an Astro view swap.
 */
export const createRootBindingController = (
  selector: string,
  bind: (root: HTMLElement) => () => void
): RootBindingController => {
  let bindings = new WeakMap<HTMLElement, () => void>()
  const roots = new Set<WeakRef<HTMLElement>>()

  const clear = (): void => {
    for (const reference of roots) {
      const root = reference.deref()

      if (root) bindings.get(root)?.()
    }

    roots.clear()

    bindings = new WeakMap()
  }

  const removeDetachedBindings = (): void => {
    for (const reference of roots) {
      const root = reference.deref()

      if (root?.isConnected) continue

      if (root) {
        bindings.get(root)?.()

        bindings.delete(root)
      }

      roots.delete(reference)
    }
  }

  const init = (scope: ParentNode): void => {
    removeDetachedBindings()

    for (const root of queryScope(scope, selector)) {
      if (bindings.has(root)) continue

      roots.add(new WeakRef(root))

      bindings.set(root, bind(root))
    }
  }

  if (typeof document !== 'undefined') document.addEventListener('astro:before-swap', clear)

  return { clear, init }
}
