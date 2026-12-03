'use client'

import {
  createLumenSidebarController,
  type LumenSidebarCollapse,
  type LumenSidebarTriggerAction,
  resolveLumenSidebarCollapse,
  resolveLumenSidebarTriggerAction,
  resolveLumenSidebarTriggerLabel
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, type ReactNode, useCallback, useEffect, useRef } from 'react'

import { Button } from './editorial-controls.js'
import { glassSurfaceClass, resolveSurface, type SurfaceProps } from './primitive-surface.js'

interface SidebarBaseProps extends Omit<ComponentPropsWithRef<'aside'>, 'popover'>, SurfaceProps {
  variant?: 'default' | 'unstyled'
}

/**
 * `collapse="sheet"` keeps the sidebar in the page flow from 48rem and turns it into an off-canvas
 * popover below that width. A SidebarTrigger opens it by `id`, so the sheet mode requires one.
 */
export type SidebarProps = SidebarBaseProps &
  ({ collapse?: Exclude<LumenSidebarCollapse, 'sheet'> } | { collapse: 'sheet'; id: string })

/**
 * A `collapse="sheet"` root. It owns the shared controller for as long as it is mounted, so a
 * sidebar that stops collapsing remounts as a plain `aside` and leaves no listeners behind.
 */
const CollapsibleSidebar = ({ ref, ...props }: ComponentPropsWithRef<'aside'>) => {
  const rootRef = useRef<HTMLElement | null>(null)

  const setRootRef = useCallback(
    (element: HTMLElement | null) => {
      rootRef.current = element

      if (typeof ref === 'function') ref(element)
      else if (ref) ref.current = element
    },
    [ref]
  )

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const controller = createLumenSidebarController(root)

    return controller.destroy
  }, [])

  return <aside {...props} ref={setRootRef} />
}

export const Sidebar = ({
  className,
  collapse = 'none',
  glass = false,
  variant = 'default',
  ...props
}: SidebarProps) => {
  const rootProps = {
    className: composeClassName(
      'ui-sidebar',
      collapse === 'sheet' && 'ui-sidebar--sheet',
      variant === 'unstyled' && 'ui-sidebar--unstyled',
      glassSurfaceClass('ui-sidebar', glass),
      className
    ),
    'data-slot': 'sidebar',
    'data-surface': resolveSurface(glass),
    'data-variant': variant
  }
  const collapseAttributes = resolveLumenSidebarCollapse(collapse)

  // React enhances its own `[data-ui-sidebar]` roots; the owner mark makes the Astro runtime skip them.
  if ('data-ui-sidebar' in collapseAttributes) {
    return <CollapsibleSidebar {...rootProps} {...collapseAttributes} data-ui-owner="react" {...props} />
  }

  return <aside {...rootProps} {...props} />
}

export interface SidebarTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'popoverTarget' | 'popoverTargetAction'> {
  /** `toggle` opens and closes the sheet from outside it; `close` hides it from inside. */
  action?: LumenSidebarTriggerAction
  /** Accessible name of the default icon. Ignored when the trigger has its own content. */
  label?: string
  /** The `id` of a Sidebar rendered with `collapse="sheet"`. */
  target: string
}

const hasChildren = (node: ReactNode): boolean => node !== undefined && node !== null && typeof node !== 'boolean'

/**
 * A ghost icon Button that opens or closes a `collapse="sheet"` Sidebar through the native Popover
 * API, so it works before hydration. Its stylesheet hides it from 48rem, where the sidebar is in
 * the page flow, and in browsers without popover support.
 */
export const SidebarTrigger = ({
  action = 'toggle',
  children,
  className,
  label,
  target,
  ...props
}: SidebarTriggerProps) => {
  const hasContent = hasChildren(children)

  return (
    <Button
      {...props}
      aria-controls={target}
      className={composeClassName('ui-sidebar-trigger', className)}
      data-action={action}
      data-slot="sidebar-trigger"
      popoverTarget={target}
      popoverTargetAction={resolveLumenSidebarTriggerAction(action)}
      size={hasContent ? 'default' : 'icon'}
      variant="ghost"
    >
      {hasContent ? (
        children
      ) : (
        <>
          <span aria-hidden="true" className="ui-sidebar-trigger__icon" />
          <span className="ui-sr-only">{resolveLumenSidebarTriggerLabel(action, label)}</span>
        </>
      )}
    </Button>
  )
}
