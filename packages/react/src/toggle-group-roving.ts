// cspell:words spinbutton
import { getLumenDirectionalKey } from '@santi020k/lumen-core'
import {
  type FocusEvent,
  type FocusEventHandler,
  type KeyboardEventHandler,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
  useCallback,
  useEffect,
  useRef
} from 'react'

const rovingGroupSelector = [
  '[data-ui-menubar]',
  '[data-ui-radio-group]',
  '[data-ui-toggle-group]',
  '[data-ui-toolbar]',
  'lumen-menubar',
  'lumen-radio-group',
  'lumen-toggle-group',
  'lumen-toolbar'
].join(', ')

const rovingItemSelector = '[data-ui-toggle], button, a[href], [role="button"], [role="menuitem"]'

const nestedInteractiveSelector = [
  'input',
  'textarea',
  'select',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="spinbutton"]',
  '[role="slider"]',
  '[role="listbox"]'
].join(', ')

const rovingKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'])
const forwardRovingKeys: readonly string[] = ['ArrowRight', 'ArrowDown']
const rovingObservedAttributes = ['disabled', 'hidden', 'inert', 'aria-disabled', 'data-ui-owner']

interface RovingGroupBindingState {
  activeItem: HTMLElement | null
  boundRoot: HTMLElement | null
  observer: MutationObserver | null
  ownsBound: boolean
}

const isElement = (node: unknown, root: HTMLElement): node is Element => {
  const ElementCtor = root.ownerDocument.defaultView?.Element ?? Element

  return node instanceof ElementCtor
}

const isHtmlElement = (node: unknown, root: HTMLElement): node is HTMLElement => {
  const HtmlElementCtor = root.ownerDocument.defaultView?.HTMLElement ?? HTMLElement

  return node instanceof HtmlElementCtor
}

const isForeignOwnedRoot = (root: HTMLElement): boolean => {
  const owner = root.closest('[data-ui-owner]')?.getAttribute('data-ui-owner') ?? null

  return owner !== null && owner !== 'react'
}

const hasNestedOwner = (root: HTMLElement, element: Element): boolean => {
  const ownerHost = element.closest('[data-ui-owner]')

  return ownerHost !== null && ownerHost !== root && root.contains(ownerHost)
}

const isOwnedRovingCandidate = (root: HTMLElement, item: HTMLElement): boolean =>
  item.closest(rovingGroupSelector) === root && !hasNestedOwner(root, item)

const isNestedInsideOwnedItem = (root: HTMLElement, item: HTMLElement): boolean => {
  let parent = item.parentElement

  while (parent && parent !== root) {
    if (parent.matches(rovingItemSelector) && isOwnedRovingCandidate(root, parent)) return true

    parent = parent.parentElement
  }

  return false
}

const getOwnedRovingItems = (root: HTMLElement): HTMLElement[] => {
  const candidates: HTMLElement[] = []

  for (const node of root.querySelectorAll(rovingItemSelector)) {
    if (isHtmlElement(node, root) && isOwnedRovingCandidate(root, node)) {
      candidates.push(node)
    }
  }

  return candidates.filter(item => !isNestedInsideOwnedItem(root, item))
}

const isHiddenOrInert = (element: Element): boolean => element.closest('[hidden], [inert]') !== null

const isDisabledRovingItem = (item: HTMLElement): boolean =>
  item.matches(':disabled') || (item.hasAttribute('disabled') && item.getAttribute('disabled') !== 'false')

const isNavigableRovingItem = (item: HTMLElement): boolean => !isDisabledRovingItem(item) && !isHiddenOrInert(item)

const isEnabledRovingItem = (item: HTMLElement): boolean =>
  isNavigableRovingItem(item) && item.getAttribute('aria-disabled') !== 'true'

const isVisibleNativeDisabled = (item: HTMLElement): boolean => item.matches(':disabled') && !isHiddenOrInert(item)

const isNestedInteractiveDescendant = (root: HTMLElement, target: Element, item: HTMLElement): boolean => {
  if (target === item) return false

  if (isHtmlElement(target, root) && target.isContentEditable) return true

  const nestedControl = target.closest(nestedInteractiveSelector)

  return nestedControl !== null && nestedControl !== item && item.contains(nestedControl)
}

