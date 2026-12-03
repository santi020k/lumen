'use client'

import { Button, ContextNavigation, NativeSelect, NavigationMenu } from '@santi020k/lumen-react'
import { useState, useSyncExternalStore } from 'react'

export interface WorkspaceNavigationLink {
  current?: boolean
  href: string
  label: string
}

export interface WorkspaceNavigationItem {
  /** Stable value the switcher submits, such as the workspace slug in your routes. */
  id: string
  /** Visible name in the switcher. It also names the workspace's link group. */
  label: string
  links: readonly WorkspaceNavigationLink[]
}

// Point each href at your own routes and mark the current page's link with `current`.
const defaultWorkspaces: readonly WorkspaceNavigationItem[] = [
  {
    id: 'web',
    label: 'Atlas Web',
    links: [
      { current: true, href: '/workspaces/web', label: 'Overview' },
      { href: '/workspaces/web/deployments', label: 'Deployments' },
      { href: '/workspaces/web/domains', label: 'Domains' },
      { href: '/workspaces/web/analytics', label: 'Analytics' },
      { href: '/workspaces/web/logs', label: 'Logs' },
      { href: '/workspaces/web/storage', label: 'Storage' },
      { href: '/workspaces/web/environment', label: 'Environment variables' },
      { href: '/workspaces/web/settings', label: 'Settings' }
    ]
  },
  {
    id: 'mobile',
    label: 'Atlas Mobile',
    links: [
      { href: '/workspaces/mobile', label: 'Overview' },
      { href: '/workspaces/mobile/builds', label: 'Builds' },
      { href: '/workspaces/mobile/releases', label: 'Releases' },
      { href: '/workspaces/mobile/crashes', label: 'Crash reports' },
      { href: '/workspaces/mobile/settings', label: 'Settings' }
    ]
  },
  {
    id: 'api',
    label: 'Atlas API',
    links: [
      { href: '/workspaces/api', label: 'Overview' },
      { href: '/workspaces/api/endpoints', label: 'Endpoints' },
      { href: '/workspaces/api/keys', label: 'API keys' },
      { href: '/workspaces/api/usage', label: 'Usage' },
      { href: '/workspaces/api/webhooks', label: 'Webhooks' },
      { href: '/workspaces/api/settings', label: 'Settings' }
    ]
  }
]

const subscribeNothing = () => () => undefined

export interface WorkspaceNavigationProps {
  /**
   * Workspace whose links show first. Defaults to the one holding the current page, then the first.
   * On a server-rendered page, pass the submitted query parameter here so switching works before
   * hydration.
   */
  defaultWorkspace?: string
  /** Accessible name of the switcher. Keep it stable; the chosen workspace is its value. */
  label?: string
  /** Query parameter the switcher submits before hydration. */
  name?: string
  /** Called after someone chooses a workspace, for example to remember the choice. */
  onWorkspaceChange?: (workspace: WorkspaceNavigationItem) => void
  /** Workspaces in switcher order, each with its own section links. */
  workspaces?: readonly WorkspaceNavigationItem[]
}

/**
 * Choosing a workspace shows its links at once; it never navigates, so the page doesn't change
 * under someone still choosing. Following a link does. Until hydration, the Switch button submits
 * the form as a GET request instead.
 */
export const WorkspaceNavigation = ({
  defaultWorkspace,
  label = 'Workspace',
  name = 'workspace',
  onWorkspaceChange,
  workspaces = defaultWorkspaces
}: WorkspaceNavigationProps) => {
  const [selectedId, setSelectedId] = useState(
    () =>
      (
        workspaces.find(workspace => workspace.id === defaultWorkspace) ??
        workspaces.find(workspace => workspace.links.some(link => link.current))
      )?.id
  )

  // False for the server render and hydration, so the markup keeps the no-script Switch button.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )

  const selected = workspaces.find(workspace => workspace.id === selectedId) ?? workspaces[0]

  if (!selected) return null

  return (
    <ContextNavigation
      className="lumen-context-navigation"
      context={
        <form className="lumen-context-navigation__switcher" method="get">
          <NativeSelect
            aria-label={label}
            className="lumen-context-navigation__select"
            name={name}
            onChange={event => {
              const workspace = workspaces.find(item => item.id === event.currentTarget.value)

              if (!workspace) return

              setSelectedId(workspace.id)

              onWorkspaceChange?.(workspace)
            }}
            value={selected.id}
            visualSize="sm"
          >
            {workspaces.map(workspace => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.label}
              </option>
            ))}
          </NativeSelect>
          <Button hidden={hydrated} size="sm" type="submit" variant="outline">
            Switch
          </Button>
        </form>
      }
    >
      {/* The key gives each workspace a fresh menu, so its link row starts scrolled to the beginning. */}
      <NavigationMenu
        aria-label={`${selected.label} sections`}
        className="lumen-context-navigation__menu"
        key={selected.id}
      >
        {selected.links.map(link => (
          <a aria-current={link.current ? 'page' : undefined} href={link.href} key={link.href}>
            {link.label}
          </a>
        ))}
      </NavigationMenu>
    </ContextNavigation>
  )
}
