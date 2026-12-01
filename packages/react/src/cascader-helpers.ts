import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import { useEffect, useLayoutEffect, useRef } from 'react'

export interface CascaderOption {
  children?: CascaderOption[]
  disabled?: boolean
  label: ReactNode
  value: string
}

export interface CascaderRenderedOption {
  disabled: boolean
  label: ReactNode
  nextId?: string | undefined
  path: string[]
  value: string
}

export interface CascaderColumn {
  depth: number
  id: string
  options: CascaderRenderedOption[]
  parentPath: string[]
  root: boolean
}

export interface CascaderLeafMatch {
  label: ReactNode
  path: string[]
  value: string
}

export const buildCascaderColumns = (
  options: CascaderOption[],
  idPrefix: string
): CascaderColumn[] => {
  const columns: CascaderColumn[] = []
  let count = 0

  const build = (
    items: CascaderOption[],
    depth: number,
    parentPath: string[],
    parentDisabled: boolean
  ): string => {
    count += 1

    const id = `${idPrefix}-column-${count}`

    const rendered: CascaderRenderedOption[] = items.map(item => ({
      disabled: parentDisabled || Boolean(item.disabled),
      label: item.label,
      path: [...parentPath, item.value],
      value: item.value
    }))

    columns.push({ depth, id, options: rendered, parentPath, root: depth === 0 })

    for (const [index, item] of items.entries()) {
      const renderedOption = rendered[index]

      if (item.children?.length && renderedOption) {
        renderedOption.nextId = build(
          item.children,
          depth + 1,
          renderedOption.path,
          renderedOption.disabled
        )
      }
    }

    return id
  }

  if (options.length > 0) build(options, 0, [], false)

  return columns
}

export const findCascaderLeafMatch = (
  options: CascaderOption[],
  targetValue: string | undefined,
  parentPath: string[] = []
): CascaderLeafMatch | undefined => {
  if (targetValue === undefined) return undefined

  for (const option of options) {
    const path = [...parentPath, option.value]

    if (option.children?.length) {
      const nested = findCascaderLeafMatch(option.children, targetValue, path)

      if (nested) return nested

      continue
    }

    if (option.value === targetValue) return { label: option.label, path, value: option.value }
  }

  return undefined
}

export const isCascaderColumnVisible = (
  column: CascaderColumn,
  openPath: readonly string[],
  maxOpenDepth: number
): boolean => {
  if (column.root) return true

  if (column.depth > maxOpenDepth || openPath.length < column.parentPath.length) return false

  return column.parentPath.every((value, index) => openPath[index] === value)
}

export const getCascaderDataLabel = (label: ReactNode): string | undefined => (
  typeof label === 'string' || typeof label === 'number' ? String(label) : undefined
)

export const ignoreCascaderKey = (event: KeyboardEvent): boolean => (
  event.defaultPrevented || event.nativeEvent.isComposing ||
  event.altKey || event.ctrlKey || event.metaKey
)

export const isCascaderOptionAvailable = (option: HTMLButtonElement): boolean => (
  !option.matches(':disabled') && !option.closest('[hidden], [inert]')
)

const isCascaderOptionEnabled = (option: HTMLButtonElement): boolean => (
  !option.matches(':disabled, [aria-disabled="true"]') && !option.closest('[hidden], [inert]')
)

export const getCascaderColumnOptions = (column: HTMLElement): HTMLButtonElement[] => [
  ...column.querySelectorAll<HTMLButtonElement>('[data-ui-cascader-option]')
].filter(isCascaderOptionAvailable)

export const resolveCascaderOptionTarget = (
  target: EventTarget | null,
  currentTarget: HTMLElement,
  root: HTMLElement | null
): { columnElement: HTMLElement, optionButton: HTMLButtonElement } | null => {
  const htmlElement = currentTarget.ownerDocument.defaultView?.HTMLElement

  if (!htmlElement || !(target instanceof htmlElement)) return null

  const optionButton = target.closest<HTMLButtonElement>('[data-ui-cascader-option]')
  const columnElement = optionButton?.closest<HTMLElement>('.ui-cascader__column')

  if (!optionButton || !columnElement || optionButton.closest('[data-ui-cascader]') !== root) return null

  return isCascaderOptionAvailable(optionButton) ? { columnElement, optionButton } : null
}