const resolveOwnedRovingItem = (
  root: HTMLElement,
  rawTarget: EventTarget | null,
  items: readonly HTMLElement[]
): HTMLElement | null => {
  if (!isElement(rawTarget, root)) return null

  if (rawTarget.closest(rovingGroupSelector) !== root || hasNestedOwner(root, rawTarget)) return null

  const item = rawTarget.closest(rovingItemSelector)

  if (!isHtmlElement(item, root) || !items.includes(item)) return null

  if (isNestedInteractiveDescendant(root, rawTarget, item)) return null

  return item
}

const getScopeActiveElement = (root: HTMLElement): Element | null => {
  const rootNode = root.getRootNode()
  const ShadowRootCtor = root.ownerDocument.defaultView?.ShadowRoot

  if (ShadowRootCtor && rootNode instanceof ShadowRootCtor) return rootNode.activeElement

  return root.ownerDocument.activeElement
}

const isActiveNavigableItem = (item: HTMLElement | null, items: readonly HTMLElement[]): item is HTMLElement =>
  item !== null && items.includes(item) && isNavigableRovingItem(item)

const resolveFallbackRovingItem = (
  items: readonly HTMLElement[],
  currentActiveItem: HTMLElement | null
): HTMLElement | undefined => {
  if (currentActiveItem && items.includes(currentActiveItem) && isVisibleNativeDisabled(currentActiveItem)) {
    return currentActiveItem
  }

  return items.find(isVisibleNativeDisabled)
}

const resolveActiveRovingItem = (
  root: HTMLElement,
  items: readonly HTMLElement[],
  currentActiveItem: HTMLElement | null
): HTMLElement | undefined => {
  const focused = getScopeActiveElement(root)

  if (isHtmlElement(focused, root) && isActiveNavigableItem(focused, items)) return focused

  if (isActiveNavigableItem(currentActiveItem, items)) return currentActiveItem

  return (
    items.find(item => isNavigableRovingItem(item) && item.getAttribute('tabindex') === '0') ??
    items.find(isEnabledRovingItem) ??
    items.find(isNavigableRovingItem) ??
    resolveFallbackRovingItem(items, currentActiveItem)
  )
}

const applyRovingTabIndex = (items: readonly HTMLElement[], activeItem: HTMLElement | undefined): void => {
  for (const item of items) {
    const desiredTabIndex = item === activeItem ? 0 : -1

    if (item.getAttribute('tabindex') !== String(desiredTabIndex)) {
      item.tabIndex = desiredTabIndex
    }
  }
}

const syncRovingGroupTabStops = (root: HTMLElement, binding: RovingGroupBindingState): void => {
  const items = getOwnedRovingItems(root)

  if (items.length === 0) {
    binding.activeItem = null

    return
  }

  const activeItem = resolveActiveRovingItem(root, items, binding.activeItem)

  binding.activeItem = activeItem ?? null
  applyRovingTabIndex(items, activeItem)
}

const teardownRovingGroupBinding = (binding: RovingGroupBindingState): void => {
  binding.observer?.disconnect()
  binding.observer = null

  if (binding.boundRoot && binding.ownsBound) {
    delete binding.boundRoot.dataset.uiBound
  }

  binding.boundRoot = null
  binding.ownsBound = false
  binding.activeItem = null
}

const attachRovingGroupBinding = (root: HTMLElement, binding: RovingGroupBindingState): void => {
  if (binding.boundRoot === root) return

  teardownRovingGroupBinding(binding)

  const ownsBound = root.dataset.uiBound !== 'true'

  if (ownsBound) root.dataset.uiBound = 'true'

  binding.boundRoot = root
  binding.ownsBound = ownsBound

  const MutationObserverCtor = root.ownerDocument.defaultView?.MutationObserver

  if (!MutationObserverCtor) return

  const observer = new MutationObserverCtor(() => {
    if (isForeignOwnedRoot(root)) {
      teardownRovingGroupBinding(binding)

      return
    }

    syncRovingGroupTabStops(root, binding)
  })

  observer.observe(root, {
    attributeFilter: rovingObservedAttributes,
    attributes: true,
    childList: true,
    subtree: true
  })
  binding.observer = observer
}

const getLoopedIndex = (
  key: string,
  currentIndex: number,
  itemCount: number,
  forwardKeys: readonly string[]
): number => {
  if (key === 'Home') return 0

  if (key === 'End') return itemCount - 1

  if (forwardKeys.includes(key)) return (currentIndex + 1) % itemCount

  return (currentIndex - 1 + itemCount) % itemCount
}

