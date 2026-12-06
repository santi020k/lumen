import { type RefObject, useEffect, useLayoutEffect, useState } from 'react'

const nativeSelector = '[data-ui-select-native]'
const interactiveSelector = 'a[href], button, input, select, textarea, summary, [contenteditable="true"]'

const getNativeSelect = (root: HTMLElement | null): HTMLSelectElement | null =>
  root?.querySelector<HTMLSelectElement>(nativeSelector) ?? null

// A wrapping label contains the select itself, so its trigger text and options stay out of the name.
const getLabelText = (node: Node, root: HTMLElement): string => {
  if (node === root) return ''

  if (!node.contains(root)) return node.textContent ?? ''

  return [...node.childNodes].map(child => getLabelText(child, root)).join(' ')
}

const collapseWhitespace = (text: string): string => text.split(/\s+/u).filter(Boolean).join(' ')

const readNativeLabel = (root: HTMLElement, labels: readonly HTMLLabelElement[]): string | undefined => {
  const text = collapseWhitespace(labels.map(label => getLabelText(label, root)).join(' '))

  return text || undefined
}

const getActivatedLabel = (
  event: Event,
  root: HTMLElement,
  native: HTMLSelectElement
): HTMLLabelElement | undefined => {
  const ElementType = root.ownerDocument.defaultView?.Element
  const { target } = event

  if (!ElementType || !(target instanceof ElementType) || root.contains(target)) return undefined

  const label = target.closest('label')

  if (label?.control !== native) return undefined

  // Interactive content inside a label keeps its own activation, as with native labels.
  const interactive = target.closest(interactiveSelector)

  return interactive && label.contains(interactive) ? undefined : label
}

/**
 * Names the visible trigger from labels associated with the hidden native select and keeps label
 * activation on the trigger, so the browser's own picker never opens over the styled listbox.
 */
export const useSelectNativeLabels = (
  rootRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null>,
  selectId: string
): string | undefined => {
  const [label, setLabel] = useState<string | undefined>(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: labels are looked up by the select id, so they are rebound when it changes.
  useLayoutEffect(() => {
    const root = rootRef.current

    if (!root) return

    let labels: HTMLLabelElement[] = []
    const MutationObserverType = root.ownerDocument.defaultView?.MutationObserver

    const sync = (): void => {
      const next = readNativeLabel(root, labels)

      setLabel(previous => (previous === next ? previous : next))
    }

    // Labels live outside the component, so translated or edited label text is observed directly.
    const observer = MutationObserverType ? new MutationObserverType(sync) : undefined

    // Labels rendered after the select, such as by a later sibling or portal, resolve on trigger focus.
    const collect = (): void => {
      const next = [...(getNativeSelect(root)?.labels ?? [])]

      if (next.length !== labels.length || next.some((item, index) => item !== labels[index])) {
        labels = next

        observer?.disconnect()

        for (const item of labels) {
          observer?.observe(item, { characterData: true, childList: true, subtree: true })
        }
      }

      sync()
    }

    collect()

    const trigger = triggerRef.current

    trigger?.addEventListener('focus', collect)

    return () => {
      observer?.disconnect()

      trigger?.removeEventListener('focus', collect)
    }
  }, [rootRef, selectId, triggerRef])

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const { ownerDocument } = root

    const activateLabel = (event: Event): void => {
      const native = getNativeSelect(root)

      if (!native || !getActivatedLabel(event, root, native)) return

      event.preventDefault()

      if (!native.disabled) triggerRef.current?.focus({ preventScroll: true })
    }

    ownerDocument.addEventListener('click', activateLabel, true)

    return () => {
      ownerDocument.removeEventListener('click', activateLabel, true)
    }
  }, [rootRef, triggerRef])

  return label
}