export const getLoopedCascaderIndex = (
  key: string,
  currentIndex: number,
  itemCount: number
): number => {
  if (key === 'Home') return 0

  if (key === 'End') return itemCount - 1

  if (key === 'ArrowDown') return (currentIndex + 1) % itemCount

  return (currentIndex - 1 + itemCount) % itemCount
}

export const focusCascaderOptionInColumn = (
  column: HTMLElement | null,
  mode: 'active' | 'first-enabled'
): void => {
  if (!column || column.hidden) return

  const options = getCascaderColumnOptions(column)

  if (!options.length) return

  const target = mode === 'active' ?
    options.find(option => option.dataset.active === 'true') ?? options[0] :
    options.find(isCascaderOptionEnabled) ?? options[0]

  target?.focus({ preventScroll: true })
}

export const focusCascaderInitialOption = (panel: HTMLElement | null): void => {
  if (!panel) return

  const visibleColumns = [...panel.querySelectorAll<HTMLElement>('.ui-cascader__column')]
    .filter(column => !column.hidden)

  const activeTarget = [...visibleColumns]
    .reverse()
    .flatMap(getCascaderColumnOptions)
    .find(option => option.dataset.active === 'true' && isCascaderOptionEnabled(option))

  if (activeTarget) {
    activeTarget.focus({ preventScroll: true })

    return
  }

  focusCascaderOptionInColumn(visibleColumns[0] ?? null, 'first-enabled')
}

export const findCascaderColumnById = (
  panel: HTMLElement | null,
  columnId: string
): HTMLElement | null => {
  if (!panel) return null

  return [...panel.querySelectorAll<HTMLElement>('.ui-cascader__column')]
    .find(column => column.id === columnId) ?? null
}

const getCascaderActiveElement = (panel: HTMLElement): Element | null => {
  const owner = panel.ownerDocument
  const scope = panel.getRootNode()
  const shadowRoot = owner.defaultView?.ShadowRoot

  if (shadowRoot && scope instanceof shadowRoot) return scope.activeElement ?? owner.activeElement

  return owner.activeElement
}

export const restoreCascaderFocus = (
  panel: HTMLElement | null,
  trigger: HTMLElement | null,
  pointerActivation = false
): void => {
  if (!panel || !trigger) return

  const active = getCascaderActiveElement(panel)
  const enclosingDialog = active?.matches('dialog[open]') && active.contains(panel)
  const fallback = pointerActivation && (active === panel.ownerDocument.body || enclosingDialog)

  if (panel.contains(active) || fallback) trigger.focus({ preventScroll: true })
}

export const useCascaderReset = (
  rootRef: RefObject<HTMLElement | null>,
  inputRef: RefObject<HTMLInputElement | null>,
  restore: () => void,
  close: () => void
): void => {
  const resetRef = useRef({ close, restore })

  useLayoutEffect(() => {
    resetRef.current = { close, restore }
  }, [close, restore])

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const tree = root.getRootNode()
    const shadowRoot = root.ownerDocument.defaultView?.ShadowRoot
    const scope = shadowRoot && tree instanceof shadowRoot ? tree : root.ownerDocument
    const formConstructor = root.ownerDocument.defaultView?.HTMLFormElement
    let mounted = true

    const ownerForm = (): HTMLFormElement | null => (
      inputRef.current ? inputRef.current.form : root.closest('form')
    )

    const onReset = (event: Event): void => {
      const form = event.target

      if (!formConstructor || !(form instanceof formConstructor) || ownerForm() !== form) return

      queueMicrotask(() => {
        if (!mounted || event.defaultPrevented || !root.isConnected || ownerForm() !== form) return

        resetRef.current.restore()

        resetRef.current.close()
      })
    }

    scope.addEventListener('reset', onReset, true)

    return () => {
      mounted = false

      scope.removeEventListener('reset', onReset, true)
    }
  }, [inputRef, rootRef])
}