const getNextNavigableRovingItem = (
  items: readonly HTMLElement[],
  key: string,
  currentIndex: number
): HTMLElement | undefined => {
  const startIndex = getLoopedIndex(key, currentIndex, items.length, forwardRovingKeys)
  const step = key === 'Home' || forwardRovingKeys.includes(key) ? 1 : -1

  for (let offset = 0; offset < items.length; offset += 1) {
    const item = items[(startIndex + offset * step + items.length) % items.length]

    if (item && isNavigableRovingItem(item)) return item
  }

  return undefined
}

const isIgnoredRovingKey = (event: ReactKeyboardEvent<HTMLElement>): boolean =>
  event.defaultPrevented ||
  event.nativeEvent.defaultPrevented ||
  event.nativeEvent.isComposing ||
  event.altKey ||
  event.ctrlKey ||
  event.metaKey ||
  !rovingKeys.has(event.key)

const assignRovingGroupRef = <ElementType extends HTMLElement>(
  ref: Ref<ElementType> | undefined,
  node: ElementType | null
): (() => void) | undefined => {
  if (typeof ref === 'function') {
    const cleanup = ref(node)

    if (node !== null && typeof cleanup === 'function') return cleanup

    return undefined
  }

  if (ref) ref.current = node

  return undefined
}

export interface RovingGroupOptions<ElementType extends HTMLElement = HTMLDivElement> {
  onFocus: FocusEventHandler<ElementType> | undefined
  onKeyDown: KeyboardEventHandler<ElementType> | undefined
  ref: Ref<ElementType> | undefined
}

export interface RovingGroupProps<ElementType extends HTMLElement = HTMLDivElement> {
  onFocus: FocusEventHandler<ElementType>
  onKeyDown: KeyboardEventHandler<ElementType>
  ref: Ref<ElementType>
}

export const useRovingGroup = <ElementType extends HTMLElement = HTMLDivElement>({
  onFocus,
  onKeyDown,
  ref
}: RovingGroupOptions<ElementType>): RovingGroupProps<ElementType> => {
  const rootRef = useRef<ElementType | null>(null)
  const bindingRef = useRef<RovingGroupBindingState>({
    activeItem: null,
    boundRoot: null,
    observer: null,
    ownsBound: false
  })

  const mergedRef = useCallback(
    (node: ElementType | null) => {
      rootRef.current = node

      const cleanup = assignRovingGroupRef(ref, node)

      if (cleanup) {
        return () => {
          rootRef.current = null
          cleanup()
        }
      }
    },
    [ref]
  )

  useEffect(() => {
    const binding = bindingRef.current

    return () => {
      teardownRovingGroupBinding(binding)
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const binding = bindingRef.current

    if (!root || isForeignOwnedRoot(root)) {
      teardownRovingGroupBinding(binding)

      return
    }

    attachRovingGroupBinding(root, binding)
    syncRovingGroupTabStops(root, binding)
  })

  const handleFocus = (event: FocusEvent<ElementType>): void => {
    onFocus?.(event)

    const root = rootRef.current

    if (!root || isForeignOwnedRoot(root)) return

    const items = getOwnedRovingItems(root)
    const target = resolveOwnedRovingItem(root, event.target, items)

    if (!target || !isNavigableRovingItem(target)) return

    bindingRef.current.activeItem = target
    applyRovingTabIndex(items, target)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<ElementType>): void => {
    onKeyDown?.(event)

    if (isIgnoredRovingKey(event)) return

    const root = rootRef.current

    if (!root || isForeignOwnedRoot(root)) return

    const items = getOwnedRovingItems(root)
    const target = resolveOwnedRovingItem(root, event.target, items)

    if (!target || isHiddenOrInert(target)) return

    const currentIndex = items.indexOf(target)
    const nextItem = getNextNavigableRovingItem(items, getLumenDirectionalKey(root, event.key), currentIndex)

    if (!nextItem) return

    event.preventDefault()

    bindingRef.current.activeItem = nextItem
    applyRovingTabIndex(items, nextItem)
    nextItem.focus()
  }

  return {
    onFocus: handleFocus,
    onKeyDown: handleKeyDown,
    ref: mergedRef
  }
}
