import {
  AppHeader,
  Avatar,
  Button,
  Empty,
  Icon,
  Illustration,
  PageHeader,
  SearchField,
  Sidebar,
  SidebarItem,
  SidebarTrigger,
  SkipLink
} from '@santi020k/lumen-react'
import { type ReactNode, useId } from 'react'

interface NavigationItem {
  badge?: number
  current?: boolean
  href: string
  icon: string
  label: string
}

// The sidebar renders this list once at every width. Point each href at your own routes.
const navigation: readonly NavigationItem[] = [
  { current: true, href: '#overview', icon: 'layout-dashboard', label: 'Overview' },
  { badge: 12, href: '#projects', icon: 'folder-kanban', label: 'Projects' },
  { href: '#reports', icon: 'chart-column', label: 'Reports' },
  { href: '#team', icon: 'users', label: 'Team' },
  { href: '#settings', icon: 'settings', label: 'Settings' }
]

const account = { initials: 'RC', name: 'Riley Chen', role: 'Workspace admin' }

export interface DashboardShellProps {
  /** Page actions beside the title. Defaults to a "New project" button. */
  actions?: ReactNode
  /** Page content. Without it, the shell shows an example empty state. */
  children?: ReactNode
  /** Supporting sentence under the page title. */
  description?: string
  /** Short context label above the page title. */
  eyebrow?: string
  /** Page title, shown in the header bar and the page header. */
  title?: string
}

/**
 * From 48rem the sidebar sits beside the content, as an icon-over-label rail until 64rem and a full
 * sidebar from there, using the same links; below 48rem, the header menu button opens it as a
 * sheet. The Sidebar closes the sheet after a link is chosen, including client-side router links,
 * when focus leaves it, and when the window widens.
 */
export const DashboardShell = ({
  actions,
  children,
  description = 'Projects, reports, and team activity across your workspace.',
  eyebrow = 'Atlas workspace',
  title = 'Overview'
}: DashboardShellProps) => {
  const id = useId()
  const navigationId = `${id}-navigation`

  return (
    <div className="lumen-dashboard-shell">
      <SkipLink href="#main-content">Skip to main content</SkipLink>

      <Sidebar
        aria-label="Workspace navigation"
        className="lumen-dashboard-shell__sidebar"
        collapse="sheet"
        id={navigationId}
      >
        <div className="lumen-dashboard-shell__sidebar-header">
          <p className="lumen-dashboard-shell__brand">
            <span aria-hidden="true" className="lumen-dashboard-shell__mark">
              A
            </span>
            Atlas
          </p>
          <SidebarTrigger
            action="close"
            className="lumen-dashboard-shell__close"
            label="Close navigation"
            target={navigationId}
          />
        </div>
        <SearchField aria-label="Search" className="lumen-dashboard-shell__sidebar-search" placeholder="Search" />
        <nav aria-label="Workspace" className="lumen-dashboard-shell__nav">
          {navigation.map(({ icon, ...item }) => (
            <SidebarItem {...item} icon={<Icon name={icon} />} key={item.href} />
          ))}
        </nav>
        <div className="lumen-dashboard-shell__account">
          <Avatar aria-hidden="true" fallback={account.initials} />
          <span className="lumen-dashboard-shell__account-text">
            <strong>{account.name}</strong>
            <small>{account.role}</small>
          </span>
        </div>
      </Sidebar>

      <div className="lumen-dashboard-shell__frame">
        <AppHeader
          actions={
            <>
              <SearchField aria-label="Search" className="lumen-dashboard-shell__search" placeholder="Search" />
              {/* Connect this button to your account menu. */}
              <Button
                aria-label={`${account.initials}, account`}
                className="lumen-dashboard-shell__account-button"
                size="icon"
                variant="ghost"
              >
                <Avatar aria-hidden="true" fallback={account.initials} />
              </Button>
            </>
          }
          className="lumen-dashboard-shell__header"
          leading={
            <SidebarTrigger className="lumen-dashboard-shell__menu" label="Open navigation" target={navigationId} />
          }
          sticky
        >
          <p>{title}</p>
        </AppHeader>

        <main className="lumen-dashboard-shell__main" id="main-content" tabIndex={-1}>
          <PageHeader
            actions={
              actions ?? (
                <Button>
                  <Icon name="plus" size="sm" />
                  New project
                </Button>
              )
            }
            description={description}
            eyebrow={eyebrow}
            title={title}
          />
          {children ?? (
            <Empty className="lumen-dashboard-shell__empty">
              <Illustration size="sm" variant="empty" />
              <h2>Nothing here yet</h2>
              <p>Overview fills in as your team creates projects and shares reports.</p>
              <Button size="sm" variant="outline">
                <Icon name="user-plus" size="sm" />
                Invite your team
              </Button>
            </Empty>
          )}
        </main>
      </div>
    </div>
  )
}
